import React, { useEffect, useRef } from 'react';
import { ArrowUp, CornerUpLeft, CornerUpRight, MapPin, RotateCcw, X } from 'lucide-react';
import {
  drawGerminWorldMap,
  formatDistanceMeters,
  GpsRoute,
  VehicleMarkerPose,
  WorldPoint2D,
} from '../utils/worldMapNavigation';

interface MinimapButtonProps {
  playerPos: WorldPoint2D;
  playerHeadingRad: number;
  activeRoute: GpsRoute | null;
  arrivalToastName: string | null;
  carPose?: VehicleMarkerPose | null;
  busPose?: VehicleMarkerPose | null;
  onOpenWorldMap: () => void;
  onClearRoute: () => void;
}

export const MinimapButton: React.FC<MinimapButtonProps> = ({
  playerPos,
  playerHeadingRad,
  activeRoute,
  arrivalToastName,
  carPose = null,
  busPose = null,
  onOpenWorldMap,
  onClearRoute,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 56;
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    drawGerminWorldMap({
      ctx,
      view: {
        centerX: playerPos.x,
        centerZ: playerPos.z,
        scale: 0.72,
        width: size,
        height: size,
      },
      playerPos,
      playerHeadingRad,
      activeRoute,
      selectedDestinationId: activeRoute?.destination.id ?? null,
      isMinimap: true,
      carPose,
      busPose,
    });
    ctx.restore();
  }, [playerPos, playerHeadingRad, activeRoute, carPose, busPose]);

  const renderTurnIcon = () => {
    if (!activeRoute) return <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
    switch (activeRoute.nextTurnDirection) {
      case 'left':
        return <CornerUpLeft className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
      case 'right':
        return <CornerUpRight className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
      case 'u_turn':
        return <RotateCcw className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      default:
        return <ArrowUp className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
    }
  };

  return (
    <div className="fixed top-3 left-3 z-20 flex flex-col items-start gap-2 pointer-events-none">
      {/* Compact Circular Map / Live Minimap Button (56x56px touch target) */}
      <button
        type="button"
        onClick={onOpenWorldMap}
        className="relative w-14 h-14 rounded-full overflow-hidden bg-slate-950/90 border-2 border-white/25 hover:border-sky-400/70 shadow-xl pointer-events-auto transition active:scale-95 focus:outline-none focus:ring-2 focus:ring-sky-400"
        aria-label="Open World Map & GPS Navigation"
        title="World Map & GPS"
      >
        <canvas ref={canvasRef} className="w-full h-full block rounded-full" />
        {/* North compass rim indicator */}
        <span className="absolute top-0.5 left-1/2 -translate-x-1/2 px-1 rounded bg-slate-950/85 text-[8px] font-bold tracking-wider text-amber-300 leading-tight">
          N
        </span>
      </button>

      {/* Active GPS Route Guidance HUD (only visible while navigating) */}
      {activeRoute && (
        <div className="pointer-events-auto flex items-center gap-2 max-w-[232px] sm:max-w-[280px] pl-2.5 pr-1.5 py-1.5 rounded-xl bg-slate-950/90 backdrop-blur-md border border-sky-400/35 shadow-xl text-white">
          {renderTurnIcon()}
          <button
            type="button"
            onClick={onOpenWorldMap}
            className="min-w-0 flex-1 text-left"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold leading-tight">
              <span className="text-sky-300 tabular-nums shrink-0">
                {formatDistanceMeters(activeRoute.remainingDistanceMeters)}
              </span>
              <span className="text-slate-400">·</span>
              <span className="truncate text-slate-100">
                {activeRoute.destination.shortName}
              </span>
            </div>
            <div className="text-[10px] text-slate-300 truncate leading-tight mt-0.5">
              {activeRoute.isOffRoute
                ? 'Recalculating route...'
                : activeRoute.currentInstruction}
            </div>
          </button>
          <button
            type="button"
            onClick={onClearRoute}
            className="w-7 h-7 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center shrink-0 transition"
            aria-label="Cancel GPS Route"
            title="Clear Route"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Brief Arrival Notification Banner */}
      {!activeRoute && arrivalToastName && (
        <div className="pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-950/95 backdrop-blur-md border border-emerald-400/45 shadow-xl text-emerald-100 text-xs font-semibold">
          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Arrived at {arrivalToastName}</span>
        </div>
      )}
    </div>
  );
};
