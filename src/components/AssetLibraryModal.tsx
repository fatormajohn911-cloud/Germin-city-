import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  Film,
  FolderOpen,
  Layers,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Trash2,
  User,
  Car,
  X,
} from 'lucide-react';
import {
  AnimationLoopMode,
  AssetCategory,
  AssetManifestEntry,
  AssetPathCheckResult,
  AssetPreviewController,
  AssetPreviewSnapshot,
  ManifestValidationIssue,
} from '../types/assets';
import {
  ASSET_MANIFEST_PATH,
  loadAndValidateAssetManifest,
  resolvePublicAssetUrl,
} from '../utils/gltfAssetLoader';

type CategoryFilter = 'all' | 'characters' | 'vehicles' | 'animations' | 'materials';
type DrawerTab = 'library' | 'guide';

interface AssetLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  previewController: AssetPreviewController | null;
  previewSnapshot: AssetPreviewSnapshot;
}

const EXAMPLE_MANIFEST_SNIPPET = `{
  "id": "civilian_explorer_01",
  "name": "Town Resident",
  "category": "character_civilian",
  "path": "/assets/characters/civilians/resident/resident.glb",
  "format": "glb",
  "targetHeightMeters": 1.72,
  "compatibleSkeleton": "humanoid"
}`;

function matchesCategoryFilter(category: AssetCategory, filter: CategoryFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'characters') return category.startsWith('character_');
  if (filter === 'vehicles') return category.startsWith('vehicle_');
  if (filter === 'animations') return category.startsWith('animation_');
  return category === 'material';
}

function formatCategoryLabel(category: AssetCategory): string {
  return category.replace(/_/g, ' ');
}

function CategoryGlyph({ category }: { category: AssetCategory }) {
  if (category.startsWith('character_')) return <User className="w-4 h-4 text-sky-400" />;
  if (category.startsWith('vehicle_')) return <Car className="w-4 h-4 text-emerald-400" />;
  if (category.startsWith('animation_')) return <Film className="w-4 h-4 text-amber-400" />;
  return <Layers className="w-4 h-4 text-purple-400" />;
}

const AssetThumbnail: React.FC<{ entry: AssetManifestEntry }> = ({ entry }) => {
  const [failed, setFailed] = useState(false);

  const resolvedPreviewUrl = useMemo(() => {
    if (!entry.previewImage) return null;
    try {
      return resolvePublicAssetUrl(entry.previewImage);
    } catch {
      return null;
    }
  }, [entry.previewImage]);

  if (!resolvedPreviewUrl || failed) {
    return (
      <div className="w-11 h-11 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center shrink-0">
        <CategoryGlyph category={entry.category} />
      </div>
    );
  }

  return (
    <img
      src={resolvedPreviewUrl}
      alt={entry.name}
      onError={() => setFailed(true)}
      className="w-11 h-11 rounded-xl object-cover bg-slate-900 border border-white/10 shrink-0"
    />
  );
};

