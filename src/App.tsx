import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AICharacter,
  BuildingId,
  BusControls,
  BusUiStatus,
  CameraViewMode,
  CreatedWorldObject,
  EmoteType,
  ExplorerProfile,
  GraphicsQuality,
  TwoPlaceSpotId,
  WeatherIntensity,
  WeatherType,
} from './types/game';
import {
  CITY_BUILDINGS,
  decideAutonomousActivity,
  DEFAULT_EXPLORER_PROFILE,
  findNearestSeatForPosition,
  formatGameClock,
  getNextPeriodicWeather,
  getTimePhase,
  INITIAL_CHARACTERS,
  INITIAL_CREATED_OBJECTS,
  pickAutonomousEmote,
  TWO_PLACE_SPOTS,
} from './data/cityData';
import { CityViewport3D } from './components/CityViewport3D';
import { VirtualJoystick } from './components/VirtualJoystick';
import { SettingsModal } from './components/SettingsModal';
import { AssetLibraryModal } from './components/AssetLibraryModal';
import { MinimapButton } from './components/MinimapButton';
import { WorldMapModal } from './components/WorldMapModal';
import { AssetPreviewController, AssetPreviewSnapshot } from './types/assets';
import { AudioManager, useAudioManager } from './audio/AudioManager';
import { resolveApiUrl, safeApiFetchJson } from './utils/apiClient';
import {
  calculateGpsRoute,
  GpsRoute,
  updateLiveRouteProgress,
  VehicleMarkerPose,
  WorldDestination,
  WorldPoint2D,
} from './utils/worldMapNavigation';
import { Settings } from 'lucide-react';

const STORAGE_KEY = 'gemini_city_living_world_v3';

function sanitizeExplorerProfile(raw?: Partial<ExplorerProfile> | null): ExplorerProfile {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_EXPLORER_PROFILE;
  }
  return {
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : DEFAULT_EXPLORER_PROFILE.name,
    skinColor: raw.skinColor || DEFAULT_EXPLORER_PROFILE.skinColor,
    outfitColor: raw.outfitColor || DEFAULT_EXPLORER_PROFILE.outfitColor,
    secondaryColor: raw.secondaryColor || DEFAULT_EXPLORER_PROFILE.secondaryColor,
    pantsColor: raw.pantsColor || DEFAULT_EXPLORER_PROFILE.pantsColor,
    shoesColor: raw.shoesColor || DEFAULT_EXPLORER_PROFILE.shoesColor,
    hairColor: raw.hairColor || DEFAULT_EXPLORER_PROFILE.hairColor,
    outfitStyle: raw.outfitStyle || DEFAULT_EXPLORER_PROFILE.outfitStyle,
    headgear: raw.headgear || DEFAULT_EXPLORER_PROFILE.headgear,
    backGear: raw.backGear || DEFAULT_EXPLORER_PROFILE.backGear,
  };
}

function sanitizeCharactersList(rawChars?: unknown): AICharacter[] {
  if (!Array.isArray(rawChars) || rawChars.length === 0) {
    return INITIAL_CHARACTERS.map((c) => ({ ...c }));
  }

  const byId = new Map<string, Partial<AICharacter>>();
  for (const item of rawChars) {
    if (item && typeof item === 'object' && typeof (item as AICharacter).id === 'string') {
      const id = (item as AICharacter).id;
      if (id.startsWith('npc_')) {
        byId.set(id, item as Partial<AICharacter>);
      }
    }
  }

  if (byId.size === 0) {
    return INITIAL_CHARACTERS.map((c) => ({ ...c }));
  }

  return INITIAL_CHARACTERS.map((template) => {
    const saved = byId.get(template.id);
    if (!saved) return { ...template };

    const validLoc =
      saved.currentLocationId && CITY_BUILDINGS[saved.currentLocationId]
        ? saved.currentLocationId
        : template.currentLocationId;

    const savedPos = saved.currentPosition;
    const hasValidPos =
      savedPos &&
      typeof savedPos.x === 'number' &&
      Number.isFinite(savedPos.x) &&
      typeof savedPos.z === 'number' &&
      Number.isFinite(savedPos.z);

    const useTemplateNinjaPos =
      template.cityId === 'city3' && (!hasValidPos || (savedPos?.z ?? 0) > -650);

    const cleanPos = useTemplateNinjaPos
      ? { ...template.currentPosition }
      : hasValidPos
      ? { x: savedPos.x, z: savedPos.z }
      : { ...template.currentPosition };

    const savedTarget = saved.targetPosition;
    const cleanTarget =
      useTemplateNinjaPos ||
      !savedTarget ||
      typeof savedTarget.x !== 'number' ||
      typeof savedTarget.z !== 'number'
        ? { ...cleanPos }
        : { x: savedTarget.x, z: savedTarget.z };

    return {
      ...template,
      outfitColor: saved.outfitColor || template.outfitColor,
      accentColor: saved.accentColor || template.accentColor,
      hairColor: saved.hairColor || template.hairColor,
      skinColor: saved.skinColor || template.skinColor,
      scale: typeof saved.scale === 'number' ? saved.scale : template.scale,
      currentPosition: cleanPos,
      targetPosition: cleanTarget,
      rotationY: typeof saved.rotationY === 'number' ? saved.rotationY : template.rotationY,
      currentActivity:
        typeof saved.currentActivity === 'string' && saved.currentActivity
          ? saved.currentActivity
          : template.currentActivity,
      currentLocationId: validLoc,
      sittingSpotId: saved.sittingSpotId ?? null,
      isMoving: Boolean(saved.isMoving),
      isSitting: Boolean(saved.isSitting),
      isInsideHouse: Boolean(saved.isInsideHouse),
      activeEmote: null,
    };
  });
}

