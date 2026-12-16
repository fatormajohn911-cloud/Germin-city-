import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  AssetBoundsMetrics,
  AssetCategory,
  AssetFormat,
  AssetLoadErrorCode,
  AssetManifestDocument,
  AssetManifestEntry,
  AssetPathCheckResult,
  InstantiatedAsset,
  LoadedAssetTemplate,
  ManifestLoadResult,
  ManifestValidationIssue,
} from '../types/assets';

export const ASSET_MANIFEST_PATH = '/assets/asset-manifest.json';

const VALID_CATEGORIES = new Set<AssetCategory>([
  'character_player',
  'character_civilian',
  'vehicle_car',
  'vehicle_bus',
  'vehicle_taxi',
  'vehicle_truck',
  'animation_idle',
  'animation_walking',
  'animation_running',
  'animation_jumping',
  'animation_sitting',
  'animation_talking',
  'animation_gesture',
  'material',
]);

const VALID_FORMATS = new Set<AssetFormat>(['glb', 'gltf']);

const TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'alphaMap',
  'bumpMap',
  'displacementMap',
  'lightMap',
  'envMap',
] as const;

export class AssetLoadError extends Error {
  public readonly code: AssetLoadErrorCode;
  public readonly assetPath: string;

  constructor(code: AssetLoadErrorCode, message: string, assetPath: string) {
    super(message);
    this.name = 'AssetLoadError';
    this.code = code;
    this.assetPath = assetPath;
  }
}

export function resolvePublicAssetUrl(rawPath: string): string {
  const trimmed = (rawPath || '').trim();
  if (!trimmed) {
    throw new AssetLoadError('INVALID_PATH', 'Asset path is empty.', rawPath);
  }
  if (/^(https?:)?\/\//i.test(trimmed) || /^data:|^blob:/i.test(trimmed)) {
    throw new AssetLoadError(
      'INVALID_PATH',
      `External URLs are not allowed in asset-manifest.json ("${trimmed}"). Place files inside public/assets/.`,
      trimmed
    );
  }
  if (trimmed.includes('..')) {
    throw new AssetLoadError(
      'INVALID_PATH',
      `Path traversal ("..") is not permitted in asset path "${trimmed}".`,
      trimmed
    );
  }

  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (typeof window !== 'undefined' && typeof import.meta !== 'undefined') {
    const viteBase =
      (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
    if (viteBase && viteBase !== '/' && viteBase !== './') {
      const cleanBase = viteBase.endsWith('/') ? viteBase.slice(0, -1) : viteBase;
      return `${cleanBase}${normalized}`;
    }
    if (viteBase === './') {
      return `.${normalized}`;
    }
  }
  return normalized;
}

export function detectAssetFormat(path: string): AssetFormat | null {
  const lower = path.split('?')[0].split('#')[0].toLowerCase();
  if (lower.endsWith('.glb')) return 'glb';
  if (lower.endsWith('.gltf')) return 'gltf';
  return null;
}

function getResourceDirectory(url: string): string {
  const clean = url.split('?')[0].split('#')[0];
  const lastSlash = clean.lastIndexOf('/');
  return lastSlash >= 0 ? clean.slice(0, lastSlash + 1) : '';
}

function collectObjectMetrics(root: THREE.Object3D): {
  meshCount: number;
  skinnedMeshCount: number;
  materialCount: number;
  textureCount: number;
  triangleCount: number;
  boneNames: string[];
  nodeNames: string[];
} {
  let meshCount = 0;
  let skinnedMeshCount = 0;
  let triangleCount = 0;
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const boneSet = new Set<string>();
  const nodeNames: string[] = [];

  root.traverse((obj) => {
    if (obj.name) {
      nodeNames.push(obj.name);
    }
    if ((obj as THREE.Bone).isBone && obj.name) {
      boneSet.add(obj.name);
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      meshCount++;
      if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
        skinnedMeshCount++;
        const skel = (obj as THREE.SkinnedMesh).skeleton;
        if (skel?.bones) {
          for (const b of skel.bones) {
            if (b.name) boneSet.add(b.name);
          }
        }
      }
      const geo = mesh.geometry;
      if (geo) {
        if (geo.index) {
          triangleCount += Math.floor(geo.index.count / 3);
        } else if (geo.attributes?.position) {
          triangleCount += Math.floor(geo.attributes.position.count / 3);
        }
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        materials.add(m);
        const rec = m as unknown as Record<string, unknown>;
        for (const slot of TEXTURE_SLOTS) {
          const tex = rec[slot];
          if (tex && (tex as THREE.Texture).isTexture) {
            textures.add(tex as THREE.Texture);
          }
        }
      }
    }
  });

  return {
    meshCount,
    skinnedMeshCount,
    materialCount: materials.size,
    textureCount: textures.size,
    triangleCount,
    boneNames: Array.from(boneSet),
    nodeNames,
  };
}