export const AssetLibraryModal: React.FC<AssetLibraryModalProps> = ({
  isOpen,
  onClose,
  previewController,
  previewSnapshot,
}) => {
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('library');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false);
  const [isManifestLoading, setIsManifestLoading] = useState(false);
  const [manifestLoadError, setManifestLoadError] = useState<string | null>(null);
  const [entries, setEntries] = useState<AssetManifestEntry[]>([]);
  const [issues, setIssues] = useState<ManifestValidationIssue[]>([]);
  const [pathStatusById, setPathStatusById] = useState<Record<string, AssetPathCheckResult>>({});
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const refreshManifest = useCallback(async () => {
    setIsManifestLoading(true);
    setManifestLoadError(null);
    try {
      const result = await loadAndValidateAssetManifest(ASSET_MANIFEST_PATH, {
        checkFiles: true,
      });
      setEntries(result.manifest.assets);
      setIssues(result.issues);
      setPathStatusById(result.pathStatusById);
    } catch (err) {
      setEntries([]);
      setIssues([]);
      setPathStatusById({});
      setManifestLoadError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsManifestLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      refreshManifest();
    }
  }, [isOpen, refreshManifest]);

  const handleClose = useCallback(() => {
    previewController?.unloadPreview(true);
    onClose();
  }, [previewController, onClose]);

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(EXAMPLE_MANIFEST_SNIPPET);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 2000);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const filteredEntries = useMemo(
    () => entries.filter((entry) => matchesCategoryFilter(entry.category, categoryFilter)),
    [entries, categoryFilter]
  );

  const hasReadyModel = previewSnapshot.status === 'ready';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-end sm:justify-stretch sm:items-end p-2 sm:p-4">
      {/* Top-Left Compact Stage Header over the 3D Preview Canvas */}
      <div className="pointer-events-auto fixed top-3 left-3 z-40 flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-950/95 border border-white/15 shadow-xl text-slate-100 max-w-[calc(100vw-24px)] sm:max-w-[calc(100vw-460px)]">
        <Box className="w-4 h-4 text-sky-400 shrink-0" />
        <div className="min-w-0">
          <div className="text-xs font-bold text-white truncate">
            3D Asset Preview Stage
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            Drag to orbit · Scroll or pinch to zoom
          </div>
        </div>
      </div>

      {/* Main Developer Inspector Drawer (docked right on desktop, bottom sheet on mobile) */}
      <aside className="pointer-events-auto w-full sm:w-[416px] sm:h-full max-h-[60vh] sm:max-h-full rounded-2xl bg-slate-950/95 border border-white/15 shadow-2xl text-slate-100 flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0 bg-white/[0.02]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
              <FolderOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-white truncate">
                Asset Library
              </h2>
              <p className="text-[11px] text-slate-400 truncate font-mono tabular-nums">
                {entries.length} registered · GLB / GLTF
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={refreshManifest}
              disabled={isManifestLoading}
              className="h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50"
              title="Reload and validate asset-manifest.json"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isManifestLoading ? 'animate-spin' : ''}`} />
              <span className="hidden xs:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSheetCollapsed((v) => !v)}
              className="sm:hidden h-8 w-8 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 flex items-center justify-center"
              aria-label={isSheetCollapsed ? 'Expand Asset Drawer' : 'Collapse Asset Drawer'}
            >
              {isSheetCollapsed ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="h-8 px-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/35 text-xs font-semibold text-rose-100 flex items-center gap-1 transition active:scale-95"
              aria-label="Close Asset Library and Return to World"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {!isSheetCollapsed && (
          <>
            {/* Top Mode Tabs: Library / Setup Guide */}
            <div className="px-4 pt-2.5 pb-2 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDrawerTab('library')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    drawerTab === 'library'
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                      : 'bg-slate-900 text-slate-400 border border-white/10 hover:text-white'
                  }`}
                >
                  Catalog & Inspector
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab('guide')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    drawerTab === 'guide'
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                      : 'bg-slate-900 text-slate-400 border border-white/10 hover:text-white'
                  }`}
                >
                  Folder & Manifest Guide
                </button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
              {drawerTab === 'guide' ? (
                <div className="space-y-3 text-xs text-slate-300">
                  <div className="p-3.5 rounded-2xl bg-slate-900 border border-white/10 space-y-2">
                    <h3 className="font-bold text-white text-xs">
                      How to Add Downloaded 3D Models
                    </h3>
                    <p className="text-slate-300 leading-relaxed">
                      Files are served statically from{' '}
                      <code className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">
                        public/assets/
                      </code>{' '}
                      and loaded lazily on demand. No browser upload is simulated—add assets directly
                      in the repository and register them in{' '}
                      <code className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">
                        public/assets/asset-manifest.json
                      </code>
                      .
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-900 border border-white/10 space-y-1.5">
                    <div className="font-bold text-white">Target Directories</div>
                    <ul className="space-y-1 font-mono text-[11px] text-slate-300">
                      <li>public/assets/characters/player/</li>
                      <li>public/assets/characters/civilians/</li>
                      <li>public/assets/vehicles/cars/ · buses/ · taxis/ · trucks/</li>
                      <li>public/assets/animations/idle/ · walking/ · running/ ...</li>
                      <li>public/assets/materials/ · previews/</li>
                    </ul>
                    <p className="text-[11px] text-slate-400 pt-1">
                      For unpacked <code className="text-slate-200">.gltf</code> files, keep external{' '}
                      <code className="text-slate-200">.bin</code> and texture files in the same
                      subfolder (for example{' '}
                      <code className="text-slate-200">characters/civilians/resident/</code>).
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-900 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">Example Manifest Entry</span>
                      <button
                        type="button"
                        onClick={handleCopySnippet}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-slate-200 flex items-center gap-1"
                      >
                        {copiedSnippet ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-2.5 rounded-xl bg-slate-950 border border-white/10 text-[10px] font-mono text-sky-200 overflow-x-auto leading-relaxed">
                      {EXAMPLE_MANIFEST_SNIPPET}
                    </pre>
                  </div>
                </div>
              ) : (
                <>
                  {/* 1. Active 3D Preview Inspector */}
                  {previewSnapshot.status !== 'idle' && (
                    <section className="p-3.5 rounded-2xl bg-slate-900 border border-sky-400/30 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {previewSnapshot.activeAssetName || 'Preview Asset'}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono truncate">
                            {previewSnapshot.activeAssetPath}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => previewController?.unloadPreview(true)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-[11px] font-semibold text-rose-100 flex items-center gap-1 shrink-0"
                          title="Unload preview model and clear cached GPU resources"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Unload</span>
                        </button>
                      </div>

                      {previewSnapshot.status === 'loading' && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] text-sky-300 font-mono tabular-nums">
                            <span>Loading GLB/GLTF...</span>
                            <span>{Math.round(previewSnapshot.progress * 100)}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-sky-400 transition-all duration-150"
                              style={{ width: `${Math.round(previewSnapshot.progress * 100)}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {previewSnapshot.status === 'error' && previewSnapshot.errorMessage && (
                        <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-400/35 text-xs text-rose-200 flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span>{previewSnapshot.errorMessage}</span>
                        </div>
                      )}

                      {previewSnapshot.status === 'ready' && previewSnapshot.bounds && (
                        <>
                          {/* Dimensions & Resource Telemetry */}
                          <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-950/80 p-2.5 rounded-xl border border-white/10">
                            <div>
                              <span className="text-slate-400 block">Dimensions (m)</span>
                              <span className="font-mono tabular-nums text-white font-semibold">
                                {previewSnapshot.bounds.scaledSize.x.toFixed(2)} ×{' '}
                                {previewSnapshot.bounds.scaledSize.y.toFixed(2)} ×{' '}
                                {previewSnapshot.bounds.scaledSize.z.toFixed(2)}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block">Scale Applied</span>
                              <span className="font-mono tabular-nums text-sky-300 font-semibold">
                                {previewSnapshot.bounds.appliedScale.toFixed(3)}x
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block">Geometry</span>
                              <span className="font-mono tabular-nums text-slate-200">
                                {previewSnapshot.triangleCount.toLocaleString()} tris ·{' '}
                                {previewSnapshot.meshCount} mesh
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block">Rig & Materials</span>
                              <span className="font-mono tabular-nums text-slate-200">
                                {previewSnapshot.boneNames.length} bones ·{' '}
                                {previewSnapshot.materialCount} mat · {previewSnapshot.textureCount}{' '}
                                tex
                              </span>
                            </div>
                          </div>

                          {/* Stage Toggles */}
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => previewController?.resetCamera()}
                              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-slate-200 flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reset View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                previewController?.setAutoRotate(!previewSnapshot.autoRotate)
                              }
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                                previewSnapshot.autoRotate
                                  ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                                  : 'bg-white/5 border-white/10 text-slate-400'
                              }`}
                            >
                              Auto-Rotate
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                previewController?.setShowSkeleton(!previewSnapshot.showSkeleton)
                              }
                              disabled={
                                previewSnapshot.boneNames.length === 0 &&
                                previewSnapshot.skinnedMeshCount === 0
                              }
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition disabled:opacity-40 ${
                                previewSnapshot.showSkeleton
                                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                                  : 'bg-white/5 border-white/10 text-slate-400'
                              }`}
                            >
                              Skeleton
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                previewController?.setWireframe(!previewSnapshot.wireframe)
                              }
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                                previewSnapshot.wireframe
                                  ? 'bg-purple-500/20 border-purple-400/40 text-purple-200'
                                  : 'bg-white/5 border-white/10 text-slate-400'
                              }`}
                            >
                              Wireframe
                            </button>
                          </div>

                          {/* Animation Library Controls */}
                          <div className="pt-2 border-t border-white/10 space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-white flex items-center gap-1.5">
                                <Film className="w-3.5 h-3.5 text-amber-400" />
                                <span>Animation Clips ({previewSnapshot.clips.length})</span>
                              </span>
                              {previewSnapshot.playback.activeClipName && (
                                <span className="font-mono tabular-nums text-[11px] text-amber-300">
                                  {previewSnapshot.playback.currentTime.toFixed(2)}s /{' '}
                                  {previewSnapshot.playback.duration.toFixed(2)}s
                                </span>
                              )}
                            </div>

                            {previewSnapshot.clips.length > 0 ? (
                              <>
                                {/* Playback Controls */}
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => previewController?.togglePauseClip()}
                                    disabled={!previewSnapshot.playback.activeClipName}
                                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[11px] font-semibold text-amber-100 flex items-center gap-1 disabled:opacity-40"
                                  >
                                    {previewSnapshot.playback.isPaused ? (
                                      <>
                                        <Play className="w-3 h-3" />
                                        <span>Resume</span>
                                      </>
                                    ) : (
                                      <>
                                        <Pause className="w-3 h-3" />
                                        <span>Pause</span>
                                      </>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => previewController?.stopClip()}
                                    disabled={!previewSnapshot.playback.activeClipName}
                                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-slate-200 flex items-center gap-1 disabled:opacity-40"
                                  >
                                    <Square className="w-3 h-3" />
                                    <span>Stop</span>
                                  </button>

                                  {/* Loop Mode */}
                                  {(['repeat', 'once', 'pingpong'] as AnimationLoopMode[]).map(
                                    (mode) => (
                                      <button
                                        key={mode}
                                        type="button"
                                        onClick={() => previewController?.setLoopMode(mode)}
                                        className={`px-2 py-1 rounded-lg text-[10px] font-semibold capitalize border ${
                                          previewSnapshot.playback.loopMode === mode
                                            ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                                            : 'bg-slate-950 border-white/10 text-slate-400'
                                        }`}
                                      >
                                        {mode}
                                      </button>
                                    )
                                  )}

                                  {/* Speed Presets */}
                                  {[0.5, 1, 1.5, 2].map((spd) => (
                                    <button
                                      key={spd}
                                      type="button"
                                      onClick={() => previewController?.setPlaybackSpeed(spd)}
                                      className={`px-2 py-1 rounded-lg text-[10px] font-mono tabular-nums font-semibold border ${
                                        Math.abs(previewSnapshot.playback.speed - spd) < 0.05
                                          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                                          : 'bg-slate-950 border-white/10 text-slate-400'
                                      }`}
                                    >
                                      {spd}x
                                    </button>
                                  ))}
                                </div>

                                {/* Clip List */}
                                <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                                  {previewSnapshot.clips.map((clip) => {
                                    const isActive =
                                      previewSnapshot.playback.activeClipName === clip.name;
                                    return (
                                      <button
                                        key={clip.name}
                                        type="button"
                                        onClick={() => previewController?.playClip(clip.name)}
                                        className={`w-full px-2.5 py-1.5 rounded-xl border text-left flex items-center justify-between gap-2 transition ${
                                          isActive
                                            ? 'bg-amber-500/15 border-amber-400/45 text-white'
                                            : 'bg-slate-950/70 border-white/10 text-slate-300 hover:bg-slate-800'
                                        }`}
                                      >
                                        <div className="min-w-0">
                                          <div className="text-[11px] font-semibold truncate">
                                            {clip.name}
                                          </div>
                                          <div className="text-[10px] text-slate-400 font-mono tabular-nums truncate">
                                            {clip.duration.toFixed(2)}s · {clip.trackCount} tracks
                                            {clip.sourceLabel ? ` · ${clip.sourceLabel}` : ''}
                                          </div>
                                        </div>
                                        <Play
                                          className={`w-3.5 h-3.5 shrink-0 ${
                                            isActive ? 'text-amber-400' : 'text-slate-400'
                                          }`}
                                        />
                                      </button>
                                    );
                                  })}
                                </div>
                              </>
                            ) : (
                              <p className="text-[11px] text-slate-400">
                                No embedded animation clips in this model. Load a separate animation
                                asset below to test compatibility.
                              </p>
                            )}

                            {/* Skeleton Compatibility Notes */}
                            {previewSnapshot.compatibilityNotes.length > 0 && (
                              <div className="space-y-1 pt-1">
                                {previewSnapshot.compatibilityNotes.map((note, idx) => (
                                  <div
                                    key={idx}
                                    className="text-[11px] text-slate-300 bg-slate-950/80 border border-white/10 rounded-lg px-2.5 py-1.5"
                                  >
                                    {note}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </section>
                  )}

                  {/* 2. Manifest Load Error or Validation Issues */}
                  {manifestLoadError && (
                    <div className="p-3 rounded-2xl bg-rose-950/70 border border-rose-400/35 text-xs text-rose-200 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{manifestLoadError}</span>
                    </div>
                  )}

                  {issues.length > 0 && (
                    <div className="p-3 rounded-2xl bg-amber-950/50 border border-amber-400/30 space-y-1">
                      <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Manifest Validation ({issues.length})</span>
                      </div>
                      <ul className="space-y-1 text-[11px] text-amber-100/90 max-h-24 overflow-y-auto">
                        {issues.map((issue, idx) => (
                          <li key={idx}>
                            {issue.assetId ? `[${issue.assetId}] ` : ''}
                            {issue.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 3. Category Filters */}
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'characters', label: 'Characters' },
                        { id: 'vehicles', label: 'Vehicles' },
                        { id: 'animations', label: 'Animations' },
                        { id: 'materials', label: 'Materials' },
                      ] as { id: CategoryFilter; label: string }[]
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryFilter(cat.id)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition ${
                          categoryFilter === cat.id
                            ? 'bg-sky-500/20 border-sky-400/45 text-sky-200'
                            : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* 4. Registered Asset Entries or Clean Empty State */}
                  {filteredEntries.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-slate-900/90 border border-white/10 text-center space-y-2">
                      <Box className="w-6 h-6 text-slate-400 mx-auto" />
                      <div className="text-xs font-bold text-white">
                        {entries.length === 0
                          ? 'No 3D Assets Registered Yet'
                          : 'No Assets in This Category'}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {entries.length === 0
                          ? 'Drop .glb or .gltf files into public/assets/ and add them to public/assets/asset-manifest.json, then click Refresh.'
                          : 'Switch category filters above or add matching assets to asset-manifest.json.'}
                      </p>
                      {entries.length === 0 && (
                        <button
                          type="button"
                          onClick={() => setDrawerTab('guide')}
                          className="mt-1 px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-xs font-semibold text-sky-200"
                        >
                          View Setup Guide
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredEntries.map((entry) => {
                        const pathCheck = pathStatusById[entry.id];
                        const isAnimationOnly = entry.category.startsWith('animation_');
                        const isActiveInPreview = previewSnapshot.activeAssetId === entry.id;
                        const fileMissing = pathCheck && !pathCheck.ok;

                        return (
                          <div
                            key={entry.id}
                            className={`p-3 rounded-2xl border transition space-y-2 ${
                              isActiveInPreview
                                ? 'bg-slate-900 border-sky-400/50'
                                : 'bg-slate-900/80 border-white/10'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <AssetThumbnail entry={entry} />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-white truncate">
                                  {entry.name}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate">
                                  {formatCategoryLabel(entry.category)} · {entry.format.toUpperCase()}
                                  {entry.compatibleSkeleton ? ` · ${entry.compatibleSkeleton}` : ''}
                                </div>
                                <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                                  {entry.path}
                                </div>
                              </div>
                            </div>

                            {fileMissing && (
                              <div className="text-[11px] text-rose-300 bg-rose-950/60 border border-rose-400/25 rounded-lg px-2.5 py-1.5">
                                {pathCheck.error}
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-mono text-slate-400">
                                {pathCheck
                                  ? pathCheck.ok
                                    ? 'File Ready'
                                    : 'Missing File'
                                  : 'Unchecked'}
                              </span>

                              {isAnimationOnly ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    previewController?.loadSeparateAnimationForPreview(entry)
                                  }
                                  disabled={!hasReadyModel || Boolean(fileMissing)}
                                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[11px] font-semibold text-amber-100 flex items-center gap-1.5 transition active:scale-95 disabled:opacity-40"
                                >
                                  <Film className="w-3.5 h-3.5" />
                                  <span>
                                    {hasReadyModel ? 'Attach Animation' : 'Load Model First'}
                                  </span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => previewController?.loadAssetForPreview(entry)}
                                  disabled={Boolean(fileMissing)}
                                  className="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-[11px] font-semibold text-sky-100 flex items-center gap-1.5 transition active:scale-95 disabled:opacity-40"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>{isActiveInPreview ? 'Reload Preview' : 'Load Preview'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
};
