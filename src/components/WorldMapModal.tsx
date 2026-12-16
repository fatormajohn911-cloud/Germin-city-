import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Car,
  Compass,
  Crosshair,
  ListFilter,
  MapPin,
  Minus,
  Navigation,
  Play,
  Plus,
  Search,
  Square,
  X,
} from 'lucide-react';
import {
  CityZoneId,
  drawGerminWorldMap,
  findNearestRoadProjection,
  formatDistanceMeters,
  getPlayerZoneLabel,
  GpsRoute,
  MAP_REGION_PRESETS,
  mapPxToWorld,
  MapRegionPreset,
  MapViewTransform,
  VehicleMarkerPose,
  WORLD_DESTINATIONS,
  WorldDestination,
  WorldPoint2D,
  worldToMapPx,
} from '../utils/worldMapNavigation';

interface WorldMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerPos: WorldPoint2D;
  playerHeadingRad: number;
  activeRoute: GpsRoute | null;
  carPose?: VehicleMarkerPose | null;
  busPose?: VehicleMarkerPose | null;
  isRidingCar?: boolean;
  isAutopilotActive?: boolean;
  onStartAutopilot?: () => void;
  onStopAutopilot?: () => void;
  onSelectDestination: (destination: WorldDestination) => void;
  onClearRoute: () => void;
}

const CITY_FILTER_OPTIONS: { id: 'all' | CityZoneId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'city1', label: 'Fonima' },
  { id: 'city2', label: 'Vision City' },
  { id: 'city3', label: 'Hidden Leaf' },
  { id: 'highway', label: 'Highway' },
  { id: 'bridge', label: 'Bridges' },
];