function measureObjectBounds(obj: THREE.Object3D, appliedScale = 1): AssetBoundsMetrics {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) {
    return {
      rawSize: { x: 0, y: 0, z: 0 },
      scaledSize: { x: 0, y: 0, z: 0 },
      minY: 0,
      maxY: 0,
      appliedScale,
    };
  }
  const size = box.getSize(new THREE.Vector3());
  return {
    rawSize: { x: size.x, y: size.y, z: size.z },
    scaledSize: { x: size.x, y: size.y, z: size.z },
    minY: box.min.y,
    maxY: box.max.y,
    appliedScale,
  };
}

export function disposeObject3DResources(
  root: THREE.Object3D,
  options: { disposeGeometriesAndMaterials?: boolean; disposeMaterialsOnly?: boolean } = {}
): void {
  const { disposeGeometriesAndMaterials = true, disposeMaterialsOnly = false } = options;
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const skinned = obj as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh && skinned.skeleton) {
      skinned.skeleton.dispose();
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && (disposeGeometriesAndMaterials || disposeMaterialsOnly)) {
      if (disposeGeometriesAndMaterials && mesh.geometry) {
        geometries.add(mesh.geometry);
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        materials.add(mat);
        if (disposeGeometriesAndMaterials) {
          const rec = mat as unknown as Record<string, unknown>;
          for (const slot of TEXTURE_SLOTS) {
            const tex = rec[slot];
            if (tex && (tex as THREE.Texture).isTexture) {
              textures.add(tex as THREE.Texture);
            }
          }
        }
      }
    }
  });

  if (disposeGeometriesAndMaterials) {
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());
    geometries.forEach((g) => g.dispose());
  } else if (disposeMaterialsOnly) {
    materials.forEach((m) => m.dispose());
  }
}

