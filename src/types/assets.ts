import type * as THREE from 'three';

export type AssetFormat = 'glb' | 'gltf';

export type AssetCategory =
  | 'character_player'
  | 'character_civilian'
  | 'vehicle_car'
  | 'vehicle_bus'
  | 'vehicle_taxi'
  | 'vehicle_truck'
  | 'animation_idle'
  | 'animation_walking'
  | 'animation_running'
  | 'animation_jumping'
  | 'animation_sitting'
  | 'animation_talking'
  | 'animation_gesture'
  | 'material';

export interface AssetAnimationHint {
  name: string;
  role?: 'idle' | 'walking' | 'running' | 'jumping' | 'sitting' | 'talking' | 'gesture' | 'other';
  description?: string;
  loop?: boolean;
}

export interface AssetManifestEntry {
  id: string;
  name: string;
  category: AssetCategory;
  path: string;
  format: AssetFormat;
  previewImage?: string;
  targetHeightMeters?: number;
  scale?: number;
  compatibleSkeleton?: string;
  tags?: string[];
  animations?: AssetAnimationHint[];
  externalAnimations?: string[];
  notes?: string;
}

export interface AssetManifestDocument {
  schemaVersion: number;
  assetRoot: string;
  description?: string;
  assets: AssetManifestEntry[];
}

export interface ManifestValidationIssue {
  assetId?: string;
  field?: string;
  severity: 'error' | 'warning';
  message: string;
}

export interface ManifestLoadResult {
  manifest: AssetManifestDocument;
  issues: ManifestValidationIssue[];
  pathStatusById: Record<string, AssetPathCheckResult>;
}

export interface AssetPathCheckResult {
  ok: boolean;
  resolvedUrl: string;
  statusCode?: number;
  contentType?: string;
  byteLength?: number;
  error?: string;
}

export type AssetLoadErrorCode =
  | 'UNSUPPORTED_FORMAT'
  | 'INVALID_PATH'
  | 'NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'PARSE_ERROR'
  | 'EMPTY_SCENE';

export interface AssetBoundsMetrics {
  rawSize: { x: number; y: number; z: number };
  scaledSize: { x: number; y: number; z: number };
  minY: number;
  maxY: number;
  appliedScale: number;
}

export interface LoadedAssetTemplate {
  cacheKey: string;
  url: string;
  format: AssetFormat;
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  rawBounds: AssetBoundsMetrics;
  meshCount: number;
  skinnedMeshCount: number;
  materialCount: number;
  textureCount: number;
  triangleCount: number;
  boneNames: string[];
  nodeNames: string[];
  loadedAt: number;
  byteLength: number;
}

export interface InstantiatedAsset {
  instanceId: string;
  cacheKey: string;
  root: THREE.Group;
  modelRoot: THREE.Object3D;
  clips: THREE.AnimationClip[];
  bounds: AssetBoundsMetrics;
  meshCount: number;
  skinnedMeshCount: number;
  materialCount: number;
  textureCount: number;
  triangleCount: number;
  boneNames: string[];
}

export type AnimationLoopMode = 'repeat' | 'once' | 'pingpong';

export interface AnimationClipSummary {
  name: string;
  duration: number;
  trackCount: number;
  targetNodeNames: string[];
  sourceLabel?: string;
}

export interface SkeletonCompatibilityReport {
  clipName: string;
  totalTracks: number;
  matchedTracks: number;
  matchRatio: number;
  status: 'full' | 'partial' | 'incompatible';
  matchedNodes: string[];
  unmatchedNodes: string[];
  remappedNodes: Record<string, string>;
  message: string;
}

export interface AnimationPlaybackState {
  activeClipName: string | null;
  isPlaying: boolean;
  isPaused: boolean;
  loopMode: AnimationLoopMode;
  speed: number;
  currentTime: number;
  duration: number;
}

export interface AssetPreviewSnapshot {
  isOpen: boolean;
  activeAssetId: string | null;
  activeAssetName: string | null;
  activeAssetPath: string | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  progress: number;
  errorMessage: string | null;
  bounds: AssetBoundsMetrics | null;
  meshCount: number;
  skinnedMeshCount: number;
  materialCount: number;
  textureCount: number;
  triangleCount: number;
  boneNames: string[];
  clips: AnimationClipSummary[];
  playback: AnimationPlaybackState;
  showSkeleton: boolean;
  autoRotate: boolean;
  wireframe: boolean;
  compatibilityNotes: string[];
}

export interface AssetPreviewController {
  loadAssetForPreview: (entry: AssetManifestEntry) => Promise<void>;
  loadSeparateAnimationForPreview: (entry: AssetManifestEntry) => Promise<SkeletonCompatibilityReport | null>;
  unloadPreview: (evictCache?: boolean) => void;
  playClip: (clipName: string, options?: { loopMode?: AnimationLoopMode; speed?: number; crossFadeSec?: number }) => void;
  stopClip: () => void;
  togglePauseClip: () => void;
  setPlaybackSpeed: (speed: number) => void;
  setLoopMode: (mode: AnimationLoopMode) => void;
  setShowSkeleton: (show: boolean) => void;
  setAutoRotate: (autoRotate: boolean) => void;
  setWireframe: (wireframe: boolean) => void;
  resetCamera: () => void;
  getSnapshot: () => AssetPreviewSnapshot;
}