const ZONE_LABELS: Record<CityZoneId, string> = {
  city1: 'Fonima',
  city2: 'Vision City',
  city3: 'Hidden Leaf Village',
  highway: 'Shinobi Expressway',
  bridge: 'Inter-City Bridge',
};

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  isOpen,
  onClose,
  playerPos,
  playerHeadingRad,
  activeRoute,
  carPose = null,
  busPose = null,
  isRidingCar = false,
  isAutopilotActive = false,
  onStartAutopilot,
  onStopAutopilot,
  onSelectDestination,
  onClearRoute,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 600,
  });
  const [viewCenter, setViewCenter] = useState<WorldPoint2D>({ x: 62, z: -460 });
  const [scale, setScale] = useState<number>(0.6); // px per meter
  const [activeRegionId, setActiveRegionId] = useState<MapRegionPreset['id']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState<'all' | CityZoneId>('all');
  const [isMobileListOpen, setIsMobileListOpen] = useState(false);
  const [hoveredDestId, setHoveredDestId] = useState<string | null>(null);

  // Pointer tracking for smooth 1-finger pan, 2-finger pinch zoom, and marker tap
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    isDragging: boolean;
    movedPx: number;
    downX: number;
    downY: number;
    lastMidX: number;
    lastMidY: number;
    lastPinchDist: number | null;
  }>({
    isDragging: false,
    movedPx: 0,
    downX: 0,
    downY: 0,
    lastMidX: 0,
    lastMidY: 0,
    lastPinchDist: null,
  });

  const fitPreset = useCallback(
    (preset: MapRegionPreset, dims: { width: number; height: number }) => {
      const padding = 0.86;
      const minDim = Math.max(200, Math.min(dims.width, dims.height));
      let nextScale: number;
      if (preset.id === 'all') {
        const fitX = (dims.width * padding) / 380;
        const fitZ = (dims.height * padding) / 1110;
        nextScale = Math.max(0.32, Math.min(fitX, fitZ, 2.2));
      } else {
        nextScale = Math.max(0.55, Math.min((minDim * padding) / preset.spanMeters, 5.5));
      }
      setViewCenter({ x: preset.centerX, z: preset.centerZ });
      setScale(nextScale);
      setActiveRegionId(preset.id);
    },
    []
  );

  // Measure map viewport container whenever open or resized
  useEffect(() => {
    if (!isOpen) return;
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen]);

  // Fit entire world cleanly whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    const el = containerRef.current;
    const rect = el?.getBoundingClientRect();
    const dims =
      rect && rect.width > 0 && rect.height > 0
        ? { width: rect.width, height: rect.height }
        : canvasSize;
    const allPreset = MAP_REGION_PRESETS[0];
    fitPreset(allPreset, dims);
    setIsMobileListOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const currentView: MapViewTransform = useMemo(
    () => ({
      centerX: viewCenter.x,
      centerZ: viewCenter.z,
      scale,
      width: canvasSize.width,
      height: canvasSize.height,
    }),
    [viewCenter, scale, canvasSize]
  );

  // Render interactive map canvas
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(canvasSize.width * dpr);
    const targetH = Math.round(canvasSize.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    drawGerminWorldMap({
      ctx,
      view: currentView,
      playerPos,
      playerHeadingRad,
      activeRoute,
      selectedDestinationId: activeRoute?.destination.id ?? null,
      isMinimap: false,
      hoveredDestinationId: hoveredDestId,
      carPose,
      busPose,
    });
    ctx.restore();
  }, [
    isOpen,
    canvasSize,
    currentView,
    playerPos,
    playerHeadingRad,
    activeRoute,
    hoveredDestId,
    carPose,
    busPose,
  ]);

  const filteredDestinations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORLD_DESTINATIONS.filter((dest) => {
      if (cityFilter !== 'all' && dest.cityId !== cityFilter) return false;
      if (!q) return true;
      return (
        dest.name.toLowerCase().includes(q) ||
        dest.shortName.toLowerCase().includes(q) ||
        dest.subtitle.toLowerCase().includes(q)
      );
    }).map((dest) => ({
      dest,
      straightDist: Math.hypot(dest.x - playerPos.x, dest.z - playerPos.z),
    }));
  }, [searchQuery, cityFilter, playerPos]);

  const clampScale = (s: number) => Math.max(0.28, Math.min(6.8, s));

  const zoomAroundScreenPoint = useCallback(
    (factor: number, screenX: number, screenY: number) => {
      setScale((prevScale) => {
        const nextScale = clampScale(prevScale * factor);
        if (nextScale === prevScale) return prevScale;
        setViewCenter((prevCenter) => {
          const beforeView: MapViewTransform = {
            centerX: prevCenter.x,
            centerZ: prevCenter.z,
            scale: prevScale,
            width: canvasSize.width,
            height: canvasSize.height,
          };
          const worldAtCursor = mapPxToWorld(screenX, screenY, beforeView);
          return {
            x: worldAtCursor.x - (screenX - canvasSize.width * 0.5) / nextScale,
            z: worldAtCursor.z - (screenY - canvasSize.height * 0.5) / nextScale,
          };
        });
        return nextScale;
      });
    },
    [canvasSize]
  );

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    zoomAroundScreenPoint(factor, sx, sy);
  };

  const handleCanvasTap = (sx: number, sy: number) => {
    // 1. First hit-test named landmarks & buildings (generous 28px touch radius)
    let closestDest: WorldDestination | null = null;
    let closestPxDist = 28;
    for (const dest of WORLD_DESTINATIONS) {
      const p = worldToMapPx(dest.x, dest.z, currentView);
      const d = Math.hypot(p.x - sx, p.y - sy);
      if (d < closestPxDist) {
        closestPxDist = d;
        closestDest = dest;
      }
    }
    if (closestDest) {
      onSelectDestination(closestDest);
      return;
    }

    // 2. Otherwise check if tap landed near an actual road/city area to drop a custom GPS waypoint
    const tappedWorld = mapPxToWorld(sx, sy, currentView);
    const proj = findNearestRoadProjection(tappedWorld.x, tappedWorld.z, {
      vehicleOnly: Boolean(isRidingCar),
    });
    if (proj.distFromPoint <= 28) {
      const distA = Math.hypot(proj.projX - proj.nodeA.x, proj.projZ - proj.nodeA.z);
      const distB = Math.hypot(proj.projX - proj.nodeB.x, proj.projZ - proj.nodeB.z);
      const nearestNode = distA <= distB ? proj.nodeA : proj.nodeB;
      onSelectDestination({
        id: `custom_pin_${Math.round(proj.projX)}_${Math.round(proj.projZ)}`,
        name: `Waypoint · ${proj.edge.roadName}`,
        shortName: proj.edge.roadName,
        subtitle: getPlayerZoneLabel(proj.projX, proj.projZ),
        cityId: nearestNode.zone,
        category: 'landmark',
        x: Math.round(proj.projX * 10) / 10,
        z: Math.round(proj.projZ * 10) / 10,
        roadNodeId: nearestNode.id,
        vehicleAccessible: proj.edge.vehicleAllowed,
        accentColor: '#38BDF8',
      });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    pointersRef.current.set(e.pointerId, { x, y });

    const pts = Array.from(pointersRef.current.values());
    if (pts.length === 1) {
      gestureRef.current = {
        isDragging: true,
        movedPx: 0,
        downX: x,
        downY: y,
        lastMidX: x,
        lastMidY: y,
        lastPinchDist: null,
      };
    } else if (pts.length === 2) {
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      gestureRef.current.lastMidX = midX;
      gestureRef.current.lastMidY = midY;
      gestureRef.current.lastPinchDist = dist;
      gestureRef.current.movedPx = 999; // prevent tap on multi-touch
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (!pointersRef.current.has(e.pointerId)) {
      // Desktop hover highlight
      let hoverId: string | null = null;
      let best = 20;
      for (const dest of WORLD_DESTINATIONS) {
        const p = worldToMapPx(dest.x, dest.z, currentView);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < best) {
          best = d;
          hoverId = dest.id;
        }
      }
      if (hoverId !== hoveredDestId) setHoveredDestId(hoverId);
      return;
    }

    pointersRef.current.set(e.pointerId, { x, y });
    const pts = Array.from(pointersRef.current.values());

    if (pts.length === 1 && gestureRef.current.isDragging) {
      const dx = x - gestureRef.current.lastMidX;
      const dy = y - gestureRef.current.lastMidY;
      gestureRef.current.movedPx += Math.hypot(dx, dy);
      gestureRef.current.lastMidX = x;
      gestureRef.current.lastMidY = y;
      setViewCenter((prev) => ({
        x: Math.max(-260, Math.min(380, prev.x - dx / scale)),
        z: Math.max(-1120, Math.min(200, prev.z - dy / scale)),
      }));
    } else if (pts.length === 2) {
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const dx = midX - gestureRef.current.lastMidX;
      const dy = midY - gestureRef.current.lastMidY;

      setViewCenter((prev) => ({
        x: Math.max(-260, Math.min(380, prev.x - dx / scale)),
        z: Math.max(-1120, Math.min(200, prev.z - dy / scale)),
      }));

      if (gestureRef.current.lastPinchDist && dist > 10) {
        const factor = dist / gestureRef.current.lastPinchDist;
        zoomAroundScreenPoint(factor, midX, midY);
      }
      gestureRef.current.lastMidX = midX;
      gestureRef.current.lastMidY = midY;
      gestureRef.current.lastPinchDist = dist;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const wasTap =
      pointersRef.current.size === 1 &&
      gestureRef.current.isDragging &&
      gestureRef.current.movedPx < 8;

    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 0) {
      gestureRef.current.isDragging = false;
      gestureRef.current.lastPinchDist = null;
      if (wasTap) {
        handleCanvasTap(x, y);
      }
    } else if (pointersRef.current.size === 1) {
      const remaining = Array.from(pointersRef.current.values())[0];
      gestureRef.current.lastMidX = remaining.x;
      gestureRef.current.lastMidY = remaining.y;
      gestureRef.current.lastPinchDist = null;
    }
  };

  const centerOnPlayer = () => {
    setViewCenter({ x: playerPos.x, z: playerPos.z });
    setScale((prev) => Math.max(prev, 2.1));
    setActiveRegionId('all');
  };

  const focusDestinationOnMap = (dest: WorldDestination) => {
    onSelectDestination(dest);
    setViewCenter({ x: dest.x, z: dest.z });
    setScale((prev) => Math.max(prev, 1.8));
    setIsMobileListOpen(false);
  };

  if (!isOpen) return null;

  const playerZoneLabel = getPlayerZoneLabel(playerPos.x, playerPos.z);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col text-white select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Germin City World Map"
    >
      {/* Top Bar */}
      <header className="shrink-0 h-14 px-3 sm:px-5 border-b border-white/10 bg-slate-950/90 flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5 text-sky-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold tracking-tight truncate">
              Germin City World Map
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              Current location: <span className="text-amber-300 font-medium">{playerZoneLabel}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition active:scale-95 shrink-0"
          aria-label="Close World Map"
        >
          <X className="w-4 h-4" />
          <span className="hidden sm:inline">Close</span>
        </button>
      </header>

      {/* Main Split Workspace: Interactive Map Canvas + Desktop Destination Sidebar */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row relative">
        {/* Interactive Map Area */}
        <div className="flex-1 min-h-0 relative flex flex-col">
          {/* City Quick-Jump Strip */}
          <div className="shrink-0 px-3 py-2 border-b border-white/10 bg-slate-900/70 flex items-center gap-1.5 overflow-x-auto">
            {MAP_REGION_PRESETS.map((preset) => {
              const isSelected = activeRegionId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => fitPreset(preset, canvasSize)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    isSelected
                      ? 'bg-sky-500 text-slate-950 shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={centerOnPlayer}
              className="min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-400/35 flex items-center gap-1.5 ml-auto transition"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>My Position</span>
            </button>
          </div>

          {/* Canvas Container */}
          <div ref={containerRef} className="flex-1 min-h-0 relative overflow-hidden">
            <canvas
              ref={canvasRef}
              onWheel={handleWheel}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-full block touch-none cursor-grab active:cursor-grabbing"
            />

            {/* Map Legend & Scale Hint */}
            <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/10 text-[10px] text-slate-300 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                You
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400 inline-block" />
                Car
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block" />
                Bus
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-full bg-sky-400 inline-block" />
                GPS Route
              </span>
              <span className="hidden md:inline text-slate-400">
                Tap any landmark or road to navigate
              </span>
            </div>

            {/* Map Zoom Controls */}
            <div className="absolute top-3 right-3 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() =>
                  zoomAroundScreenPoint(1.35, canvasSize.width * 0.5, canvasSize.height * 0.5)
                }
                className="w-11 h-11 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-white flex items-center justify-center shadow-lg active:scale-95 transition"
                aria-label="Zoom In"
              >
                <Plus className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  zoomAroundScreenPoint(1 / 1.35, canvasSize.width * 0.5, canvasSize.height * 0.5)
                }
                className="w-11 h-11 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-white flex items-center justify-center shadow-lg active:scale-95 transition"
                aria-label="Zoom Out"
              >
                <Minus className="w-5 h-5" />
              </button>
            </div>

            {/* Active GPS Route Card + Mobile Destinations Trigger */}
            <div className="absolute bottom-3 left-3 right-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2 pointer-events-none">
              {activeRoute ? (
                <div className="pointer-events-auto flex-1 max-w-md p-3 rounded-2xl bg-slate-950/92 backdrop-blur-md border border-sky-400/40 shadow-2xl">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300 uppercase tracking-wide">
                        <Navigation className="w-3.5 h-3.5 shrink-0" />
                        <span>Active GPS Route · {ZONE_LABELS[activeRoute.destination.cityId]}</span>
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-white truncate mt-0.5">
                        {activeRoute.destination.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={onClearRoute}
                      className="min-h-[36px] px-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 text-xs font-semibold shrink-0 transition"
                    >
                      Clear
                    </button>
                  </div>

                  {/* Guidance Instruction */}
                  <p className="text-xs text-slate-200 mt-1.5">
                    {activeRoute.currentInstruction}
                  </p>

                  {/* Remaining Distance & Progress Bar */}
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span className="text-slate-300">
                      Remaining:{' '}
                      <strong className="text-sky-300 tabular-nums">
                        {formatDistanceMeters(activeRoute.remainingDistanceMeters)}
                      </strong>
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {activeRoute.progressPercent}% complete
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-sky-400 rounded-full transition-all duration-300"
                      style={{ width: `${activeRoute.progressPercent}%` }}
                    />
                  </div>

                  {/* Car Autopilot Action Row when driving the Cyber Car */}
                  {isRidingCar && (
                    <div className="mt-3 pt-2.5 border-t border-white/10">
                      {activeRoute.vehicleUnavailableReason ? (
                        <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 text-xs">
                          {activeRoute.vehicleUnavailableReason}
                        </div>
                      ) : isAutopilotActive ? (
                        <button
                          type="button"
                          onClick={() => onStopAutopilot?.()}
                          className="w-full min-h-[44px] px-4 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
                        >
                          <Square className="w-4 h-4 fill-current" />
                          <span>STOP AUTOPILOT</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onStartAutopilot?.();
                            onClose();
                          }}
                          className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
                        >
                          <Car className="w-4 h-4" />
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>START AUTOPILOT</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="pointer-events-auto px-3.5 py-2.5 rounded-2xl bg-slate-950/88 backdrop-blur-md border border-white/15 text-xs text-slate-300 shadow-lg max-w-sm">
                  Tap any landmark, road, or open <strong className="text-white">Destinations</strong> to calculate a road GPS route.
                </div>
              )}

              {/* Mobile Destinations Sheet Trigger */}
              <button
                type="button"
                onClick={() => setIsMobileListOpen(true)}
                className="lg:hidden pointer-events-auto min-h-[44px] px-4 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs sm:text-sm shadow-xl flex items-center justify-center gap-2 shrink-0 active:scale-95 transition"
              >
                <ListFilter className="w-4 h-4" />
                <span>Destinations ({WORLD_DESTINATIONS.length})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Side Panel / Mobile Bottom Sheet for Destinations */}
        <aside
          className={`${
            isMobileListOpen
              ? 'fixed inset-x-0 bottom-0 top-20 z-50 flex flex-col rounded-t-3xl bg-slate-900 border-t border-white/15 shadow-2xl'
              : 'hidden'
          } lg:static lg:flex lg:w-80 xl:w-96 lg:flex-col lg:border-l lg:border-white/10 lg:bg-slate-900/75`}
        >
          <div className="shrink-0 p-3 border-b border-white/10 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-sky-400" />
                <h3 className="text-sm font-bold">Destinations & Landmarks</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileListOpen(false)}
                className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl bg-white/10 flex items-center justify-center"
                aria-label="Close Destinations List"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Box */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cities, landmarks..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950/80 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            {/* City Filter Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {CITY_FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCityFilter(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition ${
                    cityFilter === opt.id
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Destinations List */}
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/5">
            {filteredDestinations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No matching destinations found.
              </div>
            ) : (
              filteredDestinations.map(({ dest, straightDist }) => {
                const isSelected = activeRoute?.destination.id === dest.id;
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => focusDestinationOnMap(dest)}
                    className={`w-full px-3.5 py-3 flex items-center gap-3 text-left transition ${
                      isSelected
                        ? 'bg-sky-500/15 hover:bg-sky-500/20'
                        : 'hover:bg-white/5 active:bg-white/10'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-white/70"
                      style={{ backgroundColor: dest.accentColor }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-white truncate">
                          {dest.name}
                        </span>
                        {!dest.vehicleAccessible && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-[9px] font-semibold text-amber-300 shrink-0">
                            Walk only
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {ZONE_LABELS[dest.cityId]} · {dest.subtitle}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-sky-300 tabular-nums shrink-0">
                      {formatDistanceMeters(straightDist)}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