export function validateAssetManifestDocument(raw: unknown): {
  manifest: AssetManifestDocument;
  issues: ManifestValidationIssue[];
} {
  const issues: ManifestValidationIssue[] = [];
  if (!raw || typeof raw !== 'object') {
    issues.push({
      severity: 'error',
      message: 'Manifest JSON must be an object with schemaVersion, assetRoot, and assets array.',
    });
    return {
      manifest: { schemaVersion: 1, assetRoot: '/assets', assets: [] },
      issues,
    };
  }

  const doc = raw as Record<string, unknown>;
  const schemaVersion = typeof doc.schemaVersion === 'number' ? doc.schemaVersion : 1;
  const assetRoot = typeof doc.assetRoot === 'string' && doc.assetRoot ? doc.assetRoot : '/assets';
  const description = typeof doc.description === 'string' ? doc.description : undefined;

  if (!Array.isArray(doc.assets)) {
    issues.push({
      severity: 'error',
      field: 'assets',
      message: 'Manifest "assets" property must be an array.',
    });
    return {
      manifest: { schemaVersion, assetRoot, description, assets: [] },
      issues,
    };
  }

  const seenIds = new Set<string>();
  const validAssets: AssetManifestEntry[] = [];

  for (let idx = 0; idx < doc.assets.length; idx++) {
    const item = doc.assets[idx];
    if (!item || typeof item !== 'object') {
      issues.push({
        severity: 'error',
        field: `assets[${idx}]`,
        message: `Entry at index ${idx} is not a valid object.`,
      });
      continue;
    }

    const rec = item as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const name = typeof rec.name === 'string' ? rec.name.trim() : '';
    const category = rec.category as AssetCategory;
    const path = typeof rec.path === 'string' ? rec.path.trim() : '';
    const format = rec.format as AssetFormat;

    if (!id) {
      issues.push({
        severity: 'error',
        field: `assets[${idx}].id`,
        message: `Asset entry at index ${idx} is missing a unique "id".`,
      });
      continue;
    }
    if (seenIds.has(id)) {
      issues.push({
        assetId: id,
        severity: 'error',
        field: 'id',
        message: `Duplicate asset ID "${id}" found in asset-manifest.json.`,
      });
      continue;
    }
    seenIds.add(id);

    if (!name) {
      issues.push({
        assetId: id,
        severity: 'error',
        field: 'name',
        message: `Asset "${id}" is missing a display "name".`,
      });
    }

    if (!VALID_CATEGORIES.has(category)) {
      issues.push({
        assetId: id,
        severity: 'error',
        field: 'category',
        message: `Asset "${id}" has unknown category "${String(rec.category)}".`,
      });
    }

    if (!VALID_FORMATS.has(format)) {
      issues.push({
        assetId: id,
        severity: 'error',
        field: 'format',
        message: `Asset "${id}" must specify format "glb" or "gltf" (got "${String(rec.format)}").`,
      });
    }

    let pathValid = true;
    try {
      resolvePublicAssetUrl(path);
      const detected = detectAssetFormat(path);
      if (!detected) {
        issues.push({
          assetId: id,
          severity: 'error',
          field: 'path',
          message: `Asset "${id}" path "${path}" must end with .glb or .gltf.`,
        });
        pathValid = false;
      } else if (VALID_FORMATS.has(format) && detected !== format) {
        issues.push({
          assetId: id,
          severity: 'warning',
          field: 'format',
          message: `Asset "${id}" declares format "${format}" but path ends with ".${detected}".`,
        });
      }
      if (!path.startsWith('/assets/') && !path.startsWith('assets/')) {
        issues.push({
          assetId: id,
          severity: 'warning',
          field: 'path',
          message: `Asset "${id}" path "${path}" should live inside /assets/.`,
        });
      }
    } catch (err) {
      pathValid = false;
      issues.push({
        assetId: id,
        severity: 'error',
        field: 'path',
        message: err instanceof Error ? err.message : `Invalid path "${path}".`,
      });
    }

    if (pathValid) {
      validAssets.push({
        id,
        name: name || id,
        category: VALID_CATEGORIES.has(category) ? category : 'material',
        path,
        format: VALID_FORMATS.has(format) ? format : detectAssetFormat(path) || 'glb',
        previewImage: typeof rec.previewImage === 'string' ? rec.previewImage : undefined,
        targetHeightMeters:
          typeof rec.targetHeightMeters === 'number' && rec.targetHeightMeters > 0
            ? rec.targetHeightMeters
            : undefined,
        scale: typeof rec.scale === 'number' && rec.scale > 0 ? rec.scale : undefined,
        compatibleSkeleton:
          typeof rec.compatibleSkeleton === 'string' ? rec.compatibleSkeleton : undefined,
        tags: Array.isArray(rec.tags)
          ? rec.tags.filter((t): t is string => typeof t === 'string')
          : undefined,
        animations: Array.isArray(rec.animations) ? (rec.animations as AssetManifestEntry['animations']) : undefined,
        externalAnimations: Array.isArray(rec.externalAnimations)
          ? rec.externalAnimations.filter((p): p is string => typeof p === 'string')
          : undefined,
        notes: typeof rec.notes === 'string' ? rec.notes : undefined,
      });
    }
  }

  return {
    manifest: {
      schemaVersion,
      assetRoot,
      description,
      assets: validAssets,
    },
    issues,
  };
}