function sanitizeCreatedObjects(rawObjs?: unknown): CreatedWorldObject[] {
  if (!Array.isArray(rawObjs) || rawObjs.length === 0) {
    return INITIAL_CREATED_OBJECTS;
  }
  const clean = rawObjs
    .filter((o): o is CreatedWorldObject => {
      if (!o || typeof o !== 'object' || !('id' in o)) return false;
      const obj = o as Record<string, unknown>;
      const id = String(obj.id || '');
      if (
        id.startsWith('create_') ||
        id.startsWith('obj_init_aria') ||
        id.startsWith('obj_init_leo') ||
        id.startsWith('obj_init_elena')
      ) {
        return false;
      }
      if ('creatorId' in obj || 'creatorName' in obj || 'thoughtSummary' in obj) {
        return false;
      }
      return true;
    })
    .map((o) => ({
      id: o.id,
      name: o.name,
      category: o.category,
      locationId: CITY_BUILDINGS[o.locationId] ? o.locationId : 'park',
      position: o.position,
      primaryColor: o.primaryColor,
      accentColor: o.accentColor,
      createdAtTime: o.createdAtTime || '09:00',
    }));
  return clean.length > 0 ? clean : INITIAL_CREATED_OBJECTS;
}

export default function App() {
  // 1. In-Game Clock, Day/Night, Day Number, Weather & Graphics Quality State
  const [gameHour, setGameHour] = useState<number>(9.0);
  const [dayNumber, setDayNumber] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.dayNumber === 'number' && parsed.dayNumber >= 1) {
          return parsed.dayNumber;
        }
      }
    } catch {
      // ignore
    }
    return 1;
  });
  const [timeSpeed, setTimeSpeed] = useState<0 | 1 | 3>(1);

  const [weather, setWeather] = useState<WeatherType>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed.weather === 'sunny' ||
          parsed.weather === 'cloudy' ||
          parsed.weather === 'rainy'
        ) {
          return parsed.weather;
        }
      }
    } catch {
      // ignore
    }
    return 'sunny';
  });

  const [weatherIntensity, setWeatherIntensity] = useState<WeatherIntensity>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed.weatherIntensity === 'light' ||
          parsed.weatherIntensity === 'moderate' ||
          parsed.weatherIntensity === 'heavy'
        ) {
          return parsed.weatherIntensity;
        }
      }
    } catch {
      // ignore
    }
    return 'moderate';
  });

  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed.graphicsQuality === 'low' ||
          parsed.graphicsQuality === 'medium' ||
          parsed.graphicsQuality === 'high'
        ) {
          return parsed.graphicsQuality;
        }
      }
    } catch {
      // ignore
    }
    return typeof window !== 'undefined' && window.innerWidth < 768 ? 'medium' : 'high';
  });

  // 2. Player Profile & Anonymous World NPCs State (with localStorage persistence)
  const [explorerProfile, setExplorerProfile] = useState<ExplorerProfile>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return sanitizeExplorerProfile(parsed.explorerProfile);
      }
    } catch {
      // ignore
    }
    return DEFAULT_EXPLORER_PROFILE;
  });

  const [characters, setCharacters] = useState<AICharacter[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return sanitizeCharactersList(parsed.characters);
      }
    } catch {
      // ignore
    }
    return sanitizeCharactersList();
  });

  const [createdObjects, setCreatedObjects] = useState<CreatedWorldObject[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return sanitizeCreatedObjects(parsed.createdObjects);
      }
    } catch {
      // ignore
    }
    return INITIAL_CREATED_OBJECTS;
  });

  const [selectedBuildingId, setSelectedBuildingId] = useState<BuildingId | null>(null);
  const [isControlsDrawerOpen, setIsControlsDrawerOpen] = useState<boolean>(false);
  const [isAssetLibraryOpen, setIsAssetLibraryOpen] = useState<boolean>(false);
  const assetPreviewControllerRef = useRef<AssetPreviewController | null>(null);
  const [assetPreviewSnapshot, setAssetPreviewSnapshot] = useState<AssetPreviewSnapshot>({
    isOpen: false,
    activeAssetId: null,
    activeAssetName: null,
    activeAssetPath: null,
    status: 'idle',
    progress: 0,
    errorMessage: null,
    bounds: null,
    meshCount: 0,
    skinnedMeshCount: 0,
    materialCount: 0,
    textureCount: 0,
    triangleCount: 0,
    boneNames: [],
    clips: [],
    playback: {
      activeClipName: null,
      isPlaying: false,
      isPaused: false,
      loopMode: 'repeat',
      speed: 1.0,
      currentTime: 0,
      duration: 0,
    },
    showSkeleton: false,
    autoRotate: true,
    wireframe: false,
    compatibilityNotes: [],
  });
  const [cameraTargetOverride, setCameraTargetOverride] = useState<{ x: number; z: number } | null>(
    null
  );
  const [cameraMode, setCameraMode] = useState<CameraViewMode>(() => {
    try {
      const saved = localStorage.getItem('germin_city_camera_mode');
      if (saved) return saved as CameraViewMode;
    } catch {}
    return 'chase';
  });
  const cameraModeRef = useRef<CameraViewMode>(cameraMode);
  cameraModeRef.current = cameraMode;
  const prevCameraModeRef = useRef<CameraViewMode>('chase');

  useEffect(() => {
    try {
      localStorage.setItem('germin_city_camera_mode', cameraMode);
    } catch {}
  }, [cameraMode]);

  // Keep AudioManager listener active for spatial & environmental audio
  useAudioManager();

  // 3. Player Movement & Sitting State
  const [joystickVector] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joystickInputRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const handleJoystickMove = useCallback((vec: { x: number; y: number }) => {
    joystickInputRef.current = vec;
  }, []);
  const [nearbyCharacterId, setNearbyCharacterId] = useState<string | null>(null);
  const [playerSittingSpot, setPlayerSittingSpot] = useState<{
    x: number;
    z: number;
    rotationY: number;
    spotId?: TwoPlaceSpotId;
    seatType?: 'bench' | 'chair';
    partnerId?: string;
  } | null>(null);

  // 4. Autonomous Bus System Controls & Live Telemetry
  const busControlsRef = useRef<BusControls | null>(null);
  const [busStatus, setBusStatus] = useState<BusUiStatus>({
    passengerIds: [],
    phase: 'driving',
    stopName: 'Fonima ↔ Vision City Loop',
    activeStopId: null,
    nextStopId: 'stop_cafe',
    speedKmh: 44,
    isEngineOn: true,
    isParked: false,
    driveMode: 'auto_route',
    showStopMarkers: false,
  });

  const handleBusStatusUpdate = useCallback((status: BusUiStatus) => {
    setBusStatus(status);
  }, []);

  // Hydrate from server persistent database on startup if localStorage was empty
  useEffect(() => {
    const existingLocal = localStorage.getItem(STORAGE_KEY);
    if (existingLocal) return;
    safeApiFetchJson<{
      found?: boolean;
      data?: {
        explorerProfile?: ExplorerProfile;
        characters?: AICharacter[];
        createdObjects?: CreatedWorldObject[];
        weather?: WeatherType;
        weatherIntensity?: WeatherIntensity;
        graphicsQuality?: GraphicsQuality;
        dayNumber?: number;
      };
    }>('/api/world-state')
      .then((res) => {
        if (res?.found && res?.data) {
          if (res.data.explorerProfile) {
            setExplorerProfile(sanitizeExplorerProfile(res.data.explorerProfile));
          }
          if (Array.isArray(res.data.characters) && res.data.characters.length > 0) {
            setCharacters(sanitizeCharactersList(res.data.characters));
          }
          if (Array.isArray(res.data.createdObjects) && res.data.createdObjects.length > 0) {
            setCreatedObjects(sanitizeCreatedObjects(res.data.createdObjects));
          }
          if (
            res.data.weather === 'sunny' ||
            res.data.weather === 'cloudy' ||
            res.data.weather === 'rainy'
          ) {
            setWeather(res.data.weather);
          }
          if (
            res.data.weatherIntensity === 'light' ||
            res.data.weatherIntensity === 'moderate' ||
            res.data.weatherIntensity === 'heavy'
          ) {
            setWeatherIntensity(res.data.weatherIntensity);
          }
          if (
            res.data.graphicsQuality === 'low' ||
            res.data.graphicsQuality === 'medium' ||
            res.data.graphicsQuality === 'high'
          ) {
            setGraphicsQuality(res.data.graphicsQuality);
          }
          if (typeof res.data.dayNumber === 'number' && res.data.dayNumber >= 1) {
            setDayNumber(res.data.dayNumber);
          }
        }
      })
      .catch(() => {
        // Ignore offline errors
      });
  }, []);

  const dayNumberRef = useRef<number>(dayNumber);
  dayNumberRef.current = dayNumber;

  const createdObjectsRef = useRef<CreatedWorldObject[]>(createdObjects);
  createdObjectsRef.current = createdObjects;

  const gameHourRef = useRef(gameHour);
  gameHourRef.current = gameHour;

  const weatherRef = useRef<WeatherType>(weather);
  weatherRef.current = weather;

  const weatherIntensityRef = useRef<WeatherIntensity>(weatherIntensity);
  weatherIntensityRef.current = weatherIntensity;

  const graphicsQualityRef = useRef<GraphicsQuality>(graphicsQuality);
  graphicsQualityRef.current = graphicsQuality;

  const explorerProfileRef = useRef(explorerProfile);
  explorerProfileRef.current = explorerProfile;

  const charactersRef = useRef<AICharacter[]>(characters);
  charactersRef.current = characters;

  const lastAutonomousEmoteMsRef = useRef<Record<string, number>>({});

  // Persist world & player save state to localStorage and /api/world-state
  useEffect(() => {
    const timer = setTimeout(() => {
      const payload = {
        explorerProfile: explorerProfileRef.current,
        characters: charactersRef.current,
        createdObjects: createdObjectsRef.current,
        weather: weatherRef.current,
        weatherIntensity: weatherIntensityRef.current,
        graphicsQuality: graphicsQualityRef.current,
        dayNumber: dayNumberRef.current,
      };
      const serializedPayload = JSON.stringify(payload);
      try {
        localStorage.setItem(STORAGE_KEY, serializedPayload);
      } catch {
        // ignore storage quota errors
      }
      fetch(resolveApiUrl('/api/world-state'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: serializedPayload,
      }).catch(() => {
        // ignore network errors
      });
    }, 2200);

    return () => clearTimeout(timer);
  }, [explorerProfile, createdObjects, weather, weatherIntensity, graphicsQuality, dayNumber]);

  useEffect(() => {
    const syncInterval = setInterval(() => {
      const payload = {
        explorerProfile: explorerProfileRef.current,
        characters: charactersRef.current,
        createdObjects: createdObjectsRef.current,
        weather: weatherRef.current,
        weatherIntensity: weatherIntensityRef.current,
        graphicsQuality: graphicsQualityRef.current,
        dayNumber: dayNumberRef.current,
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // ignore storage quota errors
      }
    }, 12000);
    return () => clearInterval(syncInterval);
  }, []);

  const handleStartNewDay = useCallback((explicitNextDay?: number) => {
    const nextDay = explicitNextDay ?? dayNumberRef.current + 1;
    dayNumberRef.current = nextDay;
    setDayNumber(nextDay);
  }, []);

  // Continuous Day/Night Cycle Clock
  useEffect(() => {
    if (timeSpeed === 0) return;
    const interval = setInterval(() => {
      const nextRaw = gameHourRef.current + 0.071 * timeSpeed;
      if (nextRaw >= 24) {
        const wrapped = nextRaw % 24;
        gameHourRef.current = wrapped;
        setGameHour(wrapped);
        handleStartNewDay();
      } else {
        gameHourRef.current = nextRaw;
        setGameHour(nextRaw);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [timeSpeed, handleStartNewDay]);

  // Periodic Weather System Update
  useEffect(() => {
    if (timeSpeed === 0) return;
    const intervalMs = timeSpeed === 3 ? 22000 : 52000;
    const weatherTimer = setInterval(() => {
      setWeather((prevWeather) => getNextPeriodicWeather(prevWeather));
    }, intervalMs);
    return () => clearInterval(weatherTimer);
  }, [timeSpeed]);

  // Anonymous World NPC Autonomous Movement & Ambient Activity Loop
  useEffect(() => {
    const tickInterval = setInterval(() => {
      const currentHour = gameHourRef.current;
      const currentWeather = weatherRef.current;
      const nowMs = Date.now();
      const prevChars = charactersRef.current;

      const updatedChars = prevChars.map((char, idx) => {
        const decision = decideAutonomousActivity(char, currentHour, currentWeather);
        const targetBuilding = CITY_BUILDINGS[decision.locationId];
        const shouldEnterHouseInterior =
          decision.locationId === char.homeId &&
          Boolean(targetBuilding.interiorSpots && targetBuilding.interiorSpots.length > 0);

        const spotList =
          shouldEnterHouseInterior && targetBuilding.interiorSpots
            ? targetBuilding.interiorSpots
            : targetBuilding.gatherSpots;
        const dynamicSpotIdx = shouldEnterHouseInterior
          ? idx % spotList.length
          : (idx + Math.floor(nowMs / 26000)) % spotList.length;
        const spot = spotList[dynamicSpotIdx] || [
          targetBuilding.entrance[0],
          targetBuilding.entrance[2],
        ];

        const wanderPhase = Math.floor(nowMs / 7200) + idx * 19;
        const wanderRadius = shouldEnterHouseInterior ? 0.6 : 1.85;
        const offsetX = Math.sin(wanderPhase) * wanderRadius;
        const offsetZ = Math.cos(wanderPhase * 0.85) * wanderRadius;

        const desiredX = spot[0] + offsetX;
        const desiredZ = spot[1] + offsetZ;

        // Route anonymous NPCs cleanly across the Golden Horizon Bridge (x: 52..146, z: 0) when travelling between City 1 and City 2
        const crossingToGemini = char.currentPosition.x > 54 && desiredX < 52;
        const crossingToCity2 = char.currentPosition.x < 144 && desiredX > 146;
        const onBridgeSpan = char.currentPosition.x >= 50 && char.currentPosition.x <= 148;

        let waypointX = desiredX;
        let waypointZ = desiredZ;
        if (crossingToGemini) {
          waypointX = char.currentPosition.x > 144 ? 142 : 48;
          waypointZ = 0;
        } else if (crossingToCity2) {
          waypointX = char.currentPosition.x < 54 ? 56 : 150;
          waypointZ = 0;
        } else if (onBridgeSpan) {
          waypointZ = 0;
        }

        const dx = waypointX - char.currentPosition.x;
        const dz = waypointZ - char.currentPosition.z;
        const dist = Math.hypot(dx, dz);

        let nextX = char.currentPosition.x;
        let nextZ = char.currentPosition.z;
        let rotY = char.rotationY;
        let isMoving = false;

        const isInterCityCrossing = crossingToGemini || crossingToCity2 || onBridgeSpan;
        const stepSpeed = isInterCityCrossing ? 5.2 : 1.48;
        if (dist > 0.32) {
          const moveStep = Math.min(dist, stepSpeed);
          nextX += (dx / dist) * moveStep;
          nextZ += (dz / dist) * moveStep;
          rotY = Math.atan2(dx, dz);
          isMoving = true;
        }

        const distToBuildingCenter = Math.hypot(
          nextX - targetBuilding.position[0],
          nextZ - targetBuilding.position[2]
        );
        const isInsideHouseNow =
          targetBuilding.category === 'residence' &&
          distToBuildingCenter < Math.max(targetBuilding.size[0], targetBuilding.size[2]) * 0.55;

        // Ambient idle emotes (silent physical animations only)
        let nextEmote =
          char.activeEmote && char.activeEmote.expiresAt > nowMs ? char.activeEmote : null;
        const lastEmoteAt = lastAutonomousEmoteMsRef.current[char.id] || 0;
        if (!isMoving && !nextEmote && nowMs - lastEmoteAt > 18000 && Math.random() < 0.045) {
          lastAutonomousEmoteMsRef.current[char.id] = nowMs;
          const picked = pickAutonomousEmote(currentWeather);
          nextEmote = {
            type: picked.type,
            expiresAt: nowMs + 6500,
          };
        }

        // Only sit if physically near a real 3D bench or chair in non-rainy weather
        const nearestSeatForIdle =
          !isMoving && currentWeather !== 'rainy'
            ? findNearestSeatForPosition(nextX, nextZ, 0.85)
            : null;
        const shouldSitNow = Boolean(nearestSeatForIdle && idx % 3 === 0);
        if (shouldSitNow && nearestSeatForIdle) {
          nextX = nearestSeatForIdle.x;
          nextZ = nearestSeatForIdle.z;
          rotY = nearestSeatForIdle.rotationY;
        }

        return {
          ...char,
          currentLocationId: decision.locationId,
          currentActivity: decision.activity,
          currentPosition: { x: nextX, z: nextZ },
          targetPosition: { x: desiredX, z: desiredZ },
          rotationY: rotY,
          isMoving,
          isSitting: shouldSitNow,
          sittingSpotId: shouldSitNow && nearestSeatForIdle ? nearestSeatForIdle.spotId : null,
          isInsideHouse: isInsideHouseNow,
          activeEmote: nextEmote,
        };
      });

      setCharacters(updatedChars);
    }, 650);

    return () => clearInterval(tickInterval);
  }, []);

  const [isWorldMapOpen, setIsWorldMapOpen] = useState(false);
  useEffect(() => {
    if (cameraMode === 'movie' || cameraMode === 'drone') {
      setIsWorldMapOpen(false);
      joystickInputRef.current = { x: 0, y: 0 };
    }
  }, [cameraMode]);
  const [playerWorldPos, setPlayerWorldPos] = useState<WorldPoint2D>({ x: 0, z: 6.2 });
  const [playerHeadingRad, setPlayerHeadingRad] = useState<number>(Math.PI);
  const [activeGpsRoute, setActiveGpsRoute] = useState<GpsRoute | null>(null);
  const [arrivalToastName, setArrivalToastName] = useState<string | null>(null);
  const [isRidingCar, setIsRidingCar] = useState(false);
  const [isCarAutopilotActive, setIsCarAutopilotActive] = useState(false);
  const [carPose, setCarPose] = useState<VehicleMarkerPose | null>({
    x: 10.5,
    z: 5.2,
    rotationY: 0,
    speedKmh: 0,
    isMoving: false,
  });
  const [busPose, setBusPose] = useState<VehicleMarkerPose | null>({
    x: -10.5,
    z: -4.0,
    rotationY: Math.PI,
    speedKmh: 0,
    isMoving: false,
  });

  const playerPoseRef = useRef<{ x: number; z: number; rotationY: number }>({
    x: 0,
    z: 6.2,
    rotationY: Math.PI,
  });
  const activeRouteRef = useRef<GpsRoute | null>(null);
  const isRidingCarRef = useRef(false);
  const isCarAutopilotActiveRef = useRef(false);
  const lastRecalcMsRef = useRef<number>(0);
  const arrivalTimerRef = useRef<number | null>(null);

  useEffect(() => {
    activeRouteRef.current = activeGpsRoute;
  }, [activeGpsRoute]);

  useEffect(() => {
    return () => {
      if (arrivalTimerRef.current !== null) {
        window.clearTimeout(arrivalTimerRef.current);
      }
    };
  }, []);

  const showArrivalBanner = useCallback((name: string) => {
    setArrivalToastName(name);
    if (arrivalTimerRef.current !== null) {
      window.clearTimeout(arrivalTimerRef.current);
    }
    arrivalTimerRef.current = window.setTimeout(() => {
      setArrivalToastName(null);
    }, 4500);
  }, []);

  const handleSelectGpsDestination = useCallback((destination: WorldDestination) => {
    const pose = playerPoseRef.current;
    const nextRoute = calculateGpsRoute(
      { x: pose.x, z: pose.z },
      destination,
      {
        playerHeadingRad: pose.rotationY,
        mode: isRidingCarRef.current ? 'vehicle' : 'pedestrian',
      }
    );
    if (nextRoute.vehicleUnavailableReason && isCarAutopilotActiveRef.current) {
      isCarAutopilotActiveRef.current = false;
      setIsCarAutopilotActive(false);
    }
    lastRecalcMsRef.current = Date.now();
    activeRouteRef.current = nextRoute;
    setActiveGpsRoute(nextRoute);
    setArrivalToastName(null);
  }, []);

  const handleClearGpsRoute = useCallback(() => {
    isCarAutopilotActiveRef.current = false;
    setIsCarAutopilotActive(false);
    activeRouteRef.current = null;
    setActiveGpsRoute(null);
  }, []);

  const handleCarRidingChange = useCallback((riding: boolean) => {
    isRidingCarRef.current = riding;
    setIsRidingCar(riding);
    if (riding) {
      if (cameraModeRef.current !== 'vehicle') {
        prevCameraModeRef.current = cameraModeRef.current;
      }
      setCameraMode('vehicle');
    } else {
      setCameraMode(prevCameraModeRef.current || 'chase');
    }
    if (!riding && isCarAutopilotActiveRef.current) {
      isCarAutopilotActiveRef.current = false;
      setIsCarAutopilotActive(false);
    }
    const currRoute = activeRouteRef.current;
    if (currRoute) {
      const pose = playerPoseRef.current;
      const recalculated = calculateGpsRoute(
        { x: pose.x, z: pose.z },
        currRoute.destination,
        {
          playerHeadingRad: pose.rotationY,
          mode: riding ? 'vehicle' : 'pedestrian',
        }
      );
      lastRecalcMsRef.current = Date.now();
      activeRouteRef.current = recalculated;
      setActiveGpsRoute(recalculated);
    }
  }, []);

  const handleStartCarAutopilot = useCallback(() => {
    const currRoute = activeRouteRef.current;
    if (
      !isRidingCarRef.current ||
      !currRoute ||
      currRoute.vehicleUnavailableReason ||
      currRoute.waypoints.length < 2
    ) {
      return;
    }
    isCarAutopilotActiveRef.current = true;
    setIsCarAutopilotActive(true);
  }, []);

  const handleStopCarAutopilot = useCallback(
    (reason?: 'manual_override' | 'user_stopped' | 'arrived' | 'exited') => {
      if (isCarAutopilotActiveRef.current) {
        isCarAutopilotActiveRef.current = false;
        setIsCarAutopilotActive(false);
      }
      if (reason === 'arrived') {
        const currRoute = activeRouteRef.current;
        if (currRoute) {
          activeRouteRef.current = null;
          setActiveGpsRoute(null);
          showArrivalBanner(currRoute.destination.shortName);
        }
      }
    },
    [showArrivalBanner]
  );

  const handleVehiclePositionsChange = useCallback(
    (vehicles: { car: VehicleMarkerPose; bus: VehicleMarkerPose }) => {
      setCarPose(vehicles.car);
      setBusPose(vehicles.bus);
    },
    []
  );

  const handlePlayerPositionChange = useCallback(
    (pos: { x: number; z: number; rotationY?: number }, closestCharId: string | null) => {
      setNearbyCharacterId(closestCharId);
      setPlayerSittingSpot((currSit) => {
        if (!currSit) return null;
        const d = Math.hypot(pos.x - currSit.x, pos.z - currSit.z);
        return d > 2.2 ? null : currSit;
      });

      const nextRot =
        typeof pos.rotationY === 'number' ? pos.rotationY : playerPoseRef.current.rotationY;
      const movedDist = Math.hypot(
        pos.x - playerPoseRef.current.x,
        pos.z - playerPoseRef.current.z
      );
      let rotDelta = Math.abs(nextRot - playerPoseRef.current.rotationY);
      if (rotDelta > Math.PI) rotDelta = Math.PI * 2 - rotDelta;

      if (movedDist >= 0.2 || rotDelta >= 0.04) {
        playerPoseRef.current = { x: pos.x, z: pos.z, rotationY: nextRot };
        setPlayerWorldPos({ x: pos.x, z: pos.z });
        setPlayerHeadingRad(nextRot);

        const currRoute = activeRouteRef.current;
        if (currRoute) {
          const update = updateLiveRouteProgress(currRoute, { x: pos.x, z: pos.z }, nextRot);
          if (update.arrived) {
            if (isCarAutopilotActiveRef.current) {
              isCarAutopilotActiveRef.current = false;
              setIsCarAutopilotActive(false);
            }
            activeRouteRef.current = null;
            setActiveGpsRoute(null);
            showArrivalBanner(currRoute.destination.shortName);
          } else if (update.needsRecalculation) {
            const nowMs = Date.now();
            if (nowMs - lastRecalcMsRef.current >= 750) {
              lastRecalcMsRef.current = nowMs;
              activeRouteRef.current = update.route;
              setActiveGpsRoute(update.route);
            }
          } else {
            activeRouteRef.current = update.route;
            setActiveGpsRoute(update.route);
          }
        }
      }
    },
    [showArrivalBanner]
  );

  const timePhase = getTimePhase(gameHour);

  // Sync Weather & Time-of-Day states to the Game Audio Manager
  useEffect(() => {
    AudioManager.setWeather(weather, weatherIntensity);
  }, [weather, weatherIntensity]);

  useEffect(() => {
    AudioManager.setTimeOfDay(timePhase);
  }, [timePhase]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 select-none">
      {/* 1. Organized Full Settings Experience with Submenus */}
      <SettingsModal
        isOpen={isControlsDrawerOpen}
        onClose={() => setIsControlsDrawerOpen(false)}
        weather={weather}
        onSelectWeather={setWeather}
        weatherIntensity={weatherIntensity}
        onSelectWeatherIntensity={setWeatherIntensity}
        graphicsQuality={graphicsQuality}
        onSelectGraphicsQuality={setGraphicsQuality}
        gameHour={gameHour}
        onSelectHour={setGameHour}
        timePhase={timePhase}
        timeSpeed={timeSpeed}
        onSelectTimeSpeed={setTimeSpeed}
        dayNumber={dayNumber}
        onStartNewDay={handleStartNewDay}
        busStatus={busStatus}
        busControls={busControlsRef.current}
        cameraMode={cameraMode}
        onSelectCameraMode={setCameraMode}
        onOpenAssetLibrary={() => setIsAssetLibraryOpen(true)}
      />

      {/* 1b. Developer-Only 3D Asset Library & Model Inspector */}
      <AssetLibraryModal
        isOpen={isAssetLibraryOpen}
        onClose={() => setIsAssetLibraryOpen(false)}
        previewController={assetPreviewControllerRef.current}
        previewSnapshot={assetPreviewSnapshot}
      />

      {/* 2. Full-Viewport 3D Three.js World */}
      <main className="w-full h-full">
        <CityViewport3D
          cameraMode={cameraMode}
          onCameraModeChange={setCameraMode}
          characters={characters}
          createdObjects={createdObjects}
          explorerProfile={explorerProfile}
          playerEmote="none"
          playerAutoTarget={null}
          playerActiveBubble={null}
          insideHouseMode={false}
          hideActionHud={true}
          isGamepadMode={false}
          screenRotation={0}
          onJoystickMove={handleJoystickMove}
          selectedCharacterId={null}
          nearbyCharacterId={nearbyCharacterId}
          selectedBuildingId={selectedBuildingId}
          gameHour={gameHour}
          timePhase={timePhase}
          weather={weather}
          weatherIntensity={weatherIntensity}
          graphicsQuality={graphicsQuality}
          joystickVector={joystickVector}
          joystickInputRef={joystickInputRef}
          cameraTargetOverride={cameraTargetOverride}
          onSelectCharacter={() => {}}
          onSelectBuilding={(id) => {
            setSelectedBuildingId(id);
            if (id && CITY_BUILDINGS[id]) {
              setCameraTargetOverride({
                x: CITY_BUILDINGS[id].position[0],
                z: CITY_BUILDINGS[id].position[2],
              });
            }
          }}
          onSelectCreatedObject={(obj) => {
            setSelectedBuildingId(null);
            setCameraTargetOverride({ x: obj.position.x, z: obj.position.z });
          }}
          onPlayerPositionChange={handlePlayerPositionChange}
          onClearCameraOverride={() => setCameraTargetOverride(null)}
          playerSittingSpot={playerSittingSpot}
          onSelectSeat={(seat) => {
            setPlayerSittingSpot(seat);
          }}
          onSelectTwoPlaceSpot={(spotId, seatingChoice = 'bench') => {
            const spot = TWO_PLACE_SPOTS[spotId];
            if (!spot) return;
            const seatTarget = seatingChoice === 'chairs' ? spot.chairB : spot.seatB;
            setPlayerSittingSpot({
              x: seatTarget.x,
              z: seatTarget.z,
              rotationY: seatTarget.rotationY,
              spotId,
              seatType: seatingChoice === 'chairs' ? 'chair' : 'bench',
            });
          }}
          onPlayerStandUp={() => setPlayerSittingSpot(null)}
          busControlsRef={busControlsRef}
          onBusStatusUpdate={handleBusStatusUpdate}
          activeGpsRoute={activeGpsRoute}
          isCarAutopilotActive={isCarAutopilotActive}
          onCarRidingChange={handleCarRidingChange}
          onStartCarAutopilot={handleStartCarAutopilot}
          onStopCarAutopilot={handleStopCarAutopilot}
          onOpenWorldMap={() => setIsWorldMapOpen(true)}
          onVehiclePositionsChange={handleVehiclePositionsChange}
          onVehicleTransitEvent={(evt) => {
            setCharacters((prev) =>
              prev.map((c) => {
                if (!evt.characterIds.includes(c.id)) return c;
                const isBus = evt.vehicle === 'bus';
                if (evt.action === 'board') {
                  return {
                    ...c,
                    isSitting: true,
                    isMoving: false,
                    currentActivity: isBus ? `Riding Bus (${evt.locationLabel})` : 'Riding Vehicle',
                  };
                }
                const offsetIdx = evt.characterIds.indexOf(c.id);
                const exitX = evt.x + (offsetIdx % 2 === 0 ? 0.65 : -0.65);
                const exitZ = evt.z + offsetIdx * 0.7;
                return {
                  ...c,
                  isSitting: false,
                  isMoving: false,
                  currentPosition: { x: exitX, z: exitZ },
                  targetPosition: { x: exitX, z: exitZ },
                  currentActivity: `At ${evt.locationLabel}`,
                };
              })
            );
          }}
          isAssetPreviewOpen={isAssetLibraryOpen}
          assetPreviewControllerRef={assetPreviewControllerRef}
          onAssetPreviewSnapshot={setAssetPreviewSnapshot}
        />
      </main>

      {/* 3. Normal Gameplay Controls: Hidden during unobstructed Movie Tour, Recon Drone & Asset Preview modes */}
      {!isAssetLibraryOpen && cameraMode !== 'movie' && cameraMode !== 'drone' && (
        <>
          <MinimapButton
            playerPos={playerWorldPos}
            playerHeadingRad={playerHeadingRad}
            activeRoute={activeGpsRoute}
            arrivalToastName={arrivalToastName}
            carPose={carPose}
            busPose={busPose}
            onOpenWorldMap={() => setIsWorldMapOpen(true)}
            onClearRoute={handleClearGpsRoute}
          />

          <WorldMapModal
            isOpen={isWorldMapOpen}
            onClose={() => setIsWorldMapOpen(false)}
            playerPos={playerWorldPos}
            playerHeadingRad={playerHeadingRad}
            activeRoute={activeGpsRoute}
            carPose={carPose}
            busPose={busPose}
            isRidingCar={isRidingCar}
            isAutopilotActive={isCarAutopilotActive}
            onStartAutopilot={handleStartCarAutopilot}
            onStopAutopilot={() => handleStopCarAutopilot('user_stopped')}
            onSelectDestination={handleSelectGpsDestination}
            onClearRoute={handleClearGpsRoute}
          />

          <div className="fixed bottom-4 left-4 z-20 pointer-events-none">
            <VirtualJoystick variant="normal" onMove={handleJoystickMove} />
          </div>

          <button
            type="button"
            onClick={() => setIsControlsDrawerOpen((prev) => !prev)}
            className="fixed top-3 right-3 z-20 h-9 px-3.5 rounded-full bg-slate-950/85 hover:bg-slate-900 backdrop-blur-md border border-white/20 text-white font-semibold text-xs shadow-lg flex items-center gap-1.5 pointer-events-auto transition active:scale-95"
            aria-label="Open Settings"
          >
            <Settings className="w-3.5 h-3.5 text-amber-400" />
            <span>Settings</span>
          </button>
        </>
      )}
    </div>
  );
}
