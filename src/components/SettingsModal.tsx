import React, { useState } from 'react';
import {
  ArrowLeft,
  Box,
  Bus,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Cloud,
  CloudRain,
  Compass,
  Eye,
  FastForward,
  Flame,
  Layers,
  MapPin,
  Moon,
  Navigation,
  Pause,
  Play,
  Power,
  RotateCcw,
  Settings,
  Sliders,
  Sparkles,
  Square,
  Sun,
  Sunrise,
  Sunset,
  Users,
  X,
} from 'lucide-react';
import {
  BusControls,
  BusDriveMode,
  BusUiStatus,
  CameraViewMode,
  GraphicsQuality,
  TimePhase,
  WeatherIntensity,
  WeatherType,
} from '../types/game';
import { BUS_STOP_STATIONS } from './CityViewport3D';
import { formatGameClock, getTimePhaseLabel, getWeatherLabel } from '../data/cityData';

export type SettingsTab = 'main' | 'weather' | 'graphics' | 'time' | 'bus' | 'camera';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Weather
  weather: WeatherType;
  onSelectWeather: (weather: WeatherType) => void;
  weatherIntensity: WeatherIntensity;
  onSelectWeatherIntensity: (intensity: WeatherIntensity) => void;
  // Graphics
  graphicsQuality: GraphicsQuality;
  onSelectGraphicsQuality: (quality: GraphicsQuality) => void;
  // Time
  gameHour: number;
  onSelectHour: (hour: number) => void;
  timePhase: TimePhase;
  timeSpeed: 0 | 1 | 3;
  onSelectTimeSpeed: (speed: 0 | 1 | 3) => void;
  dayNumber: number;
  onStartNewDay: () => void;
  // Bus
  busStatus: BusUiStatus;
  busControls: BusControls | null;
  // Camera
  cameraMode: CameraViewMode;
  onSelectCameraMode: (mode: CameraViewMode) => void;
  // Developer Asset Library
  onOpenAssetLibrary?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  weather,
  onSelectWeather,
  weatherIntensity,
  onSelectWeatherIntensity,
  graphicsQuality,
  onSelectGraphicsQuality,
  gameHour,
  onSelectHour,
  timePhase,
  timeSpeed,
  onSelectTimeSpeed,
  dayNumber,
  onStartNewDay,
  busStatus,
  busControls,
  cameraMode,
  onSelectCameraMode,
  onOpenAssetLibrary,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('main');
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => {
      setFeedbackToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const handleClose = () => {
    setActiveTab('main');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 pointer-events-auto flex items-center justify-center p-3 sm:p-4">
      {/* Dimmed backdrop */}
      <div
        onClick={handleClose}
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm transition-opacity duration-200"
      />

      {/* Settings Card */}
      <div className="relative z-10 w-full max-w-md max-h-[90vh] rounded-3xl bg-slate-950/95 backdrop-blur-2xl border border-white/15 shadow-2xl text-slate-100 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0 bg-white/[0.02]">
          {activeTab === 'main' ? (
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
                <Settings className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-white tracking-tight">Settings</h2>
                <p className="text-[11px] text-slate-400">Environment & World Controls</p>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('main')}
              className="flex items-center gap-1.5 px-2.5 py-1 -ml-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition active:scale-95"
            >
              <ArrowLeft className="w-4 h-4 text-amber-400" />
              <span>Back to Settings</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Settings"
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feedback Toast */}
        {feedbackToast && (
          <div className="px-4 py-2 bg-amber-400/20 border-b border-amber-400/30 text-amber-200 text-xs font-medium flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">{feedbackToast}</span>
          </div>
        )}

        {/* Scrollable Submenu Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {/* ========================================================= */}
          {/* TAB 0: MAIN DIRECTORY                                     */}
          {/* ========================================================= */}
          {activeTab === 'main' && (
            <div className="space-y-2.5">
              {/* 1. Weather Section Card */}
              <button
                type="button"
                onClick={() => setActiveTab('weather')}
                className="w-full p-3.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-white/10 hover:border-amber-400/40 text-left flex items-center justify-between gap-3 transition group active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                      weather === 'sunny'
                        ? 'bg-amber-400/15 border-amber-400/40 text-amber-400'
                        : weather === 'rainy'
                        ? 'bg-sky-400/15 border-sky-400/40 text-sky-400'
                        : 'bg-slate-400/15 border-slate-400/40 text-slate-300'
                    }`}
                  >
                    {weather === 'sunny' ? (
                      <Sun className="w-5 h-5" />
                    ) : weather === 'rainy' ? (
                      <CloudRain className="w-5 h-5" />
                    ) : (
                      <Cloud className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span>Weather</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-amber-300 uppercase tracking-wide">
                        {getWeatherLabel(weather)} · {weatherIntensity}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      Clear sky, cloud cover & rain intensity
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-400 group-hover:translate-x-0.5 transition shrink-0" />
              </button>

              {/* 2. Graphics Section Card */}
              <button
                type="button"
                onClick={() => setActiveTab('graphics')}
                className="w-full p-3.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-white/10 hover:border-amber-400/40 text-left flex items-center justify-between gap-3 transition group active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-purple-400/15 border border-purple-400/30 flex items-center justify-center text-purple-400 shrink-0">
                    <Sliders className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span>Graphics Quality</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-400/20 text-purple-300 uppercase tracking-wide">
                        {graphicsQuality}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      Resolution, shadow maps & particle fidelity
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-400 group-hover:translate-x-0.5 transition shrink-0" />
              </button>

              {/* 3. Time Section Card */}
              <button
                type="button"
                onClick={() => setActiveTab('time')}
                className="w-full p-3.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-white/10 hover:border-amber-400/40 text-left flex items-center justify-between gap-3 transition group active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-rose-400/15 border border-rose-400/30 flex items-center justify-center text-rose-400 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span>Time & Day Cycle</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-white/10 text-rose-300">
                        {formatGameClock(gameHour)} · {timeSpeed}x
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      Day {dayNumber} · {getTimePhaseLabel(timePhase)} · Clock speed
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-400 group-hover:translate-x-0.5 transition shrink-0" />
              </button>

              {/* 4. Bus Settings Section Card */}
              <button
                type="button"
                onClick={() => setActiveTab('bus')}
                className="w-full p-3.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-white/10 hover:border-amber-400/40 text-left flex items-center justify-between gap-3 transition group active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-400/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0">
                    <Bus className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span>Bus Transit Settings</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide ${
                          busStatus.isEngineOn && !busStatus.isParked
                            ? 'bg-emerald-400/20 text-emerald-300'
                            : 'bg-amber-400/20 text-amber-300'
                        }`}
                      >
                        {busStatus.isParked ? 'Parked' : `${busStatus.speedKmh} km/h`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {busStatus.driveMode === 'auto_route' ? 'Auto Loop' : 'Manual Transit'} · 3D
                      Stations & Operating Controls
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-400 group-hover:translate-x-0.5 transition shrink-0" />
              </button>

              {/* 5. Camera Settings Section Card */}
              <button
                type="button"
                onClick={() => setActiveTab('camera')}
                className="w-full p-3.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-white/10 hover:border-amber-400/40 text-left flex items-center justify-between gap-3 transition group active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-sky-400/15 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span>Camera System</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-400/20 text-sky-300 uppercase tracking-wide">
                        {cameraMode.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      Walking, Vehicle, Movie Tour, Drone & Satellite
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-400 group-hover:translate-x-0.5 transition shrink-0" />
              </button>

              {/* 6. Developer 3D Asset Library Card */}
              {onOpenAssetLibrary && (
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onOpenAssetLibrary();
                  }}
                  className="w-full p-3.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-white/10 hover:border-sky-400/40 text-left flex items-center justify-between gap-3 transition group active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
                      <Box className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <span>3D Asset Library</span>
                        <span className="text-[10px] font-mono text-sky-300 uppercase">
                          Dev Tool
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        Inspect GLB / GLTF models & test animation clips
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-400 group-hover:translate-x-0.5 transition shrink-0" />
                </button>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 1: WEATHER SUBMENU                                    */}
          {/* ========================================================= */}
          {activeTab === 'weather' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-200 uppercase tracking-wider block mb-2">
                  Weather Condition
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWeather('sunny');
                      showToast('Weather set to Sunny ☀️');
                    }}
                    className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition active:scale-95 ${
                      weather === 'sunny'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-lg shadow-amber-500/10'
                        : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Sun className="w-5 h-5 text-amber-400" />
                    <span className="text-xs font-bold">Sunny</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectWeather('cloudy');
                      showToast('Weather set to Cloudy ☁️');
                    }}
                    className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition active:scale-95 ${
                      weather === 'cloudy'
                        ? 'bg-slate-400/25 border-slate-300 text-white shadow-lg shadow-slate-500/10'
                        : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Cloud className="w-5 h-5 text-slate-300" />
                    <span className="text-xs font-bold">Cloudy</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectWeather('rainy');
                      showToast('Weather set to Rainy 🌧️');
                    }}
                    className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition active:scale-95 ${
                      weather === 'rainy'
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200 shadow-lg shadow-sky-500/10'
                        : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <CloudRain className="w-5 h-5 text-sky-400" />
                    <span className="text-xs font-bold">Rainy</span>
                  </button>
                </div>
              </div>

              {/* Weather Intensity */}
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <label className="text-xs font-bold text-slate-200">Weather Intensity</label>
                  </div>
                  <span className="text-[11px] font-mono font-semibold uppercase text-amber-300">
                    {weatherIntensity}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(['light', 'moderate', 'heavy'] as WeatherIntensity[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        onSelectWeatherIntensity(lvl);
                        showToast(`Weather intensity set to ${lvl}`);
                      }}
                      className={`py-2 rounded-xl border text-xs font-semibold capitalize transition active:scale-95 ${
                        weatherIntensity === lvl
                          ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold shadow-md shadow-amber-400/20'
                          : 'bg-slate-950/70 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
                  {weather === 'rainy'
                    ? weatherIntensity === 'heavy'
                      ? 'Torrential downpour with heavy rain streaks & wet road specular sheen.'
                      : weatherIntensity === 'light'
                      ? 'Soft gentle drizzle and light mist.'
                      : 'Standard steady rain shower across all three cities.'
                    : weather === 'cloudy'
                    ? weatherIntensity === 'heavy'
                      ? 'Dense overcast clouds and cool woodland fog.'
                      : 'Soft overcast breeze through the valley.'
                    : weatherIntensity === 'heavy'
                    ? 'Bright summer sunlight with vibrant ground reflections.'
                    : 'Pleasant golden daylight.'}
                </p>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: GRAPHICS SUBMENU                                   */}
          {/* ========================================================= */}
          {activeTab === 'graphics' && (
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-200 uppercase tracking-wider block">
                Rendering Quality
              </label>

              <div className="space-y-2.5">
                {/* Low Quality */}
                <button
                  type="button"
                  onClick={() => {
                    onSelectGraphicsQuality('low');
                    showToast('Graphics set to LOW (Battery Saver)');
                  }}
                  className={`w-full p-3.5 rounded-2xl border text-left flex items-start justify-between gap-3 transition active:scale-[0.99] ${
                    graphicsQuality === 'low'
                      ? 'bg-amber-400/15 border-amber-400 shadow-md shadow-amber-400/10'
                      : 'bg-slate-900 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white uppercase">Low Quality</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-400/20 text-emerald-300">
                        Battery Saver
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      1.0x display resolution, 512 shadow resolution, optimized particle counts. Best
                      for older devices & maximum battery life.
                    </p>
                  </div>
                  {graphicsQuality === 'low' && (
                    <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                </button>

                {/* Medium Quality */}
                <button
                  type="button"
                  onClick={() => {
                    onSelectGraphicsQuality('medium');
                    showToast('Graphics set to MEDIUM (Balanced)');
                  }}
                  className={`w-full p-3.5 rounded-2xl border text-left flex items-start justify-between gap-3 transition active:scale-[0.99] ${
                    graphicsQuality === 'medium'
                      ? 'bg-amber-400/15 border-amber-400 shadow-md shadow-amber-400/10'
                      : 'bg-slate-900 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white uppercase">Medium Quality</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-400/20 text-sky-300">
                        Balanced
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      1.25x display resolution, 1024 shadow resolution, balanced particle effects and
                      framerate. Ideal for modern phones & tablets.
                    </p>
                  </div>
                  {graphicsQuality === 'medium' && (
                    <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                </button>

                {/* High Quality */}
                <button
                  type="button"
                  onClick={() => {
                    onSelectGraphicsQuality('high');
                    showToast('Graphics set to HIGH (Max Fidelity)');
                  }}
                  className={`w-full p-3.5 rounded-2xl border text-left flex items-start justify-between gap-3 transition active:scale-[0.99] ${
                    graphicsQuality === 'high'
                      ? 'bg-amber-400/15 border-amber-400 shadow-md shadow-amber-400/10'
                      : 'bg-slate-900 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white uppercase">High Quality</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-400/20 text-purple-300">
                        Maximum 3D Fidelity
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Full native DPR (up to 2.0x), 2048 soft shadow maps, ambient particle mist,
                      and full procedural lighting.
                    </p>
                  </div>
                  {graphicsQuality === 'high' && (
                    <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: TIME SUBMENU                                       */}
          {/* ========================================================= */}
          {activeTab === 'time' && (
            <div className="space-y-4">
              {/* Current Clock Card */}
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-white/10 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Current Time</span>
                  <div className="font-mono text-xl font-bold text-white mt-0.5">
                    {formatGameClock(gameHour)}
                  </div>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-400/20 text-amber-300">
                    Day {dayNumber} · {getTimePhaseLabel(timePhase)}
                  </span>
                </div>
              </div>

              {/* Day / Night Quick Control */}
              <div>
                <label className="text-xs font-bold text-slate-200 uppercase tracking-wider block mb-2">
                  Day / Night Control
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectHour(10.0);
                      showToast('Switched to Day (10:00 AM) ☀️');
                    }}
                    className="p-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left flex items-center gap-2.5 transition active:scale-95"
                  >
                    <Sun className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-white">Day Mode</div>
                      <div className="text-[10px] text-slate-400">10:00 AM</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectHour(22.0);
                      showToast('Switched to Night (10:00 PM) 🌙');
                    }}
                    className="p-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left flex items-center gap-2.5 transition active:scale-95"
                  >
                    <Moon className="w-5 h-5 text-indigo-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-white">Night Mode</div>
                      <div className="text-[10px] text-slate-400">10:00 PM</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Time of Day Presets */}
              <div>
                <label className="text-xs font-bold text-slate-200 uppercase tracking-wider block mb-2">
                  Time Presets
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { label: 'Dawn', hour: 6.5, icon: Sunrise },
                    { label: 'Morning', hour: 9.5, icon: Sun },
                    { label: 'Noon', hour: 13.5, icon: Sun },
                    { label: 'Sunset', hour: 18.5, icon: Sunset },
                    { label: 'Night', hour: 22.0, icon: Moon },
                  ].map((preset) => {
                    const Icon = preset.icon;
                    const isActive = Math.abs(gameHour - preset.hour) < 1.5;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          onSelectHour(preset.hour);
                          showToast(`Time shifted to ${preset.label} (${formatGameClock(preset.hour)})`);
                        }}
                        className={`p-2 rounded-xl border text-center flex flex-col items-center gap-1 transition active:scale-95 ${
                          isActive
                            ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
                            : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span className="text-[10px]">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Hour Slider */}
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">Hour Slider</span>
                  <span className="font-mono font-bold text-amber-300">
                    {formatGameClock(gameHour)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="23.9"
                  step="0.25"
                  value={gameHour}
                  onChange={(e) => onSelectHour(parseFloat(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              {/* Clock Speed & Start New Day */}
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">Clock Speed</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSelectTimeSpeed(0)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                        timeSpeed === 0
                          ? 'bg-emerald-400 text-slate-950 font-bold'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      <Pause className="w-3 h-3" />
                      <span>Pause</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectTimeSpeed(1)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                        timeSpeed === 1
                          ? 'bg-amber-400 text-slate-950 font-bold'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      <span>1x</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectTimeSpeed(3)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                        timeSpeed === 3
                          ? 'bg-purple-400 text-slate-950 font-bold'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      <FastForward className="w-3 h-3" />
                      <span>3x</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white block">Day Progression</span>
                    <span className="text-[10px] text-slate-400">Current: Day {dayNumber}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onStartNewDay();
                      onSelectHour(7.0);
                      showToast(`🌅 Advanced to Day ${dayNumber + 1}!`);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition active:scale-95"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Start New Day</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: BUS SETTINGS SUBMENU                               */}
          {/* ========================================================= */}
          {activeTab === 'bus' && (
            <div className="space-y-4">
              {/* Live Bus Telemetry Card */}
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bus className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white">Horizon Luxury Coach</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      busStatus.isParked
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'bg-emerald-400/20 text-emerald-300'
                    }`}
                  >
                    {busStatus.isParked ? 'Parked' : `${busStatus.speedKmh} km/h`}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 flex items-center justify-between">
                  <span>Status: {busStatus.stopName}</span>
                  <span className="text-slate-400">
                    {busStatus.passengerIds?.length || 0}/5 Passengers
                  </span>
                </div>
              </div>

              {/* 1. Bus Operating Options */}
              <div>
                <label className="text-xs font-bold text-slate-200 uppercase tracking-wider block mb-2">
                  Operating Controls
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {busStatus.isEngineOn && !busStatus.isParked ? (
                    <button
                      type="button"
                      onClick={() => {
                        busControls?.stopAndPark();
                        showToast('Bus stopped & parked (Engine OFF) ⏹️');
                      }}
                      className="p-3 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-left transition active:scale-95"
                    >
                      <Square className="w-4 h-4 text-amber-400 mb-1" />
                      <div className="text-xs font-bold text-white">Stop & Park Bus</div>
                      <div className="text-[10px] text-slate-300">Turn Engine OFF</div>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        busControls?.startEngine();
                        showToast('Bus Engine started · En Route! ▶️');
                      }}
                      className="p-3 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-left transition active:scale-95"
                    >
                      <Play className="w-4 h-4 text-emerald-400 mb-1" />
                      <div className="text-xs font-bold text-white">Start Engine</div>
                      <div className="text-[10px] text-slate-300">Depart & Drive</div>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      busControls?.parkAtDepot();
                      showToast('Bus parked at West Grand Ave Depot 🅿️');
                    }}
                    className="p-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left transition active:scale-95"
                  >
                    <Square className="w-4 h-4 text-sky-400 mb-1" />
                    <div className="text-xs font-bold text-white">Park at Depot</div>
                    <div className="text-[10px] text-slate-400">West Grand Ave Bay</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      busControls?.stopNow();
                      showToast('Bus halted on demand (Doors open 8s) 🚪');
                    }}
                    className="p-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left transition active:scale-95"
                  >
                    <Pause className="w-4 h-4 text-amber-400 mb-1" />
                    <div className="text-xs font-bold text-white">Halt Bus Now</div>
                    <div className="text-[10px] text-slate-400">Open Doors & Ramp</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      busControls?.boardNearby();
                      showToast('Boarding nearby NPCs (<6.8m) 👥');
                    }}
                    className="p-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left transition active:scale-95"
                  >
                    <Users className="w-4 h-4 text-purple-400 mb-1" />
                    <div className="text-xs font-bold text-white">Board Nearby NPCs</div>
                    <div className="text-[10px] text-slate-400">Max 5 Passengers</div>
                  </button>
                </div>
              </div>

              {/* 2. Route & Drive Mode Options */}
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Drive Mode</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        busControls?.setDriveMode('auto_route');
                        showToast('Bus set to Autonomous Loop');
                      }}
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition ${
                        busStatus.driveMode === 'auto_route'
                          ? 'bg-amber-400 text-slate-950 font-bold'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Autonomous Loop
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        busControls?.setDriveMode('manual');
                        showToast('Bus set to Manual / Hold at Station');
                      }}
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition ${
                        busStatus.driveMode === 'manual'
                          ? 'bg-amber-400 text-slate-950 font-bold'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Hold at Stop
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  {busStatus.driveMode === 'auto_route'
                    ? 'Bus loops continuously across Fonima, Golden Horizon Bridge, Vision City, Banana Island, Great Naruto Bridge, Hidden Leaf Village, and Shinobi North Expressway.'
                    : 'Bus pauses at its current location until manually dispatched to a station below.'}
                </p>
              </div>

              {/* 3. Bus Stop Configuration & 3D Markers */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                    Bus Stop Configuration
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !busStatus.showStopMarkers;
                      busControls?.setShowStopMarkers(next);
                      showToast(next ? '3D Bus Stop Markers ON 📍' : '3D Bus Stop Markers OFF');
                    }}
                    className={`px-2.5 py-1 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition active:scale-95 ${
                      busStatus.showStopMarkers
                        ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold shadow'
                        : 'bg-slate-900 border-white/15 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>3D Markers: {busStatus.showStopMarkers ? 'ON' : 'OFF'}</span>
                  </button>
                </div>

                <div className="text-[11px] text-slate-400 mb-1">
                  Dispatch bus directly to any station:
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {BUS_STOP_STATIONS.map((stop) => {
                    const isCurrent =
                      busStatus.activeStopId === stop.id || busStatus.nextStopId === stop.id;
                    return (
                      <button
                        key={stop.id}
                        type="button"
                        onClick={() => {
                          busControls?.dispatchToStop(stop.id);
                          showToast(`Dispatching bus to ${stop.shortName} 🚌`);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition active:scale-95 ${
                          isCurrent
                            ? 'bg-emerald-500/20 border-emerald-400/50 shadow-sm'
                            : 'bg-slate-900 border-white/10 hover:bg-slate-800 hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-mono text-[10px] font-bold text-amber-400">
                            Stop {stop.code}
                          </span>
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: stop.accentColor }} />
                        </div>
                        <div className="text-xs font-bold text-white truncate">{stop.shortName}</div>
                        <div className="text-[10px] text-slate-400 truncate">{stop.zone}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 5: CAMERA SETTINGS SUBMENU                            */}
          {/* ========================================================= */}
          {activeTab === 'camera' && (
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-200 uppercase tracking-wider block">
                Camera Perspective & Modes
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { id: 'chase', label: 'Walking Camera', desc: 'Standard 3D third-person follow view', icon: Compass },
                  { id: 'vehicle', label: 'Vehicle Camera', desc: 'GTA-style smooth car & bus driving view', icon: Navigation },
                  { id: 'movie', label: 'Movie Camera', desc: 'Automatic cinematic tour of the world', icon: Play },
                  { id: 'drone', label: 'Drone Camera', desc: 'Independent flying drone exploration', icon: Sparkles },
                  { id: 'satellite', label: 'Satellite Camera', desc: 'High-altitude tactical overhead view', icon: Layers },
                  { id: 'first_person', label: 'First-Person Camera', desc: 'Ninja POV eye-level perspective', icon: Eye },
                  { id: 'panoramic', label: 'Panoramic Camera', desc: 'Wide scenic landscape view', icon: Compass },
                  { id: 'sky', label: 'Sky Camera', desc: 'High vantage sky overview', icon: Cloud },
                  { id: 'action', label: 'Action Camera', desc: 'Dynamic close-up tracking view', icon: Flame },
                ].map((mode) => {
                  const Icon = mode.icon;
                  const isActive = cameraMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        onSelectCameraMode(mode.id as CameraViewMode);
                        showToast(`Camera switched to ${mode.label} 🎥`);
                      }}
                      className={`p-3 rounded-2xl border text-left flex items-start gap-3 transition active:scale-[0.99] ${
                        isActive
                          ? 'bg-amber-400/20 border-amber-400 text-white shadow-md shadow-amber-400/10'
                          : 'bg-slate-900 border-white/15 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                        isActive ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-white/10 border-white/10 text-slate-300'
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white flex items-center justify-between">
                          <span>{mode.label}</span>
                          {isActive && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">{mode.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Done Button */}
        <div className="p-4 border-t border-white/10 shrink-0 bg-white/[0.02]">
          <button
            type="button"
            onClick={handleClose}
            className="w-full py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition active:scale-98 shadow-md shadow-amber-400/20"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