export async function checkAssetFileAvailability(rawPath: string): Promise<AssetPathCheckResult> {
  let resolvedUrl = rawPath;
  try {
    resolvedUrl = resolvePublicAssetUrl(rawPath);
  } catch (err) {
    return {
      ok: false,
      resolvedUrl: rawPath,
      error: err instanceof Error ? err.message : 'Invalid asset path.',
    };
  }

  try {
    let response = await fetch(resolvedUrl, { method: 'HEAD', cache: 'no-store' });
    if (response.status === 405 || response.status === 501) {
      response = await fetch(resolvedUrl, { method: 'GET', cache: 'no-store' });
    }
    const contentType = response.headers.get('content-type') || '';
    const lenHeader = response.headers.get('content-length');
    const byteLength = lenHeader ? Number(lenHeader) : undefined;

    if (!response.ok) {
      return {
        ok: false,
        resolvedUrl,
        statusCode: response.status,
        contentType,
        error: `Missing asset file (HTTP ${response.status}) at "${rawPath}".`,
      };
    }

    // SPA servers (including Vite dev/preview) often return index.html (200 OK) for missing files
    if (contentType.toLowerCase().includes('text/html')) {
      return {
        ok: false,
        resolvedUrl,
        statusCode: 404,
        contentType,
        error: `Asset file not found at "${rawPath}" (server returned HTML fallback instead of GLB/GLTF).`,
      };
    }

    return {
      ok: true,
      resolvedUrl,
      statusCode: response.status,
      contentType,
      byteLength: Number.isFinite(byteLength) ? byteLength : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      resolvedUrl,
      error: err instanceof Error ? err.message : 'Network error checking asset availability.',
    };
  }
}

export async function loadAndValidateAssetManifest(
  manifestPath: string = ASSET_MANIFEST_PATH,
  options: { checkFiles?: boolean } = {}
): Promise<ManifestLoadResult> {
  const { checkFiles = true } = options;
  const resolvedUrl = resolvePublicAssetUrl(manifestPath);

  const response = await fetch(resolvedUrl, { cache: 'no-store' });
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || contentType.toLowerCase().includes('text/html')) {
    throw new AssetLoadError(
      'NOT_FOUND',
      `Could not load asset manifest at "${manifestPath}" (HTTP ${response.status}).`,
      manifestPath
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = await response.json();
  } catch (err) {
    throw new AssetLoadError(
      'PARSE_ERROR',
      `Invalid JSON syntax in "${manifestPath}": ${err instanceof Error ? err.message : String(err)}`,
      manifestPath
    );
  }

  const { manifest, issues } = validateAssetManifestDocument(parsedJson);
  const pathStatusById: Record<string, AssetPathCheckResult> = {};

  if (checkFiles && manifest.assets.length > 0) {
    const checks = await Promise.all(
      manifest.assets.map(async (entry) => ({
        id: entry.id,
        result: await checkAssetFileAvailability(entry.path),
      }))
    );
    for (const item of checks) {
      pathStatusById[item.id] = item.result;
      if (!item.result.ok) {
        issues.push({
          assetId: item.id,
          severity: 'warning',
          field: 'path',
          message: item.result.error || `Missing file for asset "${item.id}".`,
        });
      }
    }
  }

  return {
    manifest,
    issues,
    pathStatusById,
  };
}

export interface InstantiateAssetOptions {
  targetHeightMeters?: number;
  scale?: number;
  groundAtZero?: boolean;
  centerXZ?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  cloneMaterials?: boolean;
}

export interface LoadAssetOptions {
  onProgress?: (fraction: number) => void;
  forceReload?: boolean;
  maxTextureAnisotropy?: number;
}

class GltfAssetLoaderService {
  private readonly cache = new Map<string, LoadedAssetTemplate>();
  private readonly inFlight = new Map<string, Promise<LoadedAssetTemplate>>();
  private readonly maxCachedTemplates = 8; // Memory budget guard for 4 GB RAM mobile devices
  private instanceCounter = 0;

  public getCachedKeys(): string[] {
    return Array.from(this.cache.keys());
  }

  public isCached(rawPath: string): boolean {
    try {
      return this.cache.has(resolvePublicAssetUrl(rawPath));
    } catch {
      return false;
    }
  }

  public getCacheSummary(): { count: number; totalTriangles: number; totalTextures: number } {
    let totalTriangles = 0;
    let totalTextures = 0;
    this.cache.forEach((t) => {
      totalTriangles += t.triangleCount;
      totalTextures += t.textureCount;
    });
    return {
      count: this.cache.size,
      totalTriangles,
      totalTextures,
    };
  }

  public evictCachedAsset(rawPath: string): boolean {
    let key = rawPath;
    try {
      key = resolvePublicAssetUrl(rawPath);
    } catch {
      // allow direct cacheKey lookup
    }
    const existing = this.cache.get(key);
    if (!existing) return false;
    disposeObject3DResources(existing.scene, { disposeGeometriesAndMaterials: true });
    this.cache.delete(key);
    return true;
  }

  public clearCache(): void {
    this.cache.forEach((template) => {
      disposeObject3DResources(template.scene, { disposeGeometriesAndMaterials: true });
    });
    this.cache.clear();
  }

  private enforceCacheBudget(preserveKey?: string): void {
    while (this.cache.size > this.maxCachedTemplates) {
      const oldestKey = this.cache.keys().next().value as string | undefined;
      if (!oldestKey || oldestKey === preserveKey) break;
      const oldest = this.cache.get(oldestKey);
      if (oldest) {
        disposeObject3DResources(oldest.scene, { disposeGeometriesAndMaterials: true });
      }
      this.cache.delete(oldestKey);
    }
  }

  private touchCacheEntry(key: string, template: LoadedAssetTemplate): void {
    this.cache.delete(key);
    this.cache.set(key, template);
    this.enforceCacheBudget(key);
  }

  /**
   * Parses an in-memory GLB ArrayBuffer or GLTF JSON text/ArrayBuffer through Three.js GLTFLoader.
   * Used both by fetch-based loading and direct automated verification tests.
   */
  public async parseAssetBuffer(
    data: ArrayBuffer | string,
    options: {
      cacheKey: string;
      url: string;
      format: AssetFormat;
      resourcePath?: string;
      maxTextureAnisotropy?: number;
      skipCache?: boolean;
    }
  ): Promise<LoadedAssetTemplate> {
    const {
      cacheKey,
      url,
      format,
      resourcePath = getResourceDirectory(url),
      maxTextureAnisotropy = 4,
      skipCache = false,
    } = options;

    if (typeof data !== 'string') {
      if (data.byteLength < 12) {
        throw new AssetLoadError('PARSE_ERROR', `Asset "${url}" is empty or truncated.`, url);
      }
      if (format === 'glb') {
        const view = new DataView(data);
        const magic = view.getUint32(0, true);
        if (magic !== 0x46546c67) {
          throw new AssetLoadError(
            'PARSE_ERROR',
            `Invalid GLB header in "${url}". Expected binary glTF magic bytes.`,
            url
          );
        }
      }
    }

    const dependencyErrors: string[] = [];
    const manager = new THREE.LoadingManager();
    manager.onError = (failedUrl) => {
      dependencyErrors.push(failedUrl);
    };

    const loader = new GLTFLoader(manager);
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      loader.parse(
        data,
        resourcePath,
        (parsed) => resolve(parsed),
        (err) => {
          const baseMsg = err instanceof Error ? err.message : String(err);
          const depNote =
            dependencyErrors.length > 0
              ? ` Missing external dependencies: ${dependencyErrors.join(', ')}`
              : '';
          reject(
            new AssetLoadError(
              'PARSE_ERROR',
              `Failed to parse ${format.toUpperCase()} model "${url}": ${baseMsg}${depNote}`,
              url
            )
          );
        }
      );
    });

    if (dependencyErrors.length > 0) {
      throw new AssetLoadError(
        'NOT_FOUND',
        `External .bin or texture dependency failed to load for "${url}": ${dependencyErrors.join(', ')}`,
        url
      );
    }

    const rootScene = gltf.scene || gltf.scenes?.[0];
    if (!rootScene) {
      throw new AssetLoadError('EMPTY_SCENE', `Model "${url}" does not contain a valid glTF scene.`, url);
    }

    // Standardize texture color space & mobile-safe anisotropy without altering original model transforms
    rootScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const std = m as THREE.MeshStandardMaterial;
          if (std.map) {
            std.map.colorSpace = THREE.SRGBColorSpace;
            std.map.anisotropy = Math.min(std.map.anisotropy || maxTextureAnisotropy, maxTextureAnisotropy);
          }
          if (std.emissiveMap) {
            std.emissiveMap.colorSpace = THREE.SRGBColorSpace;
          }
        }
      }
    });

    const metrics = collectObjectMetrics(rootScene);
    const rawBounds = measureObjectBounds(rootScene, 1);
    const clips = (gltf.animations || []).map((clip) => clip.clone());

    const template: LoadedAssetTemplate = {
      cacheKey,
      url,
      format,
      scene: rootScene,
      animations: clips,
      rawBounds,
      meshCount: metrics.meshCount,
      skinnedMeshCount: metrics.skinnedMeshCount,
      materialCount: metrics.materialCount,
      textureCount: metrics.textureCount,
      triangleCount: metrics.triangleCount,
      boneNames: metrics.boneNames,
      nodeNames: metrics.nodeNames,
      loadedAt: Date.now(),
      byteLength: typeof data === 'string' ? data.length : data.byteLength,
    };

    if (!skipCache) {
      this.touchCacheEntry(cacheKey, template);
    }

    return template;
  }

  public async loadTemplate(
    rawPath: string,
    options: LoadAssetOptions = {}
  ): Promise<LoadedAssetTemplate> {
    const { onProgress, forceReload = false, maxTextureAnisotropy = 4 } = options;

    const format = detectAssetFormat(rawPath);
    if (!format) {
      throw new AssetLoadError(
        'UNSUPPORTED_FORMAT',
        `Unsupported 3D asset format for "${rawPath}". Only .glb and .gltf files are supported.`,
        rawPath
      );
    }

    const resolvedUrl = resolvePublicAssetUrl(rawPath);

    if (!forceReload) {
      const cached = this.cache.get(resolvedUrl);
      if (cached) {
        this.touchCacheEntry(resolvedUrl, cached);
        onProgress?.(1);
        return cached;
      }
      const pending = this.inFlight.get(resolvedUrl);
      if (pending) {
        return pending;
      }
    }

    const loadPromise = (async () => {
      onProgress?.(0.05);
      let response: Response;
      try {
        response = await fetch(resolvedUrl, { cache: forceReload ? 'no-store' : 'default' });
      } catch (err) {
        throw new AssetLoadError(
          'NETWORK_ERROR',
          `Network error loading "${rawPath}": ${err instanceof Error ? err.message : String(err)}`,
          rawPath
        );
      }

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || contentType.toLowerCase().includes('text/html')) {
        throw new AssetLoadError(
          'NOT_FOUND',
          `Asset file not found at "${rawPath}" (HTTP ${response.status}). Ensure the file exists inside public/assets/.`,
          rawPath
        );
      }

      let parsePayload: ArrayBuffer | string;
      if (format === 'gltf') {
        parsePayload = await response.text();
        onProgress?.(0.9);
      } else {
        const totalBytes = Number(response.headers.get('content-length') || 0);
        let arrayBuffer: ArrayBuffer;

        if (response.body && totalBytes > 0) {
          const reader = response.body.getReader();
          const chunks: Uint8Array[] = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              received += value.byteLength;
              onProgress?.(Math.min(0.92, 0.08 + (received / totalBytes) * 0.84));
            }
          }
          const merged = new Uint8Array(received);
          let offset = 0;
          for (const chunk of chunks) {
            merged.set(chunk, offset);
            offset += chunk.byteLength;
          }
          arrayBuffer = merged.buffer;
        } else {
          arrayBuffer = await response.arrayBuffer();
          onProgress?.(0.88);
        }
        parsePayload = arrayBuffer;
      }

      const template = await this.parseAssetBuffer(parsePayload, {
        cacheKey: resolvedUrl,
        url: rawPath,
        format,
        resourcePath: getResourceDirectory(resolvedUrl),
        maxTextureAnisotropy,
      });

      onProgress?.(1);
      return template;
    })();

    this.inFlight.set(resolvedUrl, loadPromise);
    try {
      return await loadPromise;
    } finally {
      this.inFlight.delete(resolvedUrl);
    }
  }

  public instantiateFromTemplate(
    template: LoadedAssetTemplate,
    options: InstantiateAssetOptions = {}
  ): InstantiatedAsset {
    const {
      targetHeightMeters,
      scale = 1,
      groundAtZero = true,
      centerXZ = true,
      castShadow = true,
      receiveShadow = true,
      cloneMaterials = false,
    } = options;

    // SkeletonUtils.clone preserves SkinnedMesh bone bindings without mutating cached template.scene
    const clonedModel = SkeletonUtils.clone(template.scene);
    const wrapper = new THREE.Group();
    wrapper.name = `asset_instance_${++this.instanceCounter}`;
    wrapper.add(clonedModel);

    clonedModel.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
        if (cloneMaterials && mesh.material) {
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map((m) => m.clone())
            : mesh.material.clone();
        }
      }
    });

    // Compute scale factor non-destructively on wrapper/model clone
    let finalScale = scale;
    const rawHeight = template.rawBounds.rawSize.y;
    if (typeof targetHeightMeters === 'number' && targetHeightMeters > 0 && rawHeight > 0.0001) {
      finalScale = (targetHeightMeters / rawHeight) * scale;
    }
    clonedModel.scale.multiplyScalar(finalScale);
    clonedModel.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clonedModel);
    if (!box.isEmpty()) {
      const center = box.getCenter(new THREE.Vector3());
      if (centerXZ) {
        clonedModel.position.x -= center.x;
        clonedModel.position.z -= center.z;
      }
      if (groundAtZero) {
        clonedModel.position.y -= box.min.y;
      }
    }

    wrapper.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(wrapper);
    const scaledSize = scaledBox.isEmpty()
      ? new THREE.Vector3(0, 0, 0)
      : scaledBox.getSize(new THREE.Vector3());

    const bounds: AssetBoundsMetrics = {
      rawSize: { ...template.rawBounds.rawSize },
      scaledSize: { x: scaledSize.x, y: scaledSize.y, z: scaledSize.z },
      minY: scaledBox.isEmpty() ? 0 : scaledBox.min.y,
      maxY: scaledBox.isEmpty() ? 0 : scaledBox.max.y,
      appliedScale: finalScale,
    };

    return {
      instanceId: wrapper.name,
      cacheKey: template.cacheKey,
      root: wrapper,
      modelRoot: clonedModel,
      clips: template.animations.map((c) => c.clone()),
      bounds,
      meshCount: template.meshCount,
      skinnedMeshCount: template.skinnedMeshCount,
      materialCount: template.materialCount,
      textureCount: template.textureCount,
      triangleCount: template.triangleCount,
      boneNames: [...template.boneNames],
    };
  }

  public async loadAndInstantiate(
    rawPath: string,
    loadOptions: LoadAssetOptions = {},
    instantiateOptions: InstantiateAssetOptions = {}
  ): Promise<InstantiatedAsset> {
    const template = await this.loadTemplate(rawPath, loadOptions);
    return this.instantiateFromTemplate(template, instantiateOptions);
  }

  public async loadAnimationClips(
    rawPath: string,
    options: LoadAssetOptions = {}
  ): Promise<{ clips: THREE.AnimationClip[]; sourceBones: string[]; url: string }> {
    const template = await this.loadTemplate(rawPath, options);
    return {
      clips: template.animations.map((c) => c.clone()),
      sourceBones: [...template.boneNames],
      url: rawPath,
    };
  }
}

export const gltfAssetLoader = new GltfAssetLoaderService();
