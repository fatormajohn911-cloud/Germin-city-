import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowUp,
  Camera,
  Compass,
  Crosshair,
  Eye,
  Film,
  Gamepad2,
  MessageSquare,
  Move,
  RotateCcw,
  RotateCw,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  CITY_BUILDINGS,
  DEFAULT_EXPLORER_PROFILE,
  findNearestSeatForPosition,
  getResidentWeatherWardrobe,
  TWO_PLACE_SPOTS,
} from '../data/cityData';
import { VirtualJoystick } from './VirtualJoystick';
import { AudioManager } from '../audio/AudioManager';
import {
  AICharacter,
  BuildingId,
  BuildingInfo,
  BusControls,
  BusDriveMode,
  BusUiStatus,
  CameraViewMode,
  CreatedWorldObject,
  EmoteType,
  ExplorerProfile,
  GraphicsQuality,
  TimePhase,
  TwoPlaceSeatCoord,
  TwoPlaceSpotId,
  WeatherIntensity,
  WeatherType,
} from '../types/game';
import {
  createAsphaltTexture,
  createCliffRockTexture,
  createCloudCanopyTexture,
  createContactAOShadowTexture,
  createFacadeTexture,
  createFoliageTexture,
  createGlassCurtainWallTexture,
  createGrassTexture,
  createNeoCityGroundTexture,
  createPaverTexture,
  createPuddleAlphaTexture,
  createPuddleRippleNormalTexture,
  createRoofTileTexture,
  createSandTexture,
  createSkyEnvTexture,
  createTireTreadTexture,
  createTreeBarkTexture,
  createWaterNormalTexture,
  createWoodPlankTexture,
} from '../utils/proceduralMaterials';
import {
  animateHumanoidRig,
  createHumanoidRig,
  HumanoidRig,
  updateHumanoidRigAppearance,
} from '../utils/humanoidRig';
import { buildNinjaVillageAndHighway } from '../utils/ninjaVillageBuilder';
import {
  buildVisionsCityCompoundsAndAccess,
  resolveVisionsCompoundCollision,
} from '../utils/visionsCityCompounds';
import {
  clampPointToSunlitIsland,
  computeAutopilotTargetSpeed,
  findNearestRoadProjection,
  formatDistanceMeters,
  getIslandCausewaySurfaceInfo,
  getSkybridgeSurfaceInfo,
  getSunlitIslandRadiusAtAngle,
  GpsRoute,
  isPointOnSunlitIsland,
  resolveVehicleWorldCollision,
  SKYBRIDGE_SPINE_SAMPLES,
  SUNLIT_ISLAND_CENTER,
  VehicleMarkerPose,
} from '../utils/worldMapNavigation';
import { createSignboardToolkit } from '../utils/worldSignboardBuilder';
import {
  AnimationLoopMode,
  AssetManifestEntry,
  AssetPreviewController,
  AssetPreviewSnapshot,
  InstantiatedAsset,
  SkeletonCompatibilityReport,
} from '../types/assets';
import { disposeObject3DResources, gltfAssetLoader } from '../utils/gltfAssetLoader';
import { GltfAnimationManager } from '../utils/gltfAnimationManager';

export type { CameraViewMode };

interface CityViewport3DProps {
  cameraMode?: CameraViewMode;
  onCameraModeChange?: (mode: CameraViewMode) => void;
  characters: AICharacter[];
  createdObjects?: CreatedWorldObject[];
  explorerProfile?: ExplorerProfile;
  playerEmote?: EmoteType;
  playerAutoTarget?: { x: number; z: number; targetId?: string; label?: string } | null;
  playerActiveBubble?: string | null;
  insideHouseMode?: boolean;
  hideActionHud?: boolean;
  isGamepadMode?: boolean;
  screenRotation?: 0 | 90 | -90;
  onCycleScreenRotation?: () => void;
  onExitGamepadMode?: () => void;
  onJoystickMove?: (vector: { x: number; y: number }) => void;
  selectedCharacterId: string | null;
  nearbyCharacterId?: string | null;
  selectedBuildingId: BuildingId | null;
  gameHour: number;
  timePhase: TimePhase;
  weather?: WeatherType;
  weatherIntensity?: WeatherIntensity;
  graphicsQuality: GraphicsQuality;
  joystickVector: { x: number; y: number };
  joystickInputRef?: React.MutableRefObject<{ x: number; y: number }>;
  cameraTargetOverride: { x: number; z: number } | null;
  onSelectCharacter: (id: string) => void;
  onSelectExplorer?: () => void;
  onSelectBuilding: (id: BuildingId | null) => void;
  onSelectCreatedObject?: (obj: CreatedWorldObject) => void;
  onPlayerPositionChange: (
    pos: { x: number; z: number; rotationY?: number },
    nearbyCharId: string | null
  ) => void;
  onPlayerAutoTargetReached?: (targetId?: string) => void;
  onClearCameraOverride: () => void;
  playerSittingSpot?: {
    x: number;
    z: number;
    rotationY: number;
    spotId?: TwoPlaceSpotId;
    seatType?: 'bench' | 'chair';
    partnerId?: string;
  } | null;
  onSelectTwoPlaceSpot?: (spotId: TwoPlaceSpotId, seatingChoice?: 'bench' | 'chairs') => void;
  onSelectSeat?: (seat: {
    x: number;
    z: number;
    rotationY: number;
    spotId?: TwoPlaceSpotId;
    seatType?: 'bench' | 'chair';
  }) => void;
  onPlayerStandUp?: () => void;
  busControlsRef?: React.MutableRefObject<BusControls | null>;
  onBusStatusUpdate?: (status: BusUiStatus) => void;
  onVehicleTransitEvent?: (event: {
    vehicle: 'cyber_car' | 'bus';
    action: 'board' | 'exit';
    characterIds: string[];
    x: number;
    z: number;
    locationLabel: string;
  }) => void;
  activeGpsRoute?: GpsRoute | null;
  isCarAutopilotActive?: boolean;
  onCarRidingChange?: (isRiding: boolean) => void;
  onStartCarAutopilot?: () => void;
  onStopCarAutopilot?: (reason?: 'manual_override' | 'user_stopped' | 'arrived' | 'exited') => void;
  onOpenWorldMap?: () => void;
  onVehiclePositionsChange?: (vehicles: {
    car: VehicleMarkerPose;
    bus: VehicleMarkerPose;
  }) => void;
  isAssetPreviewOpen?: boolean;
  assetPreviewControllerRef?: React.MutableRefObject<AssetPreviewController | null>;
  onAssetPreviewSnapshot?: (snapshot: AssetPreviewSnapshot) => void;
}

export interface BusStopStationDef {
  id: string;
  code: string;
  waypointIdx: number;
  name: string;
  shortName: string;
  zone: string;
  x: number;
  z: number;
  shelterX: number;
  shelterZ: number;
  shelterRotY: number;
  exitOffset: [number, number];
  accentColor: string;
}

export const BUS_STOP_STATIONS: BusStopStationDef[] = [
  {
    id: 'stop_academy',
    code: '01',
    waypointIdx: 0,
    name: 'North Academy & Solaris Bus Stop',
    shortName: 'Academy & Solaris',
    zone: 'Fonima · North',
    x: -10.5,
    z: -10.5,
    shelterX: -14.2,
    shelterZ: -7.5,
    shelterRotY: Math.PI / 2,
    exitOffset: [-2.6, 0.8],
    accentColor: '#fbbf24',
  },
  {
    id: 'stop_cafe',
    code: '02',
    waypointIdx: 1,
    name: 'Sunbeam Café & River Bus Stop',
    shortName: 'Sunbeam Café & River',
    zone: 'Fonima · West',
    x: -10.5,
    z: 10.5,
    shelterX: -7.2,
    shelterZ: 14.2,
    shelterRotY: Math.PI,
    exitOffset: [0.8, 2.6],
    accentColor: '#f97316',
  },
  {
    id: 'stop_park',
    code: '03',
    waypointIdx: 2,
    name: 'Central Starlight Park & Harbor Stop',
    shortName: 'Starlight Park & Harbor',
    zone: 'Fonima · South-East',
    x: 10.5,
    z: 10.5,
    shelterX: 14.2,
    shelterZ: 7.2,
    shelterRotY: -Math.PI / 2,
    exitOffset: [2.6, -0.8],
    accentColor: '#34d399',
  },
  {
    id: 'stop_bridge',
    code: '04',
    waypointIdx: 5,
    name: 'Golden Horizon Bridge Vista Stop',
    shortName: 'Horizon Bridge Vista',
    zone: 'Suspension Bridge · Mid-Span',
    x: 99.0,
    z: 1.65,
    shelterX: 99.0,
    shelterZ: 4.35,
    shelterRotY: Math.PI,
    exitOffset: [0.0, 2.2],
    accentColor: '#38bdf8',
  },
  {
    id: 'stop_cyber_plaza',
    code: '05',
    waypointIdx: 7,
    name: 'Cyber-Horizon Grand Plaza Station',
    shortName: 'Cyber-Horizon Plaza',
    zone: 'Vision City · Central',
    x: 182.0,
    z: 1.65,
    shelterX: 182.0,
    shelterZ: 5.2,
    shelterRotY: Math.PI,
    exitOffset: [0.6, 2.8],
    accentColor: '#e879f9',
  },
  {
    id: 'stop_astral_loop',
    code: '06',
    waypointIdx: 9,
    name: 'Astral Lagoon & Bio-Dome Station',
    shortName: 'Astral Lagoon Loop',
    zone: 'Vision City · South Plaza',
    x: 198.0,
    z: 8.2,
    shelterX: 198.0,
    shelterZ: 12.2,
    shelterRotY: Math.PI,
    exitOffset: [0.0, 2.6],
    accentColor: '#22d3ee',
  },
  {
    id: 'stop_sunlit_island',
    code: '07',
    waypointIdx: 15,
    name: 'Banana Island Bus Station',
    shortName: 'Banana Island',
    zone: 'Banana Island · Station',
    x: 216.0,
    z: -124.0,
    shelterX: 216.0,
    shelterZ: -129.2,
    shelterRotY: 0,
    exitOffset: [0.0, -2.8],
    accentColor: '#14b8a6',
  },
  {
    id: 'stop_konoha_gate',
    code: '08',
    waypointIdx: 26,
    name: 'Hidden Leaf Main Gate Terminal',
    shortName: 'Hidden Leaf Gate',
    zone: 'Hidden Leaf · South Entrance',
    x: 0.0,
    z: -800.0,
    shelterX: -8.2,
    shelterZ: -800.0,
    shelterRotY: Math.PI / 2,
    exitOffset: [-2.8, 0.0],
    accentColor: '#22c55e',
  },
  {
    id: 'stop_konoha_hospital',
    code: '09',
    waypointIdx: 29,
    name: 'Hidden Leaf Hospital & Central Ave Stop',
    shortName: 'Leaf Hospital',
    zone: 'Hidden Leaf · Medical District',
    x: 26.0,
    z: -872.0,
    shelterX: 26.0,
    shelterZ: -878.2,
    shelterRotY: 0,
    exitOffset: [0.0, -2.8],
    accentColor: '#ef4444',
  },
  {
    id: 'stop_konoha_hokage',
    code: '10',
    waypointIdx: 34,
    name: 'Hokage Plaza & Kage HQ Terminal',
    shortName: 'Hokage Plaza HQ',
    zone: 'Hidden Leaf · North Central',
    x: 0.0,
    z: -924.0,
    shelterX: -9.2,
    shelterZ: -919.0,
    shelterRotY: Math.PI / 4,
    exitOffset: [-2.6, 2.2],
    accentColor: '#f59e0b',
  },
  {
    id: 'stop_sakura_crossing',
    code: '11',
    waypointIdx: 41,
    name: 'Sakura Crossing Post Town Station',
    shortName: 'Sakura Crossing',
    zone: 'Shinobi Expressway · Countryside',
    x: -2.4,
    z: -381.0,
    shelterX: -9.8,
    shelterZ: -381.0,
    shelterRotY: Math.PI / 2,
    exitOffset: [-2.8, 0.0],
    accentColor: '#f472b6',
  },
];

export const CityViewport3D: React.FC<CityViewport3DProps> = ({
  characters,
  createdObjects = [],
  explorerProfile = DEFAULT_EXPLORER_PROFILE,
  playerEmote = 'none',
  playerAutoTarget = null,
  playerActiveBubble = null,
  insideHouseMode = false,
  hideActionHud = false,
  isGamepadMode = false,
  screenRotation = 0,
  onCycleScreenRotation,
  onExitGamepadMode,
  onJoystickMove,
  selectedCharacterId,
  nearbyCharacterId = null,
  selectedBuildingId,
  gameHour,
  timePhase,
  weather = 'sunny',
  weatherIntensity = 'moderate',
  graphicsQuality,
  joystickVector,
  joystickInputRef,
  cameraTargetOverride,
  onSelectCharacter,
  onSelectExplorer,
  onSelectBuilding,
  onSelectCreatedObject,
  onPlayerPositionChange,
  onPlayerAutoTargetReached,
  onClearCameraOverride,
  playerSittingSpot = null,
  onSelectTwoPlaceSpot,
  onSelectSeat,
  onPlayerStandUp,
  busControlsRef,
  onBusStatusUpdate,
  onVehicleTransitEvent,
  activeGpsRoute = null,
  isCarAutopilotActive = false,
  onCarRidingChange,
  onStartCarAutopilot,
  onStopCarAutopilot,
  onOpenWorldMap,
  onVehiclePositionsChange,
  cameraMode,
  onCameraModeChange,
  isAssetPreviewOpen = false,
  assetPreviewControllerRef,
  onAssetPreviewSnapshot,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglLost, setWebglLost] = useState(false);
  const [cameraViewMode, setCameraViewMode] = useState<CameraViewMode>(cameraMode ?? 'chase');
  const [autoFollowCamera, setAutoFollowCamera] = useState<boolean>(true);

  // Dedicated Drone Flight state & refs
  const droneFlightRef = useRef({
    active: false,
    x: 0,
    y: 14.0,
    z: 0,
    yaw: 0,
    pitch: -0.15,
    speed: 20.0,
    verticalVelocity: 0,
  });
  const [droneAltitudeUi, setDroneAltitudeUi] = useState(14.0);

  // Dedicated Cinematic Movie Tour state & refs
  const movieTourRef = useRef({
    isPlaying: true,
    speed: 1.0,
    sceneIndex: 0,
    sceneElapsed: 0,
    scenes: [
      {
        title: 'Fonima · Starlight Park',
        subtitle: 'Modern urban heart, central fountain & residential compounds',
        duration: 9.0,
        camStart: new THREE.Vector3(-24, 11, 28),
        camEnd: new THREE.Vector3(26, 8.5, 20),
        lookStart: new THREE.Vector3(0, 2.0, 0),
        lookEnd: new THREE.Vector3(0, 1.8, -8),
      },
      {
        title: 'Golden Horizon Suspension Bridge',
        subtitle: 'Grand twin-tower ocean crossing with speed rings',
        duration: 10.0,
        camStart: new THREE.Vector3(45, 17, -26),
        camEnd: new THREE.Vector3(142, 13, 22),
        lookStart: new THREE.Vector3(99, 4.0, 0),
        lookEnd: new THREE.Vector3(145, 2.5, 0),
      },
      {
        title: 'Vision City · Cyber-Core Plaza',
        subtitle: 'Floating anti-gravity gyroscope core & futuristic skyline',
        duration: 9.5,
        camStart: new THREE.Vector3(162, 22, -32),
        camEnd: new THREE.Vector3(238, 19, 28),
        lookStart: new THREE.Vector3(198, 4.5, 0),
        lookEnd: new THREE.Vector3(198, 2.8, 12),
      },
      {
        title: 'Great Naruto Bridge',
        subtitle: 'Elevated two-lane landmark bridge linking Vision City & Hidden Leaf',
        duration: 11.0,
        camStart: new THREE.Vector3(180, 24, -90),
        camEnd: new THREE.Vector3(40, 20, -580),
        lookStart: new THREE.Vector3(99, 6.0, -367.5),
        lookEnd: new THREE.Vector3(0, 5.0, -720),
      },
      {
        title: 'Shinobi Highway · Great Canyon Falls',
        subtitle: 'Scenic waterfall gorge, red rock arches & rural post town',
        duration: 9.5,
        camStart: new THREE.Vector3(-35, 22, -510),
        camEnd: new THREE.Vector3(34, 16, -615),
        lookStart: new THREE.Vector3(0, 2.0, -562),
        lookEnd: new THREE.Vector3(0, 4.0, -680),
      },
      {
        title: 'Hidden Leaf Village · Hokage Monument',
        subtitle: 'Traditional shinobi village, crimson HQ & mountain overlook',
        duration: 11.5,
        camStart: new THREE.Vector3(-48, 30, -785),
        camEnd: new THREE.Vector3(36, 22, -945),
        lookStart: new THREE.Vector3(0, 6.0, -844),
        lookEnd: new THREE.Vector3(0, 18.0, -964),
      },
    ],
  });
  const [movieTourUi, setMovieTourUi] = useState({
    title: 'Fonima · Starlight Park',
    subtitle: 'Modern urban heart, central fountain & residential compounds',
    index: 0,
    total: 6,
    isPlaying: true,
    speed: 1,
  });

  // Dedicated Satellite Tactical Overhead state & refs
  const satellitePanRef = useRef({
    x: 0,
    z: 0,
    altitude: 130.0,
    targetAltitude: 130.0,
  });
  const [satelliteZoomUi, setSatelliteZoomUi] = useState(130);
  const lookPadContainerRef = useRef<HTMLDivElement | null>(null);
  const lookPadKnobRef = useRef<HTMLDivElement | null>(null);
  const lookPadCachedRectRef = useRef<DOMRect | null>(null);
  const [isLookPadActive, setIsLookPadActive] = useState(false);
  const lookPadPointerId = useRef<number | null>(null);
  const lookPadPrevPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Action & Camera control refs bridged directly to the 60FPS Three.js loop
  const triggerJumpRef = useRef<(() => void) | null>(null);
  const triggerSlideRef = useRef<(() => void) | null>(null);
  const snapBehindPlayerRef = useRef<(() => void) | null>(null);
  const applyCameraViewPresetRef = useRef<((mode: CameraViewMode) => void) | null>(null);
  const travelToSpotRef = useRef<((x: number, z: number, walkThere?: boolean) => void) | null>(null);
  const triggerBridgeFastTravelRef = useRef<
    ((targetCity?: 'neo_horizon' | 'gemini_city') => void) | null
  >(null);
  const [explorerZone, setExplorerZone] = useState<
    'gemini_city' | 'suspension_bridge' | 'neo_horizon' | 'shinobi_highway' | 'ninja_village'
  >('gemini_city');
  const explorerZoneRef = useRef<
    'gemini_city' | 'suspension_bridge' | 'neo_horizon' | 'shinobi_highway' | 'ninja_village'
  >('gemini_city');
  const [isBridgeHubOpen, setIsBridgeHubOpen] = useState(false);
  const [fastTravelStatus, setFastTravelStatus] = useState<{
    active: boolean;
    destinationLabel: string;
    progress: number;
  } | null>(null);
  const rotateDeltaRef = useRef<{ dAzimuth: number; dPolar: number }>({ dAzimuth: 0, dPolar: 0 });
  const continuousRotateDirRef = useRef<number>(0);
  const cameraViewModeRef = useRef<CameraViewMode>(cameraViewMode);
  cameraViewModeRef.current = cameraViewMode;
  const autoFollowCameraRef = useRef<boolean>(autoFollowCamera);
  autoFollowCameraRef.current = autoFollowCamera;
  const screenRotationRef = useRef<0 | 90 | -90>(screenRotation);
  screenRotationRef.current = screenRotation;

  const droneTouchThrustRef = useRef({ forward: 0, strafe: 0 });

  // Synchronize Camera Mode prop from App & SettingsModal
  useEffect(() => {
    if (cameraMode) {
      setCameraViewMode(cameraMode);
      cameraViewModeRef.current = cameraMode;
      applyCameraViewPresetRef.current?.(cameraMode);
      droneTouchThrustRef.current = { forward: 0, strafe: 0 };
      droneFlightRef.current.verticalVelocity = 0;
      if (cameraMode === 'drone') {
        droneFlightRef.current.active = false;
      }
    }
  }, [cameraMode]);

  const livePlayerPosRef = useRef({ x: 0, z: 0 });

  const switchCameraMode = (mode: CameraViewMode) => {
    setCameraViewMode(mode);
    cameraViewModeRef.current = mode;
    applyCameraViewPresetRef.current?.(mode);
    callbacksRef.current.onCameraModeChange?.(mode);
    droneTouchThrustRef.current = { forward: 0, strafe: 0 };
    droneFlightRef.current.verticalVelocity = 0;
    if (mode === 'drone') {
      droneFlightRef.current.active = false;
    }
  };

  const toggleMoviePlay = () => {
    const tour = movieTourRef.current;
    tour.isPlaying = !tour.isPlaying;
    setMovieTourUi((prev) => ({ ...prev, isPlaying: tour.isPlaying }));
  };

  const jumpSatelliteTo = (x: number, z: number, alt?: number) => {
    satellitePanRef.current.x = x;
    satellitePanRef.current.z = z;
    if (alt !== undefined) {
      satellitePanRef.current.targetAltitude = alt;
    }
  };

  // Refs for DOM-projected labels (updated at 60fps without React re-renders)
  const charLabelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const twoPlaceLabelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const playerLabelRef = useRef<HTMLDivElement | null>(null);
  const bridgeLabelRef = useRef<HTMLDivElement | null>(null);
  const cyberCarLabelRef = useRef<HTMLDivElement | null>(null);
  const busLabelRef = useRef<HTMLDivElement | null>(null);
  const busDepotLabelRef = useRef<HTMLDivElement | null>(null);

  // Rideable Cyberpunk Supercar ("Cyber-Valkyrie GT") State & 60FPS Refs
  const [isRidingCyberCar, setIsRidingCyberCar] = useState(false);
  const isRidingCyberCarRef = useRef(false);
  isRidingCyberCarRef.current = isRidingCyberCar;

  // Car ONLY moves when player sits inside it AND presses the Move / Drive button!
  const [isCyberCarMoving, setIsCyberCarMoving] = useState(false);
  const isCyberCarMovingRef = useRef(false);
  isCyberCarMovingRef.current = isCyberCarMoving;

  const [cyberCarDoorsOpen, setCyberCarDoorsOpen] = useState(false);
  const cyberCarDoorsOpenRef = useRef(false);
  cyberCarDoorsOpenRef.current = cyberCarDoorsOpen;

  const [cyberCarWingDeployed, setCyberCarWingDeployed] = useState(false);
  const cyberCarWingDeployedRef = useRef(false);
  cyberCarWingDeployedRef.current = cyberCarWingDeployed;

  const [cyberCarTelemetry, setCyberCarTelemetry] = useState<{
    speedKmh: number;
    gear: 'P' | 'D' | 'S+' | 'R';
    trafficLightWait: boolean;
  }>({
    speedKmh: 0,
    gear: 'P',
    trafficLightWait: false,
  });

  const [cyberCarCompanionId, setCyberCarCompanionId] = useState<string | null>(null);
  const cyberCarCompanionIdRef = useRef<string | null>(null);
  cyberCarCompanionIdRef.current = cyberCarCompanionId;

  const [cyberCarDriveMode, setCyberCarDriveMode] = useState<
    'grand_tour' | 'manual' | 'destination'
  >('manual');
  const cyberCarDriveModeRef = useRef<'grand_tour' | 'manual' | 'destination'>('manual');
  cyberCarDriveModeRef.current = cyberCarDriveMode;

  const [cyberCarDestLabel, setCyberCarDestLabel] = useState<string>(
    'Parked — Sit Inside & Press Move to Drive'
  );
  const cyberCarTargetPointRef = useRef<[number, number] | null>(null);
  const exitCyberCarActionRef = useRef<(() => void) | null>(null);
  const boardCyberCarActionRef = useRef<((companionId?: string | null) => void) | null>(null);
  const toggleCyberCarMoveRef = useRef<((forceMove?: boolean) => void) | null>(null);
  const summonCyberCarRef = useRef<(() => void) | null>(null);

  // 5-Passenger Autonomous Luxury Transit Bus ("Horizon Grand 5-Seater Coach") State & 60FPS Refs
  const [isRidingBus, setIsRidingBus] = useState(false);
  const isRidingBusRef = useRef(false);
  isRidingBusRef.current = isRidingBus;
  const boardBusActionRef = useRef<(() => void) | null>(null);
  const exitBusActionRef = useRef<(() => void) | null>(null);

  // Contextual Proximity Interaction State (benches/chairs, car, bus)
  const [contextualInteraction, setContextualInteraction] = useState<{
    type: 'none' | 'seat' | 'car' | 'bus';
    seatInfo?: (TwoPlaceSeatCoord & { id: string; spotId?: TwoPlaceSpotId }) | null;
  }>({ type: 'none' });
  const contextualInteractionKeyRef = useRef<string>('none');

  // Bus Engine ON/OFF & Dedicated Bus Parking Depot State (When stopped/parked, bus waits until turned ON!)
  const [isBusEngineOn, setIsBusEngineOn] = useState(true);
  const isBusEngineOnRef = useRef(true);
  isBusEngineOnRef.current = isBusEngineOn;

  const [isBusParked, setIsBusParked] = useState(false);
  const isBusParkedRef = useRef(false);
  isBusParkedRef.current = isBusParked;

  const [busDriveMode, setBusDriveMode] = useState<'auto_route' | 'manual'>('auto_route');
  const busDriveModeRef = useRef<'auto_route' | 'manual'>('auto_route');
  busDriveModeRef.current = busDriveMode;

  const [showBusStopMarkers, setShowBusStopMarkers] = useState(false);
  const showBusStopMarkersRef = useRef(false);
  showBusStopMarkersRef.current = showBusStopMarkers;

  const [isTransitMenuOpen, setIsTransitMenuOpen] = useState(false);
  const [isVehiclePanelCollapsed, setIsVehiclePanelCollapsed] = useState(false);
  const [isBusStopVisualizerOpen, setIsBusStopVisualizerOpen] = useState(false);
  const busStopLabelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const dispatchBusToStopRef = useRef<((stopId: string, instantPause?: boolean) => void) | null>(
    null
  );

  // Real 3D Traffic Lights State & Phase
  const [trafficSignalPhase, setTrafficSignalPhase] = useState<
    'ns_green' | 'ns_yellow' | 'ew_green' | 'ew_yellow'
  >('ns_green');
  const trafficSignalPhaseRef = useRef<
    'ns_green' | 'ns_yellow' | 'ew_green' | 'ew_yellow'
  >('ns_green');
  trafficSignalPhaseRef.current = trafficSignalPhase;

  const [busUiStatus, setBusUiStatus] = useState<{
    passengerIds: string[];
    phase:
      | 'driving'
      | 'braking'
      | 'doors_open'
      | 'parked'
      | 'parked_depot'
      | 'red_light'
      | 'stopped_red_light';
    stopName: string;
    activeStopId?: string | null;
    nextStopId?: string | null;
    speedKmh: number;
  }>({
    passengerIds: [],
    phase: 'driving',
    stopName: 'Fonima ↔ Vision City Loop',
    activeStopId: null,
    nextStopId: 'stop_cafe',
    speedKmh: 44,
  });
  const busUiStatusRef = useRef(busUiStatus);
  busUiStatusRef.current = busUiStatus;
  // Start with 0 pre-teleported passengers: NPCs can ONLY get in the bus when physically close (<= 9.5m) to the bus!
  const busPassengersRef = useRef<string[]>([]);
  const triggerBusStopNowRef = useRef<(() => void) | null>(null);
  const stopAndParkBusRef = useRef<(() => void) | null>(null);
  const parkBusAtDepotRef = useRef<((instant?: boolean) => void) | null>(null);
  const startBusEngineRef = useRef<(() => void) | null>(null);
  const honkBusHornRef = useRef<(() => void) | null>(null);
  const boardAllFiveBusRef = useRef<(() => void) | null>(null);

  const playerSittingSpotRef = useRef(playerSittingSpot);
  playerSittingSpotRef.current = playerSittingSpot;

  // Keep latest props in refs for the 60fps animation loop
  const charactersRef = useRef<AICharacter[]>(characters);
  charactersRef.current = characters;

  const createdObjectsRef = useRef<CreatedWorldObject[]>(createdObjects);
  createdObjectsRef.current = createdObjects;

  const explorerRef = useRef<ExplorerProfile>(explorerProfile);
  explorerRef.current = explorerProfile;

  const playerEmoteRef = useRef<EmoteType>(playerEmote);
  playerEmoteRef.current = playerEmote;

  const playerAutoTargetRef = useRef<{
    x: number;
    z: number;
    targetId?: string;
    label?: string;
  } | null>(playerAutoTarget);
  playerAutoTargetRef.current = playerAutoTarget;

  const playerActiveBubbleRef = useRef<string | null>(playerActiveBubble);
  playerActiveBubbleRef.current = playerActiveBubble;

  const insideHouseModeRef = useRef<boolean>(insideHouseMode);
  insideHouseModeRef.current = insideHouseMode;

  const selectedCharIdRef = useRef<string | null>(selectedCharacterId);
  selectedCharIdRef.current = selectedCharacterId;

  const selectedBuildingIdRef = useRef<BuildingId | null>(selectedBuildingId);
  selectedBuildingIdRef.current = selectedBuildingId;

  const gameHourRef = useRef<number>(gameHour);
  gameHourRef.current = gameHour;

  const timePhaseRef = useRef<TimePhase>(timePhase);
  timePhaseRef.current = timePhase;

  const weatherRef = useRef<WeatherType>(weather);
  weatherRef.current = weather;

  const weatherIntensityRef = useRef<WeatherIntensity>(weatherIntensity);
  weatherIntensityRef.current = weatherIntensity;

  const qualityRef = useRef<GraphicsQuality>(graphicsQuality);
  qualityRef.current = graphicsQuality;

  const joystickRef = useRef<{ x: number; y: number }>(joystickVector);
  joystickRef.current = joystickVector;

  const cameraOverrideRef = useRef<{ x: number; z: number } | null>(cameraTargetOverride);
  cameraOverrideRef.current = cameraTargetOverride;

  const activeGpsRouteRef = useRef<GpsRoute | null>(activeGpsRoute);
  activeGpsRouteRef.current = activeGpsRoute;

  const isCarAutopilotActiveRef = useRef<boolean>(isCarAutopilotActive);
  isCarAutopilotActiveRef.current = isCarAutopilotActive;

  const isAssetPreviewOpenRef = useRef<boolean>(isAssetPreviewOpen);
  isAssetPreviewOpenRef.current = isAssetPreviewOpen;

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);

  const callbacksRef = useRef({
    onSelectCharacter,
    onSelectExplorer,
    onSelectBuilding,
    onSelectCreatedObject,
    onPlayerPositionChange,
    onPlayerAutoTargetReached,
    onClearCameraOverride,
    onSelectTwoPlaceSpot,
    onSelectSeat,
    onPlayerStandUp,
    onBusStatusUpdate,
    onVehicleTransitEvent,
    onCarRidingChange,
    onStartCarAutopilot,
    onStopCarAutopilot,
    onOpenWorldMap,
    onVehiclePositionsChange,
    onCameraModeChange,
    onAssetPreviewSnapshot,
  });
  callbacksRef.current = {
    onSelectCharacter,
    onSelectExplorer,
    onSelectBuilding,
    onSelectCreatedObject,
    onPlayerPositionChange,
    onPlayerAutoTargetReached,
    onClearCameraOverride,
    onSelectTwoPlaceSpot,
    onSelectSeat,
    onPlayerStandUp,
    onBusStatusUpdate,
    onVehicleTransitEvent,
    onCarRidingChange,
    onStartCarAutopilot,
    onStopCarAutopilot,
    onOpenWorldMap,
    onVehiclePositionsChange,
    onCameraModeChange,
    onAssetPreviewSnapshot,
  };

  // Dynamically apply Graphics Quality changes (Low / Medium / High) without recreating the scene
  useEffect(() => {
    const renderer = rendererRef.current;
    const dirLight = dirLightRef.current;
    if (!renderer || !dirLight) return;

    const isMobileClient =
      typeof navigator !== 'undefined' &&
      (/Mobi|Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent) ||
        (navigator.maxTouchPoints && navigator.maxTouchPoints > 2));
    const dpr = window.devicePixelRatio || 1;
    const targetDpr = isMobileClient
      ? graphicsQuality === 'low'
        ? Math.min(dpr, 1.0)
        : graphicsQuality === 'medium'
        ? Math.min(dpr, 1.25)
        : Math.min(dpr, 1.5)
      : graphicsQuality === 'low'
      ? Math.min(dpr, 1.25)
      : graphicsQuality === 'medium'
      ? Math.min(dpr, 1.6)
      : Math.min(dpr, 2.0);

    renderer.setPixelRatio(targetDpr);
    if (graphicsQuality === 'low') {
      renderer.shadowMap.enabled = false;
      dirLight.castShadow = false;
    } else {
      renderer.shadowMap.enabled = true;
      dirLight.castShadow = true;
      const shadowRes = isMobileClient
        ? graphicsQuality === 'high'
          ? 1024
          : 768
        : graphicsQuality === 'high'
        ? 1536
        : 1024;
      dirLight.shadow.mapSize.width = shadowRes;
      dirLight.shadow.mapSize.height = shadowRes;
    }
    renderer.shadowMap.needsUpdate = true;
  }, [graphicsQuality]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // South Harbor Beach pure coastal contour & elevation helpers (shared across mesh, walking & signboards)
    const SOUTH_BEACH_ANG_MIN = 0.34;
    const SOUTH_BEACH_ANG_MAX = 2.80;

    const getSouthHarborArcWeight = (ang: number): number => {
      if (ang <= SOUTH_BEACH_ANG_MIN || ang >= SOUTH_BEACH_ANG_MAX) return 0;
      const inT = THREE.MathUtils.smoothstep(ang, SOUTH_BEACH_ANG_MIN, SOUTH_BEACH_ANG_MIN + 0.22);
      const outT = 1 - THREE.MathUtils.smoothstep(ang, SOUTH_BEACH_ANG_MAX - 0.22, SOUTH_BEACH_ANG_MAX);
      return inT * outT;
    };

    const getSouthHarborGrassEdgeRadius = (ang: number): number => {
      const w = getSouthHarborArcWeight(ang);
      if (w <= 0) return 64.8;
      const coveDepth =
        8.9 - 1.05 * Math.cos((ang - Math.PI / 2) * 2.2) + 0.65 * Math.sin(ang * 3.1);
      // Keep natural coastal headland rise around the Southeast Lighthouse (ang ≈ 0.808)
      const lhDiff = (ang - 0.808) / 0.14;
      const headlandBump = 4.4 * Math.exp(-lhDiff * lhDiff);
      return 64.8 - w * coveDepth + headlandBump * w;
    };

    const getSouthHarborShoreRadius = (ang: number): number => {
      const coveCurve =
        72.6 + 1.55 * Math.cos((ang - Math.PI / 2) * 2.0) - 0.85 * Math.sin((ang - 1.1) * 3.2);
      const lhDiff = (ang - 0.808) / 0.16;
      const headlandPoint = 2.1 * Math.exp(-lhDiff * lhDiff);
      return coveCurve + headlandPoint;
    };

    const getSouthHarborBeachElevation = (x: number, z: number): number => {
      if (z <= 5) return 0;
      const r = Math.hypot(x, z);
      const ang = Math.atan2(z, x);
      const w = getSouthHarborArcWeight(ang);
      if (w <= 0.0001) return 0;

      const rGrass = getSouthHarborGrassEdgeRadius(ang);
      const rBerm = rGrass + 2.3;
      const rShore = getSouthHarborShoreRadius(ang);
      const rToe = rShore + 9.5;

      if (r <= rGrass - 2.6) return 0.02;

      let y = 0.02;
      if (r < rBerm) {
        const t = THREE.MathUtils.smoothstep(r, rGrass - 2.6, rBerm);
        y = THREE.MathUtils.lerp(0.02, 0.075, t);
      } else if (r <= rShore) {
        const t = (r - rBerm) / Math.max(0.5, rShore - rBerm);
        const ripple = Math.sin(t * Math.PI * 3.0 + ang * 4.0) * 0.014 * Math.sin(t * Math.PI);
        y = THREE.MathUtils.lerp(0.075, -0.85, Math.pow(t, 1.12)) + ripple;
      } else if (r <= rToe) {
        const t = (r - rShore) / Math.max(0.5, rToe - rShore);
        y = THREE.MathUtils.lerp(-0.85, -1.75, THREE.MathUtils.smoothstep(t, 0, 1));
      } else {
        y = -1.75;
      }

      // Keep South Harbor Promenade road/sidewalk base cleanly clear of overlapping sand
      if (Math.abs(x) < 2.75 && z < 56.6) {
        const promFlatten = 1 - THREE.MathUtils.smoothstep(Math.abs(x), 2.1, 2.75);
        y = THREE.MathUtils.lerp(y, 0.015, promFlatten);
      }

      // Keep grounded coastal headland plateau under the Lighthouse (44, 46)
      const dLH = Math.hypot(x - 44, z - 46);
      if (dLH < 9.5) {
        const lhBlend = 1 - THREE.MathUtils.smoothstep(dLH, 4.8, 9.5);
        y = THREE.MathUtils.lerp(y, 0.0, lhBlend);
      }

      return THREE.MathUtils.lerp(0.02, y, w);
    };

    // Beach signboard & lighthouse foot-collision obstacles in South Harbor Beach
    const southBeachObstacles: [number, number, number][] = [
      [44, 46, 4.5], // Lighthouse rock base
      [-5.2, 52.0, 1.85], // Sign 1: Main Beach Entrance
      [5.4, 32.5, 1.8], // Sign 2: Promenade Mid Billboard
      [5.2, 54.4, 1.55], // Sign 3: Pier Entrance Stand
      [38.0, 51.0, 1.55], // Sign 4: Lighthouse Vista Stand
      [-5.4, 17.5, 1.8], // Sign 5: Roadside Approach Billboard
      [-20.5, 45.2, 1.0], // Sign 6: West Coastal Trail Totem
    ];

    const resolveSouthBeachObstacleCollision = (
      px: number,
      pz: number,
      collisionRadius: number
    ): { x: number; z: number } => {
      let rx = px;
      let rz = pz;
      for (const [ox, oz, orad] of southBeachObstacles) {
        const dx = rx - ox;
        const dz = rz - oz;
        const dist = Math.hypot(dx, dz);
        const minD = orad + collisionRadius;
        if (dist < minD) {
          if (dist < 0.001) {
            rx = ox;
            rz = oz + minD;
          } else {
            rx = ox + (dx / dist) * minD;
            rz = oz + (dz / dist) * minD;
          }
        }
      }
      return { x: rx, z: rz };
    };

    function clampToWalkableWorld(
      rawX: number,
      rawZ: number,
      collisionRadius = 0.36
    ): { x: number; z: number } {
      // Direct J-Tech to Konoha Express Skybridge corridor check
      if (getSkybridgeSurfaceInfo(rawX, rawZ, 5.4 + collisionRadius).onDeck) {
        return { x: rawX, z: rawZ };
      }
      // Sunlit Bay Island Access Causeway & walkable Sunlit Bay Island
      if (
        getIslandCausewaySurfaceInfo(rawX, rawZ).onCauseway ||
        (Math.abs(rawX - 198) <= 4.6 + collisionRadius && rawZ <= -47 && rawZ >= -106)
      ) {
        return { x: rawX, z: rawZ };
      }
      if (isPointOnSunlitIsland(rawX, rawZ, -(0.8 + collisionRadius))) {
        return { x: rawX, z: rawZ };
      }
      if (rawX >= 170 && rawX <= 202 && rawZ <= -42 && rawZ >= -53) {
        return { x: rawX, z: rawZ };
      }
      if (rawZ <= -788 && rawZ >= -974 && Math.abs(rawX) <= 114) {
        return { x: rawX, z: rawZ };
      }
      if (rawZ <= -35 && rawZ >= -794 && Math.abs(rawX) <= 46) {
        return { x: rawX, z: rawZ };
      }
      if (Math.abs(rawX) < 2.6 && rawZ >= 55 && rawZ <= 79) {
        return { x: rawX, z: rawZ };
      }
      if (rawX >= 55 && rawX <= 143 && Math.abs(rawZ) <= 5.0) {
        return { x: rawX, z: rawZ };
      }
      const distCity1 = Math.hypot(rawX, rawZ);
      const angCity1 = Math.atan2(rawZ, rawX);
      const inSouthBeachSector =
        rawZ > 10 && angCity1 >= SOUTH_BEACH_ANG_MIN + 0.04 && angCity1 <= SOUTH_BEACH_ANG_MAX - 0.04;
      if (inSouthBeachSector && distCity1 <= 76) {
        const beachWalkMaxR = getSouthHarborShoreRadius(angCity1) - (0.55 + collisionRadius);
        const clampedR = Math.min(distCity1, beachWalkMaxR);
        const bx = distCity1 > 0.001 ? (rawX / distCity1) * clampedR : rawX;
        const bz = distCity1 > 0.001 ? (rawZ / distCity1) * clampedR : rawZ;
        const comp = resolveVisionsCompoundCollision(bx, bz, collisionRadius);
        return resolveSouthBeachObstacleCollision(comp.x, comp.z, collisionRadius);
      }
      if (distCity1 <= 63.5) {
        const comp = resolveVisionsCompoundCollision(rawX, rawZ, collisionRadius);
        return resolveSouthBeachObstacleCollision(comp.x, comp.z, collisionRadius);
      }
      const distCity2 = Math.hypot(rawX - 198, rawZ);
      if (distCity2 <= 58.8) {
        return { x: rawX, z: rawZ };
      }
      if (rawX >= 165 && rawZ <= -88 && rawZ >= -185) {
        return clampPointToSunlitIsland(rawX, rawZ, 1.0 + collisionRadius);
      }
      if (rawZ < -55 && rawZ > -785) {
        return {
          x: THREE.MathUtils.clamp(rawX, -46, 46),
          z: rawZ,
        };
      }
      if (rawZ <= -785) {
        return {
          x: THREE.MathUtils.clamp(rawX, -114, 114),
          z: THREE.MathUtils.clamp(rawZ, -974, -788),
        };
      }
      if (rawX > 58 && rawX < 140 && Math.abs(rawZ) < 18) {
        return {
          x: rawX,
          z: THREE.MathUtils.clamp(rawZ, -4.95, 4.95),
        };
      }
      if (rawX >= 100) {
        const ang2 = Math.atan2(rawZ, rawX - 198);
        return {
          x: 198 + Math.cos(ang2) * 58.8,
          z: Math.sin(ang2) * 58.8,
        };
      }
      const edgeR = inSouthBeachSector
        ? getSouthHarborShoreRadius(angCity1) - (0.55 + collisionRadius)
        : 63.5;
      const comp = resolveVisionsCompoundCollision(
        Math.cos(angCity1) * edgeR,
        Math.sin(angCity1) * edgeR,
        collisionRadius
      );
      return resolveSouthBeachObstacleCollision(comp.x, comp.z, collisionRadius);
    }

    function getBridgeSurfaceElevation(px: number, pz: number): number {
      if (px > 55 && px < 143 && Math.abs(pz) <= 5.6) {
        if (px < 60) return ((px - 55) / 5) * 0.22;
        if (px > 138) return ((143 - px) / 5) * 0.22;
        return 0.22;
      }
      const sb = getSkybridgeSurfaceInfo(px, pz, 5.8);
      if (sb.onDeck) {
        return sb.y;
      }
      const cw = getIslandCausewaySurfaceInfo(px, pz);
      if (cw.onCauseway) {
        return cw.y;
      }
      // South Harbor Boardwalk Pier deck & Promenade-to-Pier ramp
      if (Math.abs(px) <= 2.6 && pz >= 55.2 && pz <= 80.2) {
        if (pz < 56.2) {
          return THREE.MathUtils.lerp(0.095, 0.23, (pz - 55.2) / 1.0);
        }
        return 0.23;
      }
      // South Harbor Beach gentle sandy slope & Lighthouse headland
      if (pz > 8 && px * px + pz * pz > 50 * 50) {
        if (Math.abs(px) <= 2.58 && pz <= 55.2) {
          return 0;
        }
        return getSouthHarborBeachElevation(px, pz);
      }
      return 0;
    }

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#68a8e8');
    scene.fog = new THREE.FogExp2('#68a8e8', 0.0024);

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.5,
      2200
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    rendererRef.current = renderer;

    const isMobileClient =
      typeof navigator !== 'undefined' &&
      (/Mobi|Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent) ||
        (navigator.maxTouchPoints && navigator.maxTouchPoints > 2));
    const dpr = window.devicePixelRatio || 1;
    const initialDpr = isMobileClient
      ? qualityRef.current === 'low'
        ? Math.min(dpr, 1.0)
        : qualityRef.current === 'medium'
        ? Math.min(dpr, 1.25)
        : Math.min(dpr, 1.5)
      : qualityRef.current === 'low'
      ? Math.min(dpr, 1.25)
      : qualityRef.current === 'medium'
      ? Math.min(dpr, 1.6)
      : Math.min(dpr, 2.0);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(initialDpr);
    renderer.shadowMap.enabled = qualityRef.current !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // 2. High-Definition Procedural PBR Textures & Sky Environment Reflection Map
    const skyEnvTex = createSkyEnvTexture();
    scene.environment = skyEnvTex;

    // 2b. Isolated 3D Asset Preview Stage (shares existing WebGLRenderer without touching the world scene)
    const previewScene = new THREE.Scene();
    previewScene.background = new THREE.Color('#0f172a');
    previewScene.environment = skyEnvTex;

    const previewCamera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.05,
      250
    );

    const previewHemiLight = new THREE.HemisphereLight('#f8fafc', '#1e293b', 1.2);
    previewHemiLight.position.set(0, 12, 0);
    previewScene.add(previewHemiLight);

    const previewKeyLight = new THREE.DirectionalLight('#fffbeb', 1.85);
    previewKeyLight.position.set(4.5, 7.5, 5.5);
    previewScene.add(previewKeyLight);

    const previewRimLight = new THREE.DirectionalLight('#38bdf8', 0.95);
    previewRimLight.position.set(-5.0, 4.5, -5.0);
    previewScene.add(previewRimLight);

    const previewGrid = new THREE.GridHelper(10, 20, '#334155', '#1e293b');
    previewScene.add(previewGrid);

    const previewPedestalGeo = new THREE.CylinderGeometry(1.5, 1.65, 0.14, 48);
    const previewPedestalMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.45,
      metalness: 0.35,
    });
    const previewPedestal = new THREE.Mesh(previewPedestalGeo, previewPedestalMat);
    previewPedestal.position.y = -0.07;
    previewScene.add(previewPedestal);

    const previewPedestalRingGeo = new THREE.RingGeometry(1.46, 1.5, 48);
    const previewPedestalRingMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const previewPedestalRing = new THREE.Mesh(previewPedestalRingGeo, previewPedestalRingMat);
    previewPedestalRing.rotation.x = -Math.PI / 2;
    previewPedestalRing.position.y = 0.002;
    previewScene.add(previewPedestalRing);

    const previewModelHolder = new THREE.Group();
    previewScene.add(previewModelHolder);

    const previewOrbit = {
      azimuth: 0.45,
      polar: 1.18,
      distance: 4.2,
      defaultDistance: 4.2,
      targetY: 0.9,
      defaultTargetY: 0.9,
      autoRotate: true,
    };

    let previewInstance: InstantiatedAsset | null = null;
    let previewAnimationManager: GltfAnimationManager | null = null;
    let previewSkeletonHelper: THREE.SkeletonHelper | null = null;
    let previewShowSkeleton = false;
    let previewWireframe = false;
    let previewLoadToken = 0;

    const createEmptyPreviewSnapshot = (): AssetPreviewSnapshot => ({
      isOpen: isAssetPreviewOpenRef.current,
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
      showSkeleton: previewShowSkeleton,
      autoRotate: previewOrbit.autoRotate,
      wireframe: previewWireframe,
      compatibilityNotes: [],
    });

    let previewState: AssetPreviewSnapshot = createEmptyPreviewSnapshot();

    const emitPreviewSnapshot = () => {
      callbacksRef.current.onAssetPreviewSnapshot?.({
        ...previewState,
        isOpen: isAssetPreviewOpenRef.current,
        boneNames: [...previewState.boneNames],
        clips: [...previewState.clips],
        playback: { ...previewState.playback },
        compatibilityNotes: [...previewState.compatibilityNotes],
      });
    };

    const applyWireframeToPreview = (enabled: boolean) => {
      if (!previewInstance) return;
      previewInstance.modelRoot.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            if ('wireframe' in mat) {
              (mat as THREE.MeshStandardMaterial).wireframe = enabled;
            }
          }
        }
      });
    };

    const clearActivePreviewResources = (evictCache: boolean) => {
      if (previewAnimationManager) {
        previewAnimationManager.dispose();
        previewAnimationManager = null;
      }
      if (previewSkeletonHelper) {
        previewScene.remove(previewSkeletonHelper);
        previewSkeletonHelper.dispose();
        previewSkeletonHelper = null;
      }
      if (previewInstance) {
        const cacheKey = previewInstance.cacheKey;
        previewModelHolder.remove(previewInstance.root);
        disposeObject3DResources(previewInstance.root, {
          disposeGeometriesAndMaterials: false,
          disposeMaterialsOnly: true,
        });
        previewInstance = null;
        if (evictCache) {
          gltfAssetLoader.evictCachedAsset(cacheKey);
        }
      }
    };

    const previewController: AssetPreviewController = {
      loadAssetForPreview: async (entry: AssetManifestEntry) => {
        if (entry.category.startsWith('animation_')) {
          if (previewInstance && previewAnimationManager) {
            await previewController.loadSeparateAnimationForPreview(entry);
            return;
          }
          previewState = {
            ...createEmptyPreviewSnapshot(),
            activeAssetId: entry.id,
            activeAssetName: entry.name,
            activeAssetPath: entry.path,
            status: 'error',
            errorMessage:
              'Standalone animation file selected. Load a character or vehicle model first, then click Attach Anim on this file.',
          };
          emitPreviewSnapshot();
          return;
        }

        const myToken = ++previewLoadToken;
        clearActivePreviewResources(false);

        previewState = {
          ...createEmptyPreviewSnapshot(),
          activeAssetId: entry.id,
          activeAssetName: entry.name,
          activeAssetPath: entry.path,
          status: 'loading',
          progress: 0.05,
        };
        emitPreviewSnapshot();

        try {
          const template = await gltfAssetLoader.loadTemplate(entry.path, {
            onProgress: (fraction) => {
              if (myToken !== previewLoadToken) return;
              previewState = {
                ...previewState,
                progress: Math.max(0.05, Math.min(0.98, fraction)),
              };
              emitPreviewSnapshot();
            },
          });

          if (myToken !== previewLoadToken) return;

          const defaultTargetHeight = entry.category.startsWith('character_')
            ? 1.75
            : entry.category.startsWith('vehicle_')
            ? 1.85
            : undefined;

          const instance = gltfAssetLoader.instantiateFromTemplate(template, {
            targetHeightMeters: entry.targetHeightMeters ?? defaultTargetHeight,
            scale: entry.scale ?? 1,
            groundAtZero: true,
            centerXZ: true,
            castShadow: true,
            receiveShadow: true,
            cloneMaterials: true,
          });

          if (myToken !== previewLoadToken) {
            disposeObject3DResources(instance.root, {
              disposeGeometriesAndMaterials: false,
              disposeMaterialsOnly: true,
            });
            return;
          }

          previewInstance = instance;
          previewModelHolder.add(instance.root);
          applyWireframeToPreview(previewWireframe);

          const maxDim = Math.max(
            0.8,
            instance.bounds.scaledSize.x,
            instance.bounds.scaledSize.y,
            instance.bounds.scaledSize.z
          );
          const fitDist = THREE.MathUtils.clamp(maxDim * 2.15, 2.2, 18.0);
          const fitTargetY = Math.max(0.35, instance.bounds.scaledSize.y * 0.5);
          previewOrbit.azimuth = 0.45;
          previewOrbit.polar = 1.18;
          previewOrbit.distance = fitDist;
          previewOrbit.defaultDistance = fitDist;
          previewOrbit.targetY = fitTargetY;
          previewOrbit.defaultTargetY = fitTargetY;

          if (instance.boneNames.length > 0 || instance.skinnedMeshCount > 0) {
            previewSkeletonHelper = new THREE.SkeletonHelper(instance.modelRoot);
            previewSkeletonHelper.visible = previewShowSkeleton;
            previewScene.add(previewSkeletonHelper);
          }

          previewAnimationManager = new GltfAnimationManager(
            instance.modelRoot,
            instance.clips,
            entry.name
          );
          const clips = previewAnimationManager.listClips();
          if (clips.length > 0) {
            previewAnimationManager.play(clips[0].name, {
              loopMode: 'repeat',
              speed: 1.0,
              crossFadeSec: 0,
            });
          }

          previewState = {
            ...previewState,
            status: 'ready',
            progress: 1,
            errorMessage: null,
            bounds: instance.bounds,
            meshCount: instance.meshCount,
            skinnedMeshCount: instance.skinnedMeshCount,
            materialCount: instance.materialCount,
            textureCount: instance.textureCount,
            triangleCount: instance.triangleCount,
            boneNames: instance.boneNames,
            clips,
            playback: previewAnimationManager.getPlaybackState(),
            compatibilityNotes:
              clips.length > 0
                ? [`Loaded ${clips.length} embedded animation clip(s).`]
                : ['Static model loaded (no embedded animation clips found).'],
          };
          emitPreviewSnapshot();
        } catch (err) {
          if (myToken !== previewLoadToken) return;
          previewState = {
            ...createEmptyPreviewSnapshot(),
            activeAssetId: entry.id,
            activeAssetName: entry.name,
            activeAssetPath: entry.path,
            status: 'error',
            progress: 0,
            errorMessage: err instanceof Error ? err.message : String(err),
          };
          emitPreviewSnapshot();
        }
      },

      loadSeparateAnimationForPreview: async (animEntry: AssetManifestEntry) => {
        if (!previewInstance || !previewAnimationManager) {
          previewState = {
            ...previewState,
            compatibilityNotes: [
              'Load a character or vehicle model first before attaching a separate animation file.',
              ...previewState.compatibilityNotes,
            ].slice(0, 8),
          };
          emitPreviewSnapshot();
          return null;
        }

        try {
          const { clips } = await gltfAssetLoader.loadAnimationClips(animEntry.path);
          if (clips.length === 0) {
            previewState = {
              ...previewState,
              compatibilityNotes: [
                `No animation clips found inside "${animEntry.path}".`,
                ...previewState.compatibilityNotes,
              ].slice(0, 8),
            };
            emitPreviewSnapshot();
            return null;
          }

          let primaryReport: SkeletonCompatibilityReport | null = null;
          let firstAttachedClipName: string | null = null;
          const newNotes: string[] = [];

          for (const clip of clips) {
            const { attachedName, report } = previewAnimationManager.attachExternalClip(
              clip,
              animEntry.name
            );
            if (!primaryReport) primaryReport = report;
            if (attachedName && !firstAttachedClipName) {
              firstAttachedClipName = attachedName;
            }
            newNotes.push(`[${animEntry.name}] ${report.message}`);
          }

          if (firstAttachedClipName) {
            previewAnimationManager.play(firstAttachedClipName, {
              loopMode: previewState.playback.loopMode,
              speed: previewState.playback.speed,
              crossFadeSec: 0.25,
            });
          }

          previewState = {
            ...previewState,
            clips: previewAnimationManager.listClips(),
            playback: previewAnimationManager.getPlaybackState(),
            compatibilityNotes: [...newNotes, ...previewState.compatibilityNotes].slice(0, 8),
          };
          emitPreviewSnapshot();
          return primaryReport;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          previewState = {
            ...previewState,
            compatibilityNotes: [`Failed loading "${animEntry.path}": ${msg}`, ...previewState.compatibilityNotes].slice(0, 8),
          };
          emitPreviewSnapshot();
          return null;
        }
      },

      unloadPreview: (evictCache = true) => {
        previewLoadToken++;
        clearActivePreviewResources(evictCache);
        previewState = createEmptyPreviewSnapshot();
        emitPreviewSnapshot();
      },

      playClip: (clipName, options) => {
        if (!previewAnimationManager) return;
        previewAnimationManager.play(clipName, options);
        previewState = {
          ...previewState,
          playback: previewAnimationManager.getPlaybackState(),
        };
        emitPreviewSnapshot();
      },

      stopClip: () => {
        if (!previewAnimationManager) return;
        previewAnimationManager.stop();
        previewState = {
          ...previewState,
          playback: previewAnimationManager.getPlaybackState(),
        };
        emitPreviewSnapshot();
      },

      togglePauseClip: () => {
        if (!previewAnimationManager) return;
        previewAnimationManager.togglePause();
        previewState = {
          ...previewState,
          playback: previewAnimationManager.getPlaybackState(),
        };
        emitPreviewSnapshot();
      },

      setPlaybackSpeed: (speed: number) => {
        if (!previewAnimationManager) return;
        previewAnimationManager.setSpeed(speed);
        previewState = {
          ...previewState,
          playback: previewAnimationManager.getPlaybackState(),
        };
        emitPreviewSnapshot();
      },

      setLoopMode: (mode: AnimationLoopMode) => {
        if (!previewAnimationManager) return;
        previewAnimationManager.setLoopMode(mode);
        previewState = {
          ...previewState,
          playback: previewAnimationManager.getPlaybackState(),
        };
        emitPreviewSnapshot();
      },

      setShowSkeleton: (show: boolean) => {
        previewShowSkeleton = show;
        if (previewSkeletonHelper) {
          previewSkeletonHelper.visible = show;
        }
        previewState = { ...previewState, showSkeleton: show };
        emitPreviewSnapshot();
      },

      setAutoRotate: (autoRotate: boolean) => {
        previewOrbit.autoRotate = autoRotate;
        previewState = { ...previewState, autoRotate };
        emitPreviewSnapshot();
      },

      setWireframe: (wireframe: boolean) => {
        previewWireframe = wireframe;
        applyWireframeToPreview(wireframe);
        previewState = { ...previewState, wireframe };
        emitPreviewSnapshot();
      },

      resetCamera: () => {
        previewOrbit.azimuth = 0.45;
        previewOrbit.polar = 1.18;
        previewOrbit.distance = previewOrbit.defaultDistance;
        previewOrbit.targetY = previewOrbit.defaultTargetY;
      },

      getSnapshot: () => ({
        ...previewState,
        isOpen: isAssetPreviewOpenRef.current,
        boneNames: [...previewState.boneNames],
        clips: [...previewState.clips],
        playback: { ...previewState.playback },
        compatibilityNotes: [...previewState.compatibilityNotes],
      }),
    };

    if (assetPreviewControllerRef) {
      assetPreviewControllerRef.current = previewController;
    }

    const grassTex = createGrassTexture();
    const neoCityGroundTex = createNeoCityGroundTexture();
    const glassCurtainTex = createGlassCurtainWallTexture();
    const asphaltTex = createAsphaltTexture();
    const sidewalkTex = createPaverTexture('#dbe4ef', '#94a3b8');
    const plazaTex = createPaverTexture('#e2e8f0', '#cbd5e1');
    const waterNormalTex = createWaterNormalTexture();
    const sandTex = createSandTexture();
    const cliffRockTex = createCliffRockTexture();
    const woodDeckTex = createWoodPlankTexture('#9a5822');
    const barkTex = createTreeBarkTexture('#6b4423');
    const pineBarkTex = createTreeBarkTexture('#4a2c11');
    const pineFoliageTex = createFoliageTexture('pine');
    const oakFoliageTex = createFoliageTexture('oak');
    const sakuraFoliageTex = createFoliageTexture('sakura');
    const aoShadowTex = createContactAOShadowTexture();
    const tireTreadTex = createTireTreadTexture();

    // Helper to place ambient occlusion contact shadow beneath structures
    const addContactShadow = (parent: THREE.Object3D, width: number, depth: number, opacity = 0.55) => {
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(width, depth),
        new THREE.MeshBasicMaterial({
          map: aoShadowTex,
          transparent: true,
          depthWrite: false,
          opacity,
        })
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = 0.025;
      parent.add(plane);
    };

    // 3. Cinematic 3-Point Lighting & Sky Dome System (Key Sun/Moon + Hemisphere Bounce + Rim Backlight)
    const hemiLight = new THREE.HemisphereLight('#fffbeb', '#4d9c46', 1.12);
    hemiLight.position.set(0, 65, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#fff7ed', 1.68);
    dirLightRef.current = dirLight;
    dirLight.position.set(36, 48, 28);
    dirLight.castShadow = qualityRef.current !== 'low';
    const shadowRes = isMobileClient
      ? qualityRef.current === 'high'
        ? 1024
        : 768
      : qualityRef.current === 'high'
      ? 1536
      : 1024;
    dirLight.shadow.mapSize.width = shadowRes;
    dirLight.shadow.mapSize.height = shadowRes;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 160;
    const shadowBound = isMobileClient ? 44 : 52;
    dirLight.shadow.camera.left = -shadowBound;
    dirLight.shadow.camera.right = shadowBound;
    dirLight.shadow.camera.top = shadowBound;
    dirLight.shadow.camera.bottom = -shadowBound;
    dirLight.shadow.bias = -0.0004;
    scene.add(dirLight);
    scene.add(dirLight.target);

    // Subtle Rim / Back Fill Light to accentuate 3D contours of faces, hair, and 5-finger hands
    const rimLight = new THREE.DirectionalLight('#bae6fd', 0.52);
    rimLight.position.set(-34, 28, -32);
    scene.add(rimLight);

    // Sun / Moon Celestial Disc in Sky
    const celestialOrbMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      fog: false,
      transparent: true,
      opacity: 1.0,
    });
    const celestialOrb = new THREE.Mesh(new THREE.SphereGeometry(3.6, 20, 20), celestialOrbMat);
    scene.add(celestialOrb);

    // High-Altitude Overcast / Storm Cloud Canopy Layer (visible during Cloudy & Rainy across the entire world)
    const cloudCanopyTex = createCloudCanopyTexture();
    const cloudCanopyMat = new THREE.MeshBasicMaterial({
      map: cloudCanopyTex,
      color: '#cbd5e1',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
    });
    const cloudCanopyMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      cloudCanopyMat
    );
    cloudCanopyMesh.rotation.x = Math.PI / 2;
    cloudCanopyMesh.position.set(0, 44, 0);
    cloudCanopyMesh.visible = false;
    scene.add(cloudCanopyMesh);

    // Drifting Volumetric 3D Cloud Clusters (World-wrapping around camera focus across all 3 cities)
    const cloudsGroup = new THREE.Group();
    scene.add(cloudsGroup);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.96,
      metalness: 0,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const cloudExtraMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.96,
      metalness: 0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sharedCloudPuffGeo = new THREE.SphereGeometry(1, 10, 8);
    const cloudCoords: [number, number, number, number, boolean][] = [
      [-55, 31, -58, 1.5, false],
      [42, 33, -46, 1.35, false],
      [-34, 32, 48, 1.3, false],
      [52, 30, 36, 1.45, false],
      [0, 35, -68, 1.65, false],
      [-64, 29, 14, 1.4, false],
      [66, 31, -10, 1.4, false],
      [18, 34, 62, 1.35, false],
      // Extra overcast & storm cloud clusters that swell in during Cloudy / Rainy
      [-18, 29, -22, 1.7, true],
      [24, 28, 18, 1.65, true],
      [-48, 30, -18, 1.75, true],
      [44, 29, -16, 1.6, true],
      [-12, 31, 32, 1.75, true],
      [14, 30, -40, 1.65, true],
      [-74, 32, -46, 1.6, true],
      [74, 32, 52, 1.6, true],
    ];
    const cloudClusterEntries: {
      group: THREE.Group;
      baseX: number;
      baseY: number;
      baseZ: number;
      baseScale: number;
      isOvercastExtra: boolean;
      speedFactor: number;
    }[] = [];

    cloudCoords.forEach(([cx, cy, cz, cScale, isExtra], idx) => {
      const cluster = new THREE.Group();
      cluster.position.set(cx, cy, cz);
      cluster.scale.setScalar(cScale);
      const puffs: [number, number, number, number][] = [
        [0, 0, 0, 2.3],
        [-1.9, -0.3, 0.4, 1.65],
        [1.9, -0.2, -0.3, 1.75],
        [0.6, 0.72, 0.5, 1.55],
        [-0.7, 0.45, -0.6, 1.45],
      ];
      puffs.forEach(([px, py, pz, pr]) => {
        const puff = new THREE.Mesh(
          sharedCloudPuffGeo,
          isExtra ? cloudExtraMat : cloudMat
        );
        puff.position.set(px, py, pz);
        puff.scale.set(pr * 1.32, pr * 0.68, pr * 1.04);
        cluster.add(puff);
      });
      cloudsGroup.add(cluster);
      cloudClusterEntries.push({
        group: cluster,
        baseX: cx,
        baseY: cy,
        baseZ: cz,
        baseScale: cScale,
        isOvercastExtra: isExtra,
        speedFactor: 0.8 + (idx % 4) * 0.18,
      });
    });

    // 4. Grounded Island Landmass, Golden Sandy Beaches & Floating Rippling Sea Water
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // 4A. Deep Seabed Ocean Floor (Spans across Visions City, Suspension Bridge, J-Tech City & Extended 750m Northern Shinobi Region)
    const seabedGeo = new THREE.CylinderGeometry(1450, 1450, 2.0, 48);
    const seabedMat = new THREE.MeshStandardMaterial({
      color: '#0369a1',
      roughness: 0.9,
    });
    const seabedMesh = new THREE.Mesh(seabedGeo, seabedMat);
    seabedMesh.position.set(95, -6.2, -320);
    worldGroup.add(seabedMesh);

    // 4B. Animated Crystalline Sea Water Expanse (🌊 2500m x 2500m with realistic wave caustics & sky reflections)
    const waterGeo = new THREE.PlaneGeometry(2500, 2500, 44, 44);
    waterGeo.rotateX(-Math.PI / 2);
    const waterPosAttr = waterGeo.getAttribute('position') as THREE.BufferAttribute;
    const waterPosArr = waterPosAttr.array as Float32Array;
    const waterBaseXZ = new Float32Array(waterPosAttr.count * 2);
    for (let i = 0; i < waterPosAttr.count; i++) {
      waterBaseXZ[i * 2] = waterPosArr[i * 3];
      waterBaseXZ[i * 2 + 1] = waterPosArr[i * 3 + 2];
    }

    const waterMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: waterNormalTex,
      emissive: '#0284c7',
      emissiveIntensity: 0.14,
      roughness: 0.14,
      metalness: 0.18,
      transparent: true,
      opacity: 0.94,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(95, -0.85, 0);
    waterMesh.receiveShadow = true;
    worldGroup.add(waterMesh);

    // Shallow Turquoise Coastal Lagoon Reef Shelf around the Island (tucked below shoreline -0.85)
    const lagoonGeo = new THREE.CylinderGeometry(84, 96, 1.4, 72);
    const lagoonMat = new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      map: waterNormalTex,
      emissive: '#0891b2',
      emissiveIntensity: 0.14,
      roughness: 0.2,
      metalness: 0.12,
      transparent: true,
      opacity: 0.68,
    });
    const lagoonMesh = new THREE.Mesh(lagoonGeo, lagoonMat);
    lagoonMesh.position.set(0, -1.68, 0);
    worldGroup.add(lagoonMesh);

    // Animated White Sea-Foam Shoreline Wave Rings (trimmed to non-South-Harbor coast; South Harbor uses organic surf ribbons)
    const foamRingMat1 = new THREE.MeshBasicMaterial({
      color: '#f0f9ff',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const foamRingMat2 = new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    });
    const nonBeachRingThetaStart = -SOUTH_BEACH_ANG_MIN;
    const nonBeachRingThetaLen = Math.PI * 2 - (SOUTH_BEACH_ANG_MAX - SOUTH_BEACH_ANG_MIN);
    const foamRing1 = new THREE.Mesh(
      new THREE.RingGeometry(71.2, 72.8, 60, 1, nonBeachRingThetaStart, nonBeachRingThetaLen),
      foamRingMat1
    );
    foamRing1.rotation.x = -Math.PI / 2;
    foamRing1.position.y = -0.74;
    worldGroup.add(foamRing1);

    const foamRing2 = new THREE.Mesh(
      new THREE.RingGeometry(73.4, 74.8, 60, 1, nonBeachRingThetaStart, nonBeachRingThetaLen),
      foamRingMat2
    );
    foamRing2.rotation.x = -Math.PI / 2;
    foamRing2.position.y = -0.76;
    worldGroup.add(foamRing2);

    // 4C. Deep Submarine Bedrock & Tiered Coastal Granite Cliff Foundation (Rooted into Seabed)
    const bedrockMat = new THREE.MeshStandardMaterial({
      map: cliffRockTex,
      color: '#cbd5e1',
      roughness: 0.84,
    });
    const deepBedrock = new THREE.Mesh(new THREE.CylinderGeometry(74.5, 88, 5.6, 64), bedrockMat);
    deepBedrock.position.set(0, -3.65, 0);
    deepBedrock.receiveShadow = true;
    worldGroup.add(deepBedrock);

    // Non-South-Harbor Coastal Shoreline Ring (tucked cleanly beneath South Harbor Beach in the south cove!)
    const beachMat = new THREE.MeshStandardMaterial({
      map: sandTex,
      color: '#ffffff',
      roughness: 0.82,
    });
    const beachSlopeGeo = new THREE.CylinderGeometry(64.8, 73.6, 1.44, 72);
    {
      const pos = beachSlopeGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const vr = Math.hypot(vx, vz);
        if (vr < 1) continue;
        const ang = Math.atan2(vz, vx);
        const w = getSouthHarborArcWeight(ang);
        if (w > 0) {
          const rIn = getSouthHarborGrassEdgeRadius(ang) - 2.4;
          const targetR = vy > 0 ? rIn : rIn + 3.0;
          const newR = THREE.MathUtils.lerp(vr, targetR, w);
          pos.setX(i, (vx / vr) * newR);
          pos.setZ(i, (vz / vr) * newR);
          pos.setY(i, vy - 0.16 * w);
        }
      }
      beachSlopeGeo.computeVertexNormals();
    }
    const beachSlope = new THREE.Mesh(beachSlopeGeo, beachMat);
    beachSlope.position.set(0, -0.78, 0);
    beachSlope.receiveShadow = true;
    beachSlope.userData = { type: 'ground' };
    worldGroup.add(beachSlope);

    // Sculpted Coastal Stone Retaining Ledge (recedes cleanly beneath the grass-sand edge along South Harbor Beach!)
    const cliffGeo = new THREE.CylinderGeometry(64.9, 66.4, 0.88, 72);
    {
      const pos = cliffGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const vr = Math.hypot(vx, vz);
        if (vr < 1) continue;
        const ang = Math.atan2(vz, vx);
        const w = getSouthHarborArcWeight(ang);
        if (w > 0) {
          const rIn = getSouthHarborGrassEdgeRadius(ang) - 2.8;
          const newR = THREE.MathUtils.lerp(vr, rIn, w);
          pos.setX(i, (vx / vr) * newR);
          pos.setZ(i, (vz / vr) * newR);
          pos.setY(i, vy - 0.22 * w);
        }
      }
      cliffGeo.computeVertexNormals();
    }
    const cliffMesh = new THREE.Mesh(cliffGeo, bedrockMat);
    cliffMesh.position.set(0, -0.52, 0);
    cliffMesh.receiveShadow = true;
    worldGroup.add(cliffMesh);

    // 4C-SOUTH. SOUTH HARBOR BEACH — Sculpted Golden-Cream Sandy Cove, Shallow Turquoise Water & Moving Sea Foam
    const southBeachAngSegs = 84;
    const southBeachRadSegs = 26;
    const southBeachVerts: number[] = [];
    const southBeachUvs: number[] = [];
    const southBeachColors: number[] = [];
    const southBeachIndices: number[] = [];

    const colGrassBlend = new THREE.Color('#95d57a');
    const colCreamSand = new THREE.Color('#fff9e6');
    const colGoldSand = new THREE.Color('#f7dfa8');
    const colWarmForeshore = new THREE.Color('#e8be78');
    const colWetSand = new THREE.Color('#bd8f4e');
    const colShallowReef = new THREE.Color('#5ec4c2');
    const colDeepReef = new THREE.Color('#1f7d94');
    const tmpBeachCol = new THREE.Color();

    for (let ia = 0; ia <= southBeachAngSegs; ia++) {
      const uFrac = ia / southBeachAngSegs;
      const ang = THREE.MathUtils.lerp(SOUTH_BEACH_ANG_MIN, SOUTH_BEACH_ANG_MAX, uFrac);
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const rGrass = getSouthHarborGrassEdgeRadius(ang);
      const rStart = rGrass - 2.6;
      const rShore = getSouthHarborShoreRadius(ang);
      const rEnd = rShore + 9.5;

      for (let ir = 0; ir <= southBeachRadSegs; ir++) {
        const vFrac = ir / southBeachRadSegs;
        const rad = THREE.MathUtils.lerp(rStart, rEnd, vFrac);
        const vx = cosA * rad;
        const vz = sinA * rad;
        const vy = getSouthHarborBeachElevation(vx, vz);

        southBeachVerts.push(vx, vy, vz);
        southBeachUvs.push(vx / 140 + 0.5, vz / 140 + 0.5);

        // Natural coastal color progression: Meadow Grass -> Cream Dune -> Golden Sand -> Wet Tidal Gold -> Turquoise Reef
        if (rad <= rGrass) {
          const gt = THREE.MathUtils.smoothstep(rad, rStart, rGrass);
          tmpBeachCol.copy(colGrassBlend).lerp(colCreamSand, gt);
        } else if (rad <= rGrass + (rShore - rGrass) * 0.45) {
          const st = (rad - rGrass) / Math.max(0.5, (rShore - rGrass) * 0.45);
          tmpBeachCol.copy(colCreamSand).lerp(colGoldSand, st);
        } else if (rad <= rShore - 2.2) {
          const ft = (rad - (rGrass + (rShore - rGrass) * 0.45)) / Math.max(0.5, (rShore - rGrass) * 0.55 - 2.2);
          tmpBeachCol.copy(colGoldSand).lerp(colWarmForeshore, THREE.MathUtils.clamp(ft, 0, 1));
        } else if (rad <= rShore + 0.6) {
          const wt = THREE.MathUtils.smoothstep(rad, rShore - 2.2, rShore + 0.6);
          tmpBeachCol.copy(colWarmForeshore).lerp(colWetSand, wt);
        } else if (rad <= rShore + 4.5) {
          const rt = THREE.MathUtils.smoothstep(rad, rShore + 0.6, rShore + 4.5);
          tmpBeachCol.copy(colWetSand).lerp(colShallowReef, rt);
        } else {
          const dt = THREE.MathUtils.smoothstep(rad, rShore + 4.5, rEnd);
          tmpBeachCol.copy(colShallowReef).lerp(colDeepReef, dt);
        }
        southBeachColors.push(tmpBeachCol.r, tmpBeachCol.g, tmpBeachCol.b);
      }
    }

    for (let ia = 0; ia < southBeachAngSegs; ia++) {
      for (let ir = 0; ir < southBeachRadSegs; ir++) {
        const a = ia * (southBeachRadSegs + 1) + ir;
        const b = (ia + 1) * (southBeachRadSegs + 1) + ir;
        const c = (ia + 1) * (southBeachRadSegs + 1) + (ir + 1);
        const d = ia * (southBeachRadSegs + 1) + (ir + 1);
        southBeachIndices.push(a, d, b);
        southBeachIndices.push(b, d, c);
      }
    }

    const southHarborBeachGeo = new THREE.BufferGeometry();
    southHarborBeachGeo.setAttribute('position', new THREE.Float32BufferAttribute(southBeachVerts, 3));
    southHarborBeachGeo.setAttribute('uv', new THREE.Float32BufferAttribute(southBeachUvs, 2));
    southHarborBeachGeo.setAttribute('color', new THREE.Float32BufferAttribute(southBeachColors, 3));
    southHarborBeachGeo.setIndex(southBeachIndices);
    southHarborBeachGeo.computeVertexNormals();

    const southHarborBeachMat = new THREE.MeshStandardMaterial({
      map: sandTex,
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.02,
    });
    const southHarborBeachMesh = new THREE.Mesh(southHarborBeachGeo, southHarborBeachMat);
    southHarborBeachMesh.receiveShadow = true;
    southHarborBeachMesh.userData = { type: 'ground' };
    worldGroup.add(southHarborBeachMesh);

    // Shallow Turquoise-to-Deep-Blue Animated Coastal Water Shelf over South Harbor Beach
    const shWaterAngSegs = 80;
    const shWaterRadSegs = 26;
    const shWaterVerts: number[] = [];
    const shWaterUvs: number[] = [];
    const shWaterColors: number[] = [];
    const shWaterIndices: number[] = [];
    const shWaterMeta: { baseY: number; rad: number; ang: number; waveAmp: number }[] = [];

    const colTurquoiseShore = new THREE.Color('#67e8f9');
    const colLagoonCyan = new THREE.Color('#22d3ee');
    const colMidAzure = new THREE.Color('#0ea5e9');
    const colDeepOcean = new THREE.Color('#0369a1');
    const tmpShWaterCol = new THREE.Color();

    for (let ia = 0; ia <= shWaterAngSegs; ia++) {
      const uFrac = ia / shWaterAngSegs;
      const ang = THREE.MathUtils.lerp(SOUTH_BEACH_ANG_MIN - 0.1, SOUTH_BEACH_ANG_MAX + 0.1, uFrac);
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const rShore = getSouthHarborShoreRadius(
        THREE.MathUtils.clamp(ang, SOUTH_BEACH_ANG_MIN, SOUTH_BEACH_ANG_MAX)
      );
      const rWaterStart = rShore - 2.2;
      const rWaterEnd = 160.0;
      const angEdgeTaper =
        THREE.MathUtils.smoothstep(ang, SOUTH_BEACH_ANG_MIN - 0.1, SOUTH_BEACH_ANG_MIN + 0.16) *
        (1 - THREE.MathUtils.smoothstep(ang, SOUTH_BEACH_ANG_MAX - 0.16, SOUTH_BEACH_ANG_MAX + 0.1));

      for (let ir = 0; ir <= shWaterRadSegs; ir++) {
        const vFrac = ir / shWaterRadSegs;
        const rad = THREE.MathUtils.lerp(rWaterStart, rWaterEnd, Math.pow(vFrac, 1.35));
        const wx = cosA * rad;
        const wz = sinA * rad;
        const depthFromShore = rad - rShore;
        const outerTaper = 1 - THREE.MathUtils.smoothstep(rad, 142, 160);
        const edgeDip = (1 - angEdgeTaper * outerTaper) * 0.035;
        const baseY = -0.835 - edgeDip;

        shWaterVerts.push(wx, baseY, wz);
        shWaterUvs.push(wx / 72 + 0.5, wz / 72 + 0.5);

        const waveAmp =
          THREE.MathUtils.smoothstep(depthFromShore, -0.5, 5.5) * angEdgeTaper * outerTaper;
        shWaterMeta.push({ baseY, rad, ang, waveAmp });

        if (depthFromShore <= 6.5) {
          const t1 = THREE.MathUtils.clamp((depthFromShore + 1.5) / 8.0, 0, 1);
          tmpShWaterCol.copy(colTurquoiseShore).lerp(colLagoonCyan, t1);
        } else if (depthFromShore <= 24) {
          const t2 = (depthFromShore - 6.5) / 17.5;
          tmpShWaterCol.copy(colLagoonCyan).lerp(colMidAzure, t2);
        } else {
          const t3 = THREE.MathUtils.clamp((depthFromShore - 24) / 56, 0, 1);
          tmpShWaterCol.copy(colMidAzure).lerp(colDeepOcean, t3);
        }
        shWaterColors.push(tmpShWaterCol.r, tmpShWaterCol.g, tmpShWaterCol.b);
      }
    }

    for (let ia = 0; ia < shWaterAngSegs; ia++) {
      for (let ir = 0; ir < shWaterRadSegs; ir++) {
        const a = ia * (shWaterRadSegs + 1) + ir;
        const b = (ia + 1) * (shWaterRadSegs + 1) + ir;
        const c = (ia + 1) * (shWaterRadSegs + 1) + (ir + 1);
        const d = ia * (shWaterRadSegs + 1) + (ir + 1);
        shWaterIndices.push(a, d, b);
        shWaterIndices.push(b, d, c);
      }
    }

    const southHarborWaterGeo = new THREE.BufferGeometry();
    southHarborWaterGeo.setAttribute('position', new THREE.Float32BufferAttribute(shWaterVerts, 3));
    southHarborWaterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(shWaterUvs, 2));
    southHarborWaterGeo.setAttribute('color', new THREE.Float32BufferAttribute(shWaterColors, 3));
    southHarborWaterGeo.setIndex(shWaterIndices);
    southHarborWaterGeo.computeVertexNormals();

    const southHarborWaterPosAttr = southHarborWaterGeo.getAttribute('position') as THREE.BufferAttribute;
    const southHarborWaterPosArr = southHarborWaterPosAttr.array as Float32Array;

    const southHarborWaterMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      map: waterNormalTex,
      emissive: '#06b6d4',
      emissiveIntensity: 0.14,
      roughness: 0.08,
      metalness: 0.28,
      envMapIntensity: 1.6,
      transparent: true,
      opacity: 0.80,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const southHarborWaterMesh = new THREE.Mesh(southHarborWaterGeo, southHarborWaterMat);
    southHarborWaterMesh.receiveShadow = true;
    worldGroup.add(southHarborWaterMesh);

    // Procedural Lacy White Sea-Foam CanvasTexture + 3 Animated Surf Swash Ribbons along the Cove
    const createSeaFoamLaceTexture = (): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 128;
      const g = c.getContext('2d')!;
      g.clearRect(0, 0, 512, 128);

      // Soft surf gradient fading cleanly at both shoreward (top) and seaward (bottom) edges
      const grad = g.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
      grad.addColorStop(0.18, 'rgba(255, 255, 255, 0.92)');
      grad.addColorStop(0.36, 'rgba(240, 249, 255, 0.65)');
      grad.addColorStop(0.68, 'rgba(224, 242, 254, 0.24)');
      grad.addColorStop(1.0, 'rgba(224, 242, 254, 0.0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 128);

      // Organic lacy foam bubbles & bright surf edge scallops
      for (let i = 0; i < 420; i++) {
        const bx = ((i * 73) % 512) + Math.sin(i * 1.7) * 6;
        const by = 18 + ((i * 29) % 72);
        const br = 2 + (i % 5) * 1.6;
        g.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(186, 230, 253, 0.34)';
        g.beginPath();
        g.arc(bx, by, br, 0, Math.PI * 2);
        g.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(9, 1);
      tex.anisotropy = 4;
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };
    const seaFoamLaceTex = createSeaFoamLaceTexture();

    const FOAM_ANG_SEGS = 76;
    interface CoastalFoamRibbon {
      geo: THREE.BufferGeometry;
      posAttr: THREE.BufferAttribute;
      mat: THREE.MeshBasicMaterial;
      phaseOffset: number;
      baseOffset: number;
      width: number;
    }
    const coastalFoamRibbons: CoastalFoamRibbon[] = [];
    const buildCoastalFoamRibbon = (phaseOffset: number, baseOffset: number, width: number) => {
      const verts = new Float32Array((FOAM_ANG_SEGS + 1) * 2 * 3);
      const uvs = new Float32Array((FOAM_ANG_SEGS + 1) * 2 * 2);
      const indices: number[] = [];
      for (let i = 0; i <= FOAM_ANG_SEGS; i++) {
        const u = i / FOAM_ANG_SEGS;
        uvs[i * 4 + 0] = u;
        uvs[i * 4 + 1] = 0;
        uvs[i * 4 + 2] = u;
        uvs[i * 4 + 3] = 1;
        if (i < FOAM_ANG_SEGS) {
          const a = i * 2;
          const b = i * 2 + 1;
          const c = (i + 1) * 2;
          const d = (i + 1) * 2 + 1;
          indices.push(a, b, c, b, d, c);
        }
      }
      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(verts, 3);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      const mat = new THREE.MeshBasicMaterial({
        map: seaFoamLaceTex,
        color: '#ffffff',
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      worldGroup.add(mesh);
      coastalFoamRibbons.push({ geo, posAttr, mat, phaseOffset, baseOffset, width });
    };
    buildCoastalFoamRibbon(0.0, -0.35, 2.35);
    buildCoastalFoamRibbon(2.1, 0.9, 2.65);
    buildCoastalFoamRibbon(4.2, 2.35, 2.45);

    const updateCoastalFoamRibbons = (tElapsed: number) => {
      for (const ribbon of coastalFoamRibbons) {
        const phase = tElapsed * 1.15 + ribbon.phaseOffset;
        const surge = Math.sin(phase); // -1 (seaward) -> +1 (washing up onto wet sand)
        const swashOffset = ribbon.baseOffset - surge * 1.45;
        // Brightest as the wave surges ashore and crests; softly fades out as it recedes
        ribbon.mat.opacity = 0.22 + THREE.MathUtils.clamp((surge + 1) * 0.5, 0, 1) * 0.62;
        const arr = ribbon.posAttr.array as Float32Array;
        for (let i = 0; i <= FOAM_ANG_SEGS; i++) {
          const frac = i / FOAM_ANG_SEGS;
          const ang = THREE.MathUtils.lerp(SOUTH_BEACH_ANG_MIN + 0.06, SOUTH_BEACH_ANG_MAX - 0.06, frac);
          const cosA = Math.cos(ang);
          const sinA = Math.sin(ang);
          const rShore = getSouthHarborShoreRadius(ang);
          const ripple = Math.sin(ang * 14.0 + tElapsed * 0.9 + ribbon.phaseOffset) * 0.35;
          const rInner = rShore + swashOffset - ribbon.width * 0.45 + ripple;
          const rOuter = rInner + ribbon.width;

          const ix = cosA * rInner;
          const iz = sinA * rInner;
          const iy = Math.max(-0.825, getSouthHarborBeachElevation(ix, iz) + 0.036);

          const ox = cosA * rOuter;
          const oz = sinA * rOuter;
          const oy = Math.max(-0.828, getSouthHarborBeachElevation(ox, oz) + 0.022);

          const baseIdx = i * 6;
          arr[baseIdx + 0] = ix;
          arr[baseIdx + 1] = iy;
          arr[baseIdx + 2] = iz;
          arr[baseIdx + 3] = ox;
          arr[baseIdx + 4] = oy;
          arr[baseIdx + 5] = oz;
        }
        ribbon.posAttr.needsUpdate = true;
      }
    };
    updateCoastalFoamRibbons(0);

    // Natural Coastal Boulders & Sea Rocks along the Island Shoreline (keep central South Harbor sandy beach clear!)
    for (let i = 0; i < 42; i++) {
      const angle = (i / 42) * Math.PI * 2 + (i % 3) * 0.06;
      // Leave South Harbor Beach sandy cove (0.94..2.64), Lighthouse Point (0.76..0.88), Pier & East Bridge clear
      if (
        (angle > 0.94 && angle < 2.64) ||
        Math.abs(angle - 0.808) < 0.09 ||
        Math.abs(angle - Math.PI / 2) < 0.14 ||
        angle < 0.18 ||
        angle > Math.PI * 2 - 0.18
      ) {
        continue;
      }
      const r = 65.5 + (i % 5) * 1.65;
      const bx = Math.cos(angle) * r;
      const bz = Math.sin(angle) * r;
      const rockSize = 1.1 + (i % 4) * 0.65;
      const boulder = new THREE.Mesh(
        new THREE.DodecahedronGeometry(rockSize, 1),
        bedrockMat
      );
      boulder.position.set(bx, -0.55 + (i % 3) * 0.18, bz);
      boulder.scale.set(1.3, 0.72, 1.15);
      boulder.rotation.set(i * 0.4, i * 1.1, (i % 2) * 0.2);
      boulder.castShadow = true;
      boulder.receiveShadow = true;
      worldGroup.add(boulder);
    }

    // Distant Horizon Archipelago Islands & Mountain Peaks in the Sea
    const distantIslandGrassMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      color: '#4ade80',
      roughness: 0.85,
    });
    const distantIslands: [number, number, number, number][] = [
      [-175, -145, 38, 22],
      [-190, 115, 34, 18],
      [165, 155, 42, 24],
      [-128, -225, 28, 14], // Far west sea away from Shinobi Hwy & Meadow
      [296, -175, 32, 15],  // Far east sea clear of Sunlit Bay Island & Skybridge
      [95, 175, 40, 22],
    ];
    distantIslands.forEach(([ix, iz, ir, ih]) => {
      const isleGroup = new THREE.Group();
      isleGroup.position.set(ix, -1.5, iz);
      // Sandy beach ring around distant island
      const isleBeach = new THREE.Mesh(
        new THREE.CylinderGeometry(ir * 1.04, ir * 1.18, 1.6, 24),
        beachMat
      );
      isleBeach.position.y = 0.8;
      isleGroup.add(isleBeach);
      const base = new THREE.Mesh(new THREE.ConeGeometry(ir, ih, 20), bedrockMat);
      base.position.y = ih * 0.42;
      isleGroup.add(base);
      const lushCap = new THREE.Mesh(
        new THREE.ConeGeometry(ir * 0.76, ih * 0.68, 20),
        distantIslandGrassMat
      );
      lushCap.position.y = ih * 0.58;
      isleGroup.add(lushCap);
      worldGroup.add(isleGroup);
    });

    // 4D. Expansive Lush Meadow Grass Island Terrain (Radius 65m, sculpted gently inward for South Harbor Beach cove!)
    const groundGeo = new THREE.CylinderGeometry(64.8, 65.2, 0.52, 72);
    {
      const pos = groundGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const vr = Math.hypot(vx, vz);
        if (vr < 48) continue;
        const ang = Math.atan2(vz, vx);
        const targetR = getSouthHarborGrassEdgeRadius(ang) + (vy < 0 ? 0.35 : 0);
        if (targetR < vr) {
          pos.setX(i, (vx / vr) * targetR);
          pos.setZ(i, (vz / vr) * targetR);
        }
      }
      groundGeo.computeVertexNormals();
    }
    const groundMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      color: '#ffffff',
      roughness: 0.84,
      metalness: 0.0,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.set(0, -0.24, 0); // Top surface at y = +0.02, cleanly above cliffMesh and recessed into beach berm
    groundMesh.receiveShadow = true;
    groundMesh.userData = { type: 'ground' };
    worldGroup.add(groundMesh);

    // Scenic Rolling Green Meadow Knolls & Wildflower Garden Beds across the Island (tucked inland of South Harbor Beach)
    const knollCoords: [number, number, number, number][] = [
      [-46, -34, 11.5, 0.65],
      [46, -34, 11.0, 0.6],
      [-42, 30, 7.6, 0.52],
      [41, 30, 7.4, 0.50],
      [-24, -48, 9.5, 0.52],
      [24, -48, 9.5, 0.52],
    ];
    knollCoords.forEach(([kx, kz, kr, kh]) => {
      const knoll = new THREE.Mesh(
        new THREE.CylinderGeometry(kr * 0.68, kr, kh, 24),
        groundMat
      );
      knoll.position.set(kx, kh * 0.35, kz);
      knoll.receiveShadow = true;
      knoll.userData = { type: 'ground' };
      worldGroup.add(knoll);
    });

    // Colorful 3D Wildflower & Botanical Garden Beds bordering Central Park & Avenues
    const flowerColors = ['#f43f5e', '#fbbf24', '#c084fc', '#38bdf8', '#fb7185', '#f97316'];
    const flowerPatchCoords: [number, number, number][] = [
      [-5.6, -3.6, 1.4],
      [5.6, -3.6, 1.4],
      [-5.6, 4.8, 1.4],
      [5.6, 4.8, 1.4],
      [-4.2, 28, 1.6],
      [4.2, 28, 1.6],
      [-4.2, 42, 1.6],
      [4.2, 42, 1.6],
    ];
    flowerPatchCoords.forEach(([fx, fz, fr], fIdx) => {
      const patchGroup = new THREE.Group();
      patchGroup.position.set(fx, 0.03, fz);
      const turfRing = new THREE.Mesh(
        new THREE.CylinderGeometry(fr, fr + 0.18, 0.08, 18),
        new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 })
      );
      turfRing.position.y = 0.04;
      patchGroup.add(turfRing);
      for (let b = 0; b < 7; b++) {
        const ang = (b / 7) * Math.PI * 2;
        const dist = b === 0 ? 0 : fr * 0.58;
        const blossom = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.24 + (b % 2) * 0.06, 1),
          new THREE.MeshStandardMaterial({
            color: flowerColors[(fIdx + b) % flowerColors.length],
            roughness: 0.6,
          })
        );
        blossom.position.set(Math.cos(ang) * dist, 0.16, Math.sin(ang) * dist);
        blossom.scale.set(1.2, 0.7, 1.2);
        patchGroup.add(blossom);
      }
      worldGroup.add(patchGroup);
    });

    // 4E. South Harbor Wooden Boardwalk Pier & Coastal Lighthouse overlooking the Sea
    const pierDeckMat = new THREE.MeshStandardMaterial({
      map: woodDeckTex,
      color: '#ffffff',
      roughness: 0.72,
    });
    const pierGroup = new THREE.Group();
    worldGroup.add(pierGroup);

    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 24), pierDeckMat);
    pierDeck.position.set(0, 0.12, 68);
    pierDeck.castShadow = true;
    pierDeck.receiveShadow = true;
    pierDeck.userData = { type: 'ground' };
    pierGroup.add(pierDeck);

    // Smooth Timber Promenade-to-Pier Transition Ramp & Flanking Beach Access Boardwalk Stairs
    const pierEntryRamp = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 1.35), pierDeckMat);
    pierEntryRamp.position.set(0, 0.1, 55.65);
    pierEntryRamp.rotation.x = -0.11;
    pierEntryRamp.receiveShadow = true;
    pierEntryRamp.userData = { type: 'ground' };
    pierGroup.add(pierEntryRamp);

    for (const side of [-1, 1]) {
      const stairX = side * 3.55;
      for (let step = 0; step < 3; step++) {
        const tread = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.72), pierDeckMat);
        tread.position.set(stairX, 0.08 - step * 0.025, 55.2 + step * 0.78);
        tread.castShadow = true;
        tread.receiveShadow = true;
        tread.userData = { type: 'ground' };
        pierGroup.add(tread);
      }
      // Warm timber boardwalk threshold bollards
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.13, 0.82, 10),
        new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.78 })
      );
      post.position.set(side * 2.55, 0.42, 55.9);
      post.castShadow = true;
      pierGroup.add(post);
    }

    // Coastal Stepping-Stone Walk connecting Coastal Trail (23, 42) smoothly toward Lighthouse Viewing Terrace
    const coastalStoneMat = new THREE.MeshStandardMaterial({
      map: plazaTex,
      color: '#f1e7d2',
      roughness: 0.82,
    });
    const lighthousePathPoints: [number, number][] = [
      [24.4, 42.6],
      [27.2, 44.3],
      [30.1, 45.8],
      [33.1, 46.9],
      [36.0, 47.7],
      [38.9, 47.9],
    ];
    for (const [sx, sz] of lighthousePathPoints) {
      const sy = getSouthHarborBeachElevation(sx, sz);
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.08, 12), coastalStoneMat);
      stone.position.set(sx, sy + 0.025, sz);
      stone.scale.set(1.3, 1, 0.95);
      stone.receiveShadow = true;
      stone.userData = { type: 'ground' };
      worldGroup.add(stone);
    }

    // Wooden Pier Support Pilings & Mooring Bollards in the Sea
    const pilingMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.88 });
    for (let pz = 58; pz <= 79; pz += 4.2) {
      for (const px of [-2.3, 2.3]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.4, 10), pilingMat);
        piling.position.set(px, -0.75, pz);
        piling.castShadow = true;
        pierGroup.add(piling);
      }
    }

    // Coastal Harbor Lighthouse on the Southeast Rocky Point
    const lighthouseGroup = new THREE.Group();
    lighthouseGroup.position.set(44, 0, 46);
    addContactShadow(lighthouseGroup, 6.5, 6.5, 0.6);
    const lhRockBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.4, 1.6, 16), bedrockMat);
    lhRockBase.position.y = 0.6;
    lighthouseGroup.add(lhRockBase);
    const lhTower = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.95, 9.5, 20),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 })
    );
    lhTower.position.y = 5.6;
    lhTower.castShadow = true;
    lighthouseGroup.add(lhTower);
    const lhRedBand = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.72, 2.6, 20),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.55 })
    );
    lhRedBand.position.y = 5.8;
    lighthouseGroup.add(lhRedBand);
    const lhLanternRoom = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 1.5, 16),
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#f59e0b',
        emissiveIntensity: 0.95,
        roughness: 0.15,
      })
    );
    lhLanternRoom.position.y = 11.0;
    lighthouseGroup.add(lhLanternRoom);
    const lhCap = new THREE.Mesh(
      new THREE.ConeGeometry(1.45, 1.4, 16),
      new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.5 })
    );
    lhCap.position.y = 12.4;
    lighthouseGroup.add(lhCap);
    worldGroup.add(lighthouseGroup);

    const pickableObjects: THREE.Object3D[] = [
      groundMesh,
      beachSlope,
      southHarborBeachMesh,
      pierDeck,
    ];

    // 5. Realistic Roads, Curbs, Sidewalks, Crosswalks, 3D Traffic Lights 🚦⛔ & Bus Parking Depot 🅿️🚏
    const roadMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      color: '#ffffff',
      roughness: 0.78,
      metalness: 0.06,
    });
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: sidewalkTex,
      color: '#ffffff',
      roughness: 0.76,
    });
    const curbStoneMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.62,
      metalness: 0.08,
    });
    const drainGrateMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.4,
      metalness: 0.85,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.48,
    });
    const centerLineMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      roughness: 0.45,
    });
    const roadReflectorMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });

    const createRoadSegment = (x: number, z: number, w: number, l: number, isNorthSouth: boolean) => {
      // Raised Stone Sidewalk & Curb Base
      const sw = new THREE.Mesh(new THREE.BoxGeometry(w + 1.75, 0.11, l + 1.75), sidewalkMat);
      sw.position.set(x, 0.035, z);
      sw.receiveShadow = true;
      sw.userData = { type: 'ground' };
      worldGroup.add(sw);

      // Raised Beveled Granite Curbstones along Left & Right Roadway Edges
      for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(
          new THREE.BoxGeometry(isNorthSouth ? 0.16 : w, 0.13, isNorthSouth ? l : 0.16),
          curbStoneMat
        );
        curb.position.set(
          isNorthSouth ? x + side * (w * 0.5 + 0.08) : x,
          0.055,
          isNorthSouth ? z : z + side * (l * 0.5 + 0.08)
        );
        curb.receiveShadow = true;
        worldGroup.add(curb);

        // Crisp White Shoulder Edge Line inside roadway
        const edgeLine = new THREE.Mesh(
          new THREE.BoxGeometry(isNorthSouth ? 0.07 : w - 0.4, 0.018, isNorthSouth ? l - 0.4 : 0.07),
          stripeMat
        );
        edgeLine.position.set(
          isNorthSouth ? x + side * (w * 0.5 - 0.22) : x,
          0.094,
          isNorthSouth ? z : z + side * (l * 0.5 - 0.22)
        );
        worldGroup.add(edgeLine);
      }

      // Asphalt Roadway Bed
      const rd = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, l), roadMat);
      rd.position.set(x, 0.048, z);
      rd.receiveShadow = true;
      rd.userData = { type: 'ground' };
      worldGroup.add(rd);

      // Realistic Double Yellow Center Line + Dashed Lane Markings + Cat's-Eye Reflector Studs + Storm Drains
      const totalLen = isNorthSouth ? l : w;
      const steps = Math.floor(totalLen / 3.2);
      for (let i = -Math.floor(steps / 2); i <= Math.floor(steps / 2); i++) {
        const offset = i * 3.2;
        // Skip markings directly inside intersection boxes (±10.5)
        if (Math.abs(offset) >= 8.0 && Math.abs(offset) <= 13.0) continue;

        // Twin parallel yellow center lines
        for (const sep of [-0.075, 0.075]) {
          const yellowLine = new THREE.Mesh(
            new THREE.BoxGeometry(
              isNorthSouth ? 0.065 : 2.55,
              0.02,
              isNorthSouth ? 2.55 : 0.065
            ),
            centerLineMat
          );
          yellowLine.position.set(
            isNorthSouth ? x + sep : x + offset,
            0.096,
            isNorthSouth ? z + offset : z + sep
          );
          worldGroup.add(yellowLine);
        }

        // Reflective Cat's-Eye Road Stud every 2nd segment
        if (i % 2 === 0) {
          const stud = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.11), roadReflectorMat);
          stud.position.set(
            isNorthSouth ? x : x + offset,
            0.098,
            isNorthSouth ? z + offset : z
          );
          worldGroup.add(stud);
        }

        // Cast-iron Curbside Storm Drain Grates every 4th segment
        if (i % 4 === 0 && Math.abs(offset) > 3.5) {
          for (const side of [-1, 1]) {
            const grate = new THREE.Mesh(
              new THREE.BoxGeometry(isNorthSouth ? 0.28 : 0.56, 0.022, isNorthSouth ? 0.56 : 0.28),
              drainGrateMat
            );
            grate.position.set(
              isNorthSouth ? x + side * (w * 0.5 - 0.16) : x + offset,
              0.095,
              isNorthSouth ? z + offset : z + side * (l * 0.5 - 0.16)
            );
            worldGroup.add(grate);
          }
        }
      }
    };

    // Expanded West & East Grand Avenues
    createRoadSegment(-10.5, 0, 3.8, 64, true);
    createRoadSegment(10.5, 0, 3.8, 64, true);
    // Expanded North & South Boulevards (bridging both rivers cleanly to the ±36m woodland trails)
    createRoadSegment(0, -10.5, 72, 3.8, false);
    createRoadSegment(0, 10.5, 72, 3.8, false);
    // North Konoha Highway Connector linking North Boulevard (z = -12.4) directly to Shinobi North Expressway (z = -38.5)
    createRoadSegment(0, -25.7, 4.6, 26.6, true);
    // South Harbor Promenade connecting Central Plaza to the Harbor Boardwalk Pier
    createRoadSegment(0, 34, 3.4, 44, true);
    // East Bay Bridge Approach Highway connecting Visions City to the Golden Horizon Suspension Bridge!
    createRoadSegment(36.5, 0, 48, 4.6, false);

    // North Konoha Highway Junction Crosswalk & Stop Bar on North Boulevard (0, -13.1)
    for (let s = -1.68; s <= 1.68; s += 0.48) {
      const nHwyStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.026, 1.3), stripeMat);
      nHwyStripe.position.set(s, 0.097, -13.15);
      worldGroup.add(nHwyStripe);
    }

    // Scenic Forest & Coastal Exploration Stone Footpaths
    const trailMat = new THREE.MeshStandardMaterial({
      map: plazaTex,
      color: '#e2e8f0',
      roughness: 0.78,
    });
    const createScenicTrail = (x: number, z: number, w: number, l: number, rotY = 0) => {
      const trail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, l), trailMat);
      trail.position.set(x, 0.032, z);
      trail.rotation.y = rotY;
      trail.receiveShadow = true;
      trail.userData = { type: 'ground' };
      worldGroup.add(trail);
    };
    // Forest & Coastal Exploration Trails (Split Northern trail cleanly on each side of the North Konoha Highway)
    createScenicTrail(-36, 0, 2.2, 46, 0);
    createScenicTrail(36, 0, 2.2, 46, 0);
    createScenicTrail(-21, -38, 30, 2.2, 0);
    createScenicTrail(21, -38, 30, 2.2, 0);
    createScenicTrail(0, 42, 46, 2.2, 0);

    // =========================================================================================
    // 5A-1. 4-WAY CONTINENTAL CROSSWALKS, WHITE STOP LINES & REAL 3D TRAFFIC LIGHTS (🚦⛔)
    // =========================================================================================
    interface TrafficSignalVisual {
      axis: 'ns' | 'ew';
      redLensMat: THREE.MeshStandardMaterial;
      yellowLensMat: THREE.MeshStandardMaterial;
      greenLensMat: THREE.MeshStandardMaterial;
      pedSignalMat: THREE.MeshStandardMaterial;
    }
    const trafficSignalVisuals: TrafficSignalVisual[] = [];

    const signalIntersections: { x: number; z: number; label: string; isNeo?: boolean }[] = [
      { x: -10.5, z: -10.5, label: 'NW Solaris & Academy Jct' },
      { x: 10.5, z: -10.5, label: 'NE Blossom & Academy Jct' },
      { x: -10.5, z: 10.5, label: 'SW Sunbeam Café Jct' },
      { x: 10.5, z: 10.5, label: 'SE Starlight Park & Harbor Jct' },
      { x: 182.0, z: 0.0, label: 'Cyber-Horizon Grand Plaza Jct', isNeo: true },
    ];

    const signalPoleMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.32,
      metalness: 0.85,
    });
    const signalHousingMat = new THREE.MeshStandardMaterial({
      color: '#eab308',
      roughness: 0.35,
      metalness: 0.45,
    });
    const signalVisorMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.4,
      metalness: 0.7,
    });

    signalIntersections.forEach((inter) => {
      const ix = inter.x;
      const iz = inter.z;

      // 1) 4-Way Continental Zebra Crosswalks & White Stop Bars on North, South, East, West approaches
      for (const side of [-1, 1]) {
        // North & South Crosswalks + White Stop Bars
        for (let s = -1.44; s <= 1.44; s += 0.48) {
          const nsStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.026, 1.35), stripeMat);
          nsStripe.position.set(ix + s, 0.097, iz + side * 2.55);
          worldGroup.add(nsStripe);

          const ewStripe = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.026, 0.24), stripeMat);
          ewStripe.position.set(ix + side * 2.55, 0.097, iz + s);
          worldGroup.add(ewStripe);
        }

        // Solid White Stop Line Bars before each crosswalk
        const nsStopBar = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.027, 0.26), stripeMat);
        nsStopBar.position.set(ix, 0.098, iz + side * 3.55);
        worldGroup.add(nsStopBar);

        const ewStopBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.027, 3.3), stripeMat);
        ewStopBar.position.set(ix + side * 3.55, 0.098, iz);
        worldGroup.add(ewStopBar);
      }

      // 2) Build 2 Cantilevered 3D Traffic Signal Masts per Intersection (1 controlling NS, 1 controlling EW)
      const signalCorners: {
        cx: number;
        cz: number;
        rotY: number;
        axis: 'ns' | 'ew';
      }[] = [
        { cx: ix + 2.65, cz: iz - 2.65, rotY: 0, axis: 'ns' },
        { cx: ix - 2.65, cz: iz + 2.65, rotY: Math.PI / 2, axis: 'ew' },
      ];

      signalCorners.forEach((sc) => {
        const sigGroup = new THREE.Group();
        sigGroup.position.set(sc.cx, 0, sc.cz);
        sigGroup.rotation.y = sc.rotY;

        // Octagonal cast-iron base & vertical mast pole
        const basePedestal = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.22, 0.55, 8),
          signalPoleMat
        );
        basePedestal.position.y = 0.28;
        basePedestal.castShadow = true;
        basePedestal.userData = { type: 'traffic_light' };
        sigGroup.add(basePedestal);
        pickableObjects.push(basePedestal);

        const verticalPole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.11, 4.6, 12),
          signalPoleMat
        );
        verticalPole.position.y = 2.45;
        verticalPole.castShadow = true;
        verticalPole.userData = { type: 'traffic_light' };
        sigGroup.add(verticalPole);
        pickableObjects.push(verticalPole);

        // Overhanging horizontal cantilevered mast arm reaching over the road lane
        const mastArm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.075, 2.85, 10),
          signalPoleMat
        );
        mastArm.rotation.z = Math.PI / 2;
        mastArm.position.set(-1.38, 4.55, 0);
        mastArm.castShadow = true;
        sigGroup.add(mastArm);

        // Illuminated Street Name Sign Blade mounted on mast arm
        const streetSign = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.24, 0.06),
          new THREE.MeshStandardMaterial({
            color: '#0284c7',
            emissive: '#0369a1',
            emissiveIntensity: 0.45,
            roughness: 0.3,
          })
        );
        streetSign.position.set(-0.95, 4.55, 0.08);
        sigGroup.add(streetSign);

        // 3-Aspect Traffic Signal Head Housing (Red ⛔ Top, Yellow ⚠️ Mid, Green 🟢 Bottom)
        const headBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 1.06, 0.28),
          signalHousingMat
        );
        headBox.position.set(-2.25, 4.22, 0);
        headBox.castShadow = true;
        headBox.userData = { type: 'traffic_light' };
        sigGroup.add(headBox);
        pickableObjects.push(headBox);

        // Dark backplate border frame for high visibility
        const backplate = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 1.16, 0.04),
          signalVisorMat
        );
        backplate.position.set(-2.25, 4.22, -0.12);
        sigGroup.add(backplate);

        const redLensMat = new THREE.MeshStandardMaterial({
          color: '#ef4444',
          emissive: '#ef4444',
          emissiveIntensity: 2.2,
          roughness: 0.15,
        });
        const yellowLensMat = new THREE.MeshStandardMaterial({
          color: '#f59e0b',
          emissive: '#f59e0b',
          emissiveIntensity: 0.08,
          roughness: 0.15,
        });
        const greenLensMat = new THREE.MeshStandardMaterial({
          color: '#22c55e',
          emissive: '#22c55e',
          emissiveIntensity: 0.08,
          roughness: 0.15,
        });
        const pedSignalMat = new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#38bdf8',
          emissiveIntensity: 1.2,
          roughness: 0.2,
        });

        const lensOffsets: [number, THREE.MeshStandardMaterial][] = [
          [4.54, redLensMat],    // Top: RED STOP ⛔
          [4.22, yellowLensMat], // Mid: AMBER CAUTION ⚠️
          [3.90, greenLensMat],  // Bot: GREEN GO 🟢
        ];

        lensOffsets.forEach(([ly, lMat]) => {
          // Front & Rear Dual-Faced Signal Lenses so visible from both approaches!
          for (const faceDir of [-1, 1]) {
            const lens = new THREE.Mesh(
              new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16),
              lMat
            );
            lens.rotation.x = Math.PI / 2;
            lens.position.set(-2.25, ly, faceDir * 0.15);
            sigGroup.add(lens);

            const visor = new THREE.Mesh(
              new THREE.CylinderGeometry(0.125, 0.125, 0.14, 14, 1, true, 0, Math.PI),
              signalVisorMat
            );
            visor.rotation.z = Math.PI / 2;
            visor.rotation.y = faceDir > 0 ? 0 : Math.PI;
            visor.position.set(-2.25, ly + 0.02, faceDir * 0.18);
            sigGroup.add(visor);
          }
        });

        // Pedestrian Crosswalk Signal Box on vertical pole
        const pedBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.34, 0.18),
          signalVisorMat
        );
        pedBox.position.set(-0.14, 2.15, 0);
        sigGroup.add(pedBox);

        const pedLens = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.22, 0.2),
          pedSignalMat
        );
        pedLens.position.set(-0.14, 2.15, 0);
        sigGroup.add(pedLens);

        worldGroup.add(sigGroup);
        trafficSignalVisuals.push({
          axis: sc.axis,
          redLensMat,
          yellowLensMat,
          greenLensMat,
          pedSignalMat,
        });
      });
    });

    // =========================================================================================
    // 5A-2. DEDICATED 3D BUS PARKING DEPOT & CHARGING STATION (🅿️🚏) AT (-15.4, 0, -2.0)
    //       + CYBER-CAR VIP PARKING PAD (🅿️🏎️) AT (13.8, 0, 5.2)
    // =========================================================================================
    const BUS_DEPOT_COORDS = { x: -15.4, z: -2.0, rotY: 0 };
    const busDepotGroup = new THREE.Group();
    busDepotGroup.position.set(BUS_DEPOT_COORDS.x, 0, BUS_DEPOT_COORDS.z);
    addContactShadow(busDepotGroup, 6.2, 10.6, 0.55);

    // Asphalt Pull-In Apron connecting West Grand Avenue (x = -10.5) to the Depot Bay
    const depotApron = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.095, 10.4), roadMat);
    depotApron.position.set(0.8, 0.045, 0);
    depotApron.receiveShadow = true;
    depotApron.userData = { type: 'bus_depot' };
    busDepotGroup.add(depotApron);
    pickableObjects.push(depotApron);

    // Painted Yellow "BUS PARKING ONLY" Bay Boundary Lines & Wheel-Stop Chocks
    const depotLineMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#ca8a04',
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    for (const sideX of [-1.75, 1.75]) {
      const sideBayLine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 8.8), depotLineMat);
      sideBayLine.position.set(sideX, 0.096, 0);
      busDepotGroup.add(sideBayLine);
    }
    for (const endZ of [-4.4, 4.4]) {
      const endBayLine = new THREE.Mesh(new THREE.BoxGeometry(3.64, 0.025, 0.14), depotLineMat);
      endBayLine.position.set(0, 0.096, endZ);
      busDepotGroup.add(endBayLine);

      // Heavy rubber/concrete wheel-stop chock bar
      const wheelChock = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.26), depotLineMat);
      wheelChock.position.set(0, 0.14, endZ * 0.88);
      wheelChock.castShadow = true;
      busDepotGroup.add(wheelChock);
    }

    // High-Clearance Solar-Glass Bus Depot Canopy Roof (4.15m tall so the luxury bus parks underneath!)
    for (const pz of [-3.6, 0, 3.6]) {
      const depotPillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.14, 4.1, 12),
        signalPoleMat
      );
      depotPillar.position.set(-2.15, 2.05, pz);
      depotPillar.castShadow = true;
      busDepotGroup.add(depotPillar);
    }
    const depotRoofCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.14, 9.4),
      new THREE.MeshStandardMaterial({
        color: '#0284c7',
        emissive: '#0369a1',
        emissiveIntensity: 0.32,
        transparent: true,
        opacity: 0.68,
        roughness: 0.15,
        metalness: 0.5,
      })
    );
    depotRoofCanopy.position.set(-0.2, 4.12, 0);
    depotRoofCanopy.rotation.z = -0.05;
    depotRoofCanopy.castShadow = true;
    depotRoofCanopy.userData = { type: 'bus_depot' };
    busDepotGroup.add(depotRoofCanopy);
    pickableObjects.push(depotRoofCanopy);

    // Depot Illuminated Signboard & Electric Bus Charging Pantograph Totem
    const depotStatusGlowMat = new THREE.MeshStandardMaterial({
      color: '#34d399',
      emissive: '#10b981',
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const depotSignBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.62, 4.6),
      depotStatusGlowMat
    );
    depotSignBoard.position.set(1.85, 4.28, 0);
    depotSignBoard.userData = { type: 'bus_depot' };
    busDepotGroup.add(depotSignBoard);
    pickableObjects.push(depotSignBoard);

    worldGroup.add(busDepotGroup);

    // Build 3D Cyber-Valkyrie GT VIP Parking & Induction Charging Pad at (13.8, 0, 5.2) beside East Grand Ave
    const carParkingPadGroup = new THREE.Group();
    carParkingPadGroup.position.set(13.8, 0, 5.2);
    const carPadApron = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.095, 6.4), roadMat);
    carPadApron.position.set(-0.6, 0.045, 0);
    carPadApron.receiveShadow = true;
    carParkingPadGroup.add(carPadApron);

    const carInductionMat = new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#0891b2',
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const carInductionRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 32),
      carInductionMat
    );
    carInductionRing.rotation.x = -Math.PI / 2;
    carInductionRing.position.set(0, 0.098, 0);
    carParkingPadGroup.add(carInductionRing);
    worldGroup.add(carParkingPadGroup);

    // 5B. Realistic Flowing Scenic Rivers ("Silverbrook River" & "Sakura Creek"), Alpine Waterfall & Arched Stone Bridges
    const riverWaterTex = waterNormalTex.clone();
    riverWaterTex.needsUpdate = true;
    riverWaterTex.repeat.set(4, 18);
    const riverWaterMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      map: riverWaterTex,
      emissive: '#0284c7',
      emissiveIntensity: 0.24,
      roughness: 0.08,
      metalness: 0.32,
      transparent: true,
      opacity: 0.92,
    });
    const riverCobbleMat = new THREE.MeshStandardMaterial({
      map: cliffRockTex,
      color: '#94a3b8',
      roughness: 0.76,
    });
    const lilyPadMat = new THREE.MeshStandardMaterial({
      color: '#16a34a',
      roughness: 0.65,
    });
    const waterLilyMat = new THREE.MeshStandardMaterial({
      color: '#fbcfe8',
      emissive: '#f472b6',
      emissiveIntensity: 0.2,
      roughness: 0.4,
    });

    const buildScenicRiverChannel = (rx: number, rzStart: number, rzEnd: number, width = 3.2) => {
      const length = Math.abs(rzEnd - rzStart);
      const midZ = (rzStart + rzEnd) * 0.5;
      const rGroup = new THREE.Group();
      rGroup.position.set(rx, 0, midZ);

      // Pebbled riverbed & stone embankment curbs
      const riverbed = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.9, 0.06, length + 0.6),
        riverCobbleMat
      );
      riverbed.position.y = 0.015;
      riverbed.receiveShadow = true;
      rGroup.add(riverbed);

      // Flowing crystalline river water surface
      const waterStrip = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.065, length),
        riverWaterMat
      );
      waterStrip.position.y = 0.032;
      waterStrip.receiveShadow = true;
      waterStrip.userData = { type: 'ground' };
      rGroup.add(waterStrip);

      // Smooth riverbank boulders, reeds & floating water lilies along both banks
      const steps = Math.max(3, Math.floor(length / 4.2));
      for (let i = 0; i <= steps; i++) {
        const localZ = -length * 0.46 + (i / steps) * (length * 0.92);
        for (const side of [-1, 1]) {
          const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.32 + ((i + (side > 0 ? 1 : 0)) % 3) * 0.12, 1),
            riverCobbleMat
          );
          rock.position.set(
            side * (width * 0.5 + 0.28 + ((i * 3) % 2) * 0.12),
            0.1,
            localZ + side * 0.22
          );
          rock.scale.set(1.25, 0.62, 1.15);
          rock.castShadow = true;
          rock.receiveShadow = true;
          rGroup.add(rock);
        }

        // Floating emerald lily pad & lotus blossom on calm river stretches
        if (i % 2 === 0) {
          const padX = (i % 4 === 0 ? -1 : 1) * (width * 0.24);
          const lilyPad = new THREE.Mesh(
            new THREE.CylinderGeometry(0.34, 0.34, 0.02, 14),
            lilyPadMat
          );
          lilyPad.position.set(padX, 0.068, localZ);
          rGroup.add(lilyPad);

          const lotus = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.12, 1),
            waterLilyMat
          );
          lotus.position.set(padX, 0.11, localZ);
          lotus.scale.set(1.2, 0.75, 1.2);
          rGroup.add(lotus);
        }
      }

      worldGroup.add(rGroup);
    };

    // Western Silverbrook River (Flows cleanly west of Solaris House & Sunbeam Café compounds along x = -30.8)
    buildScenicRiverChannel(-30.8, -52, -12.6, 3.2);
    buildScenicRiverChannel(-30.8, -8.4, 8.4, 3.2);
    buildScenicRiverChannel(-30.8, 12.6, 54, 3.4);

    // Eastern Sakura Creek (Flows cleanly east of East Blossom Cottage, Academy & Hearth Villa along x = 30.8)
    buildScenicRiverChannel(30.8, -50, -12.6, 2.9);
    buildScenicRiverChannel(30.8, 12.6, 52, 3.1);

    // Northern Alpine Waterfall & Spring Lagoon Headwaters (at x = -30.8, z = -53.5)
    const waterfallGroup = new THREE.Group();
    waterfallGroup.position.set(-30.8, 0, -53.5);
    const cliffMass = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 4.6, 4.8, 16),
      bedrockMat
    );
    cliffMass.position.set(0, 2.2, -1.6);
    cliffMass.castShadow = true;
    cliffMass.receiveShadow = true;
    waterfallGroup.add(cliffMass);

    const cascadeSheet = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 4.4, 0.45),
      riverWaterMat
    );
    cascadeSheet.position.set(0, 2.1, -0.1);
    cascadeSheet.rotation.x = 0.22;
    waterfallGroup.add(cascadeSheet);

    const plungePool = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.8, 0.08, 24),
      riverWaterMat
    );
    plungePool.position.set(0, 0.036, 1.1);
    waterfallGroup.add(plungePool);

    const poolFoam = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 2.2, 24),
      foamRingMat1
    );
    poolFoam.rotation.x = -Math.PI / 2;
    poolFoam.position.set(0, 0.08, 0.8);
    waterfallGroup.add(poolFoam);
    worldGroup.add(waterfallGroup);

    // Arched Stone & Timber Footbridges carrying Boulevards & Trails across the Rivers
    const bridgeArchStoneMat = new THREE.MeshStandardMaterial({
      map: plazaTex,
      color: '#cbd5e1',
      roughness: 0.65,
    });
    const buildStoneRiverBridge = (bx: number, bz: number, spanW = 4.6, deckDepth = 3.8) => {
      const bGroup = new THREE.Group();
      bGroup.position.set(bx, 0, bz);

      // Arched stone deck
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(spanW, 0.18, deckDepth),
        bridgeArchStoneMat
      );
      deck.position.y = 0.16;
      deck.castShadow = true;
      deck.receiveShadow = true;
      deck.userData = { type: 'ground' };
      bGroup.add(deck);

      // Low stone parapet walls & timber top rails on North & South sides of bridge
      for (const sideZ of [-1, 1]) {
        const parapet = new THREE.Mesh(
          new THREE.BoxGeometry(spanW, 0.58, 0.24),
          bridgeArchStoneMat
        );
        parapet.position.set(0, 0.48, sideZ * (deckDepth * 0.5 - 0.12));
        parapet.castShadow = true;
        bGroup.add(parapet);

        for (const postX of [-spanW * 0.45, spanW * 0.45]) {
          const post = new THREE.Mesh(
            new THREE.BoxGeometry(0.34, 0.78, 0.34),
            bridgeArchStoneMat
          );
          post.position.set(postX, 0.56, sideZ * (deckDepth * 0.5 - 0.12));
          post.castShadow = true;
          bGroup.add(post);

          const lantern = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 10, 10),
            new THREE.MeshStandardMaterial({
              color: '#fef08a',
              emissive: '#f59e0b',
              emissiveIntensity: 0.85,
              roughness: 0.2,
            })
          );
          lantern.position.set(postX, 1.02, sideZ * (deckDepth * 0.5 - 0.12));
          bGroup.add(lantern);
        }
      }
      worldGroup.add(bGroup);
    };

    // Bridges where North & South Boulevards and Woodland Trails cross Silverbrook River & Sakura Creek
    buildStoneRiverBridge(-30.8, -10.5, 4.8, 4.2);
    buildStoneRiverBridge(-30.8, 10.5, 4.8, 4.2);
    buildStoneRiverBridge(-30.8, -38, 4.4, 2.8);
    buildStoneRiverBridge(-30.8, 42, 4.4, 2.8);
    buildStoneRiverBridge(30.8, -10.5, 4.8, 4.2);
    buildStoneRiverBridge(30.8, 10.5, 4.8, 4.2);

    // 6. Central Starlight Park (Cobblestone Plaza, Tiered Architectural Fountain, Benches)
    const plazaGeo = new THREE.CylinderGeometry(7.5, 7.5, 0.12, 36);
    const plazaMat = new THREE.MeshStandardMaterial({
      map: plazaTex,
      color: '#ffffff',
      roughness: 0.72,
    });
    const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
    plazaMesh.position.set(0, 0.04, 1);
    plazaMesh.receiveShadow = true;
    plazaMesh.userData = { type: 'ground' };
    worldGroup.add(plazaMesh);

    const fountainGroup = new THREE.Group();
    fountainGroup.position.set(0, 0.09, 1);
    fountainGroup.userData = { type: 'building', buildingId: 'park' };
    worldGroup.add(fountainGroup);
    addContactShadow(fountainGroup, 6.2, 6.2, 0.5);

    const stoneMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55 });
    const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.75, 0.62, 28), stoneMat);
    basinOuter.position.y = 0.28;
    basinOuter.castShadow = true;
    basinOuter.receiveShadow = true;
    basinOuter.userData = { type: 'building', buildingId: 'park' };
    fountainGroup.add(basinOuter);

    const fountainWaterMat = new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      emissive: '#0284c7',
      emissiveIntensity: 0.28,
      roughness: 0.1,
      metalness: 0.25,
    });
    const basinWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.32, 2.32, 0.64, 28),
      fountainWaterMat
    );
    basinWater.position.y = 0.29;
    basinWater.userData = { type: 'building', buildingId: 'park' };
    fountainGroup.add(basinWater);

    // Mid-Tier Fountain Bowl
    const midBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.85, 0.35, 24), stoneMat);
    midBowl.position.y = 1.15;
    midBowl.castShadow = true;
    midBowl.userData = { type: 'building', buildingId: 'park' };
    fountainGroup.add(midBowl);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.9, 16), stoneMat);
    pillar.position.y = 0.98;
    pillar.castShadow = true;
    pillar.userData = { type: 'building', buildingId: 'park' };
    fountainGroup.add(pillar);

    const crystalSpire = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 1),
      new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        emissive: '#38bdf8',
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.3,
      })
    );
    crystalSpire.position.y = 2.32;
    crystalSpire.userData = { type: 'building', buildingId: 'park' };
    fountainGroup.add(crystalSpire);

    // Detailed Park Benches with Cast-Iron Armrests & Wood Slats
    const benchPositions: [number, number, number][] = [
      [-4.3, 1, Math.PI / 2],
      [4.3, 1, -Math.PI / 2],
      [0, -3.3, 0],
    ];
    const woodSlatsMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.72 });
    const ironMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.6,
      roughness: 0.4,
    });
    benchPositions.forEach(([bx, bz, rot]) => {
      const bench = new THREE.Group();
      bench.position.set(bx, 0.08, bz);
      bench.rotation.y = rot;
      addContactShadow(bench, 2.2, 1.0, 0.4);

      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.1, 0.58), woodSlatsMat);
      seat.position.y = 0.38;
      seat.castShadow = true;
      bench.add(seat);

      const back = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.44, 0.09), woodSlatsMat);
      back.position.set(0, 0.64, -0.25);
      back.rotation.x = -0.12;
      back.castShadow = true;
      bench.add(back);

      for (const lx of [-0.78, 0.78]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.56), ironMat);
        leg.position.set(lx, 0.21, 0);
        bench.add(leg);
      }
      worldGroup.add(bench);
    });

    // 7. Detailed Realistic Architectural Buildings with Accessible Furnished Interiors & Cutaway Roofs
    const windowMaterials: THREE.MeshStandardMaterial[] = [];
    const buildingCutawayRefs: Record<
      string,
      {
        roofGroup: THREE.Group;
        frontUpperWall: THREE.Mesh;
        roofMat: THREE.MeshStandardMaterial;
        wallMat: THREE.MeshStandardMaterial;
      }
    > = {};
    pickableObjects.push(
      plazaMesh,
      basinOuter,
      pillar,
      crystalSpire
    );

    // 6B. Build the 4 Dedicated "Two-Place" Seating Sanctuaries (2 in Visions City + 2 in Second City / J-Tech City)
    // Each Two-Place Spot has a shared 2-person Loveseat Bench (`seatA`, `seatB`), 2 Companion Lounge Chairs (`chairA`, `chairB`)
    // facing a Bistro Table with coffee cups & lantern, plus a floral/sakura pergola arch!
    Object.values(TWO_PLACE_SPOTS).forEach((spot) => {
      const isNeo = spot.cityId === 'city2';
      const spotGroup = new THREE.Group();
      worldGroup.add(spotGroup);

      // 1. Circular Ornamental Terrace Plinth & Glowing Rim
      const terraceDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(2.75, 2.88, 0.06, 32),
        new THREE.MeshStandardMaterial({
          map: plazaTex,
          color: isNeo ? '#1e293b' : '#f1f5f9',
          roughness: 0.65,
          metalness: isNeo ? 0.35 : 0.08,
        })
      );
      terraceDisc.position.set(spot.center.x, 0.03, spot.center.z);
      terraceDisc.receiveShadow = true;
      terraceDisc.userData = { type: 'two_place_spot', spotId: spot.id, seatingChoice: 'bench' };
      spotGroup.add(terraceDisc);
      pickableObjects.push(terraceDisc);

      const rimMat = new THREE.MeshStandardMaterial({
        color: spot.accentColor,
        emissive: spot.accentColor,
        emissiveIntensity: isNeo ? 0.85 : 0.4,
        roughness: 0.25,
        metalness: 0.5,
      });
      const terraceRim = new THREE.Mesh(
        new THREE.TorusGeometry(2.78, 0.045, 10, 40),
        rimMat
      );
      terraceRim.rotation.x = Math.PI / 2;
      terraceRim.position.set(spot.center.x, 0.065, spot.center.z);
      spotGroup.add(terraceRim);

      // 2. Shared Two-Place Loveseat Bench (Centered between seatA and seatB at z = spot.center.z - 0.75)
      const benchCenterX = (spot.seatA.x + spot.seatB.x) * 0.5;
      const benchCenterZ = (spot.seatA.z + spot.seatB.z) * 0.5;
      const twoPlaceBench = new THREE.Group();
      twoPlaceBench.position.set(benchCenterX, 0, benchCenterZ);
      addContactShadow(twoPlaceBench, 2.45, 1.05, 0.48);

      const benchFrameMat = new THREE.MeshStandardMaterial({
        map: woodDeckTex,
        color: isNeo ? '#0f172a' : '#78350f',
        roughness: 0.52,
        metalness: isNeo ? 0.45 : 0.12,
      });
      const cushionMat = new THREE.MeshStandardMaterial({
        color: isNeo ? '#164e63' : '#fff1f2',
        roughness: 0.68,
      });
      const accentPillowMat = new THREE.MeshStandardMaterial({
        color: spot.accentColor,
        emissive: spot.accentColor,
        emissiveIntensity: 0.22,
        roughness: 0.55,
      });

      // Bench Base & Plush Seat Cushion (Top at y = 0.45m so pelvisY = 0.50 rests flush on the bench!)
      const benchSeatFrame = new THREE.Mesh(
        new THREE.BoxGeometry(2.16, 0.08, 0.62),
        benchFrameMat
      );
      benchSeatFrame.position.set(0, 0.36, 0);
      benchSeatFrame.castShadow = true;
      benchSeatFrame.receiveShadow = true;
      benchSeatFrame.userData = { type: 'two_place_spot', spotId: spot.id, seatingChoice: 'bench' };
      twoPlaceBench.add(benchSeatFrame);
      pickableObjects.push(benchSeatFrame);

      const benchCushion = new THREE.Mesh(
        new THREE.BoxGeometry(2.04, 0.06, 0.56),
        cushionMat
      );
      benchCushion.position.set(0, 0.42, 0.01);
      benchCushion.castShadow = true;
      benchCushion.receiveShadow = true;
      benchCushion.userData = { type: 'two_place_spot', spotId: spot.id, seatingChoice: 'bench' };
      twoPlaceBench.add(benchCushion);
      pickableObjects.push(benchCushion);

      // Individual Seat A & Seat B Tufted Pads so it visibly looks like a Two-Place Loveseat
      for (const sx of [-0.52, 0.52]) {
        const seatPad = new THREE.Mesh(
          new THREE.BoxGeometry(0.92, 0.025, 0.52),
          accentPillowMat
        );
        seatPad.position.set(sx, 0.455, 0.01);
        seatPad.userData = { type: 'two_place_spot', spotId: spot.id, seatingChoice: 'bench' };
        twoPlaceBench.add(seatPad);
        pickableObjects.push(seatPad);
      }

      // Sculpted Backrest with Accent Trim & Cozy Throw Pillows
      const benchBack = new THREE.Mesh(
        new THREE.BoxGeometry(2.14, 0.48, 0.09),
        benchFrameMat
      );
      benchBack.position.set(0, 0.66, -0.26);
      benchBack.rotation.x = -0.1;
      benchBack.castShadow = true;
      benchBack.userData = { type: 'two_place_spot', spotId: spot.id, seatingChoice: 'bench' };
      twoPlaceBench.add(benchBack);
      pickableObjects.push(benchBack);

      const benchTopRail = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.05, 0.11),
        rimMat
      );
      benchTopRail.position.set(0, 0.91, -0.28);
      twoPlaceBench.add(benchTopRail);

      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.38, 0.58),
          ironMat
        );
        leg.position.set(side * 0.96, 0.19, 0);
        twoPlaceBench.add(leg);

        const armrest = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.06, 0.62),
          benchFrameMat
        );
        armrest.position.set(side * 1.0, 0.56, 0);
        twoPlaceBench.add(armrest);

        const armPost = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 0.2, 8),
          ironMat
        );
        armPost.position.set(side * 1.0, 0.46, 0.22);
        twoPlaceBench.add(armPost);

        const pillow = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.22, 0.12),
          accentPillowMat
        );
        pillow.position.set(side * 0.84, 0.56, -0.14);
        pillow.rotation.z = side * 0.22;
        pillow.rotation.y = -side * 0.25;
        twoPlaceBench.add(pillow);
      }
      spotGroup.add(twoPlaceBench);

      // 3. Two Companion Lounge Chairs (`chairA` & `chairB`) facing a Round Bistro Table
      const buildLoungeChair = (chairCoord: { x: number; z: number; rotationY: number }) => {
        const chair = new THREE.Group();
        chair.position.set(chairCoord.x, 0, chairCoord.z);
        chair.rotation.y = chairCoord.rotationY;
        addContactShadow(chair, 1.05, 1.05, 0.42);

        const chairBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.74, 0.36, 0.7),
          benchFrameMat
        );
        chairBase.position.set(0, 0.18, 0);
        chairBase.castShadow = true;
        chairBase.receiveShadow = true;
        chairBase.userData = { type: 'two_place_spot', spotId: spot.id, seatingChoice: 'chairs' };
        chair.add(chairBase);
        pickableObjects.push(chairBase);

        const chairCushion = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.08, 0.64),
          cushionMat
        );
        chairCushion.position.set(0, 0.4, 0.02);
        chairCushion.castShadow = true;
        chairCushion.userData = { type: 'two_place_spot', spotId: spot.id, seatingChoice: 'chairs' };
        chair.add(chairCushion);
        pickableObjects.push(chairCushion);

        const chairPad = new THREE.Mesh(
          new THREE.BoxGeometry(0.58, 0.025, 0.54),
          accentPillowMat
        );
        chairPad.position.set(0, 0.445, 0.02);
        chairPad.userData = { type: 'two_place_spot', spotId: spot.id, seatingChoice: 'chairs' };
        chair.add(chairPad);
        pickableObjects.push(chairPad);

        const chairBack = new THREE.Mesh(
          new THREE.BoxGeometry(0.72, 0.46, 0.1),
          benchFrameMat
        );
        chairBack.position.set(0, 0.64, -0.29);
        chairBack.rotation.x = -0.12;
        chairBack.castShadow = true;
        chairBack.userData = { type: 'two_place_spot', spotId: spot.id, seatingChoice: 'chairs' };
        chair.add(chairBack);
        pickableObjects.push(chairBack);

        for (const cSide of [-1, 1]) {
          const cArm = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 0.22, 0.66),
            benchFrameMat
          );
          cArm.position.set(cSide * 0.34, 0.48, -0.02);
          chair.add(cArm);
        }

        spotGroup.add(chair);
      };
      buildLoungeChair(spot.chairA);
      buildLoungeChair(spot.chairB);

      // Round Bistro Table between Chair A and Chair B with 2 Cups & Glowing Lantern
      const tableX = (spot.chairA.x + spot.chairB.x) * 0.5;
      const tableZ = (spot.chairA.z + spot.chairB.z) * 0.5;
      const tableGroup = new THREE.Group();
      tableGroup.position.set(tableX, 0, tableZ);
      addContactShadow(tableGroup, 1.2, 1.2, 0.38);

      const tablePedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.26, 0.64, 14),
        ironMat
      );
      tablePedestal.position.y = 0.32;
      tablePedestal.castShadow = true;
      tableGroup.add(tablePedestal);

      const tableTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.5, 0.05, 24),
        new THREE.MeshStandardMaterial({
          color: isNeo ? '#0f172a' : '#f8fafc',
          roughness: 0.2,
          metalness: isNeo ? 0.6 : 0.1,
        })
      );
      tableTop.position.y = 0.65;
      tableTop.castShadow = true;
      tableTop.receiveShadow = true;
      tableTop.userData = { type: 'two_place_spot', spotId: spot.id, seatingChoice: 'chairs' };
      tableGroup.add(tableTop);
      pickableObjects.push(tableTop);

      const tableRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.018, 8, 24),
        rimMat
      );
      tableRim.rotation.x = Math.PI / 2;
      tableRim.position.y = 0.655;
      tableGroup.add(tableRim);

      // Two Espresso/Tea Cups & Glowing Centerpiece Lantern on the Bistro Table
      const cupMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
      for (const cx of [-0.22, 0.22]) {
        const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.015, 12), cupMat);
        saucer.position.set(cx, 0.682, 0.04);
        tableGroup.add(saucer);
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.07, 12), accentPillowMat);
        cup.position.set(cx, 0.72, 0.04);
        tableGroup.add(cup);
      }
      const centerLantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.065, 0.16, 12),
        rimMat
      );
      centerLantern.position.set(0, 0.75, -0.08);
      tableGroup.add(centerLantern);
      spotGroup.add(tableGroup);

      // 4. Romantic Floral / Cyber-Sakura Pergola Archway behind the Two-Place Bench
      const archGroup = new THREE.Group();
      archGroup.position.set(benchCenterX, 0, benchCenterZ - 0.52);
      for (const px of [-1.32, 1.32]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.085, 2.35, 12),
          benchFrameMat
        );
        post.position.set(px, 1.175, 0);
        post.castShadow = true;
        archGroup.add(post);

        const lanternGlobe = new THREE.Mesh(
          new THREE.SphereGeometry(0.13, 12, 12),
          rimMat
        );
        lanternGlobe.position.set(px, 2.05, 0.18);
        archGroup.add(lanternGlobe);
      }
      const topBeam = new THREE.Mesh(
        new THREE.BoxGeometry(2.95, 0.1, 0.28),
        benchFrameMat
      );
      topBeam.position.set(0, 2.36, 0);
      topBeam.castShadow = true;
      archGroup.add(topBeam);

      // Blooming Rose / Sakura Blossom Clusters along the Pergola Arch
      const blossomMat = new THREE.MeshStandardMaterial({
        color: spot.accentColor,
        emissive: spot.accentColor,
        emissiveIntensity: isNeo ? 0.45 : 0.18,
        roughness: 0.6,
      });
      for (let bx = -1.2; bx <= 1.2; bx += 0.4) {
        const bloom = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.22 + (Math.abs(bx) < 0.5 ? 0.06 : 0), 1),
          blossomMat
        );
        bloom.position.set(bx, 2.46 + Math.cos(bx) * 0.08, 0.06);
        archGroup.add(bloom);
      }
      spotGroup.add(archGroup);
    });

    const createDetailedBuilding = (b: BuildingInfo) => {
      if (b.id === 'park' || b.id === 'neo_plaza') return;

      const group = new THREE.Group();
      group.position.set(b.position[0], 0, b.position[2]);
      group.userData = { type: 'building', buildingId: b.id };

      const [w, h, d] = b.size;
      addContactShadow(group, w + 3.8, d + 3.8, 0.68);

      const facadeStyle =
        b.id === 'school' || b.id === 'cafe'
          ? 'brick'
          : b.id === 'lin_cottage'
          ? 'siding'
          : 'stucco';
      const wallTex = createFacadeTexture(b.wallColor, facadeStyle);
      const roofTex = createRoofTileTexture(b.roofColor);

      // Architectural Stone Foundation Plinth
      const plinthMat = new THREE.MeshStandardMaterial({
        map: cliffRockTex,
        color: '#64748b',
        roughness: 0.82,
      });
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.72, 0.28, d + 0.72),
        plinthMat
      );
      plinth.position.y = 0.14;
      plinth.receiveShadow = true;
      plinth.userData = { type: 'building', buildingId: b.id };
      group.add(plinth);
      pickableObjects.push(plinth);

      // Walkable Warm Hardwood Plank Interior Floor
      const interiorFloor = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.3, 0.08, d - 0.3),
        new THREE.MeshStandardMaterial({
          map: woodDeckTex,
          color: b.category === 'residence' ? '#d97706' : '#f59e0b',
          roughness: 0.42,
          metalness: 0.08,
        })
      );
      interiorFloor.position.y = 0.28;
      interiorFloor.receiveShadow = true;
      interiorFloor.userData = { type: 'ground' };
      group.add(interiorFloor);
      pickableObjects.push(interiorFloor);

      const faceSign = b.position[2] < 0 ? 1 : -1;
      const wallThick = 0.3;
      const wallMat = new THREE.MeshStandardMaterial({
        map: wallTex,
        color: '#ffffff',
        roughness: 0.68,
      });
      const frontUpperWallMat = wallMat.clone();
      frontUpperWallMat.transparent = true;

      // Back Wall
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallThick), wallMat);
      backWall.position.set(0, h / 2 + 0.26, -faceSign * (d / 2 - wallThick / 2));
      backWall.castShadow = true;
      backWall.receiveShadow = true;
      backWall.userData = { type: 'building', buildingId: b.id };
      group.add(backWall);
      pickableObjects.push(backWall);

      // Left & Right Side Walls
      for (const sideX of [-1, 1]) {
        const sideWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, h, d), wallMat);
        sideWall.position.set(sideX * (w / 2 - wallThick / 2), h / 2 + 0.26, 0);
        sideWall.castShadow = true;
        sideWall.receiveShadow = true;
        sideWall.userData = { type: 'building', buildingId: b.id };
        group.add(sideWall);
        pickableObjects.push(sideWall);
      }

      // Architectural Corner Trim Pilasters / Stone Quoins
      const trimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.52 });
      for (const cx of [-1, 1]) {
        for (const cz of [-1, 1]) {
          const pilaster = new THREE.Mesh(
            new THREE.BoxGeometry(0.36, h + 0.06, 0.36),
            trimMat
          );
          pilaster.position.set(cx * (w / 2 - 0.08), h / 2 + 0.26, cz * (d / 2 - 0.08));
          pilaster.castShadow = true;
          group.add(pilaster);
        }
      }

      // Front Wall Left & Right Sections leaving a wide accessible doorway in the center
      const doorOpeningW = 1.85;
      const frontSideW = (w - doorOpeningW) / 2;
      for (const sideX of [-1, 1]) {
        const fWall = new THREE.Mesh(
          new THREE.BoxGeometry(frontSideW, h * 0.52, wallThick),
          wallMat
        );
        fWall.position.set(
          sideX * (doorOpeningW / 2 + frontSideW / 2),
          (h * 0.52) / 2 + 0.26,
          faceSign * (d / 2 - wallThick / 2)
        );
        fWall.castShadow = true;
        fWall.receiveShadow = true;
        fWall.userData = { type: 'building', buildingId: b.id };
        group.add(fWall);
        pickableObjects.push(fWall);
      }

      // Upper Front Wall (Fades out smoothly when viewing inside the house!)
      const frontUpperWall = new THREE.Mesh(
        new THREE.BoxGeometry(w, h * 0.48, wallThick),
        frontUpperWallMat
      );
      frontUpperWall.position.set(
        0,
        h * 0.52 + (h * 0.48) / 2 + 0.26,
        faceSign * (d / 2 - wallThick / 2)
      );
      frontUpperWall.castShadow = true;
      frontUpperWall.userData = { type: 'building', buildingId: b.id };
      group.add(frontUpperWall);
      pickableObjects.push(frontUpperWall);

      // Rich Multi-Room Interior Furnishings
      const interiorGroup = new THREE.Group();
      interiorGroup.position.y = 0.32;
      group.add(interiorGroup);

      // Woven Center Area Rug
      const rug = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 1.75, 0.03, 24),
        new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.88 })
      );
      rug.position.set(0, 0.02, 0);
      interiorGroup.add(rug);

      if (b.category === 'residence') {
        // Cozy Bed with Timber Headboard & Pillows in Back-Left Corner
        const bedFrame = new THREE.Mesh(
          new THREE.BoxGeometry(1.75, 0.36, 2.2),
          new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.68 })
        );
        bedFrame.position.set(-w * 0.28, 0.18, -faceSign * (d * 0.24));
        interiorGroup.add(bedFrame);

        const headboard = new THREE.Mesh(
          new THREE.BoxGeometry(1.75, 0.95, 0.14),
          new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.65 })
        );
        headboard.position.set(-w * 0.28, 0.48, -faceSign * (d * 0.24 + 1.02));
        interiorGroup.add(headboard);

        const mattress = new THREE.Mesh(
          new THREE.BoxGeometry(1.62, 0.22, 2.05),
          new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 })
        );
        mattress.position.set(-w * 0.28, 0.38, -faceSign * (d * 0.24));
        interiorGroup.add(mattress);

        const blanket = new THREE.Mesh(
          new THREE.BoxGeometry(1.64, 0.24, 1.32),
          new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.8 })
        );
        blanket.position.set(-w * 0.28, 0.39, -faceSign * (d * 0.11));
        interiorGroup.add(blanket);

        // Tall Wooden Bookshelf with Colorful Books along Side Wall
        const bookshelf = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 1.85, 1.4),
          new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.68 })
        );
        bookshelf.position.set(-w * 0.42, 0.92, faceSign * (d * 0.12));
        interiorGroup.add(bookshelf);

        // Creative Desk & Glowing Studio Workstation in Back-Right Corner
        const desk = new THREE.Mesh(
          new THREE.BoxGeometry(1.85, 0.74, 0.88),
          new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.65 })
        );
        desk.position.set(w * 0.26, 0.37, -faceSign * (d * 0.28));
        interiorGroup.add(desk);

        const monitor = new THREE.Mesh(
          new THREE.BoxGeometry(0.82, 0.5, 0.08),
          new THREE.MeshStandardMaterial({
            color: '#0f172a',
            emissive: '#38bdf8',
            emissiveIntensity: 0.68,
          })
        );
        monitor.position.set(w * 0.26, 0.98, -faceSign * (d * 0.32));
        interiorGroup.add(monitor);

        // Cozy Lounge Sofa & Coffee Table
        const sofa = new THREE.Mesh(
          new THREE.BoxGeometry(1.95, 0.58, 0.86),
          new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 })
        );
        sofa.position.set(w * 0.24, 0.29, faceSign * (d * 0.14));
        interiorGroup.add(sofa);

        // Warm Interior Floor Lamp
        const lampStand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.16, 1.55, 10),
          ironMat
        );
        lampStand.position.set(w * 0.4, 0.78, 0);
        interiorGroup.add(lampStand);
        const lampShade = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 0.38, 14),
          new THREE.MeshStandardMaterial({
            color: '#fef3c7',
            emissive: '#f59e0b',
            emissiveIntensity: 0.75,
          })
        );
        lampShade.position.set(w * 0.4, 1.6, 0);
        interiorGroup.add(lampShade);
      } else {
        // Café / Academy Interior Counter & Study Tables
        const counter = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.55, 0.95, 0.95),
          new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.55 })
        );
        counter.position.set(0, 0.48, -faceSign * (d * 0.26));
        interiorGroup.add(counter);
      }

      // Realistic Architectural Pitched Gable Roof, Eaves, Dormers & Chimney (Cutaway-capable!)
      const roofGroup = new THREE.Group();
      group.add(roofGroup);

      const corniceMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.55 });
      const midBelt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.18, d + 0.28), corniceMat);
      midBelt.position.y = h * 0.52 + 0.26;
      roofGroup.add(midBelt);

      const topCornice = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.56, 0.24, d + 0.56),
        corniceMat
      );
      topCornice.position.y = h + 0.26;
      topCornice.castShadow = true;
      roofGroup.add(topCornice);

      const roofMat = new THREE.MeshStandardMaterial({
        map: roofTex,
        color: '#ffffff',
        roughness: 0.54,
        transparent: true,
      });

      // True Architectural Gabled Roof Slopes (Left & Right Pitched Roof Planes with Overhanging Eaves)
      const roofPeakH = 2.45;
      const overhangW = w / 2 + 0.58;
      const overhangD = d + 0.85;
      const slopeLen = Math.hypot(overhangW, roofPeakH);
      const slopeAngle = Math.atan2(roofPeakH, overhangW);

      for (const sideX of [-1, 1]) {
        const slopeMesh = new THREE.Mesh(
          new THREE.BoxGeometry(slopeLen, 0.2, overhangD),
          roofMat
        );
        slopeMesh.position.set(
          sideX * (overhangW / 2 - 0.06),
          h + 0.28 + roofPeakH / 2,
          0
        );
        slopeMesh.rotation.z = -sideX * slopeAngle;
        slopeMesh.castShadow = true;
        slopeMesh.receiveShadow = true;
        slopeMesh.userData = { type: 'building', buildingId: b.id };
        roofGroup.add(slopeMesh);
        pickableObjects.push(slopeMesh);
      }

      // Timber Ridge Cap Beam running along the peak of the roof
      const ridgeCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.26, overhangD + 0.1),
        new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.65 })
      );
      ridgeCap.position.set(0, h + 0.3 + roofPeakH, 0);
      ridgeCap.castShadow = true;
      roofGroup.add(ridgeCap);

      // Front & Back Triangular Gable Pediment Walls with Circular Attic Louver Vent
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-w / 2, 0);
      gableShape.lineTo(w / 2, 0);
      gableShape.lineTo(0, roofPeakH);
      gableShape.closePath();
      const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
        depth: wallThick,
        bevelEnabled: false,
      });
      for (const sideZ of [-1, 1]) {
        const gableMesh = new THREE.Mesh(gableGeo, wallMat);
        gableMesh.position.set(
          0,
          h + 0.26,
          sideZ * (d / 2 - wallThick / 2) - wallThick / 2
        );
        gableMesh.castShadow = true;
        gableMesh.receiveShadow = true;
        gableMesh.userData = { type: 'building', buildingId: b.id };
        roofGroup.add(gableMesh);
        pickableObjects.push(gableMesh);

        // Decorative Circular Attic Vent Window & Timber Gable Bargeboard Trim in Gable Peak
        const vent = new THREE.Mesh(
          new THREE.CylinderGeometry(0.44, 0.44, 0.16, 18),
          corniceMat
        );
        vent.rotation.x = Math.PI / 2;
        vent.position.set(0, h + 0.26 + roofPeakH * 0.52, sideZ * (d / 2 + 0.03));
        roofGroup.add(vent);

        const ventGlass = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.18, 16),
          new THREE.MeshStandardMaterial({
            color: '#bae6fd',
            emissive: '#fbbf24',
            emissiveIntensity: 0.35,
            roughness: 0.15,
          })
        );
        ventGlass.rotation.x = Math.PI / 2;
        ventGlass.position.set(0, h + 0.26 + roofPeakH * 0.52, sideZ * (d / 2 + 0.03));
        roofGroup.add(ventGlass);
      }

      // Architectural Rooftop Dormer Window on the Front Roof Slope
      const dormerGroup = new THREE.Group();
      dormerGroup.position.set(-w * 0.22, h + 0.26 + roofPeakH * 0.42, faceSign * (d * 0.28));
      const dormerBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 1.15, 1.35),
        wallMat
      );
      dormerBody.castShadow = true;
      dormerGroup.add(dormerBody);
      const dormerRoof = new THREE.Mesh(
        new THREE.ConeGeometry(1.18, 0.72, 4),
        roofMat
      );
      dormerRoof.position.y = 0.88;
      dormerRoof.rotation.y = Math.PI / 4;
      dormerGroup.add(dormerRoof);
      const dormerPane = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.72, 0.1),
        new THREE.MeshStandardMaterial({
          color: '#e0f2fe',
          emissive: '#fbbf24',
          emissiveIntensity: 0.42,
          roughness: 0.12,
        })
      );
      dormerPane.position.set(0, 0.02, faceSign * 0.66);
      dormerGroup.add(dormerPane);
      roofGroup.add(dormerGroup);

      // Brick Masonry Chimney with Stepped Cap & Clay Flue Pots
      const chimneyGroup = new THREE.Group();
      chimneyGroup.position.set(w * 0.3, h + 1.55, -d * 0.22);
      const chimneyShaft = new THREE.Mesh(
        new THREE.BoxGeometry(0.78, 2.2, 0.78),
        new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.82 })
      );
      chimneyShaft.castShadow = true;
      chimneyGroup.add(chimneyShaft);
      const chimneyCrown = new THREE.Mesh(
        new THREE.BoxGeometry(0.94, 0.18, 0.94),
        corniceMat
      );
      chimneyCrown.position.y = 1.12;
      chimneyGroup.add(chimneyCrown);
      for (const potX of [-0.18, 0.18]) {
        const fluePot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.13, 0.38, 12),
          new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.7 })
        );
        fluePot.position.set(potX, 1.35, 0);
        chimneyGroup.add(fluePot);
      }
      roofGroup.add(chimneyGroup);

      buildingCutawayRefs[b.id] = {
        roofGroup,
        frontUpperWall,
        roofMat,
        wallMat: frontUpperWallMat,
      };

      // Framed Windows with Louvered Exterior Shutters, Mullions, Sills & Flower Planter Boxes
      const winGlassMat = new THREE.MeshStandardMaterial({
        color: '#e0f2fe',
        emissive: '#f59e0b',
        emissiveIntensity: 0.18,
        roughness: 0.1,
        metalness: 0.38,
      });
      windowMaterials.push(winGlassMat);
      const frameMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.48 });
      const shutterMat = new THREE.MeshStandardMaterial({
        color: b.roofColor,
        roughness: 0.62,
      });

      const cols = Math.max(2, Math.floor(w / 2.6));
      for (let c = 0; c < cols; c++) {
        const wx = (c - (cols - 1) / 2) * 2.35;
        for (const wy of [1.68, 3.65]) {
          if (wy + 0.65 > h) continue;
          if (wy < 2.5 && Math.abs(wx) < 1.3) continue;

          for (const side of [1, -1]) {
            const wz = side * (d / 2 + 0.02);
            const winGroup = new THREE.Group();
            winGroup.position.set(wx, wy, wz);

            // Outer Window Casement Frame & Stone Header Lintel
            const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.24, 0.1), frameMat);
            winGroup.add(frame);

            const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.14, 0.18), corniceMat);
            lintel.position.set(0, 0.64, side * 0.04);
            winGroup.add(lintel);

            const sill = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.1, 0.24), corniceMat);
            sill.position.set(0, -0.6, side * 0.05);
            winGroup.add(sill);

            // Left & Right Louvered Architectural Shutters
            for (const shSide of [-1, 1]) {
              const shutter = new THREE.Mesh(
                new THREE.BoxGeometry(0.28, 1.18, 0.08),
                shutterMat
              );
              shutter.position.set(shSide * 0.72, 0, side * 0.03);
              winGroup.add(shutter);
            }

            // Colorful Window Flower Planter Box on lower windows
            if (wy < 2.2) {
              const planter = new THREE.Mesh(
                new THREE.BoxGeometry(1.14, 0.2, 0.26),
                new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 })
              );
              planter.position.set(0, -0.7, side * 0.13);
              winGroup.add(planter);

              const blooms = new THREE.Mesh(
                new THREE.BoxGeometry(1.06, 0.16, 0.22),
                new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.68 })
              );
              blooms.position.set(0, -0.55, side * 0.13);
              winGroup.add(blooms);
            }

            const pane = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.04, 0.12), winGlassMat);
            winGroup.add(pane);

            const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.06, 0.14), frameMat);
            winGroup.add(vBar);
            const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.05, 0.14), frameMat);
            winGroup.add(hBar);

            if (wy > 2.5 && side === faceSign) {
              roofGroup.add(winGroup);
            } else {
              group.add(winGroup);
            }
          }
        }
      }

      // Covered Timber Front Porch / Veranda, Steps, Balustrade Railings & Coach Lantern
      const doorZ = faceSign * (d / 2 + 0.04);
      const porchW = Math.min(w - 0.8, 4.8);
      const porchD = 1.65;

      // Raised Porch Deck & Stone Steps
      const porchDeck = new THREE.Mesh(
        new THREE.BoxGeometry(porchW, 0.26, porchD),
        new THREE.MeshStandardMaterial({
          map: woodDeckTex,
          color: '#92400e',
          roughness: 0.72,
        })
      );
      porchDeck.position.set(0, 0.13, doorZ + faceSign * (porchD / 2));
      porchDeck.receiveShadow = true;
      porchDeck.userData = { type: 'ground' };
      group.add(porchDeck);
      pickableObjects.push(porchDeck);

      const steps = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.16, 0.68),
        plinthMat
      );
      steps.position.set(0, 0.08, doorZ + faceSign * (porchD + 0.28));
      steps.receiveShadow = true;
      steps.userData = { type: 'ground' };
      group.add(steps);
      pickableObjects.push(steps);

      // Swung-Open Solid Wood Panel Door with Brass Handle
      const openDoor = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 2.18, 0.12),
        new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.58 })
      );
      openDoor.position.set(-0.78, 1.32, doorZ + faceSign * 0.42);
      openDoor.rotation.y = faceSign * 1.15;
      group.add(openDoor);

      // Warm Glowing Brass Coach Lantern beside the Front Door
      const coachLantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.1, 0.32, 8),
        winGlassMat
      );
      coachLantern.position.set(1.18, 1.85, doorZ + faceSign * 0.12);
      group.add(coachLantern);

      // Pitched Porch Roof Awning
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(porchW + 0.3, 0.22, porchD + 0.25),
        roofMat
      );
      awning.position.set(0, 2.68, doorZ + faceSign * (porchD / 2));
      awning.rotation.x = faceSign * 0.14;
      awning.castShadow = true;
      group.add(awning);

      // Turned Porch Columns & Wooden Balustrade Railings
      const colPositions = [-porchW / 2 + 0.22, -1.05, 1.05, porchW / 2 - 0.22];
      colPositions.forEach((cx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.45, 12), frameMat);
        col.position.set(cx, 1.42, doorZ + faceSign * (porchD - 0.14));
        col.castShadow = true;
        group.add(col);
      });

      // Left & Right Front Porch Handrails
      for (const rSide of [-1, 1]) {
        const railSpan = (porchW / 2 - 1.25);
        if (railSpan > 0.3) {
          const railX = rSide * (1.05 + railSpan / 2);
          const topRail = new THREE.Mesh(
            new THREE.BoxGeometry(railSpan, 0.08, 0.08),
            frameMat
          );
          topRail.position.set(railX, 0.92, doorZ + faceSign * (porchD - 0.14));
          group.add(topRail);
        }
      }

      // Private Yard Garden Fence, Manicured Hedges & Cobblestone Walkway for Residences (City 2 uses default; City 1 uses bespoke compounds)
      const hedgeMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 });
      if (b.category === 'residence' && b.cityId !== 'city1') {
        for (const sideX of [-1, 1]) {
          const hedge = new THREE.Mesh(
            new THREE.BoxGeometry(1.8, 0.68, 0.62),
            hedgeMat
          );
          hedge.position.set(sideX * (w * 0.34), 0.34, doorZ + faceSign * 1.95);
          hedge.castShadow = true;
          group.add(hedge);

          // Stone Entry Gate Pillar with Glowing Lantern Cap
          const pillar = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 1.05, 0.42),
            corniceMat
          );
          pillar.position.set(sideX * 1.18, 0.52, doorZ + faceSign * 2.15);
          pillar.castShadow = true;
          group.add(pillar);

          const pillarOrb = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 12, 10),
            winGlassMat
          );
          pillarOrb.position.set(sideX * 1.18, 1.14, doorZ + faceSign * 2.15);
          group.add(pillarOrb);
        }

        // Climbing Botanical Ivy & Rose Trellis on Side Facade
        const trellisMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.75 });
        const trellisFrame = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 2.6, 1.4),
          trellisMat
        );
        trellisFrame.position.set(w / 2 + 0.04, 1.55, 0);
        group.add(trellisFrame);

        const ivyFoliage = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 2.2, 1.15),
          hedgeMat
        );
        ivyFoliage.position.set(w / 2 + 0.08, 1.5, 0);
        group.add(ivyFoliage);
      } else if (b.cityId === 'city1' && b.category === 'residence') {
        // Keep the decorative botanical ivy trellis on the side facade for City 1 residences
        const trellisMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.75 });
        const trellisFrame = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 2.6, 1.4),
          trellisMat
        );
        trellisFrame.position.set(w / 2 + 0.04, 1.55, 0);
        group.add(trellisFrame);

        const ivyFoliage = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 2.2, 1.15),
          hedgeMat
        );
        ivyFoliage.position.set(w / 2 + 0.08, 1.5, 0);
        group.add(ivyFoliage);
      }

      // Architectural Ashlar Corner Stone Quoins along all 4 vertical corners of the building
      for (const qx of [-1, 1]) {
        for (const qz of [-1, 1]) {
          for (let qy = 0.65; qy < h - 0.3; qy += 0.72) {
            const quoin = new THREE.Mesh(
              new THREE.BoxGeometry(0.34, 0.32, 0.34),
              corniceMat
            );
            quoin.position.set(qx * (w / 2 - 0.08), qy, qz * (d / 2 - 0.08));
            group.add(quoin);
          }
        }
      }

      // Exposed Timber Eaves Brackets (Corbels) under the pitched roof overhang
      const corbelMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.68 });
      for (let bz = -d / 2 + 0.8; bz <= d / 2 - 0.8; bz += 1.6) {
        for (const sideX of [-1, 1]) {
          const corbel = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 0.24, 0.14),
            corbelMat
          );
          corbel.position.set(sideX * (w / 2 + 0.18), h + 0.16, bz);
          roofGroup.add(corbel);
        }
      }

      // Upper-Floor Wrought-Iron Juliet Balcony above the Front Porch
      if (h >= 3.8) {
        const julietDeck = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.14, 0.68),
          corniceMat
        );
        julietDeck.position.set(0, 3.05, doorZ + faceSign * 0.28);
        roofGroup.add(julietDeck);

        const julietRail = new THREE.Mesh(
          new THREE.BoxGeometry(2.16, 0.68, 0.08),
          ironMat
        );
        julietRail.position.set(0, 3.44, doorZ + faceSign * 0.58);
        roofGroup.add(julietRail);
      }

      // Stepping-Stone Garden Walkway for City 2 (City 1 properties have bespoke paved walkways & driveways)
      if (b.cityId !== 'city1') {
        for (let p = 1; p <= 5; p++) {
          const stone = new THREE.Mesh(
            new THREE.CylinderGeometry(0.52, 0.55, 0.06, 12),
            new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.75 })
          );
          stone.position.set(
            p % 2 === 0 ? 0.16 : -0.16,
            0.04,
            doorZ + faceSign * (1.85 + p * 0.95)
          );
          stone.receiveShadow = true;
          group.add(stone);
        }
      }

      // Landmark-Specific Architectural Additions
      if (b.id === 'solaris_house') {
        const solarMat = new THREE.MeshStandardMaterial({
          color: '#0284c7',
          metalness: 0.78,
          roughness: 0.16,
        });
        const panel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 1.8), solarMat);
        panel.position.set(-1.6, h + 1.45, 0.2);
        panel.rotation.z = slopeAngle;
        roofGroup.add(panel);
      } else if (b.id === 'lin_cottage') {
        const glassHouse = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 3.0, 3.8),
          new THREE.MeshStandardMaterial({
            color: '#a7f3d0',
            transparent: true,
            opacity: 0.58,
            roughness: 0.14,
            metalness: 0.22,
          })
        );
        glassHouse.position.set(-w / 2 - 1.2, 1.65, 0);
        group.add(glassHouse);
      } else if (b.id === 'school') {
        const tower = new THREE.Mesh(
          new THREE.BoxGeometry(2.9, 4.0, 2.9),
          new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 })
        );
        tower.position.set(0, h + 2.1, 0);
        tower.castShadow = true;
        roofGroup.add(tower);

        const clockFace = new THREE.Mesh(
          new THREE.CylinderGeometry(0.88, 0.88, 0.16, 24),
          winGlassMat
        );
        clockFace.rotation.x = Math.PI / 2;
        clockFace.position.set(0, h + 2.6, 1.46);
        roofGroup.add(clockFace);

        const handMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
        const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 0.04), handMat);
        hourHand.position.set(0, h + 2.75, 1.56);
        roofGroup.add(hourHand);

        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(2.25, 2.6, 4),
          new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.5 })
        );
        spire.position.set(0, h + 5.2, 0);
        spire.rotation.y = Math.PI / 4;
        roofGroup.add(spire);
      } else if (b.id === 'cafe') {
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.92, 0.65, 1.2, 20),
          new THREE.MeshStandardMaterial({ color: '#fff7ed', roughness: 0.25 })
        );
        cup.position.set(0, h + 2.85, 0);
        roofGroup.add(cup);
      } else if (b.id === 'alie_villa') {
        // Alie's Cyber-Solar Villa: Glowing Cyan Solar Array & Quantum Dish
        const cyberSolarMat = new THREE.MeshStandardMaterial({
          color: '#06b6d4',
          emissive: '#0891b2',
          emissiveIntensity: 0.55,
          metalness: 0.82,
          roughness: 0.15,
        });
        const solarWing = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 2.0), cyberSolarMat);
        solarWing.position.set(-1.5, h + 1.48, 0);
        solarWing.rotation.z = slopeAngle;
        roofGroup.add(solarWing);

        const dish = new THREE.Mesh(
          new THREE.ConeGeometry(0.85, 0.45, 18),
          cyberSolarMat
        );
        dish.position.set(1.4, h + 2.4, 0.4);
        dish.rotation.x = -0.35;
        roofGroup.add(dish);
      } else if (b.id === 'joseph_loft') {
        // Joseph's Synth-Wave Loft: Neon Violet Acoustic Beacon & Soundwave Rings
        const synthMat = new THREE.MeshStandardMaterial({
          color: '#a855f7',
          emissive: '#9333ea',
          emissiveIntensity: 0.75,
          roughness: 0.2,
        });
        const soundSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 2.2, 16), synthMat);
        soundSpire.position.set(0, h + 2.6, 0);
        roofGroup.add(soundSpire);
        const soundRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 12, 24), synthMat);
        soundRing.position.set(0, h + 3.1, 0);
        soundRing.rotation.x = Math.PI / 3;
        roofGroup.add(soundRing);
      } else if (b.id === 'iysha_bungalow') {
        // Iysha's Bioluminescent Bungalow: Glowing Emerald Botanical Conservatory Dome
        const bioDome = new THREE.Mesh(
          new THREE.SphereGeometry(1.95, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({
            color: '#34d399',
            emissive: '#059669',
            emissiveIntensity: 0.45,
            transparent: true,
            opacity: 0.68,
            roughness: 0.12,
          })
        );
        bioDome.position.set(-w / 2 - 1.35, 0.2, 0);
        group.add(bioDome);
      } else if (b.id === 'amie_manor') {
        // Amie's Holo-Couture Manor: Rose-Gold Holographic Prism Crown
        const coutureMat = new THREE.MeshStandardMaterial({
          color: '#f472b6',
          emissive: '#db2777',
          emissiveIntensity: 0.72,
          metalness: 0.65,
          roughness: 0.18,
        });
        const prismCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), coutureMat);
        prismCrown.position.set(0, h + 3.2, 0);
        roofGroup.add(prismCrown);
      } else if (b.id === 'hawa_sanctuary') {
        // Hawa's Starlight Sanctuary: Golden Dream Observatory Dome & Celestial Lens
        const starDome = new THREE.Mesh(
          new THREE.SphereGeometry(1.45, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({
            color: '#fbbf24',
            emissive: '#d97706',
            emissiveIntensity: 0.52,
            metalness: 0.6,
            roughness: 0.2,
          })
        );
        starDome.position.set(0, h + 1.85, 0);
        roofGroup.add(starDome);
      }

      worldGroup.add(group);
    };

    Object.values(CITY_BUILDINGS).forEach(createDetailedBuilding);

    // 7B. Realistic Coastal Sailboats & Yachts (⛵ 10 Detailed 3D Sailboats with Mainsail, Jib, Teak Deck, Portholes & Wake!)
    const harborBoats: THREE.Group[] = [];
    const boatCoords: [number, number, number, string, number][] = [
      [-80, -0.76, 34, '#f97316', 0.4],
      [84, -0.76, -28, '#38bdf8', -0.6],
      [18, -0.76, 84, '#10b981', 1.2],
      [-22, -0.76, 82, '#f43f5e', 0.9],
      [-86, -0.76, -34, '#a855f7', -0.3],
      [78, -0.76, 52, '#eab308', 2.1],
      [48, -0.76, 74, '#06b6d4', 0.75],
      [-56, -0.76, 68, '#fb7185', 1.45],
    ];
    const boatHullWhiteMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.28,
      metalness: 0.12,
    });
    const boatTeakDeckMat = new THREE.MeshStandardMaterial({
      map: woodDeckTex,
      color: '#d97706',
      roughness: 0.62,
    });
    const boatWakeMat = new THREE.MeshBasicMaterial({
      color: '#f0f9ff',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });

    boatCoords.forEach(([bx, by, bz, sailColor, rotY]) => {
      const boat = new THREE.Group();
      boat.position.set(bx, by, bz);
      boat.rotation.y = rotY;

      // Foaming water wake ring beneath sailboat hull
      const wakeRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.45, 24), boatWakeMat);
      wakeRing.rotation.x = -Math.PI / 2;
      wakeRing.scale.set(1.65, 0.85, 1);
      wakeRing.position.y = -0.04;
      boat.add(wakeRing);

      // Sculpted center hull + tapered bow & stern cones
      const hullCenter = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.68, 1.52),
        boatHullWhiteMat
      );
      hullCenter.position.y = 0.22;
      hullCenter.castShadow = true;
      boat.add(hullCenter);

      const bow = new THREE.Mesh(
        new THREE.ConeGeometry(0.76, 1.45, 4),
        boatHullWhiteMat
      );
      bow.rotation.z = -Math.PI / 2;
      bow.rotation.x = Math.PI / 4;
      bow.position.set(2.05, 0.24, 0);
      boat.add(bow);

      // Painted waterline stripe
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.95, 0.14, 1.58),
        new THREE.MeshStandardMaterial({ color: sailColor, roughness: 0.35 })
      );
      stripe.position.y = 0.08;
      boat.add(stripe);

      // Teak wood deck
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(2.72, 0.08, 1.44),
        boatTeakDeckMat
      );
      deck.position.y = 0.57;
      boat.add(deck);

      // Yacht cabin house & glowing porthole windows
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 0.48, 1.02),
        boatHullWhiteMat
      );
      cabin.position.set(-0.22, 0.82, 0);
      cabin.castShadow = true;
      boat.add(cabin);

      const cabinRoof = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.08, 1.1),
        boatTeakDeckMat
      );
      cabinRoof.position.set(-0.22, 1.08, 0);
      boat.add(cabinRoof);

      for (const sideZ of [-0.52, 0.52]) {
        const porthole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12),
          new THREE.MeshStandardMaterial({
            color: '#bae6fd',
            emissive: '#38bdf8',
            emissiveIntensity: 0.5,
          })
        );
        porthole.rotation.x = Math.PI / 2;
        porthole.position.set(-0.2, 0.84, sideZ);
        boat.add(porthole);
      }

      // Tall timber mast & horizontal boom
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.08, 4.6, 10),
        woodSlatsMat
      );
      mast.position.set(0.25, 2.8, 0);
      mast.castShadow = true;
      boat.add(mast);

      const boom = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.05, 2.15, 8),
        woodSlatsMat
      );
      boom.rotation.z = Math.PI / 2;
      boom.position.set(-0.78, 1.32, 0);
      boat.add(boom);

      // Billowing Main Sail (Cream/White canvas with vibrant accent trim)
      const mainSailMat = new THREE.MeshStandardMaterial({
        color: '#fffbeb',
        roughness: 0.52,
        side: THREE.DoubleSide,
      });
      const mainSail = new THREE.Mesh(new THREE.ConeGeometry(1.28, 3.45, 3), mainSailMat);
      mainSail.position.set(-0.48, 3.08, 0.08);
      mainSail.scale.set(1.0, 1.0, 0.22);
      mainSail.rotation.y = 0.12;
      mainSail.castShadow = true;
      boat.add(mainSail);

      // Vibrant Colored Front Spinnaker / Jib Sail (⛵)
      const jibSailMat = new THREE.MeshStandardMaterial({
        color: sailColor,
        roughness: 0.48,
        side: THREE.DoubleSide,
      });
      const jibSail = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.85, 3), jibSailMat);
      jibSail.position.set(1.05, 2.55, -0.06);
      jibSail.scale.set(0.92, 1.0, 0.24);
      jibSail.rotation.z = -0.18;
      jibSail.castShadow = true;
      boat.add(jibSail);

      // Masthead Pennant Flag
      const pennant = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.18, 0.04),
        jibSailMat
      );
      pennant.position.set(0.0, 5.05, 0);
      boat.add(pennant);

      worldGroup.add(boat);
      harborBoats.push(boat);
    });

    // Park Pergola / Music Pavilion & Flower Beds
    const gazeboGroup = new THREE.Group();
    gazeboGroup.position.set(-5.2, 0.06, 1.0);
    addContactShadow(gazeboGroup, 3.2, 3.2, 0.4);
    for (const [gx, gz] of [
      [-1.0, -1.0],
      [1.0, -1.0],
      [-1.0, 1.0],
      [1.0, 1.0],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.3, 10), woodSlatsMat);
      post.position.set(gx, 1.15, gz);
      post.castShadow = true;
      gazeboGroup.add(post);
    }
    const gazeboRoof = new THREE.Mesh(
      new THREE.ConeGeometry(1.85, 0.75, 6),
      new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.6 })
    );
    gazeboRoof.position.y = 2.55;
    gazeboRoof.castShadow = true;
    gazeboGroup.add(gazeboRoof);
    worldGroup.add(gazeboGroup);

    // Dynamic 3D AI-Created Objects Layer (Autonomous Resident Inventions & Creations!)
    const createdObjectsGroup = new THREE.Group();
    worldGroup.add(createdObjectsGroup);
    const createdMeshesById: Record<string, THREE.Group> = {};

    const buildCreatedObjectMesh = (obj: CreatedWorldObject): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(obj.position.x, 0.06, obj.position.z);
      g.userData = { type: 'created_object', objectId: obj.id };
      addContactShadow(g, 2.2, 2.2, 0.45);

      const pMat = new THREE.MeshStandardMaterial({
        color: obj.primaryColor,
        roughness: 0.35,
        metalness: 0.3,
      });
      const aMat = new THREE.MeshStandardMaterial({
        color: obj.accentColor,
        emissive: obj.accentColor,
        emissiveIntensity: 0.42,
        roughness: 0.2,
        metalness: 0.45,
      });

      // Base pedestal disk
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.98, 0.14, 20),
        new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6, metalness: 0.3 })
      );
      base.position.y = 0.07;
      base.castShadow = true;
      base.userData = { type: 'created_object', objectId: obj.id };
      g.add(base);
      pickableObjects.push(base);

      if (obj.category === 'lantern_arch') {
        for (const sx of [-0.62, 0.62]) {
          const pillarMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.2, 12), pMat);
          pillarMesh.position.set(sx, 1.15, 0);
          pillarMesh.castShadow = true;
          pillarMesh.userData = { type: 'created_object', objectId: obj.id };
          g.add(pillarMesh);
          pickableObjects.push(pillarMesh);
        }
        const beam = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.28), pMat);
        beam.position.set(0, 2.25, 0);
        beam.castShadow = true;
        g.add(beam);
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), aMat);
        orb.position.set(0, 1.78, 0);
        orb.name = 'spin_part';
        g.add(orb);
      } else if (obj.category === 'solar_bot') {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.52, 0.92), pMat);
        body.position.y = 0.52;
        body.castShadow = true;
        body.userData = { type: 'created_object', objectId: obj.id };
        g.add(body);
        pickableObjects.push(body);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), aMat);
        head.position.set(0, 1.02, 0);
        head.name = 'spin_part';
        g.add(head);

        for (const wx of [-0.46, 0.46]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14), ironMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, 0.26, 0);
          g.add(wheel);
        }
      } else if (obj.category === 'sound_sculpture') {
        const frameRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 12, 28), pMat);
        frameRing.position.y = 1.25;
        frameRing.castShadow = true;
        frameRing.userData = { type: 'created_object', objectId: obj.id };
        g.add(frameRing);
        pickableObjects.push(frameRing);

        for (let i = -2; i <= 2; i++) {
          const chime = new THREE.Mesh(
            new THREE.CylinderGeometry(0.035, 0.035, 0.95 - Math.abs(i) * 0.12, 10),
            aMat
          );
          chime.position.set(i * 0.18, 1.2, 0);
          g.add(chime);
        }
      } else if (obj.category === 'espresso_cart') {
        const cart = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.85, 0.78), pMat);
        cart.position.y = 0.52;
        cart.castShadow = true;
        cart.userData = { type: 'created_object', objectId: obj.id };
        g.add(cart);
        pickableObjects.push(cart);

        const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.48, 10), aMat);
        canopy.position.y = 1.82;
        canopy.name = 'spin_part';
        g.add(canopy);
      } else {
        // story_easel or holo_globe
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.15, 12), pMat);
        stand.position.y = 0.65;
        stand.castShadow = true;
        stand.userData = { type: 'created_object', objectId: obj.id };
        g.add(stand);
        pickableObjects.push(stand);

        const crystal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), aMat);
        crystal.position.y = 1.48;
        crystal.name = 'spin_part';
        g.add(crystal);
      }

      return g;
    };

    // 8. Lush Multi-Species 3D Forest Belt, Evergreen Spruce Pines (🎄), Broadleaf Oaks & Sakura Groves (105+ Realistic Textured Trees!)
    type TreeSpecies = 'pine' | 'oak' | 'sakura';
    const forestTrees: THREE.Group[] = [];
    const treeSpecs: [number, number, TreeSpecies, number][] = [
      // Central Park Sakura, Evergreen Pine (🎄) & Oak Sanctuary
      [-6.2, -5.2, 'sakura', 1.08],
      [6.2, -5.2, 'sakura', 1.08],
      [-6.2, 5.8, 'sakura', 1.05],
      [6.2, 5.8, 'sakura', 1.05],
      [-7.8, 0.8, 'pine', 1.18],
      [7.8, 0.8, 'pine', 1.18],
      [-4.8, -7.8, 'pine', 1.15],
      [4.8, -7.8, 'pine', 1.15],
      // Avenue & Neighborhood Shade Trees & Evergreen Pines (🎄) — strictly clear of roads, compounds, rivers & Konoha highway!
      [-19.5, -5.5, 'oak', 1.05],
      [-17.5, 5.6, 'pine', 1.14],
      [15, -6, 'sakura', 1.05],
      [18.5, 5.5, 'pine', 1.14],
      [-14.8, -31.5, 'pine', 1.22],
      [-8.0, -24.5, 'pine', 1.22],
      [-6.8, 22, 'pine', 1.18],
      [6.8, 22, 'pine', 1.18],
      [-16.5, 31.5, 'oak', 1.12],
      [16.5, 31.5, 'oak', 1.12],
      [34.2, 18, 'sakura', 1.12],
      [-34.2, -18, 'pine', 1.24],
      // Northern Whispering Pine & Alpine Forest Woods (🎄)
      [-27.2, -35, 'pine', 1.34],
      [-22, -40, 'pine', 1.26],
      [-16, -34, 'oak', 1.18],
      [-8, -42, 'pine', 1.38],
      [-7.5, -31.5, 'pine', 1.22],
      [7.5, -31.5, 'pine', 1.25],
      [9, -43, 'pine', 1.36],
      [28.0, -40.5, 'oak', 1.15],
      [22, -40, 'pine', 1.28],
      [33.8, -35, 'sakura', 1.18],
      // Eastern Sakura & Botanical Woodland Grove
      [33, -26, 'sakura', 1.22],
      [40, -19, 'oak', 1.25],
      [34.5, -15.5, 'sakura', 1.14],
      [41, -7.2, 'pine', 1.28],
      [33, 7.2, 'sakura', 1.18],
      [41, 11, 'oak', 1.22],
      [33, 24, 'pine', 1.24],
      [39, 30, 'oak', 1.18],
      // Western Sunset Pine & Oak Forest Ridge (🎄)
      [-33, -27, 'pine', 1.28],
      [-40, -19, 'pine', 1.34],
      [-34.5, -15.5, 'oak', 1.18],
      [-41, -3, 'pine', 1.28],
      [-33, 5, 'oak', 1.16],
      [-41, 12, 'pine', 1.32],
      [-32, 25, 'oak', 1.2],
      [-39, 31, 'pine', 1.26],
      // Southern Coastal Groves flanking Harbor Promenade
      [-26, 36, 'oak', 1.18],
      [-18, 41, 'pine', 1.26],
      [-10, 35, 'sakura', 1.1],
      [10, 35, 'sakura', 1.1],
      [19, 41, 'pine', 1.26],
      [27, 36, 'oak', 1.2],
      [-6.5, 48, 'pine', 1.22],
      [6.5, 48, 'pine', 1.22],
    ];

    // Add outer perimeter forest belt ring (radius 46m to 58m) leaving road, bridge, harbor & northern highway channels open
    for (let i = 0; i < 48; i++) {
      const ang = (i / 48) * Math.PI * 2;
      const deg = ((ang * 180) / Math.PI + 360) % 360;
      // Leave South Harbor Pier (deg ~ 90), East Bridge Highway (deg ~ 0) & North Konoha Highway (deg ~ 270) open
      if (
        (deg > 78 && deg < 102) ||
        deg < 14 ||
        deg > 346 ||
        (deg > 250 && deg < 290)
      ) {
        continue;
      }
      const rad = 47 + (i % 4) * 3.1;
      const fx = Math.cos(ang) * rad;
      const fz = Math.sin(ang) * rad;
      const sp: TreeSpecies = i % 2 === 0 ? 'pine' : i % 4 === 1 ? 'oak' : 'sakura';
      const sc = 1.1 + (i % 5) * 0.08;
      treeSpecs.push([fx, fz, sp, sc]);
    }

    const barkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      color: '#ffffff',
      roughness: 0.88,
    });
    const pineBarkMat = new THREE.MeshStandardMaterial({
      map: pineBarkTex,
      color: '#ffffff',
      roughness: 0.9,
    });
    const pineLeafMats = [
      new THREE.MeshStandardMaterial({
        map: pineFoliageTex,
        color: '#10b981',
        roughness: 0.76,
      }),
      new THREE.MeshStandardMaterial({
        map: pineFoliageTex,
        color: '#22c55e',
        roughness: 0.74,
      }),
      new THREE.MeshStandardMaterial({
        map: pineFoliageTex,
        color: '#34d399',
        roughness: 0.72,
      }),
    ];
    const oakLeafMats = [
      new THREE.MeshStandardMaterial({
        map: oakFoliageTex,
        color: '#22c55e',
        roughness: 0.76,
      }),
      new THREE.MeshStandardMaterial({
        map: oakFoliageTex,
        color: '#4ade80',
        roughness: 0.74,
      }),
      new THREE.MeshStandardMaterial({
        map: oakFoliageTex,
        color: '#16a34a',
        roughness: 0.78,
      }),
    ];
    const sakuraLeafMats = [
      new THREE.MeshStandardMaterial({
        map: sakuraFoliageTex,
        color: '#fbcfe8',
        roughness: 0.74,
      }),
      new THREE.MeshStandardMaterial({
        map: sakuraFoliageTex,
        color: '#f9a8d4',
        roughness: 0.72,
      }),
      new THREE.MeshStandardMaterial({
        map: sakuraFoliageTex,
        color: '#f472b6',
        roughness: 0.75,
      }),
    ];
    const treeFairyLightMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#fbbf24',
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });

    treeSpecs.forEach(([tx, tz, species, scale], idx) => {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(scale);
      addContactShadow(tree, 3.8, 3.8, 0.42);

      const distFromCenter = Math.hypot(tx, tz);
      const isInnerTree = distFromCenter <= 38;

      if (species === 'pine') {
        // Realistic Sculpted 6-Tier Evergreen Spruce / Pine Tree (🎄) with Root Buttresses, Textured Bark & Layered Needle Boughs
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.44, 2.45, 14),
          pineBarkMat
        );
        trunk.position.y = 1.18;
        trunk.castShadow = isInnerTree;
        trunk.receiveShadow = true;
        tree.add(trunk);

        // Organic Root Flares anchoring trunk into the forest floor
        for (let r = 0; r < 3; r++) {
          const rAng = (r / 3) * Math.PI * 2 + idx * 0.5;
          const rootFlare = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.18, 0.55, 8),
            pineBarkMat
          );
          rootFlare.position.set(Math.cos(rAng) * 0.22, 0.22, Math.sin(rAng) * 0.22);
          rootFlare.rotation.z = -Math.cos(rAng) * 0.48;
          rootFlare.rotation.x = Math.sin(rAng) * 0.48;
          tree.add(rootFlare);
        }

        const tiers: [number, number, number][] = [
          [1.88, 1.85, 1.62],
          [1.62, 1.75, 2.32],
          [1.34, 1.62, 2.98],
          [1.06, 1.48, 3.58],
          [0.78, 1.35, 4.14],
          [0.48, 1.18, 4.65],
        ];
        tiers.forEach(([coneR, coneH, coneY], tIdx) => {
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(coneR, coneH, 16),
            pineLeafMats[tIdx % pineLeafMats.length]
          );
          cone.position.y = coneY;
          cone.rotation.y = tIdx * 0.42;
          cone.castShadow = isInnerTree && tIdx >= 3;
          cone.receiveShadow = true;
          tree.add(cone);
        });

        // Subtle warm starlight fairy-bulbs on scenic park & avenue evergreens (🎄)
        if (Math.hypot(tx, tz) < 28) {
          for (let g = 0; g < 8; g++) {
            const gAng = (g / 8) * Math.PI * 3.5;
            const gY = 1.35 + g * 0.36;
            const gR = Math.max(0.25, 1.55 - (gY - 1.2) * 0.38);
            const bulb = new THREE.Mesh(
              new THREE.SphereGeometry(0.085, 8, 8),
              treeFairyLightMat
            );
            bulb.position.set(Math.cos(gAng) * gR, gY, Math.sin(gAng) * gR);
            tree.add(bulb);
          }
        }
      } else {
        // Ancient Spreading Broadleaf Oak or Blooming Sakura Tree with Root Buttresses, Textured Bark & Forked Limbs
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.21, 0.48, 2.1, 14),
          barkMat
        );
        trunk.position.y = 1.02;
        trunk.castShadow = isInnerTree;
        trunk.receiveShadow = true;
        tree.add(trunk);

        // Organic Root Buttresses at trunk base
        for (let r = 0; r < 4; r++) {
          const rAng = (r / 4) * Math.PI * 2 + idx * 0.3;
          const rootFlare = new THREE.Mesh(
            new THREE.CylinderGeometry(0.07, 0.2, 0.6, 8),
            barkMat
          );
          rootFlare.position.set(Math.cos(rAng) * 0.25, 0.22, Math.sin(rAng) * 0.25);
          rootFlare.rotation.z = -Math.cos(rAng) * 0.52;
          rootFlare.rotation.x = Math.sin(rAng) * 0.52;
          tree.add(rootFlare);
        }

        // Angled Primary & Secondary Timber Branch Limbs
        for (const [bx, bz, rotZ, rotX] of [
          [-0.4, 0.18, 0.54, -0.22],
          [0.42, -0.18, -0.5, 0.24],
          [0.0, 0.38, 0.12, 0.48],
          [-0.18, -0.36, 0.28, -0.44],
        ]) {
          const limb = new THREE.Mesh(
            new THREE.CylinderGeometry(0.085, 0.165, 1.22, 10),
            barkMat
          );
          limb.position.set(bx, 1.82, bz);
          limb.rotation.set(rotX, 0, rotZ);
          tree.add(limb);
        }

        const leafMats = species === 'sakura' ? sakuraLeafMats : oakLeafMats;
        const clusters: [number, number, number, number, number][] = [
          [0, 2.75, 0, 1.52, 0],
          [-0.92, 2.35, 0.5, 1.14, 1],
          [0.94, 2.4, -0.46, 1.16, 2],
          [-0.52, 2.48, -0.8, 1.06, 2],
          [0.54, 2.5, 0.8, 1.08, 1],
          [-0.82, 2.65, -0.28, 0.98, 0],
          [0.82, 2.68, 0.32, 0.98, 2],
          [0.1, 3.48, 0.12, 1.24, 0],
        ];
        clusters.forEach(([cx, cy, cz, cr, cIdx]) => {
          const foliage = new THREE.Mesh(
            new THREE.IcosahedronGeometry(cr, 2),
            leafMats[cIdx % leafMats.length]
          );
          foliage.position.set(cx, cy, cz);
          foliage.scale.set(1.16, 0.88, 1.16);
          foliage.castShadow = isInnerTree && (cIdx === 0 || cr > 1.1);
          foliage.receiveShadow = true;
          tree.add(foliage);
        });
      }

      // Forest Undergrowth Shrub & Mossy Stone at base of every 2nd tree
      if (idx % 2 === 0) {
        const bush = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.58, 1),
          oakLeafMats[(idx + 1) % oakLeafMats.length]
        );
        bush.position.set(0.65, 0.32, 0.45);
        bush.scale.set(1.2, 0.75, 1.1);
        tree.add(bush);
      }

      worldGroup.add(tree);
      forestTrees.push(tree);
    });

    // 9. Wrought-Iron Streetlamps with Curved Arms & Warm Lanterns across the Expanded Island
    const lampBulbMats: THREE.MeshStandardMaterial[] = [];
    const lampCoords: [number, number][] = [
      [-7.5, -7.5],
      [7.5, -7.5],
      [-7.5, 7.5],
      [7.5, 7.5],
      [-13.5, -12.5],
      [13.5, -12.5],
      [-13.5, 12.5],
      [13.5, 12.5],
      [-13.5, -26],
      [13.4, -24.0],
      [-13.5, 26],
      [13.5, 26],
      [-3.3, -18.5],
      [3.3, -18.5],
      [-3.3, -31.0],
      [3.3, -31.0],
      [-2.8, 48],
      [2.8, 48],
    ];

    lampCoords.forEach(([lx, lz]) => {
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, lz);
      addContactShadow(lamp, 1.1, 1.1, 0.35);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.45, 10), ironMat);
      base.position.y = 0.225;
      lamp.add(base);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 3.4, 10), ironMat);
      pole.position.y = 1.85;
      pole.castShadow = true;
      lamp.add(pole);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.24, 8), ironMat);
      cap.position.y = 3.88;
      lamp.add(cap);

      const bulbMat = new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        emissive: '#f59e0b',
        emissiveIntensity: 0.2,
        roughness: 0.2,
      });
      lampBulbMats.push(bulbMat);

      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 8), bulbMat);
      lantern.position.y = 3.62;
      lamp.add(lantern);

      worldGroup.add(lamp);
    });

    // 9A-1. Visions City Landscaped Property Compounds, Sunbeam Café Courtyard, Academy Campus Forecourt & Konoha Highway Apron
    buildVisionsCityCompoundsAndAccess({
      worldGroup,
      pickableObjects,
      lampBulbMats,
      plazaTex,
      woodDeckTex,
      asphaltTex,
      sidewalkTex,
      grassTex,
      cliffRockTex,
      addContactShadow,
    });

    // =========================================================================================
    // 9A-2. GOLDEN HORIZON SUSPENSION BRIDGE (🌉) & SECOND CITY: NEO-HORIZON METROPOLIS (🏙️)
    //       Connected along the East Axis (Bridge: x = 58..140, Second City Center: x = 198, z = 0)
    //       100% Explorer-Exclusive District with Futuristic Cyber-Sunset & Neon-Glass Vibes!
    // =========================================================================================
    const bridgeAndSecondCityGroup = new THREE.Group();
    worldGroup.add(bridgeAndSecondCityGroup);

    const neoPulseMats: THREE.MeshStandardMaterial[] = [];
    const neoSpinningObjects: { mesh: THREE.Object3D; speedY: number; speedX?: number; baseY?: number; bobAmp?: number }[] = [];

    const cyberCyanMat = new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#06b6d4',
      emissiveIntensity: 1.05,
      roughness: 0.15,
      metalness: 0.4,
    });
    const cyberMagentaMat = new THREE.MeshStandardMaterial({
      color: '#f472b6',
      emissive: '#ec4899',
      emissiveIntensity: 1.05,
      roughness: 0.15,
      metalness: 0.4,
    });
    const cyberVioletMat = new THREE.MeshStandardMaterial({
      color: '#c084fc',
      emissive: '#9333ea',
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.45,
    });
    const cyberGoldMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 1.0,
      roughness: 0.16,
      metalness: 0.5,
    });
    neoPulseMats.push(cyberCyanMat, cyberMagentaMat, cyberVioletMat, cyberGoldMat);

    // --- PART 1: GOLDEN HORIZON SUSPENSION BRIDGE (x = 58 to x = 140, z = 0) ---
    const bridgeGroup = new THREE.Group();
    bridgeAndSecondCityGroup.add(bridgeGroup);

    const bridgeSteelMat = new THREE.MeshStandardMaterial({
      color: '#ea580c', // Iconic International Sunset Crimson-Orange Bridge Steel
      roughness: 0.36,
      metalness: 0.62,
    });
    const bridgeDarkSteelMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.38,
      metalness: 0.72,
    });
    const bridgeConcreteMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.78,
      metalness: 0.15,
    });
    const bridgeCableMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.28,
      metalness: 0.82,
    });

    // West & East Bridge Entry Plazas (x = 58 and x = 140)
    for (const anchorX of [58.5, 139.5]) {
      const anchorPlaza = new THREE.Mesh(
        new THREE.CylinderGeometry(7.2, 7.8, 0.24, 28),
        plazaMat
      );
      anchorPlaza.position.set(anchorX, 0.08, 0);
      anchorPlaza.receiveShadow = true;
      anchorPlaza.userData = { type: 'ground' };
      bridgeGroup.add(anchorPlaza);
      pickableObjects.push(anchorPlaza);

      // Massive Concrete Cable Anchorage Blocks flanking the bridge entrance
      for (const sideZ of [-5.2, 5.2]) {
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(5.6, 3.2, 1.6),
          bridgeConcreteMat
        );
        block.position.set(anchorX, 1.4, sideZ);
        block.castShadow = true;
        block.receiveShadow = true;
        block.userData = { type: 'bridge_interaction', part: 'anchorage' };
        bridgeGroup.add(block);
        pickableObjects.push(block);

        const capGlow = new THREE.Mesh(
          new THREE.BoxGeometry(5.8, 0.22, 1.7),
          anchorX < 100 ? cyberGoldMat : cyberCyanMat
        );
        capGlow.position.set(anchorX, 3.05, sideZ);
        capGlow.userData = { type: 'bridge_interaction', part: 'anchorage' };
        bridgeGroup.add(capGlow);
        pickableObjects.push(capGlow);
      }
    }

    // Walkable Multi-Lane Suspension Bridge Highway Deck (x = 58..140, length = 82m, width = 11.4m)
    const bridgeDeckStructural = new THREE.Mesh(
      new THREE.BoxGeometry(82, 0.52, 11.4),
      bridgeDarkSteelMat
    );
    bridgeDeckStructural.position.set(99, -0.08, 0);
    bridgeDeckStructural.castShadow = true;
    bridgeDeckStructural.receiveShadow = true;
    bridgeDeckStructural.userData = { type: 'ground' };
    bridgeGroup.add(bridgeDeckStructural);
    pickableObjects.push(bridgeDeckStructural);

    const bridgeRoadway = new THREE.Mesh(
      new THREE.BoxGeometry(82, 0.12, 7.2),
      roadMat
    );
    bridgeRoadway.position.set(99, 0.16, 0);
    bridgeRoadway.receiveShadow = true;
    bridgeRoadway.userData = { type: 'ground' };
    bridgeGroup.add(bridgeRoadway);
    pickableObjects.push(bridgeRoadway);

    // Raised Pedestrian & Explorer Skywalks on North & South edges of Bridge Deck
    for (const sideZ of [-4.5, 4.5]) {
      const walkway = new THREE.Mesh(
        new THREE.BoxGeometry(82, 0.22, 2.1),
        sidewalkMat
      );
      walkway.position.set(99, 0.2, sideZ);
      walkway.receiveShadow = true;
      walkway.userData = { type: 'ground' };
      bridgeGroup.add(walkway);
      pickableObjects.push(walkway);

      // Glowing Neon LED Guide Strip along the inner curb of each skywalk
      const curbGlow = new THREE.Mesh(
        new THREE.BoxGeometry(81.5, 0.06, 0.14),
        sideZ < 0 ? cyberCyanMat : cyberMagentaMat
      );
      curbGlow.position.set(99, 0.32, sideZ > 0 ? 3.42 : -3.42);
      bridgeGroup.add(curbGlow);

      // Protective Steel & Glass Guardrails along outer edges (z = ±5.45)
      const railZ = sideZ > 0 ? 5.42 : -5.42;
      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(82, 0.12, 0.14),
        bridgeSteelMat
      );
      topRail.position.set(99, 1.32, railZ);
      topRail.castShadow = true;
      bridgeGroup.add(topRail);

      const midGlowRail = new THREE.Mesh(
        new THREE.BoxGeometry(82, 0.06, 0.08),
        sideZ < 0 ? cyberCyanMat : cyberGoldMat
      );
      midGlowRail.position.set(99, 0.85, railZ);
      bridgeGroup.add(midGlowRail);
    }

    // Dashed Golden Center Line along the 82m Bridge Highway
    for (let bx = 61; bx <= 137; bx += 3.6) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.14), centerLineMat);
      dash.position.set(bx, 0.23, 0);
      bridgeGroup.add(dash);
    }

    // Guardrail Stanchion Posts & Under-Deck Steel Cross-Girders every 4m
    for (let bx = 60; bx <= 138; bx += 4) {
      for (const railZ of [-5.42, 5.42]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 1.18, 0.18),
          bridgeSteelMat
        );
        post.position.set(bx, 0.78, railZ);
        post.castShadow = true;
        bridgeGroup.add(post);
      }
      const crossGirder = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.65, 11.2),
        bridgeDarkSteelMat
      );
      crossGirder.position.set(bx, -0.52, 0);
      bridgeGroup.add(crossGirder);
    }

    // Twin Monumental Suspension Bridge Towers (West Tower at x = 78, East Tower at x = 120, height = 29m)
    const towerXCoords = [78, 120];
    towerXCoords.forEach((tx) => {
      // Deep-Sea Concrete Foundation Pier & Fender Ring rooted in the Ocean Seabed
      const seaPier = new THREE.Mesh(
        new THREE.BoxGeometry(5.4, 6.8, 14.2),
        bridgeConcreteMat
      );
      seaPier.position.set(tx, -3.3, 0);
      seaPier.castShadow = true;
      seaPier.receiveShadow = true;
      bridgeGroup.add(seaPier);

      const pierFender = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, 1.2, 15.0),
        bridgeDarkSteelMat
      );
      pierFender.position.set(tx, -0.45, 0);
      bridgeGroup.add(pierFender);

      // Twin Vertical H-Frame Steel Tower Legs (z = -5.2 and z = +5.2)
      for (const tz of [-5.2, 5.2]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(1.75, 29.0, 1.75),
          bridgeSteelMat
        );
        leg.position.set(tx, 14.2, tz);
        leg.castShadow = true;
        leg.receiveShadow = true;
        leg.userData = { type: 'bridge_interaction', part: 'tower' };
        bridgeGroup.add(leg);
        pickableObjects.push(leg);

        // Glowing Vertical Neon Accent Strip on Tower Leg
        const legNeon = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 26.5, 1.82),
          tx < 100 ? cyberGoldMat : cyberCyanMat
        );
        legNeon.position.set(tx, 14.2, tz);
        legNeon.userData = { type: 'bridge_interaction', part: 'tower' };
        bridgeGroup.add(legNeon);
        pickableObjects.push(legNeon);

        // Aviation & Cyber Sky-Beacon atop each Tower Peak
        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.52, 14, 14),
          cyberMagentaMat
        );
        beacon.position.set(tx, 29.1, tz);
        bridgeGroup.add(beacon);
      }

      // 3 Monumental Horizontal Cross-Struts above the Bridge Roadway (y = 9.5m, 18.5m, 27.2m)
      for (const beamY of [9.5, 18.5, 27.2]) {
        const crossBeam = new THREE.Mesh(
          new THREE.BoxGeometry(1.45, 1.35, 11.8),
          bridgeSteelMat
        );
        crossBeam.position.set(tx, beamY, 0);
        crossBeam.castShadow = true;
        crossBeam.userData = { type: 'bridge_interaction', part: 'tower_beam' };
        bridgeGroup.add(crossBeam);
        pickableObjects.push(crossBeam);

        const beamLight = new THREE.Mesh(
          new THREE.BoxGeometry(1.52, 0.18, 8.8),
          beamY > 20 ? cyberCyanMat : cyberGoldMat
        );
        beamLight.position.set(tx, beamY - 0.6, 0);
        beamLight.userData = { type: 'bridge_interaction', part: 'tower_beam' };
        bridgeGroup.add(beamLight);
        pickableObjects.push(beamLight);
      }
    });

    // Interactive Bridge Hyper-Transit Portals & 5 Speed-Boost Energy Rings along the Bridge Span
    const bridgeSpeedRings: THREE.Mesh[] = [];
    const speedRingXCoords = [66, 82, 99, 116, 132];
    speedRingXCoords.forEach((rx, idx) => {
      const ringMat = idx % 2 === 0 ? cyberGoldMat : cyberCyanMat;
      const speedRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.5, 0.12, 12, 36),
        ringMat
      );
      speedRing.position.set(rx, 2.35, 0);
      speedRing.rotation.y = Math.PI / 2;
      speedRing.userData = {
        type: 'bridge_interaction',
        part: idx === 0 ? 'west_portal' : idx === 4 ? 'east_portal' : 'speed_ring',
      };
      bridgeGroup.add(speedRing);
      pickableObjects.push(speedRing);
      bridgeSpeedRings.push(speedRing);

      // Interactive Horizon Reflection & Fast-Travel Kiosk Pedestals at West Gate (60), Mid-Span (99), East Gate (138)
      if (idx === 0 || idx === 2 || idx === 4) {
        const kioskX = idx === 0 ? 60.2 : idx === 2 ? 99.0 : 137.8;
        const kioskZ = -4.35;
        const pedestal = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.58, 1.15, 16),
          bridgeDarkSteelMat
        );
        pedestal.position.set(kioskX, 0.82, kioskZ);
        pedestal.castShadow = true;
        pedestal.userData = {
          type: 'bridge_interaction',
          part: idx === 0 ? 'west_kiosk' : idx === 2 ? 'mid_kiosk' : 'east_kiosk',
        };
        bridgeGroup.add(pedestal);
        pickableObjects.push(pedestal);

        const holoOrb = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.42, 0),
          idx === 0 ? cyberGoldMat : idx === 2 ? cyberMagentaMat : cyberCyanMat
        );
        holoOrb.position.set(kioskX, 1.78, kioskZ);
        holoOrb.userData = {
          type: 'bridge_interaction',
          part: idx === 0 ? 'west_kiosk' : idx === 2 ? 'mid_kiosk' : 'east_kiosk',
        };
        bridgeGroup.add(holoOrb);
        pickableObjects.push(holoOrb);
        neoSpinningObjects.push({
          mesh: holoOrb,
          speedY: 1.8,
          speedX: 0.9,
          baseY: 1.78,
          bobAmp: 0.12,
        });
      }
    });

    // Parabolic Catenary Main Suspension Cables & Vertical Steel Suspender Cables
    const getBridgeCableHeight = (x: number): number => {
      if (x <= 78) {
        // West approach span (x = 58..78, 20m)
        const t = (x - 58) / 20;
        return 2.4 + Math.pow(t, 1.55) * 25.8;
      } else if (x <= 120) {
        // Main center ocean span (x = 78..120, 42m, midpoint at x = 99)
        const u = (x - 99) / 21; // -1 to +1
        return 6.4 + u * u * 21.8;
      } else {
        // East approach span (x = 120..140, 20m)
        const t = (140 - x) / 20;
        return 2.4 + Math.pow(t, 1.55) * 25.8;
      }
    };

    const cableStepX = 2.0;
    for (const cableZ of [-5.2, 5.2]) {
      for (let x = 58; x < 140; x += cableStepX) {
        const y1 = getBridgeCableHeight(x);
        const y2 = getBridgeCableHeight(x + cableStepX);
        const segLen = Math.hypot(cableStepX, y2 - y1);
        const midX = x + cableStepX * 0.5;
        const midY = (y1 + y2) * 0.5;
        const angleZ = Math.atan2(y2 - y1, cableStepX);

        const mainCableSeg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.18, segLen + 0.08, 10),
          bridgeCableMat
        );
        mainCableSeg.position.set(midX, midY, cableZ);
        mainCableSeg.rotation.z = angleZ - Math.PI / 2;
        mainCableSeg.castShadow = true;
        bridgeGroup.add(mainCableSeg);

        // Necklace Festival Node Light every 4m along the main catenary cables
        if (Math.round(x) % 4 === 0) {
          const necklaceOrb = new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 10, 10),
            cableZ < 0 ? cyberCyanMat : cyberGoldMat
          );
          necklaceOrb.position.set(x, y1 - 0.15, cableZ);
          bridgeGroup.add(necklaceOrb);

          // Vertical High-Tensile Steel Suspender Dropper Cable down to Bridge Deck
          if (x > 60 && x < 138 && Math.abs(x - 78) > 1.5 && Math.abs(x - 120) > 1.5) {
            const dropH = Math.max(0.5, y1 - 0.3);
            const dropper = new THREE.Mesh(
              new THREE.CylinderGeometry(0.045, 0.045, dropH, 8),
              bridgeCableMat
            );
            dropper.position.set(x, 0.3 + dropH * 0.5, cableZ);
            bridgeGroup.add(dropper);
          }
        }
      }
    }

    // --- WELCOME MONUMENTS & DIRECT J-TECH CITY TO KONOHA BRIDGE ---
    const createBannerTex = (title: string, sub: string, bg: string, border: string, text: string) => {
      const cvs = document.createElement('canvas');
      cvs.width = 1024; cvs.height = 320;
      const ctx = cvs.getContext('2d')!;
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 1024, 320);
      ctx.strokeStyle = border; ctx.lineWidth = 14; ctx.strokeRect(10, 10, 1004, 300);
      ctx.fillStyle = text; ctx.font = 'bold 52px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(title, 512, 110);
      ctx.fillStyle = border; ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText(sub, 512, 220);
      const tx = new THREE.CanvasTexture(cvs);
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.needsUpdate = true;
      return tx;
    };

    // 1. Fonima Welcome Monument (at x = 0, z = 16, facing south)
    const visionsBannerGroup = new THREE.Group();
    visionsBannerGroup.position.set(0, 0, 16);
    const vMat = new THREE.MeshBasicMaterial({ map: createBannerTex('WELCOME TO FONIMA', 'A creative living world of innovation, arts & bright ideas', '#FFF3E2', '#B93829', '#1E293B') });
    const vBoard = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.2, 0.3), vMat);
    vBoard.position.y = 6.8; vBoard.castShadow = true;
    visionsBannerGroup.add(vBoard);
    for (const px of [-5.2, 5.2]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7.5, 0.5), bridgeConcreteMat);
      pillar.position.set(px, 3.75, 0); pillar.castShadow = true;
      visionsBannerGroup.add(pillar);
    }
    bridgeAndSecondCityGroup.add(visionsBannerGroup);

    // 2. Hidden Leaf Village Welcome Monument (at x = 0, z = -135, facing south)
    const konohaBannerGroup = new THREE.Group();
    konohaBannerGroup.position.set(0, 0, -135);
    const kMat = new THREE.MeshBasicMaterial({ map: createBannerTex('WELCOME TO HIDDEN LEAF VILLAGE', 'Peaceful shinobi village of brave heroes, sacred Hokage faces & cherry blossoms', '#14532d', '#fbbf24', '#fef3c7') });
    const kBoard = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.2, 0.3), kMat);
    kBoard.position.y = 6.8; kBoard.castShadow = true;
    konohaBannerGroup.add(kBoard);
    for (const px of [-5.2, 5.2]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7.5, 0.5), bridgeDarkSteelMat);
      pillar.position.set(px, 3.75, 0); pillar.castShadow = true;
      konohaBannerGroup.add(pillar);
    }
    bridgeAndSecondCityGroup.add(konohaBannerGroup);

    // --- DIRECT J-TECH TO KONOHA EXPRESS SKYBRIDGE (Spine-driven, continuous 2-lane curved entrance & S-ramp) ---
    const jTechKonohaBridgeGroup = new THREE.Group();
    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.65 });
    const directRoadMat = new THREE.MeshStandardMaterial({ color: '#293241', roughness: 0.55, metalness: 0.1 });
    const yellowStripeMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
    const whiteLineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    const guardrailMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.78, roughness: 0.24 });
    const guardrailPostMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.7, roughness: 0.35 });

    const railPostMatrices: THREE.Matrix4[] = [];
    const postDummy = new THREE.Object3D();

    for (let i = 0; i < SKYBRIDGE_SPINE_SAMPLES.length - 1; i++) {
      const a = SKYBRIDGE_SPINE_SAMPLES[i];
      const b = SKYBRIDGE_SPINE_SAMPLES[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const horizLen = Math.hypot(dx, dz);
      if (horizLen < 0.01) continue;
      const dy = b.y - a.y;
      const segLen3D = Math.hypot(horizLen, dy);
      const segAngle = Math.atan2(dz, dx);
      const slopePitch = Math.atan2(dy, horizLen);

      const mx = (a.x + b.x) * 0.5;
      const mz = (a.z + b.z) * 0.5;
      const my = (a.y + b.y) * 0.5;

      const segGroup = new THREE.Group();
      segGroup.position.set(mx, my, mz);
      segGroup.rotation.order = 'YXZ';
      segGroup.rotation.y = -segAngle;
      segGroup.rotation.z = slopePitch;

      const roadMesh = new THREE.Mesh(
        new THREE.BoxGeometry(segLen3D + 0.16, 0.12, 9.6),
        directRoadMat
      );
      roadMesh.position.y = -0.06;
      roadMesh.receiveShadow = true;
      roadMesh.userData = { type: 'ground' };
      segGroup.add(roadMesh);
      pickableObjects.push(roadMesh);

      const deckMesh = new THREE.Mesh(
        new THREE.BoxGeometry(segLen3D + 0.18, 0.52, 11.2),
        bridgeDeckMat
      );
      deckMesh.position.y = -0.38;
      deckMesh.castShadow = true;
      deckMesh.receiveShadow = true;
      segGroup.add(deckMesh);

      // Dual yellow center divider lines + crisp white shoulder stripes
      for (const zOff of [-0.22, 0.22]) {
        const centerStripe = new THREE.Mesh(
          new THREE.BoxGeometry(segLen3D + 0.08, 0.02, 0.14),
          yellowStripeMat
        );
        centerStripe.position.set(0, 0.012, zOff);
        segGroup.add(centerStripe);
      }
      for (const zOff of [-3.85, 3.85]) {
        const edgeLine = new THREE.Mesh(
          new THREE.BoxGeometry(segLen3D + 0.08, 0.02, 0.18),
          whiteLineMat
        );
        edgeLine.position.set(0, 0.012, zOff);
        segGroup.add(edgeLine);
      }

      // Strong double-beam metal guardrails + curbs along BOTH perpendicular edges
      for (const side of [-1, 1]) {
        const zEdge = side * 5.22;
        const curb = new THREE.Mesh(
          new THREE.BoxGeometry(segLen3D + 0.1, 0.22, 0.36),
          bridgeConcreteMat
        );
        curb.position.set(0, 0.11, zEdge);
        segGroup.add(curb);

        const topRail = new THREE.Mesh(
          new THREE.BoxGeometry(segLen3D + 0.1, 0.22, 0.22),
          guardrailMat
        );
        topRail.position.set(0, 0.72, zEdge);
        topRail.castShadow = true;
        segGroup.add(topRail);

        const midRail = new THREE.Mesh(
          new THREE.BoxGeometry(segLen3D + 0.1, 0.14, 0.16),
          guardrailMat
        );
        midRail.position.set(0, 0.40, zEdge);
        segGroup.add(midRail);
      }

      jTechKonohaBridgeGroup.add(segGroup);

      // Collect instanced guardrail post transforms (both perpendicular edges)
      const latX = -Math.sin(segAngle);
      const latZ = Math.cos(segAngle);
      for (const side of [-1, 1]) {
        postDummy.position.set(mx + latX * side * 5.22, my + 0.42, mz + latZ * side * 5.22);
        postDummy.rotation.set(0, -segAngle, 0);
        postDummy.updateMatrix();
        railPostMatrices.push(postDummy.matrix.clone());
      }

      // Concrete twin-column bridge piers & crosshead beam ONLY over water/canyon away from J-Tech & Shinobi Hwy
      const distFromJTech = Math.hypot(mx - 198, mz);
      if (i >= 7 && i <= SKYBRIDGE_SPINE_SAMPLES.length - 8 && i % 4 === 0 && distFromJTech > 66 && mz > -702) {
        const pierGroup = new THREE.Group();
        pierGroup.position.set(mx, 0, mz);
        pierGroup.rotation.y = -segAngle;
        const capBeam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 10.6), bridgeConcreteMat);
        capBeam.position.set(0, my - 1.0, 0);
        capBeam.castShadow = true;
        pierGroup.add(capBeam);

        const colBottom = -3.8;
        const colTop = my - 1.3;
        const colH = Math.max(2.5, colTop - colBottom);
        for (const pzOff of [-3.4, 3.4]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, colH, 12), bridgeConcreteMat);
          col.position.set(0, colBottom + colH * 0.5, pzOff);
          col.castShadow = true;
          col.receiveShadow = true;
          pierGroup.add(col);
        }
        jTechKonohaBridgeGroup.add(pierGroup);
      }

      // Sleek Illuminated Bridge Pylon Towers at two open-water spans
      if (i === 19 || i === 33) {
        const pylonGroup = new THREE.Group();
        pylonGroup.position.set(mx, my, mz);
        pylonGroup.rotation.y = -segAngle;
        for (const pzOff of [-5.5, 5.5]) {
          const mast = new THREE.Mesh(new THREE.BoxGeometry(0.85, 14.0, 0.85), bridgeSteelMat);
          mast.position.set(0, 7.0, pzOff);
          mast.castShadow = true;
          pylonGroup.add(mast);
          const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.95), cyberCyanMat);
          lantern.position.set(0, 14.1, pzOff);
          pylonGroup.add(lantern);
        }
        const archCross = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 12.2), bridgeSteelMat);
        archCross.position.set(0, 12.8, 0);
        pylonGroup.add(archCross);
        jTechKonohaBridgeGroup.add(pylonGroup);
      }
    }

    if (railPostMatrices.length > 0) {
      const postGeo = new THREE.BoxGeometry(0.18, 0.84, 0.18);
      const instPosts = new THREE.InstancedMesh(postGeo, guardrailPostMat, railPostMatrices.length);
      for (let p = 0; p < railPostMatrices.length; p++) {
        instPosts.setMatrixAt(p, railPostMatrices[p]);
      }
      instPosts.instanceMatrix.needsUpdate = true;
      jTechKonohaBridgeGroup.add(instPosts);
    }

    // --- SUNLIT BAY ISLAND, ACCESS CAUSEWAY & BUS STATION (North of J-Tech at 218, -130) ---
    const sunlitIslandGroup = new THREE.Group();
    sunlitIslandGroup.name = 'SunlitBayIslandAndBusStation';

    // 1. Access Causeway connecting J-Tech North Interchange (198, -48) to Island Entry (198, -104)
    const cwStep = 4.0;
    for (let z0 = -48; z0 > -104; z0 -= cwStep) {
      const z1 = z0 - cwStep;
      const zMid = (z0 + z1) * 0.5;
      const y0 = getIslandCausewaySurfaceInfo(198, z0).y;
      const y1 = getIslandCausewaySurfaceInfo(198, z1).y;
      const yMid = (y0 + y1) * 0.5;
      const slopeX = Math.atan2(y1 - y0, cwStep);
      const segLen = Math.hypot(cwStep, y1 - y0);

      const cwSeg = new THREE.Group();
      cwSeg.position.set(198, yMid, zMid);
      cwSeg.rotation.x = slopeX;

      const cwDeck = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.42, segLen + 0.1), bridgeDeckMat);
      cwDeck.position.y = -0.32;
      cwDeck.castShadow = true;
      cwDeck.receiveShadow = true;
      cwSeg.add(cwDeck);

      const cwRoad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, segLen + 0.12), directRoadMat);
      cwRoad.position.y = -0.06;
      cwRoad.receiveShadow = true;
      cwRoad.userData = { type: 'ground' };
      cwSeg.add(cwRoad);
      pickableObjects.push(cwRoad);

      const cwLine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, segLen * 0.55), yellowStripeMat);
      cwLine.position.y = 0.012;
      cwSeg.add(cwLine);

      for (const side of [-1, 1]) {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, segLen + 0.1), sidewalkMat);
        sw.position.set(side * 4.05, 0.02, 0);
        sw.receiveShadow = true;
        cwSeg.add(sw);

        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, segLen + 0.08), guardrailMat);
        rail.position.set(side * 4.42, 0.36, 0);
        cwSeg.add(rail);
      }
      sunlitIslandGroup.add(cwSeg);
    }

    for (const pz of [-68, -80, -92]) {
      for (const px of [195.2, 200.8]) {
        const cPier = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 3.8, 10), bridgeConcreteMat);
        cPier.position.set(px, -2.0, pz);
        sunlitIslandGroup.add(cPier);
      }
    }

    // 2. Clean Organic Coastal Sunlit Bay Island Landmass (Center: 218, -130)
    const buildOrganicIslandGeo = (scaleMult: number, height: number, bevel = 0.06) => {
      const shape = new THREE.Shape();
      const segs = 64;
      for (let i = 0; i <= segs; i++) {
        const theta = (i / segs) * Math.PI * 2;
        const r = getSunlitIslandRadiusAtAngle(theta) * scaleMult;
        const sx = Math.cos(theta) * r;
        const sy = -Math.sin(theta) * r; // rotateX(-PI/2) maps shape +Y -> -Z
        if (i === 0) shape.moveTo(sx, sy);
        else shape.lineTo(sx, sy);
      }
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: height,
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel * 1.4,
        bevelSegments: 2,
      });
      geo.rotateX(-Math.PI / 2);
      return geo;
    };

    const islandRoot = new THREE.Group();
    islandRoot.position.set(SUNLIT_ISLAND_CENTER.x, 0, SUNLIT_ISLAND_CENTER.z);

    const islandLagoon = new THREE.Mesh(
      buildOrganicIslandGeo(1.16, 0.5, 0),
      new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        map: waterNormalTex,
        emissive: '#06b6d4',
        emissiveIntensity: 0.18,
        roughness: 0.22,
        transparent: true,
        opacity: 0.65,
      })
    );
    islandLagoon.position.y = -1.25;
    islandRoot.add(islandLagoon);

    const islandBedrock = new THREE.Mesh(buildOrganicIslandGeo(1.07, 1.5, 0), bedrockMat);
    islandBedrock.position.y = -1.75;
    islandBedrock.receiveShadow = true;
    islandRoot.add(islandBedrock);

    const islandBeach = new THREE.Mesh(buildOrganicIslandGeo(1.035, 0.42, 0.08), beachMat);
    islandBeach.position.y = -0.42;
    islandBeach.receiveShadow = true;
    islandBeach.userData = { type: 'ground' };
    islandRoot.add(islandBeach);
    pickableObjects.push(islandBeach);

    const islandLawnMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      color: '#ffffff',
      roughness: 0.84,
      metalness: 0.0,
    });
    const islandGrass = new THREE.Mesh(buildOrganicIslandGeo(0.98, 0.36, 0.06), islandLawnMat);
    islandGrass.position.y = -0.34;
    islandGrass.receiveShadow = true;
    islandGrass.userData = { type: 'ground' };
    islandRoot.add(islandGrass);
    pickableObjects.push(islandGrass);

    // Subtle shoreline rocks strictly on the outer beach perimeter (leaving center/north open & clear)
    for (const [rAng, rScale] of [
      [0.35, 1.25],
      [1.25, 1.05],
      [2.15, 1.15],
      [3.15, 1.1],
      [4.55, 1.2],
      [5.55, 0.95],
    ] as [number, number][]) {
      const rShore = getSunlitIslandRadiusAtAngle(rAng) * 0.99;
      const shoreRock = new THREE.Mesh(new THREE.DodecahedronGeometry(rScale, 1), bedrockMat);
      shoreRock.scale.set(1.25, 0.62, 1.1);
      shoreRock.position.set(Math.cos(rAng) * rShore, 0.08, Math.sin(rAng) * rShore);
      shoreRock.rotation.y = rAng;
      shoreRock.castShadow = true;
      shoreRock.receiveShadow = true;
      islandRoot.add(shoreRock);
    }

    sunlitIslandGroup.add(islandRoot);

    // 3. Functional Bus Station Access Road, Turnaround Loop & Passenger Platform
    const addIslandRoadSeg = (x0: number, z0: number, x1: number, z1: number, width = 6.2) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dz, dx);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(len + 1.4, 0.1, width), roadMat);
      seg.position.set((x0 + x1) * 0.5, 0.045, (z0 + z1) * 0.5);
      seg.rotation.y = -ang;
      seg.receiveShadow = true;
      seg.userData = { type: 'ground' };
      sunlitIslandGroup.add(seg);
      pickableObjects.push(seg);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(len * 0.85, 0.015, 0.16), yellowStripeMat);
      stripe.position.set((x0 + x1) * 0.5, 0.1, (z0 + z1) * 0.5);
      stripe.rotation.y = -ang;
      sunlitIslandGroup.add(stripe);
    };

    // Entry leg (198,-104)->(198,-124), Station bay (198,-124)->(228,-124), Loop return (228,-118)->(224,-110)->(198,-110)
    addIslandRoadSeg(198, -104, 198, -124, 6.2);
    addIslandRoadSeg(198, -124, 226, -124, 6.4);
    addIslandRoadSeg(226, -124, 229, -116, 6.0);
    addIslandRoadSeg(229, -116, 224, -110, 6.0);
    addIslandRoadSeg(224, -110, 198, -110, 6.0);

    // Passenger Boarding Terrace (North side of stopping bay at x = 207..225, z = -127.2..-133.4)
    const stationTerrace = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.14, 6.4), plazaMat);
    stationTerrace.position.set(216, 0.07, -130.4);
    stationTerrace.receiveShadow = true;
    stationTerrace.userData = { type: 'ground' };
    sunlitIslandGroup.add(stationTerrace);
    pickableObjects.push(stationTerrace);

    const tactileSafetyCurb = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.04, 0.36), yellowStripeMat);
    tactileSafetyCurb.position.set(216, 0.145, -127.38);
    sunlitIslandGroup.add(tactileSafetyCurb);

    // Banana Island Bus Station Wayfinding Signboard on the north edge of the boarding terrace
    const islandSignMat = new THREE.MeshBasicMaterial({
      map: createBannerTex(
        'BANANA ISLAND BUS STATION',
        'Coastal Terminal & Open Lawn · Future Beach Destination ↑',
        '#0f172a',
        '#facc15',
        '#f8fafc'
      ),
    });
    const islandSignBoard = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, 0.2), islandSignMat);
    islandSignBoard.position.set(222.2, 2.5, -132.4);
    sunlitIslandGroup.add(islandSignBoard);
    for (const spx of [220.2, 224.2]) {
      const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.5, 8), guardrailPostMat);
      signPost.position.set(spx, 1.25, -132.4);
      sunlitIslandGroup.add(signPost);
    }

    bridgeAndSecondCityGroup.add(sunlitIslandGroup);
    bridgeAndSecondCityGroup.add(jTechKonohaBridgeGroup);

    // --- PART 2: SECOND CITY — "VISION CITY" (🏙️ Center: x = 198, z = 0, Radius = 60m) ---
    // Uninhabited Explorer-Only Futuristic City with Neon-Glass Skyscrapers, Bio-Dome & Anti-Gravity Plaza!
    const secondCityX = 198;
    const secondCityGroup = new THREE.Group();
    secondCityGroup.position.set(secondCityX, 0, 0);
    bridgeAndSecondCityGroup.add(secondCityGroup);

    // 3. Vision City Welcome Monument (inside secondCityGroup at x = -32, z = 0, facing west)
    const jtechBannerGroup = new THREE.Group();
    jtechBannerGroup.position.set(-32, 0, 0);
    jtechBannerGroup.rotation.y = Math.PI / 2;
    const jMat = new THREE.MeshBasicMaterial({ map: createBannerTex('WELCOME TO VISION CITY', 'Metropolis of advanced cybernetics, autonomous hover-tech & neon skyscrapers', '#0f172a', '#38bdf8', '#f8fafc') });
    const jBoard = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.2, 0.3), jMat);
    jBoard.position.y = 6.8; jBoard.castShadow = true;
    jtechBannerGroup.add(jBoard);
    for (const px of [-5.2, 5.2]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7.5, 0.5), bridgeSteelMat);
      pillar.position.set(px, 3.75, 0); pillar.castShadow = true;
      jtechBannerGroup.add(pillar);
    }
    secondCityGroup.add(jtechBannerGroup);

    // 1. Coastal Granite & Limestone Submarine Island Foundation for Second City
    const neoBedrockMat = new THREE.MeshStandardMaterial({
      map: cliffRockTex,
      color: '#94a3b8',
      roughness: 0.8,
      metalness: 0.1,
    });
    const neoDeepBedrock = new THREE.Mesh(
      new THREE.CylinderGeometry(66.5, 79, 5.6, 64),
      neoBedrockMat
    );
    neoDeepBedrock.position.set(0, -3.65, 0);
    neoDeepBedrock.receiveShadow = true;
    secondCityGroup.add(neoDeepBedrock);

    // Bioluminescent Cyan Lagoon Shelf & Animated Shoreline Wave Rings around Second City
    const neoLagoon = new THREE.Mesh(
      new THREE.CylinderGeometry(72, 84, 1.4, 64),
      new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        map: waterNormalTex,
        emissive: '#06b6d4',
        emissiveIntensity: 0.24,
        roughness: 0.2,
        transparent: true,
        opacity: 0.68,
      })
    );
    neoLagoon.position.set(0, -1.52, 0);
    secondCityGroup.add(neoLagoon);

    const neoFoamRing1 = new THREE.Mesh(
      new THREE.RingGeometry(64.2, 65.5, 64),
      foamRingMat1
    );
    neoFoamRing1.rotation.x = -Math.PI / 2;
    neoFoamRing1.position.y = -0.75;
    secondCityGroup.add(neoFoamRing1);

    // Sculpted Coastal Seawall & Sandy Cove Rim (Positioned at y = -0.82 so its top is -0.095, cleanly below neoGroundMesh!)
    const neoSeawall = new THREE.Mesh(
      new THREE.CylinderGeometry(60.6, 64.5, 1.45, 64),
      beachMat
    );
    neoSeawall.position.set(0, -0.82, 0);
    neoSeawall.receiveShadow = true;
    neoSeawall.userData = { type: 'ground' };
    secondCityGroup.add(neoSeawall);
    pickableObjects.push(neoSeawall);

    const neoRimGlowRing = new THREE.Mesh(
      new THREE.RingGeometry(59.6, 60.2, 64),
      cyberCyanMat
    );
    neoRimGlowRing.rotation.x = -Math.PI / 2;
    neoRimGlowRing.position.y = 0.04;
    secondCityGroup.add(neoRimGlowRing);

    // Main Second City Botanical & Pearl-Stone Urban Terrace Deck (Bright, Realistic & Lush — Never Black!)
    const neoGroundMat = new THREE.MeshStandardMaterial({
      map: neoCityGroundTex,
      color: '#ffffff',
      roughness: 0.68,
      metalness: 0.06,
    });
    const neoGroundMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(60.0, 60.4, 0.52, 64),
      neoGroundMat
    );
    neoGroundMesh.position.set(0, -0.24, 0);
    neoGroundMesh.receiveShadow = true;
    neoGroundMesh.userData = { type: 'ground' };
    secondCityGroup.add(neoGroundMesh);
    pickableObjects.push(neoGroundMesh);

    // 2. Neon Boulevard Grid & Central Anti-Gravity Cyber-Core Plaza
    const createNeoBoulevard = (
      bx: number,
      bz: number,
      w: number,
      l: number,
      isNS: boolean,
      neonMat: THREE.MeshStandardMaterial
    ) => {
      const roadBase = new THREE.Mesh(
        new THREE.BoxGeometry(w + 1.6, 0.09, l + 1.6),
        sidewalkMat
      );
      roadBase.position.set(bx, 0.03, bz);
      roadBase.receiveShadow = true;
      roadBase.userData = { type: 'ground' };
      secondCityGroup.add(roadBase);
      pickableObjects.push(roadBase);

      const asphaltStrip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, l), roadMat);
      asphaltStrip.position.set(bx, 0.045, bz);
      asphaltStrip.receiveShadow = true;
      asphaltStrip.userData = { type: 'ground' };
      secondCityGroup.add(asphaltStrip);
      pickableObjects.push(asphaltStrip);

      // Dual Neon Edge Light Strips
      for (const side of [-1, 1]) {
        const edge = new THREE.Mesh(
          new THREE.BoxGeometry(isNS ? 0.14 : w, 0.03, isNS ? l : 0.14),
          neonMat
        );
        edge.position.set(
          isNS ? bx + side * (w * 0.5 + 0.15) : bx,
          0.095,
          isNS ? bz : bz + side * (l * 0.5 + 0.15)
        );
        secondCityGroup.add(edge);
      }
    };

    // Main East-West Neon Horizon Avenue (connects East Bridge Landing at local x = -58 straight to East Ocean Overlook at local x = +54)
    createNeoBoulevard(-3, 0, 108, 5.2, false, cyberCyanMat);
    // Main North-South Synthwave Boulevard (extended smoothly north to Causeway Interchange at local z = -48..-54)
    createNeoBoulevard(0, -3, 5.2, 102, true, cyberMagentaMat);
    // North Coastal Connector linking Synthwave Blvd (local x = 0, z = -48) to Skybridge Approach (local x = -24, z = -48)
    createNeoBoulevard(-12, -48, 28, 5.2, false, cyberCyanMat);
    // West & East Inner District Avenues
    createNeoBoulevard(-24, 0, 4.0, 72, true, cyberVioletMat);
    createNeoBoulevard(24, 0, 4.0, 72, true, cyberGoldMat);

    // Central Cyber-Core Plaza & Levitating Anti-Gravity Gyroscope Fountain (Local 0, 0 -> World x = 198, z = 0)
    const neoPlazaDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 11.8, 0.14, 36),
      plazaMat
    );
    neoPlazaDisc.position.set(0, 0.05, 0);
    neoPlazaDisc.receiveShadow = true;
    neoPlazaDisc.userData = { type: 'ground' };
    secondCityGroup.add(neoPlazaDisc);
    pickableObjects.push(neoPlazaDisc);

    const neoPlazaRing = new THREE.Mesh(
      new THREE.RingGeometry(10.6, 11.2, 36),
      cyberMagentaMat
    );
    neoPlazaRing.rotation.x = -Math.PI / 2;
    neoPlazaRing.position.y = 0.13;
    secondCityGroup.add(neoPlazaRing);

    // Anti-Gravity Energy Basin & Counter-Rotating Hologram Rings
    const coreBasin = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.8, 0.68, 24),
      bridgeDarkSteelMat
    );
    coreBasin.position.set(0, 0.36, 0);
    coreBasin.castShadow = true;
    secondCityGroup.add(coreBasin);

    const corePool = new THREE.Mesh(
      new THREE.CylinderGeometry(3.0, 3.0, 0.72, 24),
      cyberCyanMat
    );
    corePool.position.set(0, 0.37, 0);
    secondCityGroup.add(corePool);

    const gyroRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.1, 14, 36),
      cyberCyanMat
    );
    gyroRing1.position.set(0, 3.6, 0);
    secondCityGroup.add(gyroRing1);
    neoSpinningObjects.push({ mesh: gyroRing1, speedY: 1.2, speedX: 0.7 });

    const gyroRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.85, 0.09, 14, 32),
      cyberMagentaMat
    );
    gyroRing2.position.set(0, 3.6, 0);
    secondCityGroup.add(gyroRing2);
    neoSpinningObjects.push({ mesh: gyroRing2, speedY: -1.6, speedX: -0.9 });

    const coreCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.05, 1),
      cyberGoldMat
    );
    coreCrystal.position.set(0, 3.6, 0);
    secondCityGroup.add(coreCrystal);
    neoSpinningObjects.push({ mesh: coreCrystal, speedY: 2.1, baseY: 3.6, bobAmp: 0.32 });

    // 3. Futuristic Skyscrapers & Architectural Landmarks of J-Tech City (Explorer-Only 🏙️)
    const neoGlassDarkMat = new THREE.MeshStandardMaterial({
      map: glassCurtainTex,
      color: '#e0f2fe',
      roughness: 0.18,
      metalness: 0.35,
    });
    const neoTitaniumMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.32,
      metalness: 0.42,
    });

    // Helper to build illuminated Cyber-Glass Skyscrapers with Neon Light Fins & Rooftop Features
    const buildCyberSkyscraper = (
      lx: number,
      lz: number,
      w: number,
      h: number,
      d: number,
      neonMat: THREE.MeshStandardMaterial,
      secondaryMat: THREE.MeshStandardMaterial,
      hasSpire = true
    ) => {
      const bGroup = new THREE.Group();
      bGroup.position.set(lx, 0, lz);
      addContactShadow(bGroup, w + 3.2, d + 3.2, 0.62);

      // Podium lobby base
      const podium = new THREE.Mesh(
        new THREE.BoxGeometry(w + 1.4, 2.6, d + 1.4),
        neoTitaniumMat
      );
      podium.position.y = 1.3;
      podium.castShadow = true;
      podium.receiveShadow = true;
      bGroup.add(podium);

      // Main reflective glass tower shaft
      const shaft = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        neoGlassDarkMat
      );
      shaft.position.y = h * 0.5;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      bGroup.add(shaft);

      // Horizontal glowing floor-plate bands every 3.2m
      for (let fy = 3.2; fy < h - 1.0; fy += 3.2) {
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.18, 0.14, d + 0.18),
          Math.round(fy) % 6 === 0 ? secondaryMat : neonMat
        );
        band.position.y = fy;
        bGroup.add(band);
      }

      // 4 Vertical Corner Neon Light Fins
      for (const cx of [-w * 0.5, w * 0.5]) {
        for (const cz of [-d * 0.5, d * 0.5]) {
          const fin = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, h + 0.4, 0.22),
            neonMat
          );
          fin.position.set(cx, h * 0.5, cz);
          bGroup.add(fin);
        }
      }

      // Upper Crown Tier & Spire
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, 2.8, d * 0.72),
        neoGlassDarkMat
      );
      crown.position.y = h + 1.4;
      crown.castShadow = true;
      bGroup.add(crown);

      const crownRim = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.76, 0.24, d * 0.76),
        secondaryMat
      );
      crownRim.position.y = h + 2.8;
      bGroup.add(crownRim);

      if (hasSpire) {
        const spire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.32, 6.5, 12),
          neoTitaniumMat
        );
        spire.position.y = h + 6.0;
        bGroup.add(spire);

        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(1.65, 0.09, 12, 28),
          neonMat
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.y = h + 5.2;
        bGroup.add(halo);
        neoSpinningObjects.push({ mesh: halo, speedY: 1.5 });
      }

      secondCityGroup.add(bGroup);
      return bGroup;
    };

    // Landmark 1: Aether Spire Megatower (Northeast Quadrant: local x = 28, z = -22, height = 34m)
    buildCyberSkyscraper(28, -22, 10.5, 34, 10.5, cyberCyanMat, cyberMagentaMat, true);

    // Landmark 2: Prism Twin Sky-Bridge Towers (Northwest Quadrant: local x = -32 & -16, z = -22)
    buildCyberSkyscraper(-32, -22, 8.8, 26, 8.8, cyberMagentaMat, cyberCyanMat, true);
    buildCyberSkyscraper(-16, -22, 8.4, 22, 8.4, cyberVioletMat, cyberGoldMat, false);

    // High-Altitude Glass Sky-Bridge connecting the Prism Twin Towers at y = 14.5m
    const skyBridge = new THREE.Mesh(
      new THREE.BoxGeometry(16.0, 2.4, 3.6),
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.62,
        roughness: 0.12,
        metalness: 0.5,
      })
    );
    skyBridge.position.set(-24, 14.5, -22);
    skyBridge.castShadow = true;
    secondCityGroup.add(skyBridge);

    const skyBridgeFloorGlow = new THREE.Mesh(
      new THREE.BoxGeometry(15.8, 0.18, 3.8),
      cyberCyanMat
    );
    skyBridgeFloorGlow.position.set(-24, 13.25, -22);
    secondCityGroup.add(skyBridgeFloorGlow);

    // Landmark 3: Solstice Geodesic Bio-Dome Conservatory (Southwest Quadrant: local x = -28, z = 24)
    const bioDomeGroup = new THREE.Group();
    bioDomeGroup.position.set(-28, 0, 24);
    addContactShadow(bioDomeGroup, 21, 21, 0.55);

    const domeBaseRing = new THREE.Mesh(
      new THREE.CylinderGeometry(10.2, 10.8, 1.2, 32),
      neoTitaniumMat
    );
    domeBaseRing.position.y = 0.6;
    domeBaseRing.castShadow = true;
    bioDomeGroup.add(domeBaseRing);

    const domeGlass = new THREE.Mesh(
      new THREE.SphereGeometry(9.8, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: '#2dd4bf',
        emissive: '#0d9488',
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0.52,
        roughness: 0.14,
        metalness: 0.35,
      })
    );
    domeGlass.position.y = 1.1;
    bioDomeGroup.add(domeGlass);

    const domeWireframe = new THREE.Mesh(
      new THREE.SphereGeometry(9.88, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#5eead4', wireframe: true, transparent: true, opacity: 0.45 })
    );
    domeWireframe.position.y = 1.1;
    bioDomeGroup.add(domeWireframe);

    const domeInnerCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.1, 0),
      cyberGoldMat
    );
    domeInnerCrystal.position.y = 5.2;
    bioDomeGroup.add(domeInnerCrystal);
    neoSpinningObjects.push({ mesh: domeInnerCrystal, speedY: 1.4, baseY: 5.2, bobAmp: 0.4 });
    secondCityGroup.add(bioDomeGroup);

    // Landmark 4: Nova Synth-Pyramid & Laser Arena (Southeast Quadrant: local x = 28, z = 24)
    const pyramidGroup = new THREE.Group();
    pyramidGroup.position.set(28, 0, 24);
    addContactShadow(pyramidGroup, 20, 20, 0.6);

    const pyrTiers: [number, number, number][] = [
      [15.0, 2.4, 1.2],
      [12.2, 2.4, 3.6],
      [9.4, 2.4, 6.0],
      [6.6, 2.4, 8.4],
      [3.8, 2.4, 10.8],
    ];
    pyrTiers.forEach(([sizeXZ, tierH, tierY], idx) => {
      const stepBox = new THREE.Mesh(
        new THREE.BoxGeometry(sizeXZ, tierH, sizeXZ),
        neoGlassDarkMat
      );
      stepBox.position.y = tierY;
      stepBox.castShadow = true;
      stepBox.receiveShadow = true;
      pyramidGroup.add(stepBox);

      const stepNeon = new THREE.Mesh(
        new THREE.BoxGeometry(sizeXZ + 0.2, 0.16, sizeXZ + 0.2),
        idx % 2 === 0 ? cyberMagentaMat : cyberGoldMat
      );
      stepNeon.position.y = tierY + tierH * 0.5;
      pyramidGroup.add(stepNeon);
    });

    const pyramidApex = new THREE.Mesh(
      new THREE.ConeGeometry(2.2, 3.6, 4),
      cyberCyanMat
    );
    pyramidApex.position.y = 14.8;
    pyramidApex.rotation.y = Math.PI / 4;
    pyramidGroup.add(pyramidApex);
    neoSpinningObjects.push({ mesh: pyramidApex, speedY: -1.8, baseY: 14.8, bobAmp: 0.35 });
    secondCityGroup.add(pyramidGroup);

    // Landmark 5: North & South Cyber-Towers flanking the Boulevard
    buildCyberSkyscraper(12, -34, 7.6, 20, 7.6, cyberGoldMat, cyberCyanMat, false);
    buildCyberSkyscraper(-12, 34, 7.8, 19, 7.8, cyberCyanMat, cyberVioletMat, false);
    buildCyberSkyscraper(12, 34, 8.2, 23, 8.2, cyberMagentaMat, cyberGoldMat, true);

    // Landmark 6: Eastern Horizon Ocean Overlook Deck & Neon Gateway Arch (local x = 52, z = 0)
    const overlookDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 9.2, 0.32, 28),
      neoTitaniumMat
    );
    overlookDeck.position.set(52, 0.1, 0);
    overlookDeck.receiveShadow = true;
    overlookDeck.userData = { type: 'ground' };
    secondCityGroup.add(overlookDeck);
    pickableObjects.push(overlookDeck);

    const gatewayArch = new THREE.Mesh(
      new THREE.TorusGeometry(6.2, 0.42, 14, 36, Math.PI),
      cyberMagentaMat
    );
    gatewayArch.rotation.y = Math.PI / 2;
    gatewayArch.position.set(-54, 0.2, 0); // Welcoming Neon Arch at East End of Bridge!
    secondCityGroup.add(gatewayArch);

    const eastOverlookArch = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.38, 14, 36, Math.PI),
      cyberCyanMat
    );
    eastOverlookArch.rotation.y = -Math.PI / 2;
    eastOverlookArch.position.set(54, 0.2, 0);
    secondCityGroup.add(eastOverlookArch);

    // 3B. WORLD LANDMARK & ARCHITECTURAL BUILDING SIGNAGE (Fonima, Vision City, Great Naruto Bridge, Banana Island & South Harbor Beach)
    const signKit = createSignboardToolkit();

    // South Harbor Beach Tourism Advertisement Signboards (6 varied coastal signs along approaches & boardwalk)
    const southHarborBeachAdSpecs: {
      x: number;
      z: number;
      rotY: number;
      spec: Parameters<typeof signKit.createBeachAdvertisementSign>[0];
    }[] = [
      {
        x: -5.2,
        z: 52.0,
        rotY: 0.25,
        spec: {
          variant: 'pier_sunrise',
          format: 'large_pergola_billboard',
          slogan: 'Your Escape by the Sea',
          eyebrow: 'FONIMA COASTAL PARADISE',
          doubleSided: true,
        },
      },
      {
        x: 5.4,
        z: 32.5,
        rotY: -0.35,
        spec: {
          variant: 'palm_sunset',
          format: 'large_modern_billboard',
          slogan: 'Golden Sands & Turquoise Waves',
          eyebrow: 'PROMENADE SOUTHBOUND',
          doubleSided: true,
        },
      },
      {
        x: 5.2,
        z: 54.4,
        rotY: -0.28,
        spec: {
          variant: 'boardwalk_breeze',
          format: 'arched_coastal_stand',
          slogan: 'Walk the Pier · Feel the Ocean Breeze',
          eyebrow: 'BOARDWALK & SHORELINE',
          doubleSided: true,
        },
      },
      {
        x: 38.0,
        z: 51.0,
        rotY: -0.68,
        spec: {
          variant: 'lighthouse_vista',
          format: 'arched_coastal_stand',
          slogan: 'Lighthouse Views & Endless Horizons',
          eyebrow: 'LIGHTHOUSE POINT VISTA',
          doubleSided: true,
        },
      },
      {
        x: -5.4,
        z: 17.5,
        rotY: 0.42,
        spec: {
          variant: 'coastal_roadside',
          format: 'large_modern_billboard',
          slogan: 'Sunlit Shores, Boardwalk & Ocean Breeze',
          eyebrow: 'VISIT FONIMA COASTLINE',
          doubleSided: true,
        },
      },
      {
        x: -20.5,
        z: 45.2,
        rotY: 0.28,
        spec: {
          variant: 'lagoon_shells',
          format: 'vertical_totem',
          slogan: 'Where Every Tide Feels Like Summer',
          eyebrow: 'WEST SANDY COVE TRAIL',
          doubleSided: true,
        },
      },
    ];
    for (const ad of southHarborBeachAdSpecs) {
      const adMesh = signKit.createBeachAdvertisementSign(ad.spec);
      const groundY = Math.max(0, getSouthHarborBeachElevation(ad.x, ad.z));
      adMesh.position.set(ad.x, groundY, ad.z);
      adMesh.rotation.y = ad.rotY;
      worldGroup.add(adMesh);
    }

    // Great Naruto Bridge Vision City Approach Monument (completely off bridge lanes & sidewalks)
    const narutoBridgeSouthMonument = signKit.createGreatNarutoBridgeMonument();
    narutoBridgeSouthMonument.position.set(182.2, 0, -54.5);
    narutoBridgeSouthMonument.rotation.y = -0.35;
    worldGroup.add(narutoBridgeSouthMonument);

    // Banana Island Roadside Welcome Sign at causeway arrival shoulder
    const bananaIslandWelcome = signKit.createBananaIslandWelcomeSign();
    bananaIslandWelcome.position.set(204.2, 0, -104.2);
    bananaIslandWelcome.rotation.y = 0.25;
    sunlitIslandGroup.add(bananaIslandWelcome);

    // Fonima Civic & Residential Building Signs (added to worldGroup at clean roadside aprons)
    const fonimaSigns: [string, string, string, number, number, number][] = [
      ['WEST MAPLE LOFT', 'Fonima · Creative Residence', '#f59e0b', -19.2, -13.2, 0],
      ['BLOSSOM CONSERVATORY', 'Fonima · Garden Residence', '#f472b6', 18.6, -13.2, 0],
      ['HEARTHSTONE COMMONS', 'Fonima · Civic Residence', '#fb7185', 19.1, 13.2, Math.PI],
      ['SUNBEAM ESPRESSO CAFÉ', 'Fonima · Artisan Roastery', '#f97316', -18.6, 13.2, Math.PI],
      ['HORIZON ACADEMY', 'Fonima · Innovation School', '#38bdf8', 24.8, -25.6, 0],
      ['CENTRAL STARLIGHT PARK', 'Fonima · Civic Plaza & Lawn', '#34d399', 2.8, 7.75, 0],
    ];
    for (const [title, subtitle, accentHex, sx, sz, ry] of fonimaSigns) {
      const sign = signKit.createBuildingSign({
        title,
        subtitle,
        style: 'fonima_civic',
        accentHex,
      });
      sign.position.set(sx, 0, sz);
      sign.rotation.y = ry;
      worldGroup.add(sign);
    }

    // Vision City Villas & Futuristic Landmark Signs
    const visionWorldSigns: [string, string, string, number, number, number][] = [
      ['CYBER-SOLAR VILLA', 'Vision City · North Horizon', '#facc15', 182.6, -29.2, 0],
      ['QUANTUM PRISM LOFT', 'Vision City · East Lagoon', '#38bdf8', 236.6, -11.4, 0],
      ['EMERALD BIO-VILLA', 'Vision City · West Conservatory', '#34d399', 158.2, -11.4, 0],
      ['STARLIGHT COUTURE MANOR', 'Vision City · West Lagoon', '#e879f9', 157.4, 11.2, Math.PI],
      ['ASTRAL SANCTUARY VILLA', 'Vision City · East Horizon', '#a78bfa', 237.6, 11.4, Math.PI],
    ];
    for (const [title, subtitle, accentHex, sx, sz, ry] of visionWorldSigns) {
      const sign = signKit.createBuildingSign({
        title,
        subtitle,
        style: 'vision_futuristic',
        accentHex,
      });
      sign.position.set(sx, 0, sz);
      sign.rotation.y = ry;
      worldGroup.add(sign);
    }

    const visionLocalSigns: [string, string, string, number, number, number][] = [
      ['CYBER-CORE PLAZA', 'Vision City · Central Gyroscope', '#22d3ee', 4.6, 5.2, 0],
      ['SOLSTICE BIO-DOME', 'Vision City · Botanical Dome', '#2dd4bf', -33.5, 12.2, Math.PI],
      ['NOVA SYNTH-PYRAMID', 'Vision City · Laser Arena', '#e879f9', 28.5, 14.2, Math.PI],
      ['AETHER SPIRE TOWER', 'Vision City · North Landmark', '#38bdf8', 30.8, -14.8, 0],
      ['PRISM SKY-BRIDGE TOWERS', 'Vision City · Twin Spires', '#c084fc', -15.5, -15.8, 0],
      ['EAST OCEAN OVERLOOK', 'Vision City · Horizon Deck', '#38bdf8', 48.5, -4.6, -Math.PI / 2],
    ];
    for (const [title, subtitle, accentHex, lx, lz, ry] of visionLocalSigns) {
      const sign = signKit.createBuildingSign({
        title,
        subtitle,
        style: 'vision_futuristic',
        accentHex,
      });
      sign.position.set(lx, 0, lz);
      sign.rotation.y = ry;
      secondCityGroup.add(sign);
    }

    // 4. Bioluminescent Evergreen Pines (🎄), Crystal-Sakura & Botanical Trees across J-Tech City
    const neoTreeCoords: [number, number, number][] = [
      [-14, -12, 1.15],
      [14, -12, 1.15],
      [-14, 12, 1.15],
      [14, 12, 1.15],
      [-38, -8, 1.22],
      [-38, 8, 1.22],
      [38, -8, 1.22],
      [38, 8, 1.22],
      [-8, -38.5, 1.18],
      [8, -38.5, 1.18],
      [-8, 44, 1.18],
      [8, 44, 1.18],
      [-44, -26, 1.25],
      [44, -26, 1.25],
      [-44, 26, 1.25],
      [44, 26, 1.25],
    ];
    neoTreeCoords.forEach(([ntx, ntz, nScale], idx) => {
      const nTree = new THREE.Group();
      nTree.position.set(ntx, 0, ntz);
      nTree.scale.setScalar(nScale);
      addContactShadow(nTree, 2.8, 2.8, 0.4);

      const nTrunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.34, 2.2, 10),
        barkMat
      );
      nTrunk.position.y = 1.1;
      nTrunk.castShadow = true;
      nTree.add(nTrunk);

      if (idx % 2 === 0) {
        // Textured Evergreen Pine Tree (🎄) with glowing cyan/gold fairy lights
        const tiers: [number, number, number][] = [
          [1.65, 1.75, 1.65],
          [1.35, 1.6, 2.45],
          [1.02, 1.45, 3.18],
          [0.65, 1.25, 3.82],
        ];
        tiers.forEach(([coneR, coneH, coneY], tIdx) => {
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(coneR, coneH, 12),
            pineLeafMats[tIdx % pineLeafMats.length]
          );
          cone.position.y = coneY;
          cone.castShadow = true;
          nTree.add(cone);
        });
      } else {
        for (const [cx, cy, cz, cr] of [
          [0, 2.8, 0, 1.3],
          [-0.75, 2.35, 0.4, 0.96],
          [0.75, 2.4, -0.4, 0.98],
        ]) {
          const crystalCanopy = new THREE.Mesh(
            new THREE.IcosahedronGeometry(cr, 2),
            sakuraLeafMats[idx % sakuraLeafMats.length]
          );
          crystalCanopy.position.set(cx, cy, cz);
          crystalCanopy.scale.set(1.12, 0.84, 1.12);
          crystalCanopy.castShadow = true;
          nTree.add(crystalCanopy);
        }
      }

      secondCityGroup.add(nTree);
      forestTrees.push(nTree);
    });

    // Futuristic Hydro-Yacht Sailboats (⛵) floating off the J-Tech City Coast & under the Suspension Bridge
    const neoBoatCoords: [number, number, number, string][] = [
      [99, -0.76, -24, '#22d3ee'],
      [99, -0.76, 26, '#ec4899'],
      [272, -0.76, -18, '#a855f7'],
      [268, -0.76, 22, '#f59e0b'],
    ];
    neoBoatCoords.forEach(([bx, by, bz, sailCol]) => {
      const boat = new THREE.Group();
      boat.position.set(bx, by, bz);

      const wakeRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.45, 24), boatWakeMat);
      wakeRing.rotation.x = -Math.PI / 2;
      wakeRing.scale.set(1.65, 0.85, 1);
      wakeRing.position.y = -0.04;
      boat.add(wakeRing);

      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.65, 1.5),
        boatHullWhiteMat
      );
      hull.position.y = 0.22;
      boat.add(hull);
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(3.1, 0.08, 1.42),
        boatTeakDeckMat
      );
      deck.position.y = 0.57;
      boat.add(deck);
      const neonTrim = new THREE.Mesh(
        new THREE.BoxGeometry(3.3, 0.12, 1.56),
        new THREE.MeshStandardMaterial({ color: sailCol, emissive: sailCol, emissiveIntensity: 0.9 })
      );
      neonTrim.position.y = 0.22;
      boat.add(neonTrim);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 4.4, 8), neoTitaniumMat);
      mast.position.set(0.2, 2.6, 0);
      boat.add(mast);
      const mainSail = new THREE.Mesh(
        new THREE.ConeGeometry(1.25, 3.3, 3),
        new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.45, side: THREE.DoubleSide })
      );
      mainSail.position.set(-0.45, 2.9, 0.06);
      mainSail.scale.set(1, 1, 0.22);
      boat.add(mainSail);
      const jibSail = new THREE.Mesh(
        new THREE.ConeGeometry(0.92, 2.75, 3),
        new THREE.MeshStandardMaterial({ color: sailCol, emissive: sailCol, emissiveIntensity: 0.35, roughness: 0.35, side: THREE.DoubleSide })
      );
      jibSail.position.set(1.0, 2.45, -0.05);
      jibSail.scale.set(0.92, 1, 0.22);
      jibSail.rotation.z = -0.18;
      boat.add(jibSail);
      worldGroup.add(boat);
      harborBoats.push(boat);
    });

    // 5. Autonomous Inter-City Cyberpunk Supercar ("Cyber-Valkyrie GT" / Dream Cruiser 🚗)
    //    Built with local +Z as Forward Nose, -Z as Rear Spoiler/Diffuser, ±X as Left/Right Wheels
    //    Parked initially at (10.5, 0.05, 5.2) in Visions City so Player can easily sit inside!
    const dreamCruiserGroup = new THREE.Group();
    dreamCruiserGroup.position.set(10.5, 0.05, 5.2);
    dreamCruiserGroup.rotation.y = 0;
    addContactShadow(dreamCruiserGroup, 2.8, 5.2, 0.72);

    const carChassisGroup = new THREE.Group();
    dreamCruiserGroup.add(carChassisGroup);

    const carCarbonMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      metalness: 0.88,
      roughness: 0.16,
    });
    const carMetallicPaintMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.92,
      roughness: 0.11,
    });
    const carSilverBladeMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.88,
      roughness: 0.18,
    });
    const carCanopyMat = new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      emissive: '#0284c7',
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.42,
      roughness: 0.06,
      metalness: 0.55,
      depthWrite: false,
    });
    const carInteriorLeatherMat = new THREE.MeshStandardMaterial({
      color: '#be123c',
      roughness: 0.42,
      metalness: 0.12,
    });
    const carAlcantaraDarkMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.68,
      metalness: 0.08,
    });
    const carCaliperRedMat = new THREE.MeshStandardMaterial({
      color: '#e11d48',
      emissive: '#9f1239',
      emissiveIntensity: 0.4,
      roughness: 0.25,
      metalness: 0.65,
    });
    const tireTreadMat = new THREE.MeshStandardMaterial({
      map: tireTreadTex,
      color: '#e2e8f0',
      roughness: 0.82,
      metalness: 0.08,
    });

    // 1) Low-Slung Carbon-Fiber Aerodynamic Floor Splitter, Front Canards & Rear Diffuser Strakes
    const splitterBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.16, 0.12, 4.78),
      carCarbonMat
    );
    splitterBase.position.set(0, 0.24, 0);
    splitterBase.castShadow = true;
    splitterBase.userData = { type: 'cyber_car' };
    carChassisGroup.add(splitterBase);
    pickableObjects.push(splitterBase);

    // Neon Cyan Underglow Strips along Left/Right Side Skirts & Front/Rear Diffuser
    for (const sideX of [-1.07, 1.07]) {
      const sideGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.06, 4.48),
        cyberCyanMat
      );
      sideGlow.position.set(sideX, 0.22, 0);
      carChassisGroup.add(sideGlow);
    }

    // 2) Sculpted Supercar Main Lower Body & Sloped Aerodynamic Front Hood (+Z Front)
    const lowerBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.04, 0.44, 4.48),
      carMetallicPaintMat
    );
    lowerBody.position.set(0, 0.5, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    lowerBody.userData = { type: 'cyber_car' };
    carChassisGroup.add(lowerBody);
    pickableObjects.push(lowerBody);

    const slopedFrontHood = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.24, 1.52),
      carSilverBladeMat
    );
    slopedFrontHood.position.set(0, 0.66, 1.42);
    slopedFrontHood.rotation.x = 0.16;
    slopedFrontHood.castShadow = true;
    slopedFrontHood.userData = { type: 'cyber_car' };
    carChassisGroup.add(slopedFrontHood);
    pickableObjects.push(slopedFrontHood);

    // Dual Carbon Front Hood Aero Extractor Vents
    for (const vx of [-0.42, 0.42]) {
      const hoodVent = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.05, 0.52),
        carCarbonMat
      );
      hoodVent.position.set(vx, 0.76, 1.48);
      hoodVent.rotation.x = 0.16;
      carChassisGroup.add(hoodVent);
    }

    // 3) 4 Muscular Flared Fender Wheel Arches & Side Aero Intake Scoops
    const fenderCoords: [number, number][] = [
      [-0.97, 1.38],
      [0.97, 1.38],
      [-0.99, -1.36],
      [0.99, -1.36],
    ];
    fenderCoords.forEach(([fx, fz]) => {
      const fenderArch = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.44, 1.04),
        carMetallicPaintMat
      );
      fenderArch.position.set(fx, 0.58, fz);
      fenderArch.castShadow = true;
      fenderArch.userData = { type: 'cyber_car' };
      carChassisGroup.add(fenderArch);
      pickableObjects.push(fenderArch);
    });

    for (const sideX of [-1.03, 1.03]) {
      const sideIntake = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.3, 1.28),
        carCarbonMat
      );
      sideIntake.position.set(sideX, 0.54, -0.15);
      carChassisGroup.add(sideIntake);

      const intakeAccent = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.05, 1.2),
        cyberCyanMat
      );
      intakeAccent.position.set(sideX, 0.56, -0.15);
      carChassisGroup.add(intakeAccent);
    }

    // 4) Detailed Supercar Cockpit Interior: Quilted Bucket Seats, Harnesses, Center Tunnel, Pedals, Dual OLED Screens & Rotating Steering Yoke
    const cockpitFloorTub = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.06, 1.92),
      carAlcantaraDarkMat
    );
    cockpitFloorTub.position.set(0, 0.56, -0.05);
    carChassisGroup.add(cockpitFloorTub);

    // Center Transmission Console Tunnel with Illuminated P/R/N/D Drive Selector & Armrest
    const centerTunnel = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 1.68),
      carCarbonMat
    );
    centerTunnel.position.set(0, 0.68, 0.02);
    carChassisGroup.add(centerTunnel);

    const driveSelectorPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.03, 0.42),
      cyberCyanMat
    );
    driveSelectorPad.position.set(0, 0.81, 0.25);
    carChassisGroup.add(driveSelectorPad);

    // Twin Quilted Crimson & Carbon Racing Bucket Seats with Side Bolsters, Headrests & 4-Point Harnesses
    for (const seatX of [-0.42, 0.42]) {
      const seatGrp = new THREE.Group();
      seatGrp.position.set(seatX, 0.6, -0.18);

      const seatCushion = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.1, 0.48),
        carInteriorLeatherMat
      );
      seatCushion.position.set(0, 0.05, 0.04);
      seatGrp.add(seatCushion);

      const seatBack = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.52, 0.11),
        carInteriorLeatherMat
      );
      seatBack.position.set(0, 0.28, -0.18);
      seatBack.rotation.x = -0.18;
      seatGrp.add(seatBack);

      const headrest = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.18, 0.1),
        carCarbonMat
      );
      headrest.position.set(0, 0.58, -0.24);
      seatGrp.add(headrest);

      for (const bx of [-0.21, 0.21]) {
        const bolster = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.42, 0.16),
          carAlcantaraDarkMat
        );
        bolster.position.set(bx, 0.26, -0.14);
        bolster.rotation.x = -0.18;
        seatGrp.add(bolster);
      }

      // Racing harness straps
      for (const hx of [-0.09, 0.09]) {
        const strap = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.46, 0.03),
          cyberGoldMat
        );
        strap.position.set(hx, 0.28, -0.12);
        strap.rotation.x = -0.18;
        seatGrp.add(strap);
      }

      carChassisGroup.add(seatGrp);
    }

    // Wraparound Carbon Dashboard, Dual OLED Instrument Displays & Footwell Pedals
    const carDashBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.54, 0.22, 0.46),
      carAlcantaraDarkMat
    );
    carDashBoard.position.set(0, 0.84, 0.64);
    carChassisGroup.add(carDashBoard);

    const driverOledCluster = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.14, 0.03),
      cyberCyanMat
    );
    driverOledCluster.position.set(-0.42, 0.96, 0.52);
    driverOledCluster.rotation.x = -0.22;
    carChassisGroup.add(driverOledCluster);

    const centerInfotainmentScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.18, 0.03),
      cyberMagentaMat
    );
    centerInfotainmentScreen.position.set(0, 0.92, 0.48);
    centerInfotainmentScreen.rotation.x = -0.25;
    centerInfotainmentScreen.rotation.y = -0.15;
    carChassisGroup.add(centerInfotainmentScreen);

    // Aluminum Accelerator & Brake Pedals in Driver Footwell
    for (const [px, pw] of [
      [-0.34, 0.06],
      [-0.48, 0.09],
    ]) {
      const pedal = new THREE.Mesh(
        new THREE.BoxGeometry(pw, 0.14, 0.03),
        carSilverBladeMat
      );
      pedal.position.set(px, 0.64, 0.72);
      pedal.rotation.x = 0.45;
      carChassisGroup.add(pedal);
    }

    // Articulated Steering Column & Rotating Butterfly Steering Yoke
    const carSteeringYokeGroup = new THREE.Group();
    carSteeringYokeGroup.position.set(-0.42, 0.88, 0.36);
    carSteeringYokeGroup.rotation.x = -0.38;
    const steeringYokeRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.025, 10, 20, Math.PI * 1.45),
      cyberCyanMat
    );
    carSteeringYokeGroup.add(steeringYokeRim);
    const steeringHub = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.06, 0.04),
      carCarbonMat
    );
    carSteeringYokeGroup.add(steeringHub);
    carChassisGroup.add(carSteeringYokeGroup);

    // 5) Panoramic Teardrop Glass Cockpit Canopy, Articulated Gullwing Doors, Windshield & Side Mirrors
    const cockpitCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.64, 0.48, 2.15),
      carCanopyMat
    );
    cockpitCanopy.position.set(0, 0.94, -0.08);
    cockpitCanopy.userData = { type: 'cyber_car' };
    carChassisGroup.add(cockpitCanopy);
    pickableObjects.push(cockpitCanopy);

    // Articulated Left & Right Gullwing Scissor Doors that lift open when boarding/exiting or toggled
    const leftGullwingPivot = new THREE.Group();
    leftGullwingPivot.position.set(-0.24, 1.18, -0.08);
    const leftGullwingDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.05, 1.45),
      carSilverBladeMat
    );
    leftGullwingDoor.position.set(-0.38, 0, 0);
    leftGullwingDoor.userData = { type: 'cyber_car' };
    leftGullwingPivot.add(leftGullwingDoor);
    pickableObjects.push(leftGullwingDoor);
    const leftDoorSidePanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.38, 1.38),
      carMetallicPaintMat
    );
    leftDoorSidePanel.position.set(-0.74, -0.19, 0);
    leftDoorSidePanel.userData = { type: 'cyber_car' };
    leftGullwingPivot.add(leftDoorSidePanel);
    pickableObjects.push(leftDoorSidePanel);
    carChassisGroup.add(leftGullwingPivot);

    const rightGullwingPivot = new THREE.Group();
    rightGullwingPivot.position.set(0.24, 1.18, -0.08);
    const rightGullwingDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.05, 1.45),
      carSilverBladeMat
    );
    rightGullwingDoor.position.set(0.38, 0, 0);
    rightGullwingDoor.userData = { type: 'cyber_car' };
    rightGullwingPivot.add(rightGullwingDoor);
    pickableObjects.push(rightGullwingDoor);
    const rightDoorSidePanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.38, 1.38),
      carMetallicPaintMat
    );
    rightDoorSidePanel.position.set(0.74, -0.19, 0);
    rightDoorSidePanel.userData = { type: 'cyber_car' };
    rightGullwingPivot.add(rightDoorSidePanel);
    pickableObjects.push(rightDoorSidePanel);
    carChassisGroup.add(rightGullwingPivot);
    let carGullwingOpenAmount = 0;

    const windshieldSlope = new THREE.Mesh(
      new THREE.BoxGeometry(1.58, 0.44, 0.95),
      carCanopyMat
    );
    windshieldSlope.position.set(0, 0.88, 0.82);
    windshieldSlope.rotation.x = 0.42;
    windshieldSlope.userData = { type: 'cyber_car' };
    carChassisGroup.add(windshieldSlope);
    pickableObjects.push(windshieldSlope);

    const roofSpine = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.08, 1.95),
      carSilverBladeMat
    );
    roofSpine.position.set(0, 1.19, -0.12);
    carChassisGroup.add(roofSpine);

    for (const sideX of [-0.98, 0.98]) {
      const sideMirror = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.09, 0.16),
        carSilverBladeMat
      );
      sideMirror.position.set(sideX, 0.84, 0.68);
      carChassisGroup.add(sideMirror);
    }

    // 6) Rear Engine Louvers, Active Aerodynamic Carbon GT Rear Wing & Twin Plasma Exhausts (-Z Rear)
    for (let l = 0; l < 4; l++) {
      const louver = new THREE.Mesh(
        new THREE.BoxGeometry(1.28, 0.04, 0.18),
        carCarbonMat
      );
      louver.position.set(0, 0.82 - l * 0.04, -1.28 - l * 0.22);
      louver.rotation.x = -0.25;
      carChassisGroup.add(louver);
    }

    // Active Aerodynamic GT Rear Spoiler Wing Group (Rises & tilts at speed / airbrakes on deceleration!)
    const gtWingGroup = new THREE.Group();
    gtWingGroup.position.set(0, 0.88, -2.06);
    for (const pylonX of [-0.58, 0.58]) {
      const wingPylon = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.34, 0.32),
        carCarbonMat
      );
      wingPylon.position.set(pylonX, 0, 0.04);
      wingPylon.rotation.x = -0.22;
      gtWingGroup.add(wingPylon);
    }
    const gtWingBlade = new THREE.Mesh(
      new THREE.BoxGeometry(2.08, 0.07, 0.42),
      carCarbonMat
    );
    gtWingBlade.position.set(0, 0.18, -0.04);
    gtWingBlade.rotation.x = 0.12;
    gtWingBlade.castShadow = true;
    gtWingGroup.add(gtWingBlade);

    for (const sideX of [-1.06, 1.06]) {
      const wingEndplate = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.24, 0.48),
        cyberMagentaMat
      );
      wingEndplate.position.set(sideX, 0.18, -0.04);
      gtWingGroup.add(wingEndplate);
    }
    carChassisGroup.add(gtWingGroup);

    // Full-Width Front Matrix LED Headlight Blade (+Z) & Rear Crimson Laser Tail-Light Bar (-Z)
    const carHeadlightMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: '#38bdf8',
      emissiveIntensity: 2.2,
    });
    const headlightBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.92, 0.11, 0.12),
      carHeadlightMat
    );
    headlightBar.position.set(0, 0.52, 2.24);
    carChassisGroup.add(headlightBar);

    const carTaillightMat = new THREE.MeshStandardMaterial({
      color: '#fecdd3',
      emissive: '#f43f5e',
      emissiveIntensity: 2.0,
    });
    const taillightBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.96, 0.12, 0.12),
      carTaillightMat
    );
    taillightBar.position.set(0, 0.58, -2.24);
    carChassisGroup.add(taillightBar);

    // Twin Plasma Afterburner Exhaust Thrusters
    const carExhaustFlames: THREE.Mesh[] = [];
    for (const ex of [-0.46, 0.46]) {
      const exhaustPipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.13, 0.26, 14),
        carSilverBladeMat
      );
      exhaustPipe.rotation.x = Math.PI / 2;
      exhaustPipe.position.set(ex, 0.34, -2.28);
      carChassisGroup.add(exhaustPipe);

      const exhaustFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.28, 12),
        cyberCyanMat
      );
      exhaustFlame.rotation.x = -Math.PI / 2;
      exhaustFlame.position.set(ex, 0.34, -2.42);
      carChassisGroup.add(exhaustFlame);
      carExhaustFlames.push(exhaustFlame);
    }

    // 7) 4 Realistic Treaded Cyber-Alloy Wheels (Steerable Knuckle + Fixed Brembo Caliper + Spinning Treaded Tire & Slotted Rotor)
    const carSteerGroups: THREE.Group[] = [];
    const carWheelGroups: THREE.Group[] = [];
    const tireGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.3, 28);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = tireTreadMat;
    const discGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.31, 20);
    discGeo.rotateZ(Math.PI / 2);
    const spokeGeo = new THREE.BoxGeometry(0.32, 0.48, 0.055);
    const carTreadLugGeo = new THREE.BoxGeometry(0.31, 0.04, 0.09);

    const wheelPositions: [number, number][] = [
      [-1.02, 1.38],  // 0: Front-Left (Steerable)
      [1.02, 1.38],   // 1: Front-Right (Steerable)
      [-1.04, -1.36], // 2: Rear-Left
      [1.04, -1.36],  // 3: Rear-Right
    ];
    wheelPositions.forEach(([wx, wz]) => {
      // Steering Knuckle Group (Rotates around Y for front-wheel steering; holds non-spinning brake caliper!)
      const steerGrp = new THREE.Group();
      steerGrp.position.set(wx, 0.39, wz);

      // Fixed Crimson Brembo Brake Caliper on the knuckle
      const caliper = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.22, 0.14),
        carCaliperRedMat
      );
      caliper.position.set(wx < 0 ? -0.08 : 0.08, 0.06, -0.18);
      steerGrp.add(caliper);

      // Spinning Wheel Hub Group (Rotates around X as the car rolls!)
      const wGroup = new THREE.Group();
      steerGrp.add(wGroup);

      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.castShadow = true;
      tire.userData = { type: 'cyber_car' };
      wGroup.add(tire);
      pickableObjects.push(tire);

      // 10 Sculpted 3D Rubber Tread Blocks around tire circumference so tire rotation looks ultra-realistic!
      for (let t = 0; t < 10; t++) {
        const ang = (t / 10) * Math.PI * 2;
        const lug = new THREE.Mesh(carTreadLugGeo, carCarbonMat);
        lug.position.set(0, Math.cos(ang) * 0.385, Math.sin(ang) * 0.385);
        lug.rotation.x = -ang;
        wGroup.add(lug);
      }

      const brakeDisc = new THREE.Mesh(discGeo, carSilverBladeMat);
      wGroup.add(brakeDisc);

      // 5 Forged Twin-Spoke Alloy Blades + Center Lock Nut
      for (let s = 0; s < 5; s++) {
        const spoke = new THREE.Mesh(spokeGeo, carSilverBladeMat);
        spoke.rotation.x = (s / 5) * Math.PI;
        wGroup.add(spoke);
      }

      const rimGlow = new THREE.Mesh(
        new THREE.TorusGeometry(0.29, 0.024, 10, 24),
        cyberCyanMat
      );
      rimGlow.rotation.y = Math.PI / 2;
      rimGlow.position.x = wx < 0 ? -0.155 : 0.155;
      wGroup.add(rimGlow);

      dreamCruiserGroup.add(steerGrp);
      carSteerGroups.push(steerGrp);
      carWheelGroups.push(wGroup);
    });

    // Rooftop Holographic Navigation Crystal
    const cruiserBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), cyberGoldMat);
    cruiserBeacon.position.set(0, 1.48, -0.15);
    carChassisGroup.add(cruiserBeacon);
    neoSpinningObjects.push({ mesh: cruiserBeacon, speedY: 2.8, baseY: 1.48, bobAmp: 0.06 });

    // Expanded Whole-Map Grand Tour Highway Waypoints so the Cyberpunk Supercar drives everywhere across Visions City, the Bridge & J-Tech City!
    const carHighwayWaypoints: [number, number][] = [
      [10.5, -10.5], // 0: North-East Blossom & Conservatory Avenue
      [-10.5, -10.5],// 1: North-West Solaris & Academy Boulevard
      [-10.5, 10.5], // 2: South-West Sunbeam Café & Silverbrook River Boulevard
      [10.5, 10.5],  // 3: South-East Hearthstone & Harbor Boulevard
      [10.5, 1.65],  // 4: Merge onto Eastbound Bridge Highway
      [58, 1.65],    // 5: West Bridge Portal Eastbound
      [99, 1.65],    // 6: Golden Horizon Suspension Bridge Eastbound
      [140, 1.65],   // 7: East Bridge Portal
      [182, 1.65],   // 8: Cyber-Horizon Central Plaza
      [196, -10.5],  // 9: Cyber-Horizon North Starlight Loop
      [206, 0.0],    // 10: Cyber-Horizon East Ocean Overlook
      [196, 10.5],   // 11: Cyber-Horizon South Astral Lagoon Loop
      [182, -1.65],  // 12: Cyber-Horizon Avenue Westbound
      [140, -1.65],  // 13: East Bridge Portal Westbound
      [99, -1.65],   // 14: Golden Horizon Suspension Bridge Mid-Span
      [58, -1.65],   // 15: West Bridge Portal
      [10.5, -1.65], // 16: Visions City East Highway Approach
    ];
    let carWaypointIndex = 0;
    let carCurrentSpeed = 0;
    let carPrevSpeed = 0;
    let carPitch = 0;
    let carRoll = 0;
    let carSteerAngle = 0;

    // Wire up Cyber-Valkyrie GT Boarding, Exiting, Summoning & Move Toggle Actions!
    boardCyberCarActionRef.current = (companionOverride?: string | null) => {
      const compId =
        companionOverride !== undefined ? companionOverride : cyberCarCompanionIdRef.current;
      if (companionOverride !== undefined) {
        setCyberCarCompanionId(compId);
        cyberCarCompanionIdRef.current = compId;
      }

      // Exit bus or bench if currently seated there
      setIsRidingBus(false);
      isRidingBusRef.current = false;
      callbacksRef.current.onPlayerStandUp?.();
      callbacksRef.current.onClearCameraOverride();

      // Sit inside the Cyber Car in PARKED state first — Car ONLY moves when user presses Move or starts Autopilot!
      setIsRidingCyberCar(true);
      isRidingCyberCarRef.current = true;
      callbacksRef.current.onCarRidingChange?.(true);
      setIsCyberCarMoving(false);
      isCyberCarMovingRef.current = false;
      AudioManager.enterVehicle('cyber_car');
      setIsVehiclePanelCollapsed(false);
      setIsTransitMenuOpen(false);
      setCyberCarDestLabel('Parked — Drive Manually or Start Map Autopilot');
      setCyberCarTelemetry({ speedKmh: 0, gear: 'P', trafficLightWait: false });

      // Trigger Gullwing Scissor Door opening animation
      carGullwingOpenAmount = 1.0;
      carCurrentSpeed = 0;
      carPrevSpeed = 0;
      playerState.hasTapTarget = false;

      const boardedIds = compId ? [compId] : [];
      if (boardedIds.length > 0) {
        callbacksRef.current.onVehicleTransitEvent?.({
          vehicle: 'cyber_car',
          action: 'board',
          characterIds: boardedIds,
          x: dreamCruiserGroup.position.x,
          z: dreamCruiserGroup.position.z,
          locationLabel: 'Cyber-Valkyrie GT Supercar Cockpit',
        });
      }
    };

    exitCyberCarActionRef.current = () => {
      if (!isRidingCyberCarRef.current) return;
      const carX = dreamCruiserGroup.position.x;
      const carZ = dreamCruiserGroup.position.z;
      const carYaw = dreamCruiserGroup.rotation.y;
      const cosY = Math.cos(carYaw);
      const sinY = Math.sin(carYaw);

      // Stop & Park the Cyber Car immediately when stepping out
      if (isCarAutopilotActiveRef.current) {
        callbacksRef.current.onStopCarAutopilot?.('exited');
      }
      setIsCyberCarMoving(false);
      isCyberCarMovingRef.current = false;
      setIsRidingCyberCar(false);
      isRidingCyberCarRef.current = false;
      callbacksRef.current.onCarRidingChange?.(false);
      AudioManager.exitVehicle();
      setCyberCarDestLabel('Parked — Sit Inside & Press Move to Drive');
      setCyberCarTelemetry({ speedKmh: 0, gear: 'P', trafficLightWait: false });
      carCurrentSpeed = 0;
      carPrevSpeed = 0;
      carGullwingOpenAmount = 1.0;

      // Place Player cleanly beside the Left Driver Gullwing Door
      const exitPlayer = clampToWalkableWorld(carX - cosY * 1.95, carZ + sinY * 1.95);
      playerState.x = exitPlayer.x;
      playerState.z = exitPlayer.z;
      playerState.y = 0;
      playerState.vx = 0;
      playerState.vz = 0;
      playerState.hasTapTarget = false;

      // Place Companion beside the Right Passenger Gullwing Door if one was riding
      const compId = cyberCarCompanionIdRef.current;
      if (compId) {
        const exitComp = clampToWalkableWorld(carX + cosY * 1.95, carZ - sinY * 1.95);
        if (aiRigs[compId]) {
          aiRigs[compId].group.position.set(
            exitComp.x,
            getBridgeSurfaceElevation(exitComp.x, exitComp.z),
            exitComp.z
          );
          aiRigs[compId].group.rotation.x = 0;
          aiRigs[compId].group.rotation.z = 0;
        }
        callbacksRef.current.onVehicleTransitEvent?.({
          vehicle: 'cyber_car',
          action: 'exit',
          characterIds: [compId],
          x: exitComp.x,
          z: exitComp.z,
          locationLabel: 'Cyber-Valkyrie GT Parking Spot',
        });
      }
    };

    toggleCyberCarMoveRef.current = (forceMove?: boolean) => {
      if (!isRidingCyberCarRef.current) {
        boardCyberCarActionRef.current?.();
      }
      const nextMoving = forceMove !== undefined ? forceMove : !isCyberCarMovingRef.current;
      setIsCyberCarMoving(nextMoving);
      isCyberCarMovingRef.current = nextMoving;
      if (nextMoving) {
        setCyberCarDoorsOpen(false);
        cyberCarDoorsOpenRef.current = false;
        setCyberCarDestLabel(
          isCarAutopilotActiveRef.current
            ? 'Autopilot Active — Driving to Selected Destination'
            : 'Driving Enabled — Use Joystick / WASD'
        );
      } else {
        if (isCarAutopilotActiveRef.current) {
          callbacksRef.current.onStopCarAutopilot?.('user_stopped');
        }
        carCurrentSpeed = 0;
        setCyberCarDestLabel('Car Stopped & Parked (Gear: P) — Press Drive to Move');
        setCyberCarTelemetry({ speedKmh: 0, gear: 'P', trafficLightWait: false });
      }
    };

    summonCyberCarRef.current = () => {
      const nearPos = clampToWalkableWorld(playerState.x + 2.4, playerState.z + 1.2);
      const surfElev = getBridgeSurfaceElevation(nearPos.x, nearPos.z);
      dreamCruiserGroup.position.set(nearPos.x, surfElev + 0.05, nearPos.z);
      dreamCruiserGroup.rotation.y = playerState.rotationY;
      carCurrentSpeed = 0;
      carPrevSpeed = 0;
      carGullwingOpenAmount = 1.0;
      setIsCyberCarMoving(false);
      isCyberCarMovingRef.current = false;
    };

    worldGroup.add(dreamCruiserGroup);

    // =========================================================================================
    // 5A-NINJA. NORTHERN SHINOBI HIGHWAY & HIDDEN LEAF NINJA VILLAGE (z = -38.5 to -448)
    // =========================================================================================
    const ninjaVillageBuild = buildNinjaVillageAndHighway();
    worldGroup.add(ninjaVillageBuild.group);
    ninjaVillageBuild.buildingPickMeshes.forEach((entry) => {
      pickableObjects.push(...entry.meshes);
    });
    ninjaVillageBuild.group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && !child.userData?.type) {
        child.userData = { type: 'ground' };
        pickableObjects.push(child);
      }
    });

    // =========================================================================================
    // 5B. 5-PASSENGER AUTONOMOUS INTER-CITY LUXURY BUS ("HORIZON GRAND 5-SEATER COACH" 🚌)
    //     + 6 PHYSICAL 3D BUS STOP SHELTERS & TOGGLEABLE 3D BUS STOP MARKERS ACROSS THE MAP
    // =========================================================================================
    const BUS_STOPS = BUS_STOP_STATIONS;

    // Build 3D Glass-Canopy Bus Stop Shelters, Waiting Benches & Toggleable 3D Bus Stop Markers
    const shelterGlassMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.52,
      roughness: 0.12,
      metalness: 0.4,
    });
    const shelterFrameMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.3,
      metalness: 0.8,
    });
    const busTotemGlowMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });

    // Dedicated Toggleable 3D Bus Stop Markers & Route Visualizer Group
    const busStopVisualizerGroup = new THREE.Group();
    busStopVisualizerGroup.visible = showBusStopMarkersRef.current;
    worldGroup.add(busStopVisualizerGroup);

    const busStopMarkerVisuals: {
      stop: BusStopStationDef;
      bayRing: THREE.Mesh;
      bayRingMat: THREE.MeshBasicMaterial;
      diamondBeacon: THREE.Mesh;
      beaconPillar: THREE.Mesh;
      beaconMat: THREE.MeshStandardMaterial;
    }[] = [];

    BUS_STOPS.forEach((stop) => {
      const stopElev = getBridgeSurfaceElevation(stop.x, stop.z);
      const stopGroup = new THREE.Group();
      stopGroup.position.set(stop.shelterX, stopElev, stop.shelterZ);
      stopGroup.rotation.y = stop.shelterRotY;
      addContactShadow(stopGroup, 3.6, 1.8, 0.48);

      // Shelter platform
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.08, 1.5),
        plazaMat
      );
      pad.position.y = 0.04;
      pad.receiveShadow = true;
      pad.userData = { type: 'bus_stop_marker', stopId: stop.id };
      stopGroup.add(pad);
      pickableObjects.push(pad);

      // Shelter waiting bench inside the canopy
      const benchSeat = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.08, 0.44),
        new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.55 })
      );
      benchSeat.position.set(0, 0.48, -0.22);
      benchSeat.castShadow = true;
      stopGroup.add(benchSeat);

      // 2 Rear Pillars + Glass Back Wall + Cantilevered Glass Roof
      for (const px of [-1.35, 1.35]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 2.35, 10),
          shelterFrameMat
        );
        post.position.set(px, 1.18, -0.55);
        post.castShadow = true;
        stopGroup.add(post);
      }
      const backGlass = new THREE.Mesh(
        new THREE.BoxGeometry(2.65, 1.85, 0.04),
        shelterGlassMat
      );
      backGlass.position.set(0, 1.15, -0.55);
      stopGroup.add(backGlass);

      const roofCanopy = new THREE.Mesh(
        new THREE.BoxGeometry(3.1, 0.08, 1.45),
        shelterGlassMat
      );
      roofCanopy.position.set(0, 2.36, -0.05);
      roofCanopy.rotation.x = -0.06;
      roofCanopy.castShadow = true;
      roofCanopy.userData = { type: 'bus_stop_marker', stopId: stop.id };
      stopGroup.add(roofCanopy);
      pickableObjects.push(roofCanopy);

      // Totem Sign Pole & Illuminated Bus Stop Sign
      const totemPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.055, 2.5, 10),
        shelterFrameMat
      );
      totemPole.position.set(1.75, 1.25, 0.25);
      stopGroup.add(totemPole);

      const totemBeacon = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.58, 0.16),
        busTotemGlowMat
      );
      totemBeacon.position.set(1.75, 2.35, 0.25);
      totemBeacon.userData = { type: 'bus_stop_marker', stopId: stop.id };
      stopGroup.add(totemBeacon);
      pickableObjects.push(totemBeacon);

      worldGroup.add(stopGroup);

      // --- TOGGLEABLE 3D BUS STOP MARKERS (Roadside Stopping Bay + Floating Holographic Pin + Beacon Beam) ---
      const markerGrp = new THREE.Group();
      markerGrp.position.set(stop.x, stopElev, stop.z);

      const bayRingMat = new THREE.MeshBasicMaterial({
        color: stop.accentColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      });
      const bayRing = new THREE.Mesh(
        new THREE.RingGeometry(1.65, 2.15, 36),
        bayRingMat
      );
      bayRing.rotation.x = -Math.PI / 2;
      bayRing.position.y = 0.08;
      bayRing.userData = { type: 'bus_stop_marker', stopId: stop.id };
      markerGrp.add(bayRing);
      pickableObjects.push(bayRing);

      // Curbside dashed boarding zone frame
      const bayBox = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.04, 6.8),
        new THREE.MeshBasicMaterial({
          color: stop.accentColor,
          transparent: true,
          opacity: 0.2,
        })
      );
      bayBox.position.y = 0.06;
      bayBox.userData = { type: 'bus_stop_marker', stopId: stop.id };
      markerGrp.add(bayBox);
      pickableObjects.push(bayBox);

      // Vertical Holographic Light Pillar above Shelter & Stopping Bay
      const beaconMat = new THREE.MeshStandardMaterial({
        color: stop.accentColor,
        emissive: stop.accentColor,
        emissiveIntensity: 1.45,
        transparent: true,
        opacity: 0.78,
        roughness: 0.15,
      });
      const beaconPillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.45, 3.8, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: stop.accentColor,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beaconPillar.position.y = 1.95;
      markerGrp.add(beaconPillar);

      const diamondBeacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.62, 0),
        beaconMat
      );
      diamondBeacon.position.y = 4.15;
      diamondBeacon.userData = { type: 'bus_stop_marker', stopId: stop.id };
      markerGrp.add(diamondBeacon);
      pickableObjects.push(diamondBeacon);

      busStopVisualizerGroup.add(markerGrp);
      busStopMarkerVisuals.push({
        stop,
        bayRing,
        bayRingMat,
        diamondBeacon,
        beaconPillar,
        beaconMat,
      });
    });

    // Build the 3D 5-Passenger Luxury Panoramic Coach Bus ("Horizon Grand 5-Seater Coach")
    // Local +Z is Forward Front Windshield, -Z is Rear Tail, ±X is Left/Right Sides
    const busGroup = new THREE.Group();
    busGroup.position.set(-10.5, 0.04, -4.0);
    busGroup.rotation.y = 0;
    addContactShadow(busGroup, 3.2, 8.4, 0.72);
    worldGroup.add(busGroup);

    // Suspended Chassis Group (Pitches on Braking/Acceleration, Rolls in Corners & Kneels at Stops/Depot!)
    const busChassisGroup = new THREE.Group();
    busGroup.add(busChassisGroup);

    const busPearlWhiteMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.16,
      metalness: 0.38,
    });
    const busRoyalBlueMat = new THREE.MeshStandardMaterial({
      color: '#0284c7',
      roughness: 0.2,
      metalness: 0.72,
    });
    const busDarkTrimMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.28,
      metalness: 0.78,
    });
    const busChromeMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.14,
      metalness: 0.92,
    });
    const busWindowGlassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.26,
      roughness: 0.05,
      metalness: 0.35,
      depthWrite: false,
    });
    const busSeatPlushMat = new THREE.MeshStandardMaterial({
      color: '#d97706',
      roughness: 0.42,
      metalness: 0.1,
    });
    const busSeatBolsterMat = new THREE.MeshStandardMaterial({
      color: '#92400e',
      roughness: 0.38,
      metalness: 0.12,
    });
    const busSeatHeadrestMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      roughness: 0.35,
    });
    const busBrakeLightMat = new THREE.MeshStandardMaterial({
      color: '#fecdd3',
      emissive: '#f43f5e',
      emissiveIntensity: 1.4,
    });
    const busBlinkerMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 1.2,
    });
    const busSafetyYellowMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#eab308',
      emissiveIntensity: 0.45,
      roughness: 0.32,
      metalness: 0.25,
    });

    // 1) Lower Coach Floor Deck, Underbody Air Diffuser & Aerodynamic Wheel Arch Skirts (z: -3.7 to +3.7, width: 2.44m)
    const busFloorDeck = new THREE.Mesh(
      new THREE.BoxGeometry(2.42, 0.32, 7.4),
      busDarkTrimMat
    );
    busFloorDeck.position.set(0, 0.42, 0);
    busFloorDeck.castShadow = true;
    busFloorDeck.receiveShadow = true;
    busFloorDeck.userData = { type: 'bus_interaction' };
    busChassisGroup.add(busFloorDeck);
    pickableObjects.push(busFloorDeck);

    // Interior Warm Wood-Teak Aisle Runner Floor + Non-Slip Tactile Strips + LED Aisle Guide Lighting
    const busAisleFloor = new THREE.Mesh(
      new THREE.BoxGeometry(2.26, 0.05, 7.1),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.48, metalness: 0.08 })
    );
    busAisleFloor.position.set(0, 0.59, 0);
    busChassisGroup.add(busAisleFloor);

    // Illuminated Cyan Aisle LED Floor Guide Strips along both sides of center walkway
    for (const aisleX of [-0.26, 0.26]) {
      const aisleLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.012, 5.8),
        cyberCyanMat
      );
      aisleLed.position.set(aisleX, 0.62, -0.2);
      busChassisGroup.add(aisleLed);
    }

    // Extendable Yellow Wheelchair / Curbside Boarding Ramp (Slides out from right doorway when bus stops/parks!)
    const busBoardingRamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.045, 0.96),
      busSafetyYellowMat
    );
    busBoardingRamp.position.set(0.92, 0.43, 1.78);
    busChassisGroup.add(busBoardingRamp);

    // 2) Lower Side Bodywork Panels (Left solid panel + Right panel with doorway opening at z = +1.35..+2.25)
    const leftSideWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.72, 7.36),
      busPearlWhiteMat
    );
    leftSideWall.position.set(-1.16, 0.92, 0);
    leftSideWall.castShadow = true;
    leftSideWall.userData = { type: 'bus_interaction' };
    busChassisGroup.add(leftSideWall);
    pickableObjects.push(leftSideWall);

    const rightRearWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.72, 4.95),
      busPearlWhiteMat
    );
    rightRearWall.position.set(1.16, 0.92, -1.2);
    rightRearWall.castShadow = true;
    rightRearWall.userData = { type: 'bus_interaction' };
    busChassisGroup.add(rightRearWall);
    pickableObjects.push(rightRearWall);

    const rightFrontNoseWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.72, 1.25),
      busPearlWhiteMat
    );
    rightFrontNoseWall.position.set(1.16, 0.92, 3.05);
    rightFrontNoseWall.castShadow = true;
    busChassisGroup.add(rightFrontNoseWall);

    // Sapphire-Blue & Gold Livery Stripes + Brushed Chrome Rub-Rails along both sides
    for (const sideX of [-1.225, 1.225]) {
      const blueStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.26, sideX < 0 ? 7.32 : 4.9),
        busRoyalBlueMat
      );
      blueStripe.position.set(sideX, 0.88, sideX < 0 ? 0 : -1.2);
      busChassisGroup.add(blueStripe);

      const chromeRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.045, sideX < 0 ? 7.34 : 4.92),
        busChromeMat
      );
      chromeRail.position.set(sideX, 0.68, sideX < 0 ? 0 : -1.2);
      busChassisGroup.add(chromeRail);

      const neonBeltline = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.05, sideX < 0 ? 7.34 : 4.92),
        cyberCyanMat
      );
      neonBeltline.position.set(sideX, 1.26, sideX < 0 ? 0 : -1.2);
      busChassisGroup.add(neonBeltline);
    }

    // Front Nose Lower Dashboard Bumper, Chrome Grille & Rear Engine Louver Tail Panel
    const busFrontLower = new THREE.Mesh(
      new THREE.BoxGeometry(2.42, 0.76, 0.28),
      busRoyalBlueMat
    );
    busFrontLower.position.set(0, 0.9, 3.62);
    busFrontLower.castShadow = true;
    busFrontLower.userData = { type: 'bus_interaction' };
    busChassisGroup.add(busFrontLower);
    pickableObjects.push(busFrontLower);

    // Front Horizontal Chrome Intake Grille Bars
    for (let g = 0; g < 3; g++) {
      const grilleBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 0.032, 0.04),
        busChromeMat
      );
      grilleBar.position.set(0, 0.56 + g * 0.08, 3.76);
      busChassisGroup.add(grilleBar);
    }

    const busRearWall = new THREE.Mesh(
      new THREE.BoxGeometry(2.42, 2.15, 0.24),
      busPearlWhiteMat
    );
    busRearWall.position.set(0, 1.58, -3.62);
    busRearWall.castShadow = true;
    busRearWall.userData = { type: 'bus_interaction' };
    busChassisGroup.add(busRearWall);
    pickableObjects.push(busRearWall);

    // Rear Tinted Observation Window & Engine Cooling Vents
    const busRearWindow = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.88, 0.06),
      busWindowGlassMat
    );
    busRearWindow.position.set(0, 1.98, -3.72);
    busChassisGroup.add(busRearWindow);

    // 3) 5 Physical 3D Luxury Quilted Passenger Seats + Fold-Out Tray Tables, Armrests & Safety Grab Poles Inside Cabin!
    //    Arranged with wide panoramic legroom so up to 5 NPCs sit comfortably inside!
    const BUS_SEAT_OFFSETS: { x: number; y: number; z: number; label: string }[] = [
      { x: -0.66, y: 0.35, z: 1.45, label: 'Seat 1 (Front-Left Window)' },
      { x: 0.66, y: 0.35, z: 0.25, label: 'Seat 2 (Mid-Right Panoramic)' },
      { x: -0.66, y: 0.35, z: -0.35, label: 'Seat 3 (Mid-Left Panoramic)' },
      { x: -0.66, y: 0.35, z: -1.85, label: 'Seat 4 (Rear-Left Lounge)' },
      { x: 0.66, y: 0.35, z: -1.85, label: 'Seat 5 (Rear-Right Lounge)' },
    ];

    BUS_SEAT_OFFSETS.forEach((s) => {
      const seatGrp = new THREE.Group();
      seatGrp.position.set(s.x, 0.6, s.z);

      // Anodized Aluminum Seat Pedestal + Under-Seat Footrest Bar
      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.22, 0.42),
        busDarkTrimMat
      );
      pedestal.position.y = 0.11;
      seatGrp.add(pedestal);

      // Ergonomic Contoured Cushion + Side Thigh Bolsters
      const cushion = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.12, 0.56),
        busSeatPlushMat
      );
      cushion.position.y = 0.26;
      cushion.castShadow = true;
      seatGrp.add(cushion);

      for (const bx of [-0.27, 0.27]) {
        const bolster = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.15, 0.54),
          busSeatBolsterMat
        );
        bolster.position.set(bx, 0.3, 0);
        seatGrp.add(bolster);

        // Padded Folding Armrests
        const armrest = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.05, 0.42),
          busDarkTrimMat
        );
        armrest.position.set(bx, 0.52, 0.02);
        seatGrp.add(armrest);
      }

      // Reclined Quilted Backrest + Cream Leather Headrest + Rear Fold-Down Tray Table
      const backrest = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.64, 0.12),
        busSeatPlushMat
      );
      backrest.position.set(0, 0.6, -0.22);
      backrest.rotation.x = -0.12;
      backrest.castShadow = true;
      seatGrp.add(backrest);

      const headrest = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.2, 0.14),
        busSeatHeadrestMat
      );
      headrest.position.set(0, 0.95, -0.26);
      seatGrp.add(headrest);

      const trayTable = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.24, 0.03),
        busChromeMat
      );
      trayTable.position.set(0, 0.58, -0.29);
      trayTable.rotation.x = -0.12;
      seatGrp.add(trayTable);

      busChassisGroup.add(seatGrp);
    });

    // Interior Brushed-Steel Vertical Handrail Grab Poles, Overhead Grab Rails & Red "STOP" Request Buttons
    const poleCoords: [number, number][] = [
      [-0.32, 1.85],
      [0.32, 1.05],
      [-0.32, -0.85],
      [0.32, -1.45],
    ];
    poleCoords.forEach(([px, pz]) => {
      const grabPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 2.02, 10),
        busChromeMat
      );
      grabPole.position.set(px, 1.62, pz);
      busChassisGroup.add(grabPole);

      // Red "STOP" Request Bell Button mounted on each handrail pole
      const stopBtn = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.09, 0.06),
        busBrakeLightMat
      );
      stopBtn.position.set(px, 1.48, pz);
      busChassisGroup.add(stopBtn);
    });

    // Overhead Translucent Blue Luggage Racks & Warm Cabin LED Ceiling Strips
    for (const rackX of [-0.78, 0.78]) {
      const luggageRack = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.04, 5.6),
        shelterGlassMat
      );
      luggageRack.position.set(rackX, 2.42, -0.35);
      busChassisGroup.add(luggageRack);

      const ceilingLightBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.03, 5.8),
        new THREE.MeshStandardMaterial({
          color: '#fffbeb',
          emissive: '#fef08a',
          emissiveIntensity: 1.1,
        })
      );
      ceilingLightBar.position.set(rackX * 0.55, 2.58, -0.2);
      busChassisGroup.add(ceilingLightBar);
    }

    // Driver Cockpit Wrap-Around Console, Captain Seat, Contactless NFC Farebox & Animated Steering Wheel
    const busDashConsole = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.48, 0.58),
      busDarkTrimMat
    );
    busDashConsole.position.set(-0.52, 0.85, 3.15);
    busChassisGroup.add(busDashConsole);

    // Illuminated Driver Telemetry & Route GPS Screen on Dashboard
    const busDriverScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.22, 0.04),
      cyberCyanMat
    );
    busDriverScreen.position.set(-0.42, 1.15, 3.05);
    busDriverScreen.rotation.x = -0.32;
    busChassisGroup.add(busDriverScreen);

    // Contactless NFC Transit Fare Reader Pedestal beside the Front Boarding Door
    const fareboxPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 0.92, 12),
      busDarkTrimMat
    );
    fareboxPillar.position.set(0.55, 1.04, 2.42);
    busChassisGroup.add(fareboxPillar);

    const fareboxTapPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16),
      new THREE.MeshStandardMaterial({
        color: '#34d399',
        emissive: '#10b981',
        emissiveIntensity: 1.5,
      })
    );
    fareboxTapPad.position.set(0.55, 1.52, 2.42);
    fareboxTapPad.rotation.x = -0.45;
    busChassisGroup.add(fareboxTapPad);

    const busSteeringWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.032, 10, 24),
      cyberCyanMat
    );
    busSteeringWheel.position.set(-0.65, 1.2, 2.88);
    busSteeringWheel.rotation.x = -0.65;
    busChassisGroup.add(busSteeringWheel);

    // 4) Panoramic Window Pillars, Sculpted Coach Roof & Route Sign
    const pillarZCoords = [-3.5, -1.75, 0.0, 1.2, 2.35, 3.5];
    pillarZCoords.forEach((pz) => {
      for (const sideX of [-1.16, 1.16]) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 1.38, 0.12),
          busDarkTrimMat
        );
        pillar.position.set(sideX, 1.96, pz);
        busChassisGroup.add(pillar);
      }
    });

    // Crystal-Clear Tinted Panoramic Side Windows & Curved Front Windshield
    const leftPanoramaGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 1.32, 7.1),
      busWindowGlassMat
    );
    leftPanoramaGlass.position.set(-1.16, 1.95, 0);
    busChassisGroup.add(leftPanoramaGlass);

    const rightPanoramaGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 1.32, 4.75),
      busWindowGlassMat
    );
    rightPanoramaGlass.position.set(1.16, 1.95, -1.2);
    busChassisGroup.add(rightPanoramaGlass);

    const frontWindshieldGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.28, 1.36, 0.06),
      busWindowGlassMat
    );
    frontWindshieldGlass.position.set(0, 1.94, 3.64);
    frontWindshieldGlass.rotation.x = 0.08;
    busChassisGroup.add(frontWindshieldGlass);

    // Dual Animated Windshield Wipers on Front Glass (Sweep during rainy weather!)
    const busWiperPivots: THREE.Group[] = [];
    for (const wx of [-0.52, 0.52]) {
      const wiperPivot = new THREE.Group();
      wiperPivot.position.set(wx, 1.32, 3.69);
      const wiperBlade = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.68, 0.03),
        busDarkTrimMat
      );
      wiperBlade.position.y = 0.32;
      wiperPivot.add(wiperBlade);
      busChassisGroup.add(wiperPivot);
      busWiperPivots.push(wiperPivot);
    }

    // Animated Sliding Bi-Fold Passenger Entry Doors on Right Side (x = +1.18, z = 1.25..2.32)
    const busDoorFrontLeaf = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.92, 0.52),
      busWindowGlassMat
    );
    busDoorFrontLeaf.position.set(1.18, 1.56, 2.04);
    busChassisGroup.add(busDoorFrontLeaf);

    const busDoorRearLeaf = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.92, 0.52),
      busWindowGlassMat
    );
    busDoorRearLeaf.position.set(1.18, 1.56, 1.52);
    busChassisGroup.add(busDoorRearLeaf);

    const busBoardingStepGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.06, 1.08),
      busBlinkerMat
    );
    busBoardingStepGlow.position.set(1.12, 0.45, 1.78);
    busChassisGroup.add(busBoardingStepGlow);

    // Aerodynamic Coach Roof Cap, Solar/HVAC Pods & Illuminated LED Route Destination Matrix
    const busRoof = new THREE.Mesh(
      new THREE.BoxGeometry(2.44, 0.22, 7.48),
      busPearlWhiteMat
    );
    busRoof.position.set(0, 2.72, 0);
    busRoof.castShadow = true;
    busRoof.userData = { type: 'bus_interaction' };
    busChassisGroup.add(busRoof);
    pickableObjects.push(busRoof);

    const busRoofPod = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.18, 3.6),
      busRoyalBlueMat
    );
    busRoofPod.position.set(0, 2.9, -0.3);
    busChassisGroup.add(busRoofPod);

    const busRouteDestinationSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.26, 0.08),
      busTotemGlowMat
    );
    busRouteDestinationSign.position.set(0, 2.68, 3.72);
    busChassisGroup.add(busRouteDestinationSign);

    // Side-View Coach Mirrors (Left & Right)
    for (const sideX of [-1.32, 1.32]) {
      const mirrorArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.06, 0.08),
        busDarkTrimMat
      );
      mirrorArm.position.set(sideX, 2.15, 3.55);
      busChassisGroup.add(mirrorArm);

      const mirrorHead = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.34, 0.16),
        busRoyalBlueMat
      );
      mirrorHead.position.set(sideX * 1.06, 2.02, 3.62);
      busChassisGroup.add(mirrorHead);
    }

    // Front Xenon Headlights, Fog Lamps, Rear Brake Light Bar & 4 Corner Amber Turn/Stop Blinkers
    const busHeadlightBar = new THREE.Mesh(
      new THREE.BoxGeometry(2.18, 0.14, 0.08),
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#38bdf8',
        emissiveIntensity: 2.2,
      })
    );
    busHeadlightBar.position.set(0, 0.72, 3.75);
    busChassisGroup.add(busHeadlightBar);

    const busRearBrakeBar = new THREE.Mesh(
      new THREE.BoxGeometry(2.22, 0.18, 0.08),
      busBrakeLightMat
    );
    busRearBrakeBar.position.set(0, 0.88, -3.73);
    busChassisGroup.add(busRearBrakeBar);

    for (const [bx, bz] of [
      [-1.12, 3.74],
      [1.12, 3.74],
      [-1.12, -3.73],
      [1.12, -3.73],
    ]) {
      const blinker = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.12, 0.08),
        busBlinkerMat
      );
      blinker.position.set(bx, 1.12, bz);
      busChassisGroup.add(blinker);
    }

    // 5) 6 Realistic Heavy-Duty Radial Coach Tires (🛞) with Steering Knuckles, 3D Sculpted Tread Blocks, Brake Rotors & Chrome Hubs!
    const busSteerGroups: THREE.Group[] = [];
    const busWheelGroups: THREE.Group[] = [];
    const busTireGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.36, 28);
    busTireGeo.rotateZ(Math.PI / 2);
    const busDiscGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.37, 20);
    busDiscGeo.rotateZ(Math.PI / 2);
    const busHubCapGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.39, 14);
    busHubCapGeo.rotateZ(Math.PI / 2);
    const busSpokeGeo = new THREE.BoxGeometry(0.38, 0.56, 0.07);
    const busTreadLugGeo = new THREE.BoxGeometry(0.37, 0.045, 0.11);

    const busWheelCoords: [number, number][] = [
      [-1.22, 2.35],  // 0: Front-Left (Steerable)
      [1.22, 2.35],   // 1: Front-Right (Steerable)
      [-1.24, -1.45], // 2: Mid-Rear-Left (Dual Drive Axle)
      [1.24, -1.45],  // 3: Mid-Rear-Right (Dual Drive Axle)
      [-1.24, -2.55], // 4: Back-Rear-Left (Tag Axle)
      [1.24, -2.55],  // 5: Back-Rear-Right (Tag Axle)
    ];
    busWheelCoords.forEach(([wx, wz]) => {
      // Steering Knuckle Group (Rotates around Y for front steering; holds non-spinning heavy brake caliper!)
      const steerGrp = new THREE.Group();
      steerGrp.position.set(wx, 0.46, wz);

      // Fixed Heavy-Duty Amber/Gold Air-Disc Brake Caliper
      const busCaliper = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.24, 0.16),
        new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.3, metalness: 0.7 })
      );
      busCaliper.position.set(wx < 0 ? -0.09 : 0.09, 0.07, -0.2);
      steerGrp.add(busCaliper);

      // Spinning Wheel Hub Group (Rotates cleanly around X without gimbal wobble!)
      const wGrp = new THREE.Group();
      steerGrp.add(wGrp);

      const tire = new THREE.Mesh(busTireGeo, tireMat);
      tire.castShadow = true;
      tire.userData = { type: 'bus_interaction' };
      wGrp.add(tire);
      pickableObjects.push(tire);

      // 12 Sculpted 3D Heavy-Duty Rubber Tread Blocks around tire circumference
      for (let t = 0; t < 12; t++) {
        const ang = (t / 12) * Math.PI * 2;
        const lug = new THREE.Mesh(busTreadLugGeo, busDarkTrimMat);
        lug.position.set(0, Math.cos(ang) * 0.455, Math.sin(ang) * 0.455);
        lug.rotation.x = -ang;
        wGrp.add(lug);
      }

      const rim = new THREE.Mesh(busDiscGeo, busChromeMat);
      wGrp.add(rim);

      const hubCap = new THREE.Mesh(busHubCapGeo, busRoyalBlueMat);
      wGrp.add(hubCap);

      for (let s = 0; s < 5; s++) {
        const spoke = new THREE.Mesh(busSpokeGeo, busChromeMat);
        spoke.rotation.x = (s / 5) * Math.PI;
        wGrp.add(spoke);
      }

      busGroup.add(steerGrp);
      busSteerGroups.push(steerGrp);
      busWheelGroups.push(wGrp);
    });

    // Extended Closed-Loop Inter-City Bus Route Waypoints
    // Serves Visions City <-> Golden Horizon Bridge <-> J-Tech City <-> Sunlit Bay Island Station <-> Express Skybridge <-> Konoha <-> Shinobi Expressway <-> Visions City!
    const busRouteWaypoints: [number, number][] = [
      [-10.5, -10.5], // 0:  STOP 01 — North Academy & Solaris Bus Stop (Visions City)
      [-10.5, 10.5],  // 1:  STOP 02 — Sunbeam Café & River Bus Stop (Visions City)
      [10.5, 10.5],   // 2:  STOP 03 — Central Starlight Park & Harbor Stop (Visions City)
      [10.5, 1.65],   // 3:  Eastbound Bridge Highway Approach
      [58.0, 1.65],   // 4:  West Bridge Portal Eastbound
      [99.0, 1.65],   // 5:  STOP 04 — Golden Horizon Bridge Vista Stop
      [140.0, 1.65],  // 6:  East Bridge Portal Eastbound
      [182.0, 1.65],  // 7:  STOP 05 — Cyber-Horizon Grand Plaza Station (J-Tech City)
      [188.0, 5.2],   // 8:  Cyber-Core Plaza Ring South-West
      [198.0, 8.2],   // 9:  STOP 06 — Astral Lagoon & Bio-Dome Station (J-Tech City)
      [209.5, 0.0],   // 10: Cyber-Core Plaza Ring East
      [198.0, -48.0], // 11: J-Tech North Interchange -> Island Causeway
      [198.0, -78.0], // 12: Island Access Causeway Mid-Span
      [198.0, -104.0],// 13: Sunlit Bay Island Entry
      [204.0, -124.0],// 14: Island Bus Station Pull-In Alignment
      [216.0, -124.0],// 15: STOP 07 — Sunlit Bay Island Bus Station (Door faces North onto Platform!)
      [228.0, -118.0],// 16: Island Bus Station East Turnaround
      [224.0, -110.0],// 17: Island Bus Station Return Bend
      [204.0, -110.0],// 18: Island Bus Station Return Lane
      [198.0, -104.0],// 19: Southbound Causeway Departure
      [198.0, -48.0], // 20: J-Tech North Interchange Westbound
      [174.0, -48.0], // 21: J-Tech NW Skybridge Portal
      [171.5, -66.0], // 22: Skybridge South Span Entry
      [95.75, -380.0],// 23: J-Tech–Konoha Express Skybridge Mid-Span
      [20.0, -694.0], // 24: Skybridge North Approach
      [0.0, -728.0],  // 25: J-Tech Bridge & Shinobi Expressway Junction
      [0.0, -800.0],  // 26: STOP 08 — Konoha Main Gate Arrival Terminal
      [0.0, -844.0],  // 27: Central Pagoda Rotunda Archway
      [0.0, -872.0],  // 28: Grand Central & Academy Ave Junction
      [26.0, -872.0], // 29: STOP 09 — Konoha Hospital & Central Ave Stop
      [57.8, -872.0], // 30: Central Academy River Bridge Eastbound
      [74.0, -872.0], // 31: East-Bank Riverside Ave Northbound
      [74.0, -924.0], // 32: Ave 3 & East-Bank Riverside Junction
      [55.4, -924.0], // 33: North Clan River Bridge Westbound
      [0.0, -924.0],  // 34: STOP 10 — Hokage Plaza & Kage HQ Terminal
      [-42.0, -924.0],// 35: North Ave & West Connector St
      [-42.0, -872.0],// 36: Mid Academy Ave & West Connector St
      [-42.0, -816.0],// 37: South Market Ave & West Connector St
      [-2.4, -816.0], // 38: Southbound Merge onto Grand Central Ave
      [-2.4, -788.0], // 39: Konoha Main Gate Southbound
      [-2.4, -720.0], // 40: Shinobi North Expressway Southbound
      [-2.4, -381.0], // 41: STOP 11 — Sakura Crossing Post Town Station (Countryside Hwy)
      [-2.4, -168.0], // 42: Shinobi Expressway Traveler Rest Plaza Southbound
      [-2.4, -10.5],  // 43: Re-enter Visions City North Boulevard
    ];
    let busWaypointIndex = 1;
    let busCurrentSpeed = 5.5;
    let busPrevSpeed = 5.5;
    let busPitch = 0;
    let busRoll = 0;
    let busKneelOffset = 0;
    let busStopTimer = 0;
    let busDoorOpenProgress = 0;
    let busStopHandledForCurrentHalt = false;
    let busLastStoppedWaypoint = -1;
    let busRideStopsCountByChar: Record<string, number> = {};

    // Build 3D Illuminated Bus Route Loop Path Line inside busStopVisualizerGroup
    const routePts = busRouteWaypoints.map(
      ([wx, wz]) => new THREE.Vector3(wx, getBridgeSurfaceElevation(wx, wz) + 0.16, wz)
    );
    routePts.push(routePts[0].clone());
    const busRouteLineGeo = new THREE.BufferGeometry().setFromPoints(routePts);
    const busRouteLineMat = new THREE.LineBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.65,
    });
    const busRouteLine = new THREE.Line(busRouteLineGeo, busRouteLineMat);
    busStopVisualizerGroup.add(busRouteLine);

    // Helper to get a character's live 3D distance to the bus (strict proximity check!)
    const getCharacterDistToBus = (charId: string, fallbackPos: { x: number; z: number }): number => {
      const liveRig = aiRigs[charId];
      const cx = liveRig ? liveRig.group.position.x : fallbackPos.x;
      const cz = liveRig ? liveRig.group.position.z : fallbackPos.z;
      return Math.hypot(cx - busGroup.position.x, cz - busGroup.position.z);
    };

    triggerBusStopNowRef.current = () => {
      busStopTimer = 8.0;
      busCurrentSpeed = 0;
      busStopHandledForCurrentHalt = false;
      setBusUiStatus((prev) => ({
        ...prev,
        phase: 'doors_open',
        stopName: 'Stopped on Demand (Doors & Ramp Open)',
        speedKmh: 0,
      }));
    };

    // Stop & Hold Bus in Place until user turns Engine ON!
    stopAndParkBusRef.current = () => {
      setIsBusParked(true);
      isBusParkedRef.current = true;
      setIsBusEngineOn(false);
      isBusEngineOnRef.current = false;
      busCurrentSpeed = 0;
      busPrevSpeed = 0;
      busStopTimer = 0;
      busStopHandledForCurrentHalt = false;
      setBusUiStatus((prev) => ({
        ...prev,
        phase: 'parked_depot',
        stopName: 'Bus Stopped & Parked (Engine OFF — Press Turn Bus ON to Move)',
        speedKmh: 0,
      }));
    };

    // Park the Bus inside the Dedicated 3D Bus Parking Bay (-15.4, -2.0) and Turn Engine OFF until user starts it!
    parkBusAtDepotRef.current = () => {
      busGroup.position.set(BUS_DEPOT_COORDS.x, 0.04, BUS_DEPOT_COORDS.z);
      busGroup.rotation.y = 0;
      busCurrentSpeed = 0;
      busPrevSpeed = 0;
      busStopTimer = 0;
      busStopHandledForCurrentHalt = false;
      setIsBusParked(true);
      isBusParkedRef.current = true;
      setIsBusEngineOn(false);
      isBusEngineOnRef.current = false;
      setBusUiStatus((prev) => ({
        ...prev,
        phase: 'parked_depot',
        activeStopId: null,
        stopName: 'Parked at Bus Depot Bay (Engine OFF — Turn ON to Depart)',
        speedKmh: 0,
      }));
    };

    // Turn Bus Engine ON and depart from Parking Bay / Stop!
    startBusEngineRef.current = () => {
      setIsBusParked(false);
      isBusParkedRef.current = false;
      setIsBusEngineOn(true);
      isBusEngineOnRef.current = true;
      busStopTimer = 0;
      // If departing from the West Grand Ave Bus Parking Bay (-15.4, -2.0), merge smoothly onto West Grand Ave (-10.5)
      if (
        Math.hypot(
          busGroup.position.x - BUS_DEPOT_COORDS.x,
          busGroup.position.z - BUS_DEPOT_COORDS.z
        ) < 5.5
      ) {
        busWaypointIndex = 1; // Head south toward Sunbeam Café & River Stop
      }
      const upcomingStop =
        BUS_STOPS.find((s) => s.waypointIdx >= busWaypointIndex) || BUS_STOPS[0];
      setBusUiStatus((prev) => ({
        ...prev,
        phase: 'driving',
        activeStopId: null,
        nextStopId: upcomingStop.id,
        stopName: `Engine ON · En Route → ${upcomingStop.shortName}`,
        speedKmh: 42,
      }));
    };

    // STRICT PROXIMITY BOARDING: NPCs can ONLY get in the bus if they are close to the bus (<= 6.8m)!
    boardAllFiveBusRef.current = () => {
      const currentStaying = [...busPassengersRef.current];
      const seatsLeft = 5 - currentStaying.length;
      if (seatsLeft <= 0) return;

      const nearbyCandidates = charactersRef.current
        .filter((c) => {
          if (currentStaying.includes(c.id)) return false;
          if (isRidingCyberCarRef.current && c.id === cyberCarCompanionIdRef.current) return false;
          const distToBus = getCharacterDistToBus(c.id, c.currentPosition);
          return distToBus <= 6.8; // STRICT PROXIMITY CHECK: Must be within 6.8m of the bus!
        })
        .sort(
          (a, b) =>
            getCharacterDistToBus(a.id, a.currentPosition) -
            getCharacterDistToBus(b.id, b.currentPosition)
        )
        .slice(0, seatsLeft)
        .map((c) => c.id);

      if (nearbyCandidates.length === 0) {
        // Open doors & halt briefly so nearby pedestrians can walk closer to board
        busStopTimer = Math.max(busStopTimer, 6.0);
        setBusUiStatus((prev) => ({
          ...prev,
          stopName: 'Doors Open — Waiting for NPCs within 6.8m to Board!',
        }));
        return;
      }

      const nextList = [...currentStaying, ...nearbyCandidates].slice(0, 5);
      busPassengersRef.current = nextList;
      nearbyCandidates.forEach((id) => {
        busRideStopsCountByChar[id] = 0;
      });
      setBusUiStatus((prev) => ({
        ...prev,
        passengerIds: nextList,
        stopName: `Boarded ${nearbyCandidates.length} Nearby NPC(s) (<6.8m)!`,
      }));
      callbacksRef.current.onVehicleTransitEvent?.({
        vehicle: 'bus',
        action: 'board',
        characterIds: nearbyCandidates,
        x: busGroup.position.x,
        z: busGroup.position.z,
        locationLabel: 'Horizon Grand Coach Bus',
      });
    };

    dispatchBusToStopRef.current = (stopId: string, instantPause = true) => {
      const targetStop = BUS_STOPS.find((s) => s.id === stopId);
      if (!targetStop) return;
      setIsBusParked(false);
      isBusParkedRef.current = false;
      setIsBusEngineOn(true);
      isBusEngineOnRef.current = true;
      busWaypointIndex = targetStop.waypointIdx;
      busLastStoppedWaypoint = -1;
      if (instantPause) {
        const stopElev = getBridgeSurfaceElevation(targetStop.x, targetStop.z);
        busGroup.position.set(targetStop.x, stopElev + 0.04, targetStop.z);
        busCurrentSpeed = 0;
        busPrevSpeed = 0;
        busStopTimer = 6.5;
        busStopHandledForCurrentHalt = false;
        busLastStoppedWaypoint = targetStop.waypointIdx;
      }
    };

    boardBusActionRef.current = () => {
      if (isRidingCyberCarRef.current) {
        exitCyberCarActionRef.current?.();
      }
      callbacksRef.current.onPlayerStandUp?.();
      callbacksRef.current.onClearCameraOverride();

      setIsRidingBus(true);
      isRidingBusRef.current = true;
      setBusDriveMode('auto_route');
      busDriveModeRef.current = 'auto_route';
      AudioManager.enterVehicle('bus');
      callbacksRef.current.onCameraModeChange?.('vehicle');
      setCameraViewMode('vehicle');
      cameraViewModeRef.current = 'vehicle';
      applyCameraViewPreset('vehicle');

      callbacksRef.current.onVehicleTransitEvent?.({
        vehicle: 'bus',
        action: 'board',
        characterIds: ['player'],
        x: busGroup.position.x,
        z: busGroup.position.z,
        locationLabel: busUiStatus.stopName || 'Horizon Grand Bus',
      });
    };

    exitBusActionRef.current = () => {
      if (!isRidingBusRef.current) return;
      setIsRidingBus(false);
      isRidingBusRef.current = false;
      AudioManager.exitVehicle();
      callbacksRef.current.onCameraModeChange?.('chase');
      setCameraViewMode('chase');
      cameraViewModeRef.current = 'chase';
      applyCameraViewPreset('chase');

      const busYaw = busGroup.rotation.y;
      const rightNormalX = Math.cos(busYaw);
      const rightNormalZ = -Math.sin(busYaw);
      const exitPlayer = clampToWalkableWorld(
        busGroup.position.x + rightNormalX * 2.4,
        busGroup.position.z + rightNormalZ * 2.4
      );
      playerState.x = exitPlayer.x;
      playerState.z = exitPlayer.z;
      playerState.y = 0;
      playerState.vx = 0;
      playerState.vz = 0;
      playerState.hasTapTarget = false;

      callbacksRef.current.onVehicleTransitEvent?.({
        vehicle: 'bus',
        action: 'exit',
        characterIds: ['player'],
        x: exitPlayer.x,
        z: exitPlayer.z,
        locationLabel: 'Bus Drop-off Platform',
      });
    };

    if (busControlsRef) {
      busControlsRef.current = {
        startEngine: () => startBusEngineRef.current?.(),
        stopAndPark: () => stopAndParkBusRef.current?.(),
        parkAtDepot: () => parkBusAtDepotRef.current?.(),
        stopNow: () => triggerBusStopNowRef.current?.(),
        boardNearby: () => boardAllFiveBusRef.current?.(),
        dispatchToStop: (stopId: string) => dispatchBusToStopRef.current?.(stopId),
        setShowStopMarkers: (show: boolean) => {
          setShowBusStopMarkers(show);
          showBusStopMarkersRef.current = show;
        },
        setDriveMode: (mode: BusDriveMode) => {
          setBusDriveMode(mode);
          busDriveModeRef.current = mode;
        },
      };
    }

    // 9B. Ambient Weather & Time-of-Day Particle Systems (Falling Park Leaves/Petals, Morning Mist, Evening Fireflies & Rain)
    // Helper to generate soft circular/organic sprite textures for particles
    const createSoftParticleTexture = (kind: 'mist' | 'leaf' | 'glow'): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      if (kind === 'leaf') {
        ctx.translate(32, 32);
        ctx.rotate(Math.PI / 4);
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.92)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'mist') {
        const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
        grad.addColorStop(0.55, 'rgba(241, 245, 249, 0.22)');
        grad.addColorStop(1, 'rgba(241, 245, 249, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
      } else {
        const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.4, 'rgba(254, 240, 138, 0.75)');
        grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const leafSpriteTex = createSoftParticleTexture('leaf');
    const mistSpriteTex = createSoftParticleTexture('mist');
    const glowSpriteTex = createSoftParticleTexture('glow');

    // 1) Falling Leaves & Sakura Petals in the Park & Woodland Groves (Sunny / Daytime Weather)
    const leafCount = 150;
    const leafGeo = new THREE.BufferGeometry();
    const leafPositions = new Float32Array(leafCount * 3);
    const leafColors = new Float32Array(leafCount * 3);
    const leafSeeds = new Float32Array(leafCount * 4); // [phaseOffset, fallSpeed, driftAmp, anchorZone]
    const leafPalette = [
      new THREE.Color('#f472b6'), // Sakura Pink
      new THREE.Color('#fbcfe8'), // Soft Blossom White-Pink
      new THREE.Color('#fbbf24'), // Sunlit Golden Leaf
      new THREE.Color('#f97316'), // Warm Maple Amber
      new THREE.Color('#4ade80'), // Fresh Park Emerald Leaf
    ];

    const resetLeafParticle = (i: number, randomHeight = false) => {
      // 65% concentrated in Central Starlight Park & Sakura avenues, 35% across outer woodland groves
      const inCentralPark = i % 10 < 6;
      const radius = inCentralPark ? 3.5 + Math.random() * 14 : 22 + Math.random() * 34;
      const angle = Math.random() * Math.PI * 2;
      leafPositions[i * 3] = Math.cos(angle) * radius;
      leafPositions[i * 3 + 1] = randomHeight
        ? 0.4 + Math.random() * 6.5
        : 4.2 + Math.random() * 3.4;
      leafPositions[i * 3 + 2] = Math.sin(angle) * radius + (inCentralPark ? 1.0 : 0);
    };

    for (let i = 0; i < leafCount; i++) {
      resetLeafParticle(i, true);
      const col = leafPalette[i % leafPalette.length];
      leafColors[i * 3] = col.r;
      leafColors[i * 3 + 1] = col.g;
      leafColors[i * 3 + 2] = col.b;
      leafSeeds[i * 4] = Math.random() * Math.PI * 2;
      leafSeeds[i * 4 + 1] = 0.55 + Math.random() * 0.55; // fall speed
      leafSeeds[i * 4 + 2] = 0.65 + Math.random() * 0.85; // breeze sway amplitude
      leafSeeds[i * 4 + 3] = (Math.random() - 0.5) * 0.8;
    }
    leafGeo.setAttribute('position', new THREE.BufferAttribute(leafPositions, 3));
    leafGeo.setAttribute('color', new THREE.BufferAttribute(leafColors, 3));
    const leafMat = new THREE.PointsMaterial({
      map: leafSpriteTex,
      size: 0.42,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      alphaTest: 0.05,
    });
    const fallingLeaves = new THREE.Points(leafGeo, leafMat);
    worldGroup.add(fallingLeaves);

    // 2) Gentle Morning & Dawn Mist / Ground Fog Wisps
    const mistCount = 95;
    const mistGeo = new THREE.BufferGeometry();
    const mistPositions = new Float32Array(mistCount * 3);
    const mistBaseXZ = new Float32Array(mistCount * 3); // [baseX, baseY, baseZ]
    for (let i = 0; i < mistCount; i++) {
      // Cluster mist wisps in the park, around the fountain, and along woodland/coastal valleys
      const isParkMist = i < 40;
      const r = isParkMist ? Math.random() * 18 : 18 + Math.random() * 44;
      const ang = Math.random() * Math.PI * 2;
      const mx = Math.cos(ang) * r;
      const my = 0.45 + Math.random() * 2.1;
      const mz = Math.sin(ang) * r;
      mistPositions[i * 3] = mx;
      mistPositions[i * 3 + 1] = my;
      mistPositions[i * 3 + 2] = mz;
      mistBaseXZ[i * 3] = mx;
      mistBaseXZ[i * 3 + 1] = my;
      mistBaseXZ[i * 3 + 2] = mz;
    }
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
    const mistMat = new THREE.PointsMaterial({
      map: mistSpriteTex,
      color: '#f1f5f9',
      size: 5.8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const morningMist = new THREE.Points(mistGeo, mistMat);
    morningMist.visible = false;
    worldGroup.add(morningMist);

    // 3) Evening & Night Starlight Fireflies
    const particleCount = 90;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 82;
      particlePositions[i * 3 + 1] = 0.8 + Math.random() * 5.8;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 82;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      map: glowSpriteTex,
      color: '#fde047',
      size: 0.52,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const fireflies = new THREE.Points(particleGeo, particleMat);
    worldGroup.add(fireflies);

    // 4) World-Wide 3D Rain Streaks System (World-wrapped around camera focus with natural variation)
    const rainCount = 460;
    const RAIN_SPAN = 56;
    const RAIN_HALF = RAIN_SPAN * 0.5;
    const rainGeo = new THREE.BufferGeometry();
    const rainPositions = new Float32Array(rainCount * 6); // 2 vertices per rain streak
    const rainColors = new Float32Array(rainCount * 6);
    const rainSeeds = new Float32Array(rainCount * 3); // [speedMult, streakLen, windVariance]
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * RAIN_SPAN;
      const ry = Math.random() * 24;
      const rz = (Math.random() - 0.5) * RAIN_SPAN;
      const speedMult = 0.82 + Math.random() * 0.42;
      const streakLen = 0.65 + Math.random() * 0.72;
      const windVar = 0.8 + Math.random() * 0.4;
      rainSeeds[i * 3] = speedMult;
      rainSeeds[i * 3 + 1] = streakLen;
      rainSeeds[i * 3 + 2] = windVar;

      rainPositions[i * 6] = rx;
      rainPositions[i * 6 + 1] = ry;
      rainPositions[i * 6 + 2] = rz;
      rainPositions[i * 6 + 3] = rx - 0.14 * streakLen;
      rainPositions[i * 6 + 4] = ry - streakLen;
      rainPositions[i * 6 + 5] = rz;

      // Subtle depth/brightness variation per streak (top dimmer, tip crisp)
      const shade = 0.72 + (i % 5) * 0.06;
      rainColors[i * 6] = shade * 0.76;
      rainColors[i * 6 + 1] = shade * 0.9;
      rainColors[i * 6 + 2] = shade;
      rainColors[i * 6 + 3] = 0.88;
      rainColors[i * 6 + 4] = 0.96;
      rainColors[i * 6 + 5] = 1.0;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    rainGeo.setAttribute('color', new THREE.BufferAttribute(rainColors, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: '#e0f2fe',
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = false;
    rainLines.frustumCulled = false;
    worldGroup.add(rainLines);

    // 5) Raindrop Ground Splash Particles (Medium/High quality, world-wrapped around focus)
    const splashCount = 48;
    const SPLASH_SPAN = 30;
    const splashGeo = new THREE.BufferGeometry();
    const splashPositions = new Float32Array(splashCount * 3);
    const splashPhases = new Float32Array(splashCount);
    for (let i = 0; i < splashCount; i++) {
      splashPositions[i * 3] = (Math.random() - 0.5) * SPLASH_SPAN;
      splashPositions[i * 3 + 1] = 0.12;
      splashPositions[i * 3 + 2] = (Math.random() - 0.5) * SPLASH_SPAN;
      splashPhases[i] = Math.random();
    }
    splashGeo.setAttribute('position', new THREE.BufferAttribute(splashPositions, 3));
    const splashMat = new THREE.PointsMaterial({
      map: mistSpriteTex,
      color: '#bae6fd',
      size: 0.36,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const rainSplashes = new THREE.Points(splashGeo, splashMat);
    rainSplashes.visible = false;
    rainSplashes.frustumCulled = false;
    worldGroup.add(rainSplashes);

    // 6) Reflective Rainwater Puddles (1-Draw-Call InstancedMesh across Visions City, Bridge, J-Tech & Konoha)
    const puddleAlphaTex = createPuddleAlphaTexture();
    const puddleRippleNormalTex = createPuddleRippleNormalTexture();
    const puddleGeo = new THREE.PlaneGeometry(1, 1);
    puddleGeo.rotateX(-Math.PI / 2);
    const puddleMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      alphaMap: puddleAlphaTex,
      normalMap: puddleRippleNormalTex,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughness: 0.04,
      metalness: 0.32,
      envMapIntensity: 1.75,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    // Curated puddle coordinates [x, y, z, scaleX, scaleZ, rotY] on open roads, plazas & sidewalks
    const puddlePlacements: [number, number, number, number, number, number][] = [
      // Visions City roads, sidewalks & Central Starlight Park
      [-10.5, 0.104, -4.2, 2.8, 1.9, 0.3],
      [-10.5, 0.104, 15.8, 3.2, 2.1, -0.4],
      [10.5, 0.104, -18.5, 2.9, 2.0, 0.7],
      [10.5, 0.104, 16.4, 3.1, 2.2, 0.2],
      [-22.0, 0.104, 0.9, 2.6, 1.8, -0.5],
      [24.5, 0.104, -1.1, 3.0, 2.0, 0.45],
      [0.8, 0.104, -22.5, 2.7, 1.8, 1.1],
      [-1.1, 0.104, 24.0, 2.9, 2.1, -0.25],
      [-4.4, 0.106, 5.1, 2.3, 1.7, 0.6],
      [4.5, 0.106, -3.6, 2.2, 1.6, -0.8],
      [34.0, 0.104, 1.2, 2.8, 1.9, 0.15],
      [-31.5, 0.104, -10.5, 2.5, 1.7, 0.9],
      // Golden Horizon Suspension Bridge deck
      [72.0, 0.228, 1.35, 3.0, 1.8, 0.1],
      [98.5, 0.228, -1.3, 3.2, 1.9, -0.15],
      [124.0, 0.228, 1.45, 2.9, 1.8, 0.2],
      // J-Tech City avenues & Cyber-Core Plaza
      [164.0, 0.104, 1.15, 3.1, 2.0, 0.35],
      [182.0, 0.104, -1.35, 2.9, 1.9, -0.3],
      [216.0, 0.104, 1.25, 3.0, 2.1, 0.5],
      [198.0, 0.126, 7.2, 2.6, 1.9, -0.6],
      [198.0, 0.126, -7.2, 2.7, 1.8, 0.4],
      [174.0, 0.104, -22.0, 2.5, 1.8, 0.8],
      [222.0, 0.104, 22.0, 2.8, 1.9, -0.45],
      // Northern Highway & Konoha Village Streets
      [1.2, 0.104, -85.0, 2.9, 1.9, 0.2],
      [-1.2, 0.104, -155.0, 3.1, 2.0, -0.35],
      [1.3, 0.104, -230.0, 2.8, 1.9, 0.15],
      [1.5, 0.056, -318.0, 2.9, 2.0, 0.4],
      [-1.6, 0.056, -342.0, 3.0, 2.1, -0.5],
      [1.4, 0.056, -365.0, 2.7, 1.9, 0.25],
      [-4.2, 0.056, -378.0, 2.4, 1.7, 0.75],
      [4.4, 0.056, -378.0, 2.4, 1.7, -0.75],
    ];

    const puddleInstancedMesh = new THREE.InstancedMesh(
      puddleGeo,
      puddleMat,
      puddlePlacements.length
    );
    const puddleDummy = new THREE.Object3D();
    puddlePlacements.forEach(([px, py, pz, sx, sz, ry], idx) => {
      puddleDummy.position.set(px, py, pz);
      puddleDummy.rotation.set(0, ry, 0);
      puddleDummy.scale.set(sx, 1, sz);
      puddleDummy.updateMatrix();
      puddleInstancedMesh.setMatrixAt(idx, puddleDummy.matrix);
    });
    puddleInstancedMesh.instanceMatrix.needsUpdate = true;
    puddleInstancedMesh.visible = false;
    puddleInstancedMesh.frustumCulled = false;
    worldGroup.add(puddleInstancedMesh);

    // 10. Create Articulated Humanoid Characters (Player + AI Residents)
    const playerRig = createHumanoidRig({
      id: 'player',
      isPlayer: true,
      outfitColor: explorerRef.current.outfitColor || '#f59e0b',
      accentColor: explorerRef.current.secondaryColor || '#38bdf8',
      hairColor: explorerRef.current.hairColor || '#1e293b',
      skinColor: explorerRef.current.skinColor || '#e5b887',
      scale: 1.0,
      aoTexture: aoShadowTex,
    });
    scene.add(playerRig.group);
    pickableObjects.push(...playerRig.pickMeshes);

    let playerAnimationManager: GltfAnimationManager | null = null;
    let loadedPlayerInstance: InstantiatedAsset | null = null;
    gltfAssetLoader
      .loadAndInstantiate(
        '/assets/characters/civilians/Superhero_Male_FullBody.gltf',
        {},
        {
          targetHeightMeters: 1.75,
          groundAtZero: true,
          centerXZ: true,
          castShadow: true,
          receiveShadow: true,
          cloneMaterials: true,
        }
      )
      .then((instance) => {
        loadedPlayerInstance = instance;
        playerRig.group.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            (child as THREE.Mesh).visible = false;
          }
        });
        playerRig.group.add(instance.root);
        playerAnimationManager = new GltfAnimationManager(
          instance.modelRoot,
          instance.clips,
          'MaleResident'
        );
        if (playerAnimationManager.hasClip('idle')) {
          playerAnimationManager.play('idle', {
            loopMode: 'repeat',
            speed: 1.0,
            crossFadeSec: 0,
          });
        }
      })
      .catch((err) => {
        console.warn('Real player 3D model fallback to procedural rig:', err);
      });

    const playerState = {
      x: 0,
      y: 0,
      z: 6.2,
      vx: 0,
      vy: 0,
      vz: 0,
      isJumping: false,
      jumpsRemaining: 2,
      slideTimer: 0,
      slideCooldown: 0,
      slideDirX: 0,
      slideDirZ: 1,
      turnBankAngle: 0,
      squashY: 1,
      targetX: 0,
      targetZ: 6.2,
      hasTapTarget: false,
      lastReachedAutoKey: '',
      rotationY: Math.PI,
      fastTravel: {
        active: false,
        progress: 0,
        duration: 2.35,
        startX: 56,
        startZ: 0,
        endX: 184,
        endZ: 0,
        destinationLabel: '',
        lastRingIdx: -1,
      },
    };
    playerRig.group.position.set(playerState.x, 0, playerState.z);
    playerRig.animState.lastWorldX = playerState.x;
    playerRig.animState.lastWorldZ = playerState.z;

    // 10B. 3D Jump Shockwave Ring & Slide/Sprint Dust Trail Particles
    const jumpRingGeo = new THREE.RingGeometry(0.28, 0.52, 32);
    const jumpRingMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const jumpRingMesh = new THREE.Mesh(jumpRingGeo, jumpRingMat);
    jumpRingMesh.rotation.x = -Math.PI / 2;
    jumpRingMesh.position.y = 0.06;
    scene.add(jumpRingMesh);
    let jumpRingScale = 1;

    const spawnJumpShockwave = (wx: number, wy: number, wz: number, colorHex: string) => {
      jumpRingMesh.position.set(wx, Math.max(0.06, wy + 0.05), wz);
      jumpRingMat.color.set(colorHex);
      jumpRingMat.opacity = 0.92;
      jumpRingScale = 0.65;
      jumpRingMesh.scale.setScalar(jumpRingScale);
    };

    const dustPoolCount = 42;
    const dustGeo = new THREE.BufferGeometry();
    const dustPositions = new Float32Array(dustPoolCount * 3);
    const dustVelocities = new Float32Array(dustPoolCount * 3);
    const dustLife = new Float32Array(dustPoolCount);
    for (let i = 0; i < dustPoolCount; i++) {
      dustPositions[i * 3 + 1] = -999;
      dustLife[i] = 0;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      map: mistSpriteTex,
      color: '#fde68a',
      size: 0.95,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const locomotionDust = new THREE.Points(dustGeo, dustMat);
    scene.add(locomotionDust);
    let nextDustIdx = 0;

    const emitLocomotionDust = (wx: number, wy: number, wz: number, count: number, spread = 0.35) => {
      const posAttr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let c = 0; c < count; c++) {
        const idx = nextDustIdx % dustPoolCount;
        nextDustIdx++;
        arr[idx * 3] = wx + (Math.random() - 0.5) * spread;
        arr[idx * 3 + 1] = Math.max(0.08, wy + 0.1 + Math.random() * 0.18);
        arr[idx * 3 + 2] = wz + (Math.random() - 0.5) * spread;
        dustVelocities[idx * 3] = (Math.random() - 0.5) * 1.4;
        dustVelocities[idx * 3 + 1] = 0.7 + Math.random() * 1.1;
        dustVelocities[idx * 3 + 2] = (Math.random() - 0.5) * 1.4;
        dustLife[idx] = 1.0;
      }
      posAttr.needsUpdate = true;
    };

    const triggerPlayerJump = () => {
      if (playerState.jumpsRemaining <= 0) return;
      const isFirstJump = !playerState.isJumping;
      playerState.isJumping = true;
      playerState.jumpsRemaining -= 1;
      // Combine with slide for a Super Long-Jump!
      if (playerState.slideTimer > 0) {
        playerState.vy = 9.4;
        playerState.vx = playerState.slideDirX * 10.5;
        playerState.vz = playerState.slideDirZ * 10.5;
        playerState.slideTimer = 0;
      } else {
        playerState.vy = isFirstJump ? 8.8 : 7.8;
      }
      playerState.squashY = 1.22;
      spawnJumpShockwave(
        playerState.x,
        playerState.y,
        playerState.z,
        isFirstJump ? '#fbbf24' : '#38bdf8'
      );
      emitLocomotionDust(playerState.x, playerState.y, playerState.z, 7, 0.55);
    };

    const triggerPlayerSlide = () => {
      if (playerState.slideCooldown > 0) return;
      playerState.slideTimer = 0.62;
      playerState.slideCooldown = 0.82;
      playerState.hasTapTarget = false;
      tapMarkerMat.opacity = 0;

      const curSpeed = Math.hypot(playerState.vx, playerState.vz);
      if (curSpeed > 0.4) {
        playerState.slideDirX = playerState.vx / curSpeed;
        playerState.slideDirZ = playerState.vz / curSpeed;
        playerState.rotationY = Math.atan2(playerState.slideDirX, playerState.slideDirZ);
      } else {
        playerState.slideDirX = Math.sin(playerState.rotationY);
        playerState.slideDirZ = Math.cos(playerState.rotationY);
      }
      playerState.vx = playerState.slideDirX * 12.2;
      playerState.vz = playerState.slideDirZ * 12.2;
      playerState.squashY = 0.78;
      spawnJumpShockwave(playerState.x, playerState.y, playerState.z, '#f59e0b');
      emitLocomotionDust(playerState.x, playerState.y, playerState.z, 9, 0.6);
    };

    triggerJumpRef.current = triggerPlayerJump;
    triggerSlideRef.current = triggerPlayerSlide;

    // Tap-to-move destination marker ring on ground
    const tapMarkerGeo = new THREE.RingGeometry(0.3, 0.48, 28);
    const tapMarkerMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });
    const tapMarker = new THREE.Mesh(tapMarkerGeo, tapMarkerMat);
    tapMarker.rotation.x = -Math.PI / 2;
    tapMarker.position.y = 0.08;
    scene.add(tapMarker);

    const aiRigs: Record<string, HumanoidRig> = {};
    charactersRef.current.forEach((c) => {
      const rig = createHumanoidRig({
        id: c.id,
        visualPreset: c.visualPreset,
        isPlayer: false,
        outfitColor: c.outfitColor,
        accentColor: c.accentColor,
        hairColor: c.hairColor,
        skinColor: c.skinColor,
        scale: c.scale,
        aoTexture: aoShadowTex,
      });
      rig.group.position.set(c.currentPosition.x, 0, c.currentPosition.z);
      rig.animState.lastWorldX = c.currentPosition.x;
      rig.animState.lastWorldZ = c.currentPosition.z;
      scene.add(rig.group);
      pickableObjects.push(...rig.pickMeshes);
      aiRigs[c.id] = rig;
    });

    // 11. Camera Orbit, Beautiful Screen View Modes, Pinch-to-Zoom & Keyboard State
    const CAMERA_PRESETS: Record<
      CameraViewMode,
      { polar: number; distance: number; lookAtY: number; fov: number }
    > = {
      chase: { polar: 1.04, distance: 15.5, lookAtY: 1.38, fov: 45 },
      vehicle: { polar: 1.18, distance: 12.0, lookAtY: 1.40, fov: 55 },
      action: { polar: 1.22, distance: 8.5, lookAtY: 1.50, fov: 52 },
      drone: { polar: 0.65, distance: 26.0, lookAtY: 1.85, fov: 58 },
      movie: { polar: 1.35, distance: 11.2, lookAtY: 1.42, fov: 36 },
      satellite: { polar: 0.08, distance: 92.0, lookAtY: 0.2, fov: 28 },
      first_person: { polar: 1.50, distance: 0.35, lookAtY: 1.58, fov: 75 },
      panoramic: { polar: 0.84, distance: 24.0, lookAtY: 1.2, fov: 42 },
      sky: { polar: 0.54, distance: 39.0, lookAtY: 0.9, fov: 40 },
    };

    const camOrbit = {
      azimuth: 0.0,
      targetAzimuth: 0.0,
      polar: CAMERA_PRESETS.chase.polar,
      targetPolar: CAMERA_PRESETS.chase.polar,
      distance: CAMERA_PRESETS.chase.distance,
      targetDistance: CAMERA_PRESETS.chase.distance,
      lookAtY: CAMERA_PRESETS.chase.lookAtY,
      targetLookAtY: CAMERA_PRESETS.chase.lookAtY,
      fov: CAMERA_PRESETS.chase.fov,
      targetFov: CAMERA_PRESETS.chase.fov,
      focusX: 0,
      focusZ: 6.2,
      lookAheadX: 0,
      lookAheadZ: 0,
      lastManualRotateTime: 0,
    };

    const applyCameraViewPreset = (mode: CameraViewMode) => {
      const preset = CAMERA_PRESETS[mode];
      camOrbit.targetPolar = preset.polar;
      camOrbit.targetDistance = preset.distance;
      camOrbit.targetLookAtY = preset.lookAtY;
      camOrbit.targetFov = preset.fov;

      if (mode === 'satellite') {
        satellitePanRef.current.x = playerState.x;
        satellitePanRef.current.z = playerState.z;
        satellitePanRef.current.altitude = 135.0;
        satellitePanRef.current.targetAltitude = 135.0;
        setSatelliteZoomUi(135);
      } else if (mode === 'drone') {
        droneFlightRef.current.x = playerState.x;
        droneFlightRef.current.y = Math.max(8.0, getBridgeSurfaceElevation(playerState.x, playerState.z) + 7.5);
        droneFlightRef.current.z = playerState.z + 4.0;
        droneFlightRef.current.yaw = playerState.rotationY;
        droneFlightRef.current.pitch = -0.12;
        droneFlightRef.current.active = true;
        setDroneAltitudeUi(Math.round(droneFlightRef.current.y));
      } else if (mode === 'movie') {
        movieTourRef.current.sceneIndex = 0;
        movieTourRef.current.sceneElapsed = 0;
        movieTourRef.current.isPlaying = true;
        setMovieTourUi({
          title: movieTourRef.current.scenes[0].title,
          subtitle: movieTourRef.current.scenes[0].subtitle,
          index: 0,
          total: movieTourRef.current.scenes.length,
          isPlaying: true,
          speed: 1,
        });
      } else if (mode === 'vehicle') {
        const heading = isRidingCyberCarRef.current
          ? dreamCruiserGroup.rotation.y
          : isRidingBusRef.current
          ? busGroup.rotation.y
          : playerState.rotationY;
        camOrbit.targetAzimuth = heading + Math.PI;
      }
    };
    applyCameraViewPresetRef.current = applyCameraViewPreset;

    const snapCameraBehindPlayer = () => {
      // Position camera directly behind the character's facing direction
      const desiredBehindAzimuth = playerState.rotationY + Math.PI;
      const diff =
        ((desiredBehindAzimuth - camOrbit.targetAzimuth + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      camOrbit.targetAzimuth += diff;
    };
    snapBehindPlayerRef.current = snapCameraBehindPlayer;

    const keysPressed: Record<string, boolean> = {};
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      const key = e.key.toLowerCase();
      keysPressed[key] = true;

      const isDroneOrMovie =
        cameraViewModeRef.current === 'drone' || cameraViewModeRef.current === 'movie';

      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat && !isDroneOrMovie) triggerPlayerJump();
      } else if ((e.key === 'Shift' || key === 'c') && !e.repeat) {
        if (!isDroneOrMovie) triggerPlayerSlide();
      } else if (key === 'r' && !e.repeat) {
        snapCameraBehindPlayer();
      } else if (key === 'v' && !e.repeat) {
        const order: CameraViewMode[] = [
          'chase',
          'vehicle',
          'movie',
          'drone',
          'satellite',
          'first_person',
          'panoramic',
          'sky',
          'action',
        ];
        const nextMode = order[(order.indexOf(cameraViewModeRef.current) + 1) % order.length];
        setCameraViewMode(nextMode);
        cameraViewModeRef.current = nextMode;
        applyCameraViewPreset(nextMode);
        callbacksRef.current.onCameraModeChange?.(nextMode);
        if (nextMode === 'drone') {
          droneFlightRef.current.active = false;
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    travelToSpotRef.current = (destX: number, destZ: number, walkThere = false) => {
      const clamped = clampToWalkableWorld(destX, destZ);
      callbacksRef.current.onClearCameraOverride();
      playerState.fastTravel.active = false;
      setFastTravelStatus(null);
      if (walkThere) {
        playerState.targetX = clamped.x;
        playerState.targetZ = clamped.z;
        playerState.hasTapTarget = true;
        tapMarker.position.set(clamped.x, 0.12, clamped.z);
        tapMarkerMat.opacity = 0.92;
      } else {
        playerState.x = clamped.x;
        playerState.z = clamped.z;
        playerState.targetX = clamped.x;
        playerState.targetZ = clamped.z;
        playerState.vx = 0;
        playerState.vz = 0;
        playerState.hasTapTarget = false;
        playerState.rotationY = destX > 90 ? Math.PI / 2 : -Math.PI / 2;
        camOrbit.focusX = clamped.x;
        camOrbit.focusZ = clamped.z;
      }
    };

    // Unique 3D Bridge Hyper-Glide Fast Travel Animation across the 82m Golden Horizon Suspension Bridge
    triggerBridgeFastTravelRef.current = (targetCity?: 'neo_horizon' | 'gemini_city') => {
      const goingToNeo =
        targetCity === 'neo_horizon'
          ? true
          : targetCity === 'gemini_city'
          ? false
          : playerState.x < 105;

      const startX = goingToNeo ? 54 : 144;
      const startZ = 0;
      const endX = goingToNeo ? 184 : 36;
      const endZ = 0;
      const destinationLabel = goingToNeo
        ? 'Vision City (🏙️)'
        : 'Fonima Central Avenue (🏡)';

      callbacksRef.current.onClearCameraOverride();
      playerState.hasTapTarget = false;
      tapMarkerMat.opacity = 0;
      playerState.x = startX;
      playerState.z = startZ;
      playerState.y = 0.8;
      playerState.vx = 0;
      playerState.vz = 0;
      playerState.vy = 0;
      playerState.rotationY = goingToNeo ? Math.PI / 2 : -Math.PI / 2;
      playerState.fastTravel = {
        active: true,
        progress: 0,
        duration: 2.35,
        startX,
        startZ,
        endX,
        endZ,
        destinationLabel,
        lastRingIdx: -1,
      };
      setFastTravelStatus({
        active: true,
        destinationLabel,
        progress: 0,
      });

      // Align camera for a sweeping cinematic bridge flight
      camOrbit.targetAzimuth = goingToNeo ? -Math.PI * 0.42 : Math.PI * 0.42;
      camOrbit.targetPolar = 1.02;
      camOrbit.targetDistance = 17.5;
      spawnJumpShockwave(startX, 0.25, startZ, goingToNeo ? '#22d3ee' : '#fbbf24');
      emitLocomotionDust(startX, 0.35, startZ, 12, 0.8);
    };

    const activePointers = new Map<number, { x: number; y: number }>();
    let pointerDownPos = { x: 0, y: 0, time: 0 };
    let isDraggingCamera = false;
    let prevPinchDist = 0;

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        pointerDownPos = { x: e.clientX, y: e.clientY, time: performance.now() };
        isDraggingCamera = false;
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = activePointers.get(e.pointerId);
      if (!prev) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        const rawDx = e.clientX - prev.x;
        const rawDy = e.clientY - prev.y;
        const rot = screenRotationRef.current;
        const dx = rot === 90 ? rawDy : rot === -90 ? -rawDy : rawDx;
        const dy = rot === 90 ? -rawDx : rot === -90 ? rawDx : rawDy;

        if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 8) {
          isDraggingCamera = true;
        }
        if (isDraggingCamera) {
          if (isAssetPreviewOpenRef.current) {
            previewOrbit.azimuth -= dx * 0.009;
            previewOrbit.polar = THREE.MathUtils.clamp(
              previewOrbit.polar + dy * 0.007,
              0.18,
              Math.PI * 0.48
            );
            return;
          }
          if (cameraViewModeRef.current === 'satellite') {
            satellitePanRef.current.x -= dx * (satellitePanRef.current.altitude * 0.0016);
            satellitePanRef.current.z -= dy * (satellitePanRef.current.altitude * 0.0016);
          } else if (cameraViewModeRef.current === 'drone') {
            droneFlightRef.current.yaw -= dx * 0.007;
            droneFlightRef.current.pitch = THREE.MathUtils.clamp(
              droneFlightRef.current.pitch - dy * 0.005,
              -1.42,
              1.42
            );
          } else {
            camOrbit.targetAzimuth -= dx * 0.008;
            camOrbit.targetPolar = Math.max(
              0.38,
              Math.min(1.36, camOrbit.targetPolar + dy * 0.006)
            );
            camOrbit.lastManualRotateTime = performance.now();
          }
        }
      } else if (activePointers.size === 2) {
        isDraggingCamera = true;
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (isAssetPreviewOpenRef.current) {
          if (prevPinchDist > 0) {
            const delta = prevPinchDist - dist;
            previewOrbit.distance = THREE.MathUtils.clamp(
              previewOrbit.distance + delta * 0.025,
              1.2,
              24.0
            );
          }
        } else if (cameraViewModeRef.current === 'satellite') {
          if (prevPinchDist > 0) {
            const delta = prevPinchDist - dist;
            satellitePanRef.current.targetAltitude = THREE.MathUtils.clamp(
              satellitePanRef.current.targetAltitude + delta * 0.35,
              50,
              280
            );
          }
        } else {
          if (prevPinchDist > 0) {
            const delta = prevPinchDist - dist;
            camOrbit.targetDistance = Math.max(
              6.5,
              Math.min(68, camOrbit.targetDistance + delta * 0.05)
            );
          }
        }
        prevPinchDist = dist;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) prevPinchDist = 0;

      if (isAssetPreviewOpenRef.current) {
        isDraggingCamera = false;
        return;
      }

      const elapsed = performance.now() - pointerDownPos.time;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);

      if (!isDraggingCamera && elapsed < 420 && moveDist < 12) {
        if (cameraViewModeRef.current === 'movie' || cameraViewModeRef.current === 'drone') {
          return;
        }
        const rect = renderer.domElement.getBoundingClientRect();
        const rot = screenRotationRef.current;
        if (rot === 90) {
          const u = (e.clientY - rect.top) / Math.max(1, rect.height);
          const v = (rect.right - e.clientX) / Math.max(1, rect.width);
          pointerNDC.x = u * 2 - 1;
          pointerNDC.y = 1 - v * 2;
        } else if (rot === -90) {
          const u = (rect.bottom - e.clientY) / Math.max(1, rect.height);
          const v = (e.clientX - rect.left) / Math.max(1, rect.width);
          pointerNDC.x = u * 2 - 1;
          pointerNDC.y = 1 - v * 2;
        } else {
          pointerNDC.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
          pointerNDC.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
        }

        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(pickableObjects, false);

        if (hits.length > 0) {
          const hit = hits[0];
          const data = hit.object.userData;

          if (data.type === 'player') {
            callbacksRef.current.onSelectExplorer?.();
            return;
          }

          if (data.type === 'character' && data.characterId) {
            // NPC-to-Player communication is completely disabled.
            return;
          }

          if (data.type === 'created_object' && data.objectId) {
            const foundObj = createdObjectsRef.current.find((o) => o.id === data.objectId);
            if (foundObj) {
              callbacksRef.current.onSelectCreatedObject?.(foundObj);
              playerState.targetX = foundObj.position.x;
              playerState.targetZ = foundObj.position.z + 1.4;
              playerState.hasTapTarget = true;
              tapMarker.position.set(playerState.targetX, 0.08, playerState.targetZ);
              tapMarkerMat.opacity = 0.9;
            }
            return;
          }

          if (data.type === 'cyber_car') {
            boardCyberCarActionRef.current?.();
            return;
          }

          if (data.type === 'bus_depot_interaction' || data.type === 'bus_depot') {
            setIsBusStopVisualizerOpen(true);
            if (isBusParkedRef.current || !isBusEngineOnRef.current) {
              startBusEngineRef.current?.();
            } else {
              parkBusAtDepotRef.current?.();
            }
            return;
          }

          if (data.type === 'bus_interaction') {
            triggerBusStopNowRef.current?.();
            return;
          }

          if (data.type === 'bus_stop_marker' && data.stopId) {
            const clickedStop = BUS_STOP_STATIONS.find((s) => s.id === data.stopId);
            if (clickedStop) {
              setIsBusStopVisualizerOpen(true);
              playerState.targetX = clickedStop.shelterX;
              playerState.targetZ = clickedStop.shelterZ;
              playerState.hasTapTarget = true;
              tapMarker.position.set(clickedStop.shelterX, 0.08, clickedStop.shelterZ);
              tapMarkerMat.opacity = 0.9;
              callbacksRef.current.onClearCameraOverride();
            }
            return;
          }

          if (data.type === 'two_place_spot' && data.spotId) {
            const spot = TWO_PLACE_SPOTS[data.spotId as TwoPlaceSpotId];
            if (spot) {
              const choice = (data.seatingChoice as 'bench' | 'chairs') || 'bench';
              callbacksRef.current.onSelectTwoPlaceSpot?.(spot.id, choice);
              const seatTarget = choice === 'chairs' ? spot.chairB : spot.seatB;
              playerState.targetX = seatTarget.x;
              playerState.targetZ = seatTarget.z;
              playerState.hasTapTarget = true;
              tapMarker.position.set(seatTarget.x, 0.08, seatTarget.z);
              tapMarkerMat.opacity = 0.9;
              callbacksRef.current.onClearCameraOverride();
            }
            return;
          }

          if (data.type === 'building' && data.buildingId) {
            const b = CITY_BUILDINGS[data.buildingId as BuildingId];
            if (b) {
              callbacksRef.current.onSelectBuilding(b.id);
              // Walk right inside the house if interiorSpots exist, or to entrance!
              const targetSpot =
                b.interiorSpots && b.interiorSpots.length > 0
                  ? b.interiorSpots[0]
                  : [b.entrance[0], b.entrance[2]];
              playerState.targetX = targetSpot[0];
              playerState.targetZ = targetSpot[1];
              playerState.hasTapTarget = true;
              tapMarker.position.set(targetSpot[0], 0.08, targetSpot[1]);
              tapMarkerMat.opacity = 0.9;
              callbacksRef.current.onClearCameraOverride();
            }
            return;
          }

          if (data.type === 'bridge_interaction') {
            setIsBridgeHubOpen(true);
            if (
              data.part === 'west_portal' ||
              data.part === 'east_portal' ||
              data.part === 'speed_ring'
            ) {
              triggerBridgeFastTravelRef.current?.();
            }
            return;
          }

          if (data.type === 'ground') {
            const pt = hit.point;
            const clamped = clampToWalkableWorld(pt.x, pt.z);
            playerState.targetX = clamped.x;
            playerState.targetZ = clamped.z;
            playerState.hasTapTarget = true;
            tapMarker.position.set(
              playerState.targetX,
              0.08 + getBridgeSurfaceElevation(playerState.targetX, playerState.targetZ),
              playerState.targetZ
            );
            tapMarkerMat.opacity = 0.9;
            callbacksRef.current.onClearCameraOverride();

            // If clicking directly on the Golden Horizon Suspension Bridge deck, reveal the Bridge Interaction Hub!
            if (clamped.x >= 56 && clamped.x <= 142 && Math.abs(clamped.z) <= 5.6) {
              setIsBridgeHubOpen(true);
            }
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (isAssetPreviewOpenRef.current) {
        previewOrbit.distance = THREE.MathUtils.clamp(
          previewOrbit.distance + e.deltaY * 0.008,
          1.2,
          24.0
        );
        return;
      }
      if (cameraViewModeRef.current === 'satellite') {
        satellitePanRef.current.targetAltitude = THREE.MathUtils.clamp(
          satellitePanRef.current.targetAltitude + e.deltaY * 0.08,
          50,
          280
        );
      } else {
        camOrbit.targetDistance = Math.max(
          6.5,
          Math.min(68, camOrbit.targetDistance + e.deltaY * 0.018)
        );
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('pointercancel', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });

    let cachedViewportW = Math.max(1, container.clientWidth);
    let cachedViewportH = Math.max(1, container.clientHeight);

    const handleResize = () => {
      if (!container) return;
      cachedViewportW = Math.max(1, container.clientWidth);
      cachedViewportH = Math.max(1, container.clientHeight);
      camera.aspect = cachedViewportW / cachedViewportH;
      camera.updateProjectionMatrix();
      previewCamera.aspect = cachedViewportW / cachedViewportH;
      previewCamera.updateProjectionMatrix();
      renderer.setSize(cachedViewportW, cachedViewportH);
      renderer.shadowMap.needsUpdate = true;
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    // 12. Main 60FPS Render & Simulation Loop
    let animFrameId = 0;
    let frameCounter = 0;
    const clock = new THREE.Clock();
    const tempVec = new THREE.Vector3();
    let lastReportTime = 0;
    let lastShadowUpdateTime = -1;
    let lastShadowFocusX = 9999;
    let lastShadowFocusZ = 9999;

    const skyColors: Record<TimePhase, THREE.Color> = {
      dawn: new THREE.Color('#e8998d'),
      morning: new THREE.Color('#68a8e8'),
      afternoon: new THREE.Color('#4a90d9'),
      sunset: new THREE.Color('#d97757'),
      night: new THREE.Color('#0c1428'),
    };
    const cloudySkyColors: Record<TimePhase, THREE.Color> = {
      dawn: new THREE.Color('#94a3b8'),
      morning: new THREE.Color('#7c98b6'),
      afternoon: new THREE.Color('#64748b'),
      sunset: new THREE.Color('#78716c'),
      night: new THREE.Color('#0f172a'),
    };
    const rainySkyColors: Record<TimePhase, THREE.Color> = {
      dawn: new THREE.Color('#475569'),
      morning: new THREE.Color('#475c7a'),
      afternoon: new THREE.Color('#334155'),
      sunset: new THREE.Color('#334155'),
      night: new THREE.Color('#090d16'),
    };
    const sunColors: Record<TimePhase, THREE.Color> = {
      dawn: new THREE.Color('#fde68a'),
      morning: new THREE.Color('#fffbeb'),
      afternoon: new THREE.Color('#fff7ed'),
      sunset: new THREE.Color('#fb923c'),
      night: new THREE.Color('#818cf8'),
    };
    const cloudSunnyColor = new THREE.Color('#ffffff');
    const cloudOvercastColor = new THREE.Color('#cbd5e1');
    const cloudRainyColor = new THREE.Color('#475569');
    const cloudNightRainColor = new THREE.Color('#1e293b');
    const _tmpSkyColor = new THREE.Color();
    const _tmpSunColor = new THREE.Color();
    const _tmpCloudColor = new THREE.Color();
    const _tmpCanopyColor = new THREE.Color();
    const _tmpHemiSky = new THREE.Color();
    const _tmpHemiGround = new THREE.Color();
    const _sunnyHemiSky = new THREE.Color('#fffbeb');
    const _cloudyHemiSky = new THREE.Color('#cbd5e1');
    const _rainyHemiSky = new THREE.Color('#64748b');
    const _nightHemiSky = new THREE.Color('#334155');
    const _sunnyHemiGround = new THREE.Color('#4d9c46');
    const _rainyHemiGround = new THREE.Color('#273549');
    const _dryWhite = new THREE.Color('#ffffff');
    const _wetRoadTint = new THREE.Color('#94a3b8');
    const _wetPaverTint = new THREE.Color('#cbd5e1');
    const _dryCurbColor = new THREE.Color('#cbd5e1');
    const _wetCurbColor = new THREE.Color('#94a3b8');
    const _cloudySunColor = new THREE.Color('#e2e8f0');
    const _rainySunColor = new THREE.Color('#94a3b8');

    let weatherCloudyMix =
      weatherRef.current === 'cloudy' || weatherRef.current === 'rainy' ? 1 : 0;
    let weatherRainMix = weatherRef.current === 'rainy' ? 1 : 0;
    let weatherWetness = weatherRef.current === 'rainy' ? 1 : 0;
    let weatherIntensitySmooth =
      weatherIntensityRef.current === 'heavy'
        ? 1.0
        : weatherIntensityRef.current === 'light'
        ? 0.45
        : 0.75;

    const normalizeAngle = (a: number) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

    // DOM label overlays removed from gameplay screen; keep 3D world systems intact.

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      frameCounter++;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      // Isolated 3D Asset Preview Stage loop (completely pauses/isolates main world simulation & input)
      if (isAssetPreviewOpenRef.current) {
        if (previewAnimationManager) {
          previewAnimationManager.update(dt);
        }
        if (previewOrbit.autoRotate && !isDraggingCamera && previewInstance) {
          previewOrbit.azimuth += dt * 0.45;
        }
        const pHoriz = Math.sin(previewOrbit.polar) * previewOrbit.distance;
        previewCamera.position.set(
          Math.sin(previewOrbit.azimuth) * pHoriz,
          previewOrbit.targetY + Math.cos(previewOrbit.polar) * previewOrbit.distance,
          Math.cos(previewOrbit.azimuth) * pHoriz
        );
        previewCamera.lookAt(0, previewOrbit.targetY, 0);

        if (previewAnimationManager && frameCounter % 6 === 0) {
          const pb = previewAnimationManager.getPlaybackState();
          if (pb.isPlaying || pb.currentTime !== previewState.playback.currentTime) {
            previewState = { ...previewState, playback: pb };
            emitPreviewSnapshot();
          }
        }

        renderer.render(previewScene, previewCamera);
        return;
      }

      // A. Smooth Meteorological Weather Transitions (dt-damped, preserves Day/Night)
      const phase = timePhaseRef.current;
      const currentWeather = weatherRef.current;
      const targetCloudyMix =
        currentWeather === 'cloudy' || currentWeather === 'rainy' ? 1.0 : 0.0;
      const targetRainMix = currentWeather === 'rainy' ? 1.0 : 0.0;
      const targetIntensity =
        weatherIntensityRef.current === 'heavy'
          ? 1.0
          : weatherIntensityRef.current === 'light'
          ? 0.45
          : 0.75;

      const weatherRate = 1 - Math.exp(-1.55 * dt);
      const wetnessRate = 1 - Math.exp((currentWeather === 'rainy' ? -1.15 : -0.72) * dt);
      weatherCloudyMix = THREE.MathUtils.lerp(weatherCloudyMix, targetCloudyMix, weatherRate);
      weatherRainMix = THREE.MathUtils.lerp(weatherRainMix, targetRainMix, weatherRate);
      weatherWetness = THREE.MathUtils.lerp(weatherWetness, targetRainMix, wetnessRate);
      weatherIntensitySmooth = THREE.MathUtils.lerp(
        weatherIntensitySmooth,
        targetIntensity,
        weatherRate
      );

      const overcastOnlyMix = Math.max(0, weatherCloudyMix - weatherRainMix);
      const weatherLerp = 1 - Math.exp(-2.4 * dt);

      _tmpSkyColor
        .copy(skyColors[phase])
        .lerp(cloudySkyColors[phase], weatherCloudyMix)
        .lerp(rainySkyColors[phase], weatherRainMix);

      _tmpSunColor
        .copy(sunColors[phase])
        .lerp(_cloudySunColor, overcastOnlyMix * 0.48)
        .lerp(_rainySunColor, weatherRainMix * 0.72);

      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(_tmpSkyColor, weatherLerp);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(_tmpSkyColor, weatherLerp);
        const targetFogDensity =
          0.0018 +
          overcastOnlyMix * (0.0014 + weatherIntensitySmooth * 0.0006) +
          weatherRainMix * (0.0031 + weatherIntensitySmooth * 0.0012);
        scene.fog.density = THREE.MathUtils.lerp(
          scene.fog.density,
          targetFogDensity,
          weatherLerp
        );
      }

      dirLight.color.lerp(_tmpSunColor, weatherLerp);
      celestialOrbMat.color.lerp(_tmpSunColor, weatherLerp);
      const targetOrbOpacity = Math.max(
        0,
        1.0 - overcastOnlyMix * 0.76 - weatherRainMix * 1.0
      );
      celestialOrbMat.opacity = THREE.MathUtils.lerp(
        celestialOrbMat.opacity,
        targetOrbOpacity,
        weatherLerp
      );
      celestialOrb.visible = celestialOrbMat.opacity > 0.02;

      const sunAngle = ((gameHourRef.current - 6) / 24) * Math.PI * 2;
      const sunX = Math.cos(sunAngle) * 58;
      const sunY = Math.max(9, Math.sin(sunAngle) * 52 + 14);
      celestialOrb.position.set(camOrbit.focusX + sunX * 1.5, sunY * 1.2, -78);

      // Soften directional shadows smoothly under cloud coverage
      dirLight.shadow.radius =
        2.0 + overcastOnlyMix * 2.4 + weatherRainMix * 3.4;

      // Smart Shadow Map Caching: Update directional shadow camera & shadow map when moving >0.48m (~6Hz while in motion, or throttled to 1.8s when idle to track slow sun movement)
      const shadowDistMoved = Math.hypot(
        camOrbit.focusX - lastShadowFocusX,
        camOrbit.focusZ - lastShadowFocusZ
      );
      const isShadowMoving = shadowDistMoved > 0.48;
      const minShadowInterval = isShadowMoving ? 0.16 : 1.8;
      if (isShadowMoving || elapsed - lastShadowUpdateTime > minShadowInterval) {
        lastShadowUpdateTime = elapsed;
        lastShadowFocusX = camOrbit.focusX;
        lastShadowFocusZ = camOrbit.focusZ;
        dirLight.position.set(camOrbit.focusX + sunX, sunY, camOrbit.focusZ + 26);
        dirLight.target.position.set(camOrbit.focusX, 0, camOrbit.focusZ);
        dirLight.target.updateMatrixWorld();
        if (renderer.shadowMap.enabled) {
          renderer.shadowMap.needsUpdate = true;
        }
      }

      // World-Wrapping Drifting 3D Clouds & Overcast Canopy across Visions City, Bridge, J-Tech & Konoha
      const cloudWindX =
        elapsed * (1.2 + weatherCloudyMix * 0.9 + weatherRainMix * 1.3);
      const cloudWindZ = elapsed * (0.35 + weatherRainMix * 0.55);
      const CLOUD_SPAN = 176;
      const CLOUD_HALF = CLOUD_SPAN * 0.5;
      const extraCloudOpacity = THREE.MathUtils.clamp(
        weatherCloudyMix * (0.72 + weatherIntensitySmooth * 0.22),
        0,
        0.96
      );
      const clusterScaleBoost =
        1.0 + overcastOnlyMix * 0.25 + weatherRainMix * 0.42;

      for (let cIdx = 0; cIdx < cloudClusterEntries.length; cIdx++) {
        const entry = cloudClusterEntries[cIdx];
        if (entry.isOvercastExtra && extraCloudOpacity < 0.02) {
          entry.group.visible = false;
          continue;
        }
        entry.group.visible = true;
        const wxRaw = entry.baseX + cloudWindX * entry.speedFactor;
        const wzRaw = entry.baseZ + cloudWindZ * entry.speedFactor;
        const relX =
          ((((wxRaw - camOrbit.focusX + CLOUD_HALF) % CLOUD_SPAN) + CLOUD_SPAN) %
            CLOUD_SPAN) -
          CLOUD_HALF;
        const relZ =
          ((((wzRaw - camOrbit.focusZ + CLOUD_HALF) % CLOUD_SPAN) + CLOUD_SPAN) %
            CLOUD_SPAN) -
          CLOUD_HALF;
        entry.group.position.set(
          camOrbit.focusX + relX,
          entry.baseY + Math.sin(elapsed * 0.35 + cIdx) * 0.4,
          camOrbit.focusZ + relZ
        );
        const sMult = entry.isOvercastExtra
          ? entry.baseScale * (0.55 + 0.65 * weatherCloudyMix) * clusterScaleBoost
          : entry.baseScale * clusterScaleBoost;
        entry.group.scale.setScalar(sMult);
      }

      const dayRainCloudTarget =
        phase === 'night' ? cloudNightRainColor : cloudRainyColor;
      _tmpCloudColor
        .copy(cloudSunnyColor)
        .lerp(cloudOvercastColor, weatherCloudyMix)
        .lerp(dayRainCloudTarget, weatherRainMix);
      cloudMat.color.copy(_tmpCloudColor);
      cloudExtraMat.color.copy(_tmpCloudColor);
      cloudMat.opacity =
        0.66 + overcastOnlyMix * 0.22 + weatherRainMix * 0.3;
      cloudExtraMat.opacity = extraCloudOpacity;

      // High-altitude overcast cloud sheet smoothly fading in during Cloudy & Rainy
      const targetCanopyOpacity = THREE.MathUtils.clamp(
        overcastOnlyMix * (0.36 + weatherIntensitySmooth * 0.18) +
          weatherRainMix * (0.64 + weatherIntensitySmooth * 0.18),
        0,
        0.84
      );
      cloudCanopyMat.opacity = THREE.MathUtils.lerp(
        cloudCanopyMat.opacity,
        targetCanopyOpacity,
        weatherLerp
      );
      cloudCanopyMesh.visible = cloudCanopyMat.opacity > 0.015;
      if (cloudCanopyMesh.visible) {
        cloudCanopyMesh.position.x = camOrbit.focusX;
        cloudCanopyMesh.position.z = camOrbit.focusZ;
        cloudCanopyTex.offset.x = (elapsed * 0.014) % 1;
        cloudCanopyTex.offset.y = (elapsed * 0.008) % 1;
        _tmpCanopyColor.copy(_tmpSkyColor).lerp(_tmpCloudColor, 0.55);
        cloudCanopyMat.color.copy(_tmpCanopyColor);
      }

      // Wet Roads, Sidewalks, Plazas, Curbs & Ground + Reflective Rainwater Puddles
      roadMat.roughness = THREE.MathUtils.lerp(0.80, 0.18, weatherWetness);
      roadMat.envMapIntensity = THREE.MathUtils.lerp(1.0, 1.85, weatherWetness);
      roadMat.color.copy(_dryWhite).lerp(_wetRoadTint, weatherWetness * 0.85);

      sidewalkMat.roughness = THREE.MathUtils.lerp(0.78, 0.24, weatherWetness);
      sidewalkMat.envMapIntensity = THREE.MathUtils.lerp(1.0, 1.55, weatherWetness);
      sidewalkMat.color.copy(_dryWhite).lerp(_wetPaverTint, weatherWetness * 0.72);

      plazaMat.roughness = THREE.MathUtils.lerp(0.74, 0.20, weatherWetness);
      plazaMat.envMapIntensity = THREE.MathUtils.lerp(1.0, 1.72, weatherWetness);
      plazaMat.color.copy(_dryWhite).lerp(_wetPaverTint, weatherWetness * 0.72);

      curbStoneMat.roughness = THREE.MathUtils.lerp(0.62, 0.26, weatherWetness);
      curbStoneMat.color.copy(_dryCurbColor).lerp(_wetCurbColor, weatherWetness);

      groundMat.roughness = THREE.MathUtils.lerp(0.84, 0.54, weatherWetness);

      // Puddles & reflections scaled cleanly by Graphics Quality
      const canShowPuddles = qualityRef.current !== 'low';
      const targetPuddleOpacity = canShowPuddles
        ? THREE.MathUtils.clamp(
            weatherWetness * (0.64 + weatherIntensitySmooth * 0.26),
            0,
            0.9
          )
        : 0;
      puddleMat.opacity = targetPuddleOpacity;
      puddleInstancedMesh.visible = canShowPuddles && targetPuddleOpacity > 0.02;
      if (puddleInstancedMesh.visible) {
        puddleMat.envMapIntensity =
          qualityRef.current === 'high' ? 1.95 : 1.35;
        if (qualityRef.current === 'high' && frameCounter % 2 === 0) {
          puddleRippleNormalTex.offset.x = (elapsed * 0.12) % 1;
          puddleRippleNormalTex.offset.y = (elapsed * 0.09) % 1;
        }
      }

      const isNightOrSunset = phase === 'night' || phase === 'sunset';
      const sunnyFactor = 0.92 + weatherIntensitySmooth * 0.18;
      const cloudyFactor = 0.78 - weatherIntensitySmooth * 0.2;
      const rainyFactor = 0.56 - weatherIntensitySmooth * 0.24;
      const weatherLightFactor = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(sunnyFactor, cloudyFactor, weatherCloudyMix),
        rainyFactor,
        weatherRainMix
      );
      const baseDirIntensity =
        phase === 'night' ? 0.42 : phase === 'sunset' ? 0.94 : 1.52;
      dirLight.intensity = THREE.MathUtils.lerp(
        dirLight.intensity,
        baseDirIntensity * weatherLightFactor,
        weatherLerp
      );

      _tmpHemiSky
        .copy(phase === 'night' ? _nightHemiSky : _sunnyHemiSky)
        .lerp(_cloudyHemiSky, overcastOnlyMix * 0.85)
        .lerp(_rainyHemiSky, weatherRainMix * 0.9);
      _tmpHemiGround
        .copy(_sunnyHemiGround)
        .lerp(_rainyHemiGround, Math.max(overcastOnlyMix * 0.45, weatherRainMix * 0.85));
      hemiLight.color.lerp(_tmpHemiSky, weatherLerp);
      hemiLight.groundColor.lerp(_tmpHemiGround, weatherLerp);

      const baseHemiIntensity =
        phase === 'night' ? 0.40 : phase === 'sunset' ? 0.78 : 0.96;
      const targetHemiIntensity =
        baseHemiIntensity *
        (1.0 + overcastOnlyMix * 0.14 - weatherRainMix * 0.26);
      hemiLight.intensity = THREE.MathUtils.lerp(
        hemiLight.intensity,
        targetHemiIntensity,
        weatherLerp
      );
      rimLight.intensity = THREE.MathUtils.lerp(
        rimLight.intensity,
        0.5 + weatherRainMix * 0.22,
        weatherLerp
      );

      const targetEmissive =
        phase === 'night'
          ? 1.25
          : phase === 'sunset'
          ? 0.85
          : 0.12 + overcastOnlyMix * 0.22 + weatherRainMix * 0.76;
      windowMaterials.forEach((m) => {
        m.emissiveIntensity = THREE.MathUtils.lerp(
          m.emissiveIntensity,
          targetEmissive,
          weatherLerp
        );
      });
      lampBulbMats.forEach((m) => {
        m.emissiveIntensity = THREE.MathUtils.lerp(
          m.emissiveIntensity,
          targetEmissive * 1.25,
          weatherLerp
        );
      });

      // 1) Animate Evening & Night Fireflies (Staggered to even frames for bus efficiency)
      particleMat.opacity = THREE.MathUtils.lerp(
        particleMat.opacity,
        isNightOrSunset && weatherRainMix < 0.2 && qualityRef.current !== 'low'
          ? 0.88 * (1 - weatherRainMix)
          : 0,
        weatherLerp
      );
      if (particleMat.opacity > 0.02 && frameCounter % 2 === 0) {
        const ffAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
        const ffArr = ffAttr.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          ffArr[i * 3 + 1] += Math.sin(elapsed * 2.2 + i * 0.9) * 0.012;
          ffArr[i * 3] += Math.cos(elapsed * 1.5 + i * 0.7) * 0.008;
        }
        ffAttr.needsUpdate = true;
      }

      // 2) Animate Falling Leaves & Sakura Petals in the Park during Sunny (and Breezy Cloudy) Weather
      const targetLeafOpacity =
        phase !== 'night'
          ? Math.max(0, 0.94 * (1 - weatherCloudyMix * 0.5 - weatherRainMix * 0.9))
          : 0;
      leafMat.opacity = THREE.MathUtils.lerp(leafMat.opacity, targetLeafOpacity, weatherLerp);
      fallingLeaves.visible = leafMat.opacity > 0.02 && qualityRef.current !== 'low';
      if (fallingLeaves.visible) {
        const lAttr = leafGeo.getAttribute('position') as THREE.BufferAttribute;
        const lArr = lAttr.array as Float32Array;
        for (let i = 0; i < leafCount; i++) {
          const seed = leafSeeds[i * 4];
          const fallSpd = leafSeeds[i * 4 + 1];
          const swayAmp = leafSeeds[i * 4 + 2];
          const zDrift = leafSeeds[i * 4 + 3];

          lArr[i * 3] += Math.sin(elapsed * 1.8 + seed) * swayAmp * dt + 0.22 * dt;
          lArr[i * 3 + 1] -= fallSpd * dt;
          lArr[i * 3 + 2] += Math.cos(elapsed * 1.5 + seed) * swayAmp * 0.7 * dt + zDrift * dt;

          if (lArr[i * 3 + 1] < 0.08) {
            resetLeafParticle(i, false);
          }
        }
        lAttr.needsUpdate = true;
      }

      // 3) Animate Gentle Morning & Dawn Mist (plus soft mist during Cloudy/Rainy hours — Staggered to odd frames)
      const isMorningOrDawn = phase === 'dawn' || phase === 'morning';
      const targetMistOpacity = isMorningOrDawn
        ? (phase === 'dawn' ? 0.48 : 0.32) + weatherCloudyMix * 0.16
        : overcastOnlyMix * 0.18 + weatherRainMix * 0.28;
      mistMat.opacity = THREE.MathUtils.lerp(mistMat.opacity, targetMistOpacity, weatherLerp);
      morningMist.visible = mistMat.opacity > 0.015 && qualityRef.current !== 'low';
      if (morningMist.visible && frameCounter % 2 === 1) {
        const mAttr = mistGeo.getAttribute('position') as THREE.BufferAttribute;
        const mArr = mAttr.array as Float32Array;
        for (let i = 0; i < mistCount; i++) {
          const bx = mistBaseXZ[i * 3];
          const by = mistBaseXZ[i * 3 + 1];
          const bz = mistBaseXZ[i * 3 + 2];
          mArr[i * 3] = bx + Math.sin(elapsed * 0.35 + i * 0.8) * 1.85;
          mArr[i * 3 + 1] = by + Math.cos(elapsed * 0.5 + i * 0.6) * 0.22;
          mArr[i * 3 + 2] = bz + Math.cos(elapsed * 0.32 + i * 0.9) * 1.85;
        }
        mAttr.needsUpdate = true;
      }

      // 4) Animate World-Wide 3D Rain Streaks & Ground Splashes (Active throughout Visions City, Bridge, J-Tech & Konoha)
      const targetRainOpacity =
        weatherRainMix * (0.28 + weatherIntensitySmooth * 0.56);
      rainMat.opacity = THREE.MathUtils.lerp(
        rainMat.opacity,
        targetRainOpacity,
        1 - Math.exp(-3.2 * dt)
      );
      rainLines.visible = rainMat.opacity > 0.02;
      if (rainLines.visible) {
        const qualityMaxDrops =
          qualityRef.current === 'low'
            ? 220
            : qualityRef.current === 'medium'
            ? 340
            : rainCount;
        const activeRainCount = Math.max(
          80,
          Math.min(
            qualityMaxDrops,
            Math.round(qualityMaxDrops * (0.42 + weatherIntensitySmooth * 0.58))
          )
        );
        rainGeo.setDrawRange(0, activeRainCount * 2);

        const posAttr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const baseFallSpeed = 14 + weatherIntensitySmooth * 18;
        const gustX = -1.6 - Math.sin(elapsed * 0.42) * 0.95;
        const gustZ = -0.6 + Math.cos(elapsed * 0.33) * 0.55;
        const focusX = camOrbit.focusX;
        const focusZ = camOrbit.focusZ;

        for (let i = 0; i < activeRainCount; i++) {
          const speedMult = rainSeeds[i * 3];
          const streakLen = rainSeeds[i * 3 + 1];
          const windVar = rainSeeds[i * 3 + 2];

          let rx = arr[i * 6] + gustX * windVar * dt;
          let yTop = arr[i * 6 + 1] - baseFallSpeed * speedMult * dt;
          let rz = arr[i * 6 + 2] + gustZ * windVar * dt;

          // Wrap X & Z seamlessly around camera focus so rain covers the entire world
          let dx = rx - focusX;
          if (dx > RAIN_HALF) rx -= RAIN_SPAN;
          else if (dx < -RAIN_HALF) rx += RAIN_SPAN;

          let dz = rz - focusZ;
          if (dz > RAIN_HALF) rz -= RAIN_SPAN;
          else if (dz < -RAIN_HALF) rz += RAIN_SPAN;

          const groundFloor = rx > 55 && rx < 143 ? 0.25 : 0.06;
          if (yTop < groundFloor) {
            yTop = 21 + ((i * 7.3) % 5.5);
          }

          arr[i * 6] = rx;
          arr[i * 6 + 1] = yTop;
          arr[i * 6 + 2] = rz;
          arr[i * 6 + 3] = rx - gustX * 0.045 * streakLen;
          arr[i * 6 + 4] = yTop - streakLen;
          arr[i * 6 + 5] = rz - gustZ * 0.045 * streakLen;
        }
        posAttr.needsUpdate = true;
      }

      // Ground raindrop splash droplets around focus (Medium & High quality)
      const showSplashes =
        weatherRainMix > 0.15 && qualityRef.current !== 'low';
      splashMat.opacity = showSplashes
        ? rainMat.opacity * 0.62
        : 0;
      rainSplashes.visible = splashMat.opacity > 0.02;
      if (rainSplashes.visible && frameCounter % 2 === 0) {
        const sAttr = splashGeo.getAttribute('position') as THREE.BufferAttribute;
        const sArr = sAttr.array as Float32Array;
        const focusX = camOrbit.focusX;
        const focusZ = camOrbit.focusZ;
        const SPLASH_HALF = SPLASH_SPAN * 0.5;
        for (let i = 0; i < splashCount; i++) {
          splashPhases[i] += dt * (2.6 + (i % 4) * 0.45);
          let sx = sArr[i * 3];
          let sz = sArr[i * 3 + 2];
          if (splashPhases[i] >= 1.0) {
            splashPhases[i] -= 1.0;
            sx = focusX + (Math.random() - 0.5) * SPLASH_SPAN;
            sz = focusZ + (Math.random() - 0.5) * SPLASH_SPAN;
          } else {
            if (sx - focusX > SPLASH_HALF) sx -= SPLASH_SPAN;
            else if (sx - focusX < -SPLASH_HALF) sx += SPLASH_SPAN;
            if (sz - focusZ > SPLASH_HALF) sz -= SPLASH_SPAN;
            else if (sz - focusZ < -SPLASH_HALF) sz += SPLASH_SPAN;
          }
          const arc = Math.sin(splashPhases[i] * Math.PI);
          const groundY = getBridgeSurfaceElevation(sx, sz);
          sArr[i * 3] = sx;
          sArr[i * 3 + 1] = groundY + 0.08 + arc * 0.24;
          sArr[i * 3 + 2] = sz;
        }
        sAttr.needsUpdate = true;
      }
      crystalSpire.rotation.y = elapsed * 0.7;
      crystalSpire.position.y = 2.32 + Math.sin(elapsed * 2.4) * 0.08;

      // B. Player Locomotion, Jump & Slide Physics, Turn Banking & Animation Blending
      const liveJoy = joystickInputRef?.current || joystickRef.current;
      let moveX = liveJoy.x;
      let moveY = liveJoy.y;

      if (keysPressed['w'] || keysPressed['arrowup']) moveY -= 1.25;
      if (keysPressed['s'] || keysPressed['arrowdown']) moveY += 1.25;
      if (keysPressed['a'] || keysPressed['arrowleft']) moveX -= 1.25;
      if (keysPressed['d'] || keysPressed['arrowright']) moveX += 1.25;

      // Keyboard & HUD Screen Rotation (Q / E or on-screen Rotate Pad/Buttons)
      if (keysPressed['q']) {
        camOrbit.targetAzimuth += 1.95 * dt;
        camOrbit.lastManualRotateTime = performance.now();
      }
      if (keysPressed['e']) {
        camOrbit.targetAzimuth -= 1.95 * dt;
        camOrbit.lastManualRotateTime = performance.now();
      }
      if (continuousRotateDirRef.current !== 0) {
        camOrbit.targetAzimuth += continuousRotateDirRef.current * 2.1 * dt;
        camOrbit.lastManualRotateTime = performance.now();
      }
      if (
        Math.abs(rotateDeltaRef.current.dAzimuth) > 0.0001 ||
        Math.abs(rotateDeltaRef.current.dPolar) > 0.0001
      ) {
        camOrbit.targetAzimuth += rotateDeltaRef.current.dAzimuth;
        camOrbit.targetPolar = Math.max(
          0.38,
          Math.min(1.36, camOrbit.targetPolar + rotateDeltaRef.current.dPolar)
        );
        rotateDeltaRef.current.dAzimuth = 0;
        rotateDeltaRef.current.dPolar = 0;
        camOrbit.lastManualRotateTime = performance.now();
      }

      const baseWalkSpeed = 6.6;
      const sprintBonus = keysPressed['shift'] ? 1.35 : 1.0;
      let desiredVx = 0;
      let desiredVz = 0;
      const autoTarget = playerAutoTargetRef.current;

      if (playerState.slideCooldown > 0) {
        playerState.slideCooldown = Math.max(0, playerState.slideCooldown - dt);
      }

      if (cameraViewModeRef.current === 'drone') {
        desiredVx = 0;
        desiredVz = 0;
        if (!droneFlightRef.current.active) {
          droneFlightRef.current.x = playerState.x;
          droneFlightRef.current.y = Math.max(8.0, getBridgeSurfaceElevation(playerState.x, playerState.z) + 7.5);
          droneFlightRef.current.z = playerState.z + 4.0;
          droneFlightRef.current.yaw = playerState.rotationY;
          droneFlightRef.current.pitch = -0.12;
          droneFlightRef.current.active = true;
        }
        const touchThrust = droneTouchThrustRef.current;
        const forwardFactor = THREE.MathUtils.clamp(-moveY + touchThrust.forward, -1.35, 1.35);
        const strafeFactor = THREE.MathUtils.clamp(moveX + touchThrust.strafe, -1.35, 1.35);
        if (Math.hypot(forwardFactor, strafeFactor) > 0.06) {
          const droneSpeed = droneFlightRef.current.speed * (sprintBonus > 1 ? 1.6 : 1.0);
          const fwdX = Math.sin(droneFlightRef.current.yaw);
          const fwdZ = Math.cos(droneFlightRef.current.yaw);
          const sideX = -Math.cos(droneFlightRef.current.yaw);
          const sideZ = Math.sin(droneFlightRef.current.yaw);
          droneFlightRef.current.x += (fwdX * forwardFactor + sideX * strafeFactor) * droneSpeed * dt;
          droneFlightRef.current.z += (fwdZ * forwardFactor + sideZ * strafeFactor) * droneSpeed * dt;
        }
        if (keysPressed[' '] || keysPressed['space'] || keysPressed['e'] || keysPressed['pageup']) {
          droneFlightRef.current.y += 18.0 * dt;
        }
        if (keysPressed['c'] || keysPressed['pagedown'] || keysPressed['control']) {
          droneFlightRef.current.y -= 18.0 * dt;
        }
        droneFlightRef.current.y += droneFlightRef.current.verticalVelocity * dt;
        droneFlightRef.current.y = THREE.MathUtils.clamp(droneFlightRef.current.y, 2.0, 180.0);
        droneFlightRef.current.x = THREE.MathUtils.clamp(droneFlightRef.current.x, -180, 310);
        droneFlightRef.current.z = THREE.MathUtils.clamp(droneFlightRef.current.z, -1040, 110);
      } else if (cameraViewModeRef.current === 'movie') {
        desiredVx = 0;
        desiredVz = 0;
      } else if (playerState.fastTravel.active) {
        // Active 3D Bridge Hyper-Glide Fast Travel Animation across the Golden Horizon Suspension Bridge!
        const ft = playerState.fastTravel;
        const prevProg = ft.progress;
        ft.progress = Math.min(1, ft.progress + dt / ft.duration);
        const easeT =
          ft.progress < 0.5
            ? 4 * ft.progress * ft.progress * ft.progress
            : 1 - Math.pow(-2 * ft.progress + 2, 3) / 2;

        const prevX = playerState.x;
        const prevZ = playerState.z;
        playerState.x = THREE.MathUtils.lerp(ft.startX, ft.endX, easeT);
        playerState.z =
          THREE.MathUtils.lerp(ft.startZ, ft.endZ, easeT) +
          Math.sin(ft.progress * Math.PI * 2) * 0.55;
        playerState.y = Math.sin(ft.progress * Math.PI) * 2.85 + 0.35;
        playerState.vx = (playerState.x - prevX) / Math.max(0.001, dt);
        playerState.vz = (playerState.z - prevZ) / Math.max(0.001, dt);
        playerState.rotationY = ft.endX > ft.startX ? Math.PI / 2 : -Math.PI / 2;
        playerState.isJumping = true;
        playerState.vy = Math.cos(ft.progress * Math.PI) * 4.5;

        if (Math.random() < 0.85) {
          emitLocomotionDust(
            playerState.x,
            getBridgeSurfaceElevation(playerState.x, playerState.z) + playerState.y * 0.4,
            playerState.z,
            2,
            0.55
          );
        }

        // Trigger speed-ring shockwave bursts as Johnny streaks through each bridge portal ring
        speedRingXCoords.forEach((rx, rIdx) => {
          if (Math.abs(playerState.x - rx) < 3.4 && ft.lastRingIdx !== rIdx) {
            ft.lastRingIdx = rIdx;
            spawnJumpShockwave(
              rx,
              getBridgeSurfaceElevation(rx, 0) + 0.1,
              0,
              rIdx % 2 === 0 ? '#fbbf24' : '#22d3ee'
            );
          }
        });

        if (ft.progress >= 1) {
          ft.active = false;
          playerState.x = ft.endX;
          playerState.z = ft.endZ;
          playerState.y = 0;
          playerState.vx = 0;
          playerState.vz = 0;
          playerState.vy = 0;
          playerState.isJumping = false;
          playerState.squashY = 0.78;
          spawnJumpShockwave(ft.endX, 0.08, ft.endZ, '#22d3ee');
          emitLocomotionDust(ft.endX, 0.1, ft.endZ, 12, 0.75);
          setFastTravelStatus(null);
        } else if (Math.round(ft.progress * 20) !== Math.round(prevProg * 20)) {
          setFastTravelStatus({
            active: true,
            destinationLabel: ft.destinationLabel,
            progress: Math.round(ft.progress * 100),
          });
        }
      } else if (playerState.slideTimer > 0) {
        // Active Ground Slide / Parkour Dash
        playerState.slideTimer = Math.max(0, playerState.slideTimer - dt);
        const slideDecay = THREE.MathUtils.lerp(7.2, 12.2, playerState.slideTimer / 0.62);
        desiredVx = playerState.slideDirX * slideDecay;
        desiredVz = playerState.slideDirZ * slideDecay;
        playerState.rotationY = Math.atan2(playerState.slideDirX, playerState.slideDirZ);
        if (Math.random() < 0.65) {
          emitLocomotionDust(playerState.x, playerState.y, playerState.z, 1, 0.38);
        }
      } else if (Math.hypot(moveX, moveY) > 0.06) {
        playerState.hasTapTarget = false;
        playerState.lastReachedAutoKey = '';
        tapMarkerMat.opacity = 0;
        if (cameraOverrideRef.current) {
          callbacksRef.current.onClearCameraOverride();
        }

        const inputAngle = Math.atan2(moveX, moveY) + camOrbit.azimuth;
        const rawMag = Math.hypot(moveX, moveY) * sprintBonus;
        const clampedMag = Math.min(1.38, rawMag);
        desiredVx = Math.sin(inputAngle) * baseWalkSpeed * clampedMag;
        desiredVz = Math.cos(inputAngle) * baseWalkSpeed * clampedMag;
        playerState.rotationY = inputAngle;

        // Auto-follow camera smoothly rotates behind the player when moving forward/turning
        const timeSinceManual = performance.now() - camOrbit.lastManualRotateTime;
        if (
          autoFollowCameraRef.current &&
          !isDraggingCamera &&
          timeSinceManual > 1400 &&
          cameraViewModeRef.current !== 'sky'
        ) {
          const behindAzimuth = inputAngle + Math.PI;
          const azDiff = normalizeAngle(behindAzimuth - camOrbit.targetAzimuth);
          // Gently align behind character, stronger when turning left/right
          camOrbit.targetAzimuth += azDiff * Math.min(1, dt * 1.85);
        }
      } else if (autoTarget) {
        // Auto-Explore Navigation: smoothly steer toward the target resident's live 3D position
        let destX = autoTarget.x;
        let destZ = autoTarget.z;
        let lookAtX = destX;
        let lookAtZ = destZ;

        if (autoTarget.targetId) {
          const targetRig = aiRigs[autoTarget.targetId];
          const targetChar = charactersRef.current.find((c) => c.id === autoTarget.targetId);
          if (targetRig) {
            lookAtX = targetRig.group.position.x;
            lookAtZ = targetRig.group.position.z;
          } else if (targetChar) {
            lookAtX = targetChar.currentPosition.x;
            lookAtZ = targetChar.currentPosition.z;
          }
          const angleFromTarget = Math.atan2(playerState.x - lookAtX, playerState.z - lookAtZ);
          destX = lookAtX + Math.sin(angleFromTarget) * 1.55;
          destZ = lookAtZ + Math.cos(angleFromTarget) * 1.55;
        }

        tapMarker.position.set(lookAtX, 0.08, lookAtZ);
        tapMarkerMat.opacity = 0.85;
        tapMarker.scale.setScalar(1 + Math.sin(elapsed * 7) * 0.14);

        const dx = destX - playerState.x;
        const dz = destZ - playerState.z;
        const dist = Math.hypot(dx, dz);
        const autoKey =
          autoTarget.targetId || `${Math.round(autoTarget.x)}_${Math.round(autoTarget.z)}`;

        if (dist > 0.35) {
          const arrivalFactor = THREE.MathUtils.clamp(dist / 1.4, 0.3, 1.0);
          const targetSpeed = baseWalkSpeed * 0.92 * arrivalFactor;
          desiredVx = (dx / dist) * targetSpeed;
          desiredVz = (dz / dist) * targetSpeed;
          playerState.rotationY = Math.atan2(dx, dz);
        } else {
          // Face the resident upon arrival and notify App.tsx
          playerState.rotationY = Math.atan2(lookAtX - playerState.x, lookAtZ - playerState.z);
          if (playerState.lastReachedAutoKey !== autoKey) {
            playerState.lastReachedAutoKey = autoKey;
            callbacksRef.current.onPlayerAutoTargetReached?.(autoTarget.targetId);
          }
        }
      } else if (playerState.hasTapTarget) {
        playerState.lastReachedAutoKey = '';
        // Automatically route across the Golden Horizon Suspension Bridge if tapping from one city to the other!
        let stepTargetX = playerState.targetX;
        let stepTargetZ = playerState.targetZ;
        if (playerState.x < 58 && playerState.targetX > 64 && Math.abs(playerState.z) > 4.2) {
          stepTargetX = 58;
          stepTargetZ = 0;
        } else if (playerState.x >= 56 && playerState.x < 138 && playerState.targetX > 140) {
          stepTargetX = 142;
          stepTargetZ = THREE.MathUtils.clamp(playerState.targetZ, -3.6, 3.6);
        } else if (playerState.x > 140 && playerState.targetX < 134 && Math.abs(playerState.z) > 4.2) {
          stepTargetX = 140;
          stepTargetZ = 0;
        } else if (playerState.x <= 142 && playerState.x > 60 && playerState.targetX < 56) {
          stepTargetX = 55;
          stepTargetZ = THREE.MathUtils.clamp(playerState.targetZ, -3.6, 3.6);
        }

        const dx = stepTargetX - playerState.x;
        const dz = stepTargetZ - playerState.z;
        const dist = Math.hypot(dx, dz);
        const totalDist = Math.hypot(playerState.targetX - playerState.x, playerState.targetZ - playerState.z);
        if (totalDist > 0.18 && dist > 0.05) {
          // Smooth arrival slowdown within the final 1.2m radius
          const arrivalFactor = THREE.MathUtils.clamp(totalDist / 1.2, 0.22, 1.0);
          const targetSpeed = baseWalkSpeed * arrivalFactor;
          desiredVx = (dx / dist) * targetSpeed;
          desiredVz = (dz / dist) * targetSpeed;
          playerState.rotationY = Math.atan2(dx, dz);
          tapMarker.scale.setScalar(1 + Math.sin(elapsed * 8) * 0.12);
        } else {
          playerState.hasTapTarget = false;
          tapMarkerMat.opacity = 0;
        }
      } else {
        tapMarkerMat.opacity = THREE.MathUtils.lerp(tapMarkerMat.opacity, 0, 0.1);
      }

      const sitTarget = playerSittingSpotRef.current;
      let playerIsSittingNow = false;
      let playerLookDelta: number | null = null;
      const playerRidingVehicle = isRidingCyberCarRef.current || isRidingBusRef.current;

      if (
        !playerRidingVehicle &&
        (Math.hypot(moveX, moveY) > 0.08 || playerState.isJumping || playerState.slideTimer > 0)
      ) {
        if (sitTarget) {
          callbacksRef.current.onPlayerStandUp?.();
        }
      }

      if (
        !playerRidingVehicle &&
        sitTarget &&
        !playerState.fastTravel.active &&
        Math.hypot(moveX, moveY) <= 0.08 &&
        !playerState.isJumping &&
        playerState.slideTimer <= 0
      ) {
        const dxSit = sitTarget.x - playerState.x;
        const dzSit = sitTarget.z - playerState.z;
        const distSit = Math.hypot(dxSit, dzSit);
        if (distSit > 0.24) {
          const arrivalFactor = THREE.MathUtils.clamp(distSit / 1.2, 0.28, 1.0);
          const targetSpeed = baseWalkSpeed * 0.9 * arrivalFactor;
          desiredVx = (dxSit / distSit) * targetSpeed;
          desiredVz = (dzSit / distSit) * targetSpeed;
          playerState.rotationY = Math.atan2(dxSit, dzSit);
        } else {
          playerState.x = THREE.MathUtils.lerp(playerState.x, sitTarget.x, 1 - Math.exp(-14 * dt));
          playerState.z = THREE.MathUtils.lerp(playerState.z, sitTarget.z, 1 - Math.exp(-14 * dt));
          playerState.vx = 0;
          playerState.vz = 0;
          playerState.hasTapTarget = false;
          tapMarkerMat.opacity = 0;
          playerState.rotationY = sitTarget.rotationY;
          playerIsSittingNow = true;
        }
      }

      // Exponential velocity damping so character accelerates and decelerates realistically
      if (!playerState.fastTravel.active && !playerIsSittingNow && !playerRidingVehicle) {
        const accelRate = playerState.slideTimer > 0 ? 18 : playerState.isJumping ? 8.5 : 13.5;
        const velSmooth = 1 - Math.exp(-accelRate * dt);
        playerState.vx = THREE.MathUtils.lerp(playerState.vx, desiredVx, velSmooth);
        playerState.vz = THREE.MathUtils.lerp(playerState.vz, desiredVz, velSmooth);
      }

      const playerSpeed = Math.hypot(playerState.vx, playerState.vz);
      if (!playerState.fastTravel.active && !playerRidingVehicle && playerSpeed > 0.02) {
        const nextX = playerState.x + playerState.vx * dt;
        const nextZ = playerState.z + playerState.vz * dt;
        const clampedNext = clampToWalkableWorld(nextX, nextZ);
        playerState.x = clampedNext.x;
        playerState.z = clampedNext.z;

        // Subtle footstep dust when sprinting fast on the ground
        if (!playerState.isJumping && playerSpeed > 7.4 && Math.random() < 0.28) {
          emitLocomotionDust(
            playerState.x,
            getBridgeSurfaceElevation(playerState.x, playerState.z),
            playerState.z,
            1,
            0.25
          );
        }
      }

      // Track which district Johnny is currently exploring (Visions City, Bridge, J-Tech City, Shinobi Highway, or Konoha)
      const nextZone:
        | 'gemini_city'
        | 'suspension_bridge'
        | 'neo_horizon'
        | 'shinobi_highway'
        | 'ninja_village' =
        playerState.z < -782
          ? 'ninja_village'
          : playerState.z < -52
          ? 'shinobi_highway'
          : playerState.x > 136
          ? 'neo_horizon'
          : playerState.x >= 56
          ? 'suspension_bridge'
          : 'gemini_city';
      if (nextZone !== explorerZoneRef.current) {
        explorerZoneRef.current = nextZone;
        setExplorerZone(nextZone);
      }

      ninjaVillageBuild.updateAnimations(elapsed, phase === 'night', weatherWetness);

      // Vertical Jump & Gravity Physics (Skipped while in controlled 3D Bridge Hyper-Glide Fast Travel)
      if (
        !playerState.fastTravel.active &&
        (playerState.isJumping || playerState.y > 0 || playerState.vy !== 0)
      ) {
        playerState.y += playerState.vy * dt;
        playerState.vy -= 22.0 * dt; // Crisp athletic gravity
        if (playerState.y <= 0) {
          playerState.y = 0;
          playerState.vy = 0;
          playerState.isJumping = false;
          playerState.jumpsRemaining = 2;
          playerState.squashY = 0.82; // Landing compression spring
          spawnJumpShockwave(playerState.x, 0, playerState.z, '#fbbf24');
          emitLocomotionDust(playerState.x, 0, playerState.z, 6, 0.48);
        }
      }

      // Animate Jump Shockwave Ring & Locomotion Dust Trail
      if (jumpRingMat.opacity > 0.01) {
        jumpRingScale += dt * 4.2;
        jumpRingMesh.scale.setScalar(jumpRingScale);
        jumpRingMat.opacity = Math.max(0, jumpRingMat.opacity - dt * 2.4);
      }
      const dAttr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
      const dArr = dAttr.array as Float32Array;
      let dustUpdated = false;
      for (let i = 0; i < dustPoolCount; i++) {
        if (dustLife[i] > 0) {
          dustLife[i] -= dt * 2.1;
          if (dustLife[i] <= 0) {
            dArr[i * 3 + 1] = -999;
          } else {
            dArr[i * 3] += dustVelocities[i * 3] * dt;
            dArr[i * 3 + 1] += dustVelocities[i * 3 + 1] * dt;
            dArr[i * 3 + 2] += dustVelocities[i * 3 + 2] * dt;
          }
          dustUpdated = true;
        }
      }
      if (dustUpdated) dAttr.needsUpdate = true;

      // Squash & Stretch recovery + Realistic Turn Banking
      playerState.squashY = THREE.MathUtils.lerp(playerState.squashY, 1.0, 1 - Math.exp(-14 * dt));
      const playerMoveIntensity = THREE.MathUtils.clamp(playerSpeed / baseWalkSpeed, 0, 1.38);
      const playerIsMoving = playerSpeed > 0.18;

      const bridgeSurfaceY = getBridgeSurfaceElevation(playerState.x, playerState.z);
      playerRig.group.position.set(playerState.x, bridgeSurfaceY + playerState.y, playerState.z);
      const playerRotDiff = normalizeAngle(playerState.rotationY - playerRig.group.rotation.y);
      playerRig.group.rotation.y += playerRotDiff * (1 - Math.exp(-13 * dt));

      // Bank/Lean character body into turns proportionally to turn rate & speed
      const targetBank = THREE.MathUtils.clamp(
        -playerRotDiff * (playerSpeed / baseWalkSpeed) * 0.24,
        -0.22,
        0.22
      );
      playerState.turnBankAngle = THREE.MathUtils.lerp(
        playerState.turnBankAngle,
        targetBank,
        1 - Math.exp(-10 * dt)
      );
      playerRig.group.rotation.z = playerState.turnBankAngle;
      playerRig.pelvisGroup.scale.set(
        1 / Math.sqrt(playerState.squashY),
        playerState.squashY,
        1 / Math.sqrt(playerState.squashY)
      );

      const sitPartnerId = playerSittingSpotRef.current?.partnerId;
      if (playerIsSittingNow && sitPartnerId && aiRigs[sitPartnerId]) {
        const partnerPos = aiRigs[sitPartnerId].group.position;
        const angToPartner = Math.atan2(
          partnerPos.x - playerRig.group.position.x,
          partnerPos.z - playerRig.group.position.z
        );
        playerLookDelta = normalizeAngle(angToPartner - playerRig.group.rotation.y);
      }

      if (playerAnimationManager) {
        playerAnimationManager.update(dt);
        const isMoving = playerIsMoving && !playerIsSittingNow;
        if (isMoving && playerAnimationManager.hasClip('walking')) {
          if (
            playerAnimationManager.getPlaybackState().activeClipName !== 'walking'
          ) {
            playerAnimationManager.play('walking', {
              loopMode: 'repeat',
              speed: Math.max(0.8, Math.min(1.8, playerSpeed / baseWalkSpeed)),
              crossFadeSec: 0.15,
            });
          }
        } else if (!isMoving && playerAnimationManager.hasClip('idle')) {
          if (
            playerAnimationManager.getPlaybackState().activeClipName !== 'idle'
          ) {
            playerAnimationManager.play('idle', {
              loopMode: 'repeat',
              speed: 1.0,
              crossFadeSec: 0.15,
            });
          }
        }
      } else {
        animateHumanoidRig({
          rig: playerRig,
          isMoving: playerIsMoving && !playerIsSittingNow,
          moveIntensity: playerIsSittingNow ? 0 : playerMoveIntensity,
          isJumping: playerState.isJumping,
          verticalVelocity: playerState.vy,
          isSliding: playerState.slideTimer > 0,
          isTalking: Boolean(playerActiveBubbleRef.current),
          isSitting: playerIsSittingNow,
          lookTargetAngleDelta: playerLookDelta,
          elapsedTime: elapsed,
          deltaTime: dt,
          isSelected: false,
          emote: playerEmoteRef.current,
        });
      }
      updateHumanoidRigAppearance(playerRig, {
        skinColor: explorerRef.current.skinColor,
        outfitColor: explorerRef.current.outfitColor,
        accentColor: explorerRef.current.secondaryColor || '#38bdf8',
        pantsColor: explorerRef.current.pantsColor || '#0f172a',
        shoesColor: explorerRef.current.shoesColor || '#f59e0b',
        hairColor: explorerRef.current.hairColor,
        outfitStyle: explorerRef.current.outfitStyle || 'cyber_explorer',
        headgear: explorerRef.current.headgear || 'visor',
        backGear: explorerRef.current.backGear || 'jetpack',
      });

      // B2. Animate Floating Sea Water Waves, Flowing Scenic Rivers, Shoreline Foam, Harbor Sailboats & Forest Breeze
      waterNormalTex.offset.x = (elapsed * 0.024) % 1;
      waterNormalTex.offset.y = (elapsed * 0.018) % 1;
      riverWaterTex.offset.y = -(elapsed * 0.16) % 1;
      riverWaterTex.offset.x = Math.sin(elapsed * 0.8) * 0.04;
      if (frameCounter % 2 === 0) {
        for (let i = 0; i < waterPosAttr.count; i++) {
          const wx = waterBaseXZ[i * 2];
          const wz = waterBaseXZ[i * 2 + 1];
          waterPosArr[i * 3 + 1] =
            Math.sin(wx * 0.08 + elapsed * 1.6) * 0.14 +
            Math.cos(wz * 0.07 + elapsed * 1.3) * 0.12;
        }
        waterPosAttr.needsUpdate = true;

        // Gentle shoreward swells across South Harbor Beach turquoise coastal water
        for (let i = 0; i < southHarborWaterPosAttr.count; i++) {
          const meta = shWaterMeta[i];
          const swell =
            Math.sin(meta.rad * 0.34 - elapsed * 1.85 + Math.sin(meta.ang * 3.0) * 0.7) * 0.068 +
            Math.cos(meta.ang * 5.0 + elapsed * 1.15) * 0.032;
          southHarborWaterPosArr[i * 3 + 1] = meta.baseY + swell * meta.waveAmp;
        }
        southHarborWaterPosAttr.needsUpdate = true;
      }

      // Shoreline white sea-foam rings + South Harbor Beach contoured lapping surf ribbons
      const foamWave1 = Math.sin(elapsed * 1.7);
      const foamWave2 = Math.cos(elapsed * 1.7);
      foamRing1.scale.setScalar(1 + foamWave1 * 0.012);
      foamRingMat1.opacity = 0.42 + (foamWave1 + 1) * 0.18;
      foamRing2.scale.setScalar(1 + foamWave2 * 0.014);
      foamRingMat2.opacity = 0.28 + (foamWave2 + 1) * 0.15;
      neoFoamRing1.scale.setScalar(1 + foamWave1 * 0.012);
      seaFoamLaceTex.offset.x = (elapsed * 0.018) % 1;
      updateCoastalFoamRibbons(elapsed);

      // Animate Bridge Speed-Boost Energy Rings & Project Clickable 3D Bridge Tag
      bridgeSpeedRings.forEach((ring, rIdx) => {
        const distToPlayer = Math.abs(playerState.x - ring.position.x);
        const targetScale =
          playerState.fastTravel.active && distToPlayer < 14
            ? 1.28 + Math.sin(elapsed * 14 + rIdx) * 0.12
            : 1.0 + Math.sin(elapsed * 2.5 + rIdx * 0.9) * 0.04;
        ring.scale.setScalar(THREE.MathUtils.lerp(ring.scale.x, targetScale, 0.16));
      });

      // Animate Second City (J-Tech City) Holographic Gyroscopes, Floating Crystals & Synthwave Pulse
      const neoPulse = 0.88 + Math.sin(elapsed * 2.6) * 0.24;
      neoPulseMats.forEach((m, idx) => {
        m.emissiveIntensity =
          (isNightOrSunset ? 1.35 : 0.95) * (0.85 + Math.sin(elapsed * 2.2 + idx * 0.8) * 0.2);
      });
      neoSpinningObjects.forEach((item, idx) => {
        item.mesh.rotation.y += item.speedY * dt;
        if (item.speedX) {
          item.mesh.rotation.x += item.speedX * dt;
        }
        if (item.baseY !== undefined && item.bobAmp !== undefined) {
          item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.1 + idx) * item.bobAmp * neoPulse;
        }
      });

      // Harbor Sailboats floating & pitching gently on the sea waves
      harborBoats.forEach((boat, idx) => {
        boat.position.y = -0.76 + Math.sin(elapsed * 1.8 + idx * 1.4) * 0.12;
        boat.rotation.z = Math.sin(elapsed * 1.4 + idx) * 0.05;
        boat.rotation.x = Math.cos(elapsed * 1.2 + idx) * 0.035;
      });

      // =======================================================================================
      // 5A-LIGHTS. ANIMATE 3D TRAFFIC LIGHTS 🚦⛔ & INTERSECTION RED-LIGHT VEHICLE STOPPING
      // =======================================================================================
      const trafficCycle = elapsed % 26.0;
      const currentTrafficPhase: 'ns_green' | 'ns_yellow' | 'ew_green' | 'ew_yellow' =
        trafficCycle < 10.0
          ? 'ns_green'
          : trafficCycle < 13.0
          ? 'ns_yellow'
          : trafficCycle < 23.0
          ? 'ew_green'
          : 'ew_yellow';

      if (currentTrafficPhase !== trafficSignalPhaseRef.current) {
        trafficSignalPhaseRef.current = currentTrafficPhase;
        setTrafficSignalPhase(currentTrafficPhase);
      }

      for (let tIdx = 0; tIdx < trafficSignalVisuals.length; tIdx++) {
        const tl = trafficSignalVisuals[tIdx];
        const isGreen =
          (tl.axis === 'ns' && currentTrafficPhase === 'ns_green') ||
          (tl.axis === 'ew' && currentTrafficPhase === 'ew_green');
        const isYellow =
          (tl.axis === 'ns' && currentTrafficPhase === 'ns_yellow') ||
          (tl.axis === 'ew' && currentTrafficPhase === 'ew_yellow');
        const isRed = !isGreen && !isYellow;

        tl.redLensMat.emissiveIntensity = isRed ? 2.8 : 0.08;
        tl.yellowLensMat.emissiveIntensity = isYellow ? 2.6 : 0.08;
        tl.greenLensMat.emissiveIntensity = isGreen ? 2.8 : 0.08;
        tl.pedSignalMat.emissiveIntensity = isRed ? 2.2 : 0.15;
      }

      // Helper: Returns true if a vehicle at (vx, vz) heading along (dirX, dirZ) should halt at a Red/Yellow 3D Traffic Light Stop Bar!
      const shouldVehicleStopForTrafficLight = (
        vx: number,
        vz: number,
        dirX: number,
        dirZ: number
      ): boolean => {
        const isMovingNS = Math.abs(dirZ) >= Math.abs(dirX);
        const lightIsRedOrYellow = isMovingNS
          ? currentTrafficPhase !== 'ns_green'
          : currentTrafficPhase !== 'ew_green';
        if (!lightIsRedOrYellow) return false;

        for (let i = 0; i < signalIntersections.length; i++) {
          const inter = signalIntersections[i];
          const toIntX = inter.x - vx;
          const toIntZ = inter.z - vz;
          const distToCenter = Math.hypot(toIntX, toIntZ);
          // Check if vehicle is 3.1m..7.8m upstream of the intersection center and heading toward it
          if (distToCenter > 3.1 && distToCenter < 7.8) {
            const dotForward = (toIntX * dirX + toIntZ * dirZ) / distToCenter;
            if (dotForward > 0.78) {
              return true;
            }
          }
        }
        return false;
      };

      // =======================================================================================
      // 5A-CAR. ANIMATE CYBERPUNK SUPERCAR ("CYBER-VALKYRIE GT")
      //         Autopilot follows Stage 1 GPS waypoints cleanly; Manual override cancels Autopilot!
      // =======================================================================================
      const targetGullwingOpen =
        cyberCarDoorsOpenRef.current || (!isCyberCarMovingRef.current && carGullwingOpenAmount > 0.05)
          ? cyberCarDoorsOpenRef.current
            ? 1.0
            : 0.0
          : 0.0;
      carGullwingOpenAmount = THREE.MathUtils.lerp(
        carGullwingOpenAmount,
        targetGullwingOpen,
        1 - Math.exp(-3.5 * dt)
      );
      leftGullwingPivot.rotation.z = -carGullwingOpenAmount * 1.15;
      rightGullwingPivot.rotation.z = carGullwingOpenAmount * 1.15;
      carCanopyMat.opacity = isRidingCyberCarRef.current ? 0.32 : 0.68;

      carPrevSpeed = carCurrentSpeed;
      let carWaitingAtTrafficLight = false;

      // Autopilot Waypoint & Stuck Tracking Refs inside animation scope
      const wState = dreamCruiserGroup.userData as {
        autopilotToken?: number;
        autopilotCursor?: number;
        stuckCheckTimer?: number;
        stuckLastX?: number;
        stuckLastZ?: number;
      };

      const hasStickInput = Math.hypot(moveX, moveY) > 0.08;
      if (isRidingCyberCarRef.current && hasStickInput && isCarAutopilotActiveRef.current) {
        // Any manual joystick / WASD steering or acceleration immediately cancels Autopilot!
        callbacksRef.current.onStopCarAutopilot?.('manual_override');
        cyberCarDriveModeRef.current = 'manual';
        setCyberCarDriveMode('manual');
        setIsCyberCarMoving(true);
        isCyberCarMovingRef.current = true;
        setCyberCarDestLabel('Manual Steering (Autopilot Cancelled)');
      }

      const isAutopilotDriving =
        isRidingCyberCarRef.current && isCarAutopilotActiveRef.current;

      const canCyberCarMoveNow =
        isRidingCyberCarRef.current &&
        (isCyberCarMovingRef.current || isAutopilotDriving);

      const isManualCarSteer =
        canCyberCarMoveNow && !isAutopilotDriving && (hasStickInput || cyberCarDriveModeRef.current === 'manual');

      const applyCarWorldBoundsAndObstacles = (nx: number, nz: number): { x: number; z: number } => {
        const c1 = clampToWalkableWorld(nx, nz, 0.95);
        const c2 = resolveVehicleWorldCollision(c1.x, c1.z, 1.05);
        return { x: c2.x, z: c2.z };
      };

      if (!canCyberCarMoveNow) {
        // Car is PARKED / STOPPED — smoothly brake to 0 and hold position!
        carCurrentSpeed = THREE.MathUtils.lerp(carCurrentSpeed, 0, 1 - Math.exp(-10 * dt));
        carSteerAngle = THREE.MathUtils.lerp(carSteerAngle, 0, 1 - Math.exp(-8 * dt));
        wState.stuckCheckTimer = 0;
      } else if (isManualCarSteer) {
        if (hasStickInput && cyberCarDriveModeRef.current !== 'manual') {
          cyberCarDriveModeRef.current = 'manual';
          setCyberCarDriveMode('manual');
          setCyberCarDestLabel('Manual Steering (Joystick / WASD Active)');
        }
        if (hasStickInput) {
          const steerInputAngle = Math.atan2(moveX, moveY) + camOrbit.azimuth;
          const throttleMag = Math.min(1.4, Math.hypot(moveX, moveY) * sprintBonus);
          const targetManualSpeed = 15.6 * throttleMag;
          carCurrentSpeed = THREE.MathUtils.lerp(
            carCurrentSpeed,
            targetManualSpeed,
            1 - Math.exp(-6.5 * dt)
          );
          const stepMove = carCurrentSpeed * dt;
          const nextCarX =
            dreamCruiserGroup.position.x + Math.sin(steerInputAngle) * stepMove;
          const nextCarZ =
            dreamCruiserGroup.position.z + Math.cos(steerInputAngle) * stepMove;
          const safeCar = applyCarWorldBoundsAndObstacles(nextCarX, nextCarZ);

          dreamCruiserGroup.position.x = safeCar.x;
          dreamCruiserGroup.position.z = safeCar.z;
          dreamCruiserGroup.position.y =
            getBridgeSurfaceElevation(safeCar.x, safeCar.z) + 0.05;

          const yawDiff = normalizeAngle(steerInputAngle - dreamCruiserGroup.rotation.y);
          dreamCruiserGroup.rotation.y += yawDiff * (1 - Math.exp(-8.5 * dt));
          carSteerAngle = THREE.MathUtils.lerp(
            carSteerAngle,
            THREE.MathUtils.clamp(yawDiff * 0.75, -0.48, 0.48),
            1 - Math.exp(-10 * dt)
          );
          carRoll = THREE.MathUtils.lerp(
            carRoll,
            THREE.MathUtils.clamp(-yawDiff * 0.16, -0.09, 0.09),
            1 - Math.exp(-9 * dt)
          );
        } else {
          // Manual mode with no stick input -> smooth coasting deceleration
          carCurrentSpeed = THREE.MathUtils.lerp(carCurrentSpeed, 0, 1 - Math.exp(-7 * dt));
          carSteerAngle = THREE.MathUtils.lerp(carSteerAngle, 0, 1 - Math.exp(-8 * dt));
          if (carCurrentSpeed > 0.08) {
            const stepMove = carCurrentSpeed * dt;
            const safeCar = applyCarWorldBoundsAndObstacles(
              dreamCruiserGroup.position.x + Math.sin(dreamCruiserGroup.rotation.y) * stepMove,
              dreamCruiserGroup.position.z + Math.cos(dreamCruiserGroup.rotation.y) * stepMove
            );
            dreamCruiserGroup.position.x = safeCar.x;
            dreamCruiserGroup.position.z = safeCar.z;
            dreamCruiserGroup.position.y =
              getBridgeSurfaceElevation(safeCar.x, safeCar.z) + 0.05;
          }
        }
      } else if (isAutopilotDriving) {
        // STAGE 2 AUTOPILOT: Follow Stage 1 GPS Route Waypoints with Corner Slowdown,
        // Red Traffic Light Compliance, Pedestrian/Bus Avoidance & Road Obstacle Safety!
        const gpsRoute = activeGpsRouteRef.current;
        if (!gpsRoute || gpsRoute.vehicleUnavailableReason || gpsRoute.waypoints.length === 0) {
          callbacksRef.current.onStopCarAutopilot?.('user_stopped');
          setIsCyberCarMoving(false);
          isCyberCarMovingRef.current = false;
          carCurrentSpeed = 0;
        } else {
          if (!isCyberCarMovingRef.current) {
            setIsCyberCarMoving(true);
            isCyberCarMovingRef.current = true;
            setCyberCarDoorsOpen(false);
            cyberCarDoorsOpenRef.current = false;
          }

          if (wState.autopilotToken !== gpsRoute.calculatedAtMs) {
            wState.autopilotToken = gpsRoute.calculatedAtMs;
            wState.autopilotCursor = gpsRoute.waypoints.length > 1 ? 1 : 0;
            wState.stuckCheckTimer = 0;
            wState.stuckLastX = dreamCruiserGroup.position.x;
            wState.stuckLastZ = dreamCruiserGroup.position.z;
          }

          let cursor = Math.min(
            wState.autopilotCursor ?? 0,
            gpsRoute.waypoints.length - 1
          );
          const cx = dreamCruiserGroup.position.x;
          const cz = dreamCruiserGroup.position.z;

          // Advance through intermediate waypoints smoothly before reaching the end
          while (cursor < gpsRoute.waypoints.length - 1) {
            const wp = gpsRoute.waypoints[cursor];
            if (Math.hypot(wp.x - cx, wp.z - cz) < 2.25) {
              cursor += 1;
            } else {
              break;
            }
          }
          wState.autopilotCursor = cursor;

          const targetWp = gpsRoute.waypoints[cursor];
          const carDx = targetWp.x - cx;
          const carDz = targetWp.z - cz;
          const carDist = Math.hypot(carDx, carDz);
          const isFinalWp = cursor >= gpsRoute.waypoints.length - 1;

          if (isFinalWp && carDist <= 2.35) {
            // Arrived safely near destination -> park smoothly!
            carCurrentSpeed = 0;
            carSteerAngle = 0;
            setIsCyberCarMoving(false);
            isCyberCarMovingRef.current = false;
            callbacksRef.current.onStopCarAutopilot?.('arrived');
            setCyberCarDestLabel(`Arrived at ${gpsRoute.destination.shortName}`);
            setCyberCarTelemetry({ speedKmh: 0, gear: 'P', trafficLightWait: false });
          } else {
            const baseDirX = carDx / Math.max(0.001, carDist);
            const baseDirZ = carDz / Math.max(0.001, carDist);
            const desiredBaseYaw = Math.atan2(baseDirX, baseDirZ);
            const baseYawDiff = normalizeAngle(desiredBaseYaw - dreamCruiserGroup.rotation.y);

            // 1) Road-type & curvature target speed
            let desiredCruiseSpeed = computeAutopilotTargetSpeed({
              x: cx,
              z: cz,
              waypoints: gpsRoute.waypoints,
              waypointCursor: cursor,
              headingYawDiffRad: baseYawDiff,
            });

            // 2) Red Traffic Light compliance
            carWaitingAtTrafficLight = shouldVehicleStopForTrafficLight(cx, cz, baseDirX, baseDirZ);
            if (carWaitingAtTrafficLight) {
              desiredCruiseSpeed = 0;
            }

            // 3) Dynamic Entity Avoidance: Bus & Pedestrians ahead in lane
            let lateralAvoidBias = 0;
            let entityYieldHold = false;

            const busDx = busGroup.position.x - cx;
            const busDz = busGroup.position.z - cz;
            const busForward = busDx * baseDirX + busDz * baseDirZ;
            const busSide = busDx * -baseDirZ + busDz * baseDirX;
            if (busForward > 0.5 && busForward < 11.0 && Math.abs(busSide) < 3.1) {
              if (busForward < 6.0) {
                desiredCruiseSpeed = 0;
                entityYieldHold = true;
              } else {
                desiredCruiseSpeed = Math.min(desiredCruiseSpeed, (busForward - 5.5) * 1.35);
                if (Math.abs(busSide) < 2.2) {
                  lateralAvoidBias += busSide >= 0 ? -0.32 : 0.32;
                }
              }
            }

            const chars = charactersRef.current;
            for (let ci = 0; ci < chars.length; ci++) {
              const ch = chars[ci];
              if (ch.isInsideHouse || busPassengersRef.current.includes(ch.id)) continue;
              const liveRig = aiRigs[ch.id];
              const px = liveRig ? liveRig.group.position.x : ch.currentPosition.x;
              const pz = liveRig ? liveRig.group.position.z : ch.currentPosition.z;
              const pDx = px - cx;
              const pDz = pz - cz;
              const pFwd = pDx * baseDirX + pDz * baseDirZ;
              const pSide = pDx * -baseDirZ + pDz * baseDirX;
              if (pFwd > 0.3 && pFwd < 7.0 && Math.abs(pSide) < 2.1) {
                if (pFwd < 3.8 && Math.abs(pSide) < 1.35) {
                  desiredCruiseSpeed = 0;
                  entityYieldHold = true;
                } else {
                  desiredCruiseSpeed = Math.min(desiredCruiseSpeed, 3.4);
                  lateralAvoidBias += pSide >= 0 ? -0.26 : 0.26;
                }
              }
            }

            lateralAvoidBias = THREE.MathUtils.clamp(lateralAvoidBias, -0.45, 0.45);
            const rightNormalX = -baseDirZ;
            const rightNormalZ = baseDirX;
            const steerDirX = baseDirX + rightNormalX * lateralAvoidBias;
            const steerDirZ = baseDirZ + rightNormalZ * lateralAvoidBias;
            const steerMag = Math.hypot(steerDirX, steerDirZ) || 1;
            const dirX = steerDirX / steerMag;
            const dirZ = steerDirZ / steerMag;

            const isDecelerating = desiredCruiseSpeed < carCurrentSpeed;
            carCurrentSpeed = THREE.MathUtils.lerp(
              carCurrentSpeed,
              desiredCruiseSpeed,
              1 - Math.exp((isDecelerating ? -8.5 : -4.6) * dt)
            );

            const stepMove = Math.min(carDist, Math.max(0, carCurrentSpeed) * dt);
            const rawNextX = cx + dirX * stepMove;
            const rawNextZ = cz + dirZ * stepMove;
            let safeCar = applyCarWorldBoundsAndObstacles(rawNextX, rawNextZ);

            // Stuck recovery guard: if unobstructed yet barely moving, guide gently back to nearest road centerline
            if (!carWaitingAtTrafficLight && !entityYieldHold && desiredCruiseSpeed > 2.4) {
              wState.stuckCheckTimer = (wState.stuckCheckTimer ?? 0) + dt;
              if ((wState.stuckCheckTimer ?? 0) >= 1.1) {
                const movedOverWindow = Math.hypot(
                  safeCar.x - (wState.stuckLastX ?? cx),
                  safeCar.z - (wState.stuckLastZ ?? cz)
                );
                if (movedOverWindow < 0.25) {
                  const roadProj = findNearestRoadProjection(safeCar.x, safeCar.z, {
                    vehicleOnly: true,
                  });
                  if (roadProj && roadProj.distFromPoint > 0.3) {
                    const rx = roadProj.projX - safeCar.x;
                    const rz = roadProj.projZ - safeCar.z;
                    const rLen = Math.hypot(rx, rz) || 1;
                    safeCar = applyCarWorldBoundsAndObstacles(
                      safeCar.x + (rx / rLen) * Math.min(1.5, rLen),
                      safeCar.z + (rz / rLen) * Math.min(1.5, rLen)
                    );
                  }
                }
                wState.stuckCheckTimer = 0;
                wState.stuckLastX = safeCar.x;
                wState.stuckLastZ = safeCar.z;
              }
            } else {
              wState.stuckCheckTimer = 0;
              wState.stuckLastX = safeCar.x;
              wState.stuckLastZ = safeCar.z;
            }

            dreamCruiserGroup.position.x = safeCar.x;
            dreamCruiserGroup.position.z = safeCar.z;
            dreamCruiserGroup.position.y =
              getBridgeSurfaceElevation(safeCar.x, safeCar.z) + 0.05;

            const desiredCarYaw = Math.atan2(dirX, dirZ);
            const yawDiff = normalizeAngle(desiredCarYaw - dreamCruiserGroup.rotation.y);
            if (carCurrentSpeed > 0.2) {
              dreamCruiserGroup.rotation.y += yawDiff * (1 - Math.exp(-7.8 * dt));
            }
            carSteerAngle = THREE.MathUtils.lerp(
              carSteerAngle,
              THREE.MathUtils.clamp(yawDiff * 0.72, -0.46, 0.46),
              1 - Math.exp(-9 * dt)
            );
            carRoll = THREE.MathUtils.lerp(
              carRoll,
              THREE.MathUtils.clamp(-yawDiff * 0.14, -0.08, 0.08),
              1 - Math.exp(-8 * dt)
            );
          }
        }
      } else {
        // Fallback Grand Tour loop if Drive pressed in grand_tour mode
        const targetWp: [number, number] = carHighwayWaypoints[carWaypointIndex];
        const carDx = targetWp[0] - dreamCruiserGroup.position.x;
        const carDz = targetWp[1] - dreamCruiserGroup.position.z;
        const carDist = Math.hypot(carDx, carDz);
        if (carDist < 1.8) {
          carWaypointIndex = (carWaypointIndex + 1) % carHighwayWaypoints.length;
        } else {
          const dirX = carDx / carDist;
          const dirZ = carDz / carDist;
          carWaitingAtTrafficLight = shouldVehicleStopForTrafficLight(
            dreamCruiserGroup.position.x,
            dreamCruiserGroup.position.z,
            dirX,
            dirZ
          );
          const isBridgeSpan =
            dreamCruiserGroup.position.x > 52 && dreamCruiserGroup.position.x < 144;
          const desiredCruiseSpeed = carWaitingAtTrafficLight ? 0 : isBridgeSpan ? 15.2 : 11.4;
          carCurrentSpeed = THREE.MathUtils.lerp(
            carCurrentSpeed,
            desiredCruiseSpeed,
            1 - Math.exp((carWaitingAtTrafficLight ? -8.5 : -5.0) * dt)
          );
          const stepMove = Math.min(carDist, carCurrentSpeed * dt);
          const safeCar = applyCarWorldBoundsAndObstacles(
            dreamCruiserGroup.position.x + dirX * stepMove,
            dreamCruiserGroup.position.z + dirZ * stepMove
          );
          dreamCruiserGroup.position.x = safeCar.x;
          dreamCruiserGroup.position.z = safeCar.z;
          dreamCruiserGroup.position.y = getBridgeSurfaceElevation(safeCar.x, safeCar.z) + 0.05;
          const desiredCarYaw = Math.atan2(dirX, dirZ);
          const yawDiff = normalizeAngle(desiredCarYaw - dreamCruiserGroup.rotation.y);
          if (carCurrentSpeed > 0.25) {
            dreamCruiserGroup.rotation.y += yawDiff * (1 - Math.exp(-7.5 * dt));
          }
          carSteerAngle = THREE.MathUtils.lerp(
            carSteerAngle,
            THREE.MathUtils.clamp(yawDiff * 0.72, -0.45, 0.45),
            1 - Math.exp(-9 * dt)
          );
          carRoll = THREE.MathUtils.lerp(
            carRoll,
            THREE.MathUtils.clamp(-yawDiff * 0.14, -0.08, 0.08),
            1 - Math.exp(-8 * dt)
          );
        }
      }

      // Apply Realistic Cyber Car Suspension Pitch, Roll, Wheel Spin, Front Steering Knuckles, Steering Yoke & Active Aero Spoiler!
      const carAccel = (carCurrentSpeed - carPrevSpeed) / Math.max(0.001, dt);
      const targetCarPitch = THREE.MathUtils.clamp(-carAccel * 0.009, -0.04, 0.045);
      carPitch = THREE.MathUtils.lerp(carPitch, targetCarPitch, 1 - Math.exp(-9 * dt));
      if (carCurrentSpeed < 0.2) {
        carRoll = THREE.MathUtils.lerp(carRoll, 0, 1 - Math.exp(-8 * dt));
      }
      carChassisGroup.rotation.x = carPitch;
      carChassisGroup.rotation.z = carRoll;

      const distCamToCar = Math.hypot(
        dreamCruiserGroup.position.x - camOrbit.focusX,
        dreamCruiserGroup.position.z - camOrbit.focusZ
      );
      const isCarNearOrRiding = distCamToCar < 55 || isRidingCyberCarRef.current;

      if (isCarNearOrRiding) {
        // Steer front knuckles & cockpit butterfly yoke
        carSteerGroups[0].rotation.y = carSteerAngle;
        carSteerGroups[1].rotation.y = carSteerAngle;
        carSteeringYokeGroup.rotation.z = -carSteerAngle * 1.65;

        // Spin all 4 treaded wheels proportionally to actual speed
        const carWheelSpinDelta = (carCurrentSpeed * dt) / 0.39;
        for (let w = 0; w < carWheelGroups.length; w++) {
          carWheelGroups[w].rotation.x += carWheelSpinDelta;
        }

        // Active Rear Spoiler Wing deploys at speed (> 6 m/s) or when manually toggled
        const shouldDeployWing = cyberCarWingDeployedRef.current || carCurrentSpeed > 6.5;
        gtWingGroup.position.y = THREE.MathUtils.lerp(
          gtWingGroup.position.y,
          shouldDeployWing ? 0.99 : 0.88,
          1 - Math.exp(-6 * dt)
        );
        gtWingBlade.rotation.x = THREE.MathUtils.lerp(
          gtWingBlade.rotation.x,
          carAccel < -1.2 ? 0.38 : shouldDeployWing ? 0.18 : 0.12,
          1 - Math.exp(-8 * dt)
        );

        // Taillight braking glow & Twin Plasma Exhaust Flames
        const isCarBraking = carAccel < -0.5 || !canCyberCarMoveNow || carWaitingAtTrafficLight;
        carTaillightMat.emissiveIntensity = isCarBraking ? 3.2 : 1.5;
        const showCarFlames = canCyberCarMoveNow && carCurrentSpeed > 0.4;
        const flameScale = THREE.MathUtils.clamp(carCurrentSpeed / 11.0, 0.01, 1.35);
        carExhaustFlames.forEach((flame, fIdx) => {
          if (flame.visible !== showCarFlames) flame.visible = showCarFlames;
          if (showCarFlames) {
            flame.scale.set(
              1,
              flameScale * (0.85 + Math.sin(elapsed * 28 + fIdx) * 0.25),
              1
            );
          }
        });
      } else {
        carExhaustFlames.forEach((flame) => {
          if (flame.visible) flame.visible = false;
        });
      }

      // Throttled Telemetry UI sync for Cyber Car Cockpit
      if (isRidingCyberCarRef.current && frameCounter % 10 === 0) {
        const kmh = Math.round(carCurrentSpeed * 6.8);
        const gear: 'P' | 'D' | 'S+' | 'R' = !isCyberCarMovingRef.current
          ? 'P'
          : kmh > 65
          ? 'S+'
          : 'D';
        setCyberCarTelemetry({
          speedKmh: kmh,
          gear,
          trafficLightWait: carWaitingAtTrafficLight,
        });
      }

      // Contextual Interactions Proximity Detection (Benches/Chairs, Car, Bus)
      if (frameCounter % 8 === 0) {
        let nextType: 'none' | 'seat' | 'car' | 'bus' = 'none';
        let nextSeat: (TwoPlaceSeatCoord & { id: string; spotId?: TwoPlaceSpotId }) | null = null;

        if (
          !isRidingCyberCarRef.current &&
          !isRidingBusRef.current &&
          !playerSittingSpotRef.current
        ) {
          const px = playerState.x;
          const pz = playerState.z;
          const carDist = Math.hypot(
            px - dreamCruiserGroup.position.x,
            pz - dreamCruiserGroup.position.z
          );
          const busDistToPlayer = Math.hypot(
            px - busGroup.position.x,
            pz - busGroup.position.z
          );

          if (carDist <= 4.2) {
            nextType = 'car';
          } else if (busDistToPlayer <= 5.8) {
            nextType = 'bus';
          } else {
            const seat = findNearestSeatForPosition(px, pz, 2.6);
            if (seat) {
              nextType = 'seat';
              nextSeat = seat;
            }
          }
        }

        const contextKey = `${nextType}:${nextSeat?.id || ''}`;
        if (contextualInteractionKeyRef.current !== contextKey) {
          contextualInteractionKeyRef.current = contextKey;
          setContextualInteraction({ type: nextType, seatInfo: nextSeat });
        }
      }

      // If Player is Riding Inside the Cyberpunk Supercar, lock Player into Left Driver Bucket Seat!
      if (isRidingCyberCarRef.current) {
        const carX = dreamCruiserGroup.position.x;
        const carY = dreamCruiserGroup.position.y;
        const carZ = dreamCruiserGroup.position.z;
        const carYaw = dreamCruiserGroup.rotation.y;
        const cosY = Math.cos(carYaw);
        const sinY = Math.sin(carYaw);

        // Left Driver Bucket Seat: local (-0.42, 0.24, -0.18)
        const seatWorldX = carX + -0.42 * cosY + -0.18 * sinY;
        const seatWorldZ = carZ - -0.42 * sinY + -0.18 * cosY;

        playerState.x = seatWorldX;
        playerState.z = seatWorldZ;
        playerState.y = 0.24;
        playerState.vx = Math.sin(carYaw) * carCurrentSpeed;
        playerState.vz = Math.cos(carYaw) * carCurrentSpeed;
        playerState.rotationY = carYaw;
        playerIsSittingNow = true;

        playerRig.group.position.set(seatWorldX, carY + 0.24, seatWorldZ);
        playerRig.group.rotation.y = carYaw;
        playerRig.group.rotation.x = carPitch;
        playerRig.group.rotation.z = carRoll;
        animateHumanoidRig({
          rig: playerRig,
          isMoving: false,
          moveIntensity: 0,
          isJumping: false,
          verticalVelocity: 0,
          isSliding: false,
          isTalking: Boolean(playerActiveBubbleRef.current),
          isSitting: true,
          lookTargetAngleDelta: cyberCarCompanionIdRef.current ? -0.35 : 0,
          elapsedTime: elapsed,
          deltaTime: dt,
          isSelected: false,
          emote: playerEmoteRef.current,
        });
      }

      // =======================================================================================
      // 5B-ANIM. ANIMATE 5-PASSENGER LUXURY TRANSIT BUS (STOP & PARK AT DEPOT, ENGINE ON/OFF,
      //          TRAFFIC LIGHT STOPPING, KNEELING SUSPENSION & STRICT <6.8M NPC BOARDING!)
      // =======================================================================================
      const currentBusWp = busRouteWaypoints[busWaypointIndex];
      const busDx = currentBusWp[0] - busGroup.position.x;
      const busDz = currentBusWp[1] - busGroup.position.z;
      const busDist = Math.hypot(busDx, busDz);
      const matchingBusStop = BUS_STOPS.find((s) => s.waypointIdx === busWaypointIndex);

      // Sync & Animate 3D Bus Stop Visualizer Markers across the 3D Map
      busStopVisualizerGroup.visible = showBusStopMarkersRef.current;
      if (showBusStopMarkersRef.current) {
        for (let mIdx = 0; mIdx < busStopMarkerVisuals.length; mIdx++) {
          const mv = busStopMarkerVisuals[mIdx];
          const distBusToStop = Math.hypot(
            busGroup.position.x - mv.stop.x,
            busGroup.position.z - mv.stop.z
          );
          const isBusAtThisStop = distBusToStop < 5.5 && (busStopTimer > 0 || isBusParkedRef.current);
          const isBusApproachingThisStop =
            matchingBusStop?.id === mv.stop.id && distBusToStop < 16;

          mv.diamondBeacon.rotation.y =
            elapsed * (isBusAtThisStop ? 3.2 : 1.4) + mIdx * 0.8;
          mv.diamondBeacon.position.y =
            4.15 + Math.sin(elapsed * 2.6 + mIdx) * 0.22;
          const ringScale = isBusAtThisStop
            ? 1.12 + Math.sin(elapsed * 7.5) * 0.12
            : isBusApproachingThisStop
            ? 1.05 + Math.sin(elapsed * 4.5) * 0.07
            : 1.0 + Math.sin(elapsed * 2.2 + mIdx) * 0.03;
          mv.bayRing.scale.set(ringScale, ringScale, 1);
          mv.bayRingMat.opacity = isBusAtThisStop
            ? 0.95
            : isBusApproachingThisStop
            ? 0.82
            : 0.58;
          mv.beaconMat.emissiveIntensity = isBusAtThisStop ? 2.4 : 1.35;
        }
      }

      // Trigger bus stop halt when arriving at any of the 6 official Bus Stops
      if (
        !isBusParkedRef.current &&
        isBusEngineOnRef.current &&
        matchingBusStop &&
        busDist < 1.35 &&
        busLastStoppedWaypoint !== busWaypointIndex &&
        busStopTimer <= 0
      ) {
        busLastStoppedWaypoint = busWaypointIndex;
        busStopTimer = 6.2;
        busStopHandledForCurrentHalt = false;
      }

      busPrevSpeed = busCurrentSpeed;
      let busWaitingAtTrafficLight = false;

      // Helper to execute strict-proximity NPC Boarding & Alighting when bus is stopped/parked with doors open
      const runBusStopBoardingAndAlighting = () => {
        const stopInfo =
          matchingBusStop ||
          BUS_STOPS.reduce((best, s) =>
            Math.hypot(s.x - busGroup.position.x, s.z - busGroup.position.z) <
            Math.hypot(best.x - busGroup.position.x, best.z - busGroup.position.z)
              ? s
              : best
          );

        const currentPassengers = [...busPassengersRef.current];
        const exitingIds: string[] = [];
        const stayingIds: string[] = [];

        currentPassengers.forEach((cid) => {
          busRideStopsCountByChar[cid] = (busRideStopsCountByChar[cid] || 0) + 1;
          if (
            busRideStopsCountByChar[cid] >= 2 ||
            (currentPassengers.length >= 4 && exitingIds.length < 2)
          ) {
            exitingIds.push(cid);
            delete busRideStopsCountByChar[cid];
          } else {
            stayingIds.push(cid);
          }
        });

        // Place exiting NPCs right outside the bus door on the sidewalk!
        if (exitingIds.length > 0) {
          const busYaw = busGroup.rotation.y;
          const rightNormalX = Math.cos(busYaw);
          const rightNormalZ = -Math.sin(busYaw);

          exitingIds.forEach((cid, eIdx) => {
            const exitWorld = clampToWalkableWorld(
              busGroup.position.x + rightNormalX * (2.4 + eIdx * 0.75),
              busGroup.position.z + rightNormalZ * (2.4 + eIdx * 0.75) + (eIdx - 0.5) * 0.9
            );
            if (aiRigs[cid]) {
              aiRigs[cid].group.position.set(
                exitWorld.x,
                getBridgeSurfaceElevation(exitWorld.x, exitWorld.z),
                exitWorld.z
              );
              aiRigs[cid].group.rotation.x = 0;
              aiRigs[cid].group.rotation.z = 0;
            }
          });

          callbacksRef.current.onVehicleTransitEvent?.({
            vehicle: 'bus',
            action: 'exit',
            characterIds: exitingIds,
            x: busGroup.position.x + rightNormalX * 2.5,
            z: busGroup.position.z + rightNormalZ * 2.5,
            locationLabel: stopInfo.name,
          });
        }

        // STRICT PROXIMITY CHECK: NPCs can ONLY board the bus if they are physically close to the bus (<= 6.8m)!
        const seatsAvailable = 5 - stayingIds.length;
        const newlyBoarded: string[] = [];
        if (seatsAvailable > 0) {
          const candidates = charactersRef.current
            .filter((c) => {
              if (stayingIds.includes(c.id) || exitingIds.includes(c.id)) return false;
              if (c.id === selectedCharIdRef.current) return false;
              if (isRidingCyberCarRef.current && c.id === cyberCarCompanionIdRef.current)
                return false;
              const distToBus = getCharacterDistToBus(c.id, c.currentPosition);
              return distToBus <= 6.8; // Must be within 6.8m of the bus to board!
            })
            .sort(
              (a, b) =>
                getCharacterDistToBus(a.id, a.currentPosition) -
                getCharacterDistToBus(b.id, b.currentPosition)
            );

          for (let k = 0; k < Math.min(seatsAvailable, candidates.length); k++) {
            const boardChar = candidates[k];
            newlyBoarded.push(boardChar.id);
            busRideStopsCountByChar[boardChar.id] = 0;
          }
        }

        const updatedPassengerList = [...stayingIds, ...newlyBoarded].slice(0, 5);
        busPassengersRef.current = updatedPassengerList;

        if (newlyBoarded.length > 0) {
          callbacksRef.current.onVehicleTransitEvent?.({
            vehicle: 'bus',
            action: 'board',
            characterIds: newlyBoarded,
            x: busGroup.position.x,
            z: busGroup.position.z,
            locationLabel: stopInfo.name,
          });
        }

        const stopIdxInList = BUS_STOPS.findIndex((s) => s.id === stopInfo.id);
        const nextStopObj =
          BUS_STOPS[(stopIdxInList + 1 + BUS_STOPS.length) % BUS_STOPS.length];

        setBusUiStatus({
          passengerIds: updatedPassengerList,
          phase: isBusParkedRef.current ? 'parked_depot' : 'doors_open',
          stopName: isBusParkedRef.current
            ? 'Parked (Engine OFF — Turn ON to Move)'
            : `Stopped at ${stopInfo.name}`,
          activeStopId: isBusParkedRef.current ? null : stopInfo.id,
          nextStopId: nextStopObj?.id || null,
          speedKmh: 0,
        });
      };

      // Case 1: Bus is Parked at Depot or Stopped with Engine OFF -> Hold stationary until user turns Engine ON!
      if (isBusParkedRef.current || !isBusEngineOnRef.current) {
        busCurrentSpeed = THREE.MathUtils.lerp(busCurrentSpeed, 0, 1 - Math.exp(-9 * dt));
        busDoorOpenProgress = THREE.MathUtils.lerp(
          busDoorOpenProgress,
          1,
          1 - Math.exp(-7 * dt)
        );
        busSteerGroups[0].rotation.y = THREE.MathUtils.lerp(busSteerGroups[0].rotation.y, 0, 0.1);
        busSteerGroups[1].rotation.y = THREE.MathUtils.lerp(busSteerGroups[1].rotation.y, 0, 0.1);
        busSteeringWheel.rotation.z = THREE.MathUtils.lerp(busSteeringWheel.rotation.z, 0, 0.1);
        if (!busStopHandledForCurrentHalt && busDoorOpenProgress > 0.6) {
          busStopHandledForCurrentHalt = true;
          runBusStopBoardingAndAlighting();
        }
      } else if (busStopTimer > 0) {
        // Case 2: Bus is temporarily halted at a Bus Stop or on-demand stop
        busStopTimer = Math.max(0, busStopTimer - dt);
        busCurrentSpeed = THREE.MathUtils.lerp(busCurrentSpeed, 0, 1 - Math.exp(-8 * dt));
        busDoorOpenProgress = THREE.MathUtils.lerp(
          busDoorOpenProgress,
          busStopTimer > 0.7 ? 1 : 0,
          1 - Math.exp(-7 * dt)
        );

        // Gently guide any nearby idle NPC within 14m toward the bus doorway so they can walk close enough (<6.8m) to board!
        if (busPassengersRef.current.length < 5) {
          const busYaw = busGroup.rotation.y;
          const doorWorldX = busGroup.position.x + Math.cos(busYaw) * 2.1 + Math.sin(busYaw) * 1.75;
          const doorWorldZ = busGroup.position.z - Math.sin(busYaw) * 2.1 + Math.cos(busYaw) * 1.75;
          charactersRef.current.forEach((c) => {
            if (busPassengersRef.current.includes(c.id)) return;
            if (c.id === selectedCharIdRef.current) return;
            const rig = aiRigs[c.id];
            if (!rig) return;
            const distToDoor = Math.hypot(
              rig.group.position.x - doorWorldX,
              rig.group.position.z - doorWorldZ
            );
            if (distToDoor > 2.2 && distToDoor < 13.5 && !c.isSitting) {
              const stepWalk = Math.min(distToDoor - 1.8, 2.2 * dt);
              rig.group.position.x += ((doorWorldX - rig.group.position.x) / distToDoor) * stepWalk;
              rig.group.position.z += ((doorWorldZ - rig.group.position.z) / distToDoor) * stepWalk;
            }
          });
        }

        if (!busStopHandledForCurrentHalt && busDoorOpenProgress > 0.55) {
          busStopHandledForCurrentHalt = true;
          runBusStopBoardingAndAlighting();
        }

        if (busStopTimer <= 0.05) {
          busWaypointIndex = (busWaypointIndex + 1) % busRouteWaypoints.length;
          const upcomingStop =
            BUS_STOPS.find((s) => s.waypointIdx >= busWaypointIndex) || BUS_STOPS[0];
          setBusUiStatus((prev) => ({
            ...prev,
            phase: 'driving',
            activeStopId: null,
            nextStopId: upcomingStop.id,
            stopName: `En Route → ${upcomingStop.shortName}`,
            speedKmh: 48,
          }));
        }
      } else if (
        isRidingBusRef.current &&
        busDriveModeRef.current === 'manual'
      ) {
        // Case 3: Player is Riding Inside the Bus and Driving Manually with Joystick / WASD!
        busDoorOpenProgress = THREE.MathUtils.lerp(busDoorOpenProgress, 0, 1 - Math.exp(-8 * dt));
        if (Math.hypot(moveX, moveY) > 0.08) {
          const steerInputAngle = Math.atan2(moveX, moveY) + camOrbit.azimuth;
          const throttleMag = Math.min(1.25, Math.hypot(moveX, moveY) * sprintBonus);
          busCurrentSpeed = THREE.MathUtils.lerp(
            busCurrentSpeed,
            9.2 * throttleMag,
            1 - Math.exp(-4.8 * dt)
          );
          const stepMove = busCurrentSpeed * dt;
          const nextBus = clampToWalkableWorld(
            busGroup.position.x + Math.sin(steerInputAngle) * stepMove,
            busGroup.position.z + Math.cos(steerInputAngle) * stepMove,
            0.95
          );
          busGroup.position.x = nextBus.x;
          busGroup.position.z = nextBus.z;
          busGroup.position.y = getBridgeSurfaceElevation(nextBus.x, nextBus.z) + 0.04;

          const busYawDiff = normalizeAngle(steerInputAngle - busGroup.rotation.y);
          busGroup.rotation.y += busYawDiff * (1 - Math.exp(-5.0 * dt));
          const frontSteerAngle = THREE.MathUtils.clamp(busYawDiff * 0.68, -0.44, 0.44);
          busSteerGroups[0].rotation.y = frontSteerAngle;
          busSteerGroups[1].rotation.y = frontSteerAngle;
          busSteeringWheel.rotation.z = -frontSteerAngle * 1.8;

          const busWheelSpin = stepMove / 0.46;
          for (let w = 0; w < busWheelGroups.length; w++) {
            busWheelGroups[w].rotation.x += busWheelSpin;
          }
          busRoll = THREE.MathUtils.lerp(
            busRoll,
            THREE.MathUtils.clamp(-busYawDiff * 0.14, -0.08, 0.08),
            1 - Math.exp(-6.5 * dt)
          );
        } else {
          busCurrentSpeed = THREE.MathUtils.lerp(busCurrentSpeed, 0, 1 - Math.exp(-6 * dt));
          busSteerGroups[0].rotation.y = THREE.MathUtils.lerp(busSteerGroups[0].rotation.y, 0, 0.12);
          busSteerGroups[1].rotation.y = THREE.MathUtils.lerp(busSteerGroups[1].rotation.y, 0, 0.12);
          busSteeringWheel.rotation.z = THREE.MathUtils.lerp(busSteeringWheel.rotation.z, 0, 0.12);
        }
      } else {
        // Case 4: Autonomous Inter-City Bus Route Loop (3 Cities + Expressway, Obeys Red 3D Traffic Lights!)
        busDoorOpenProgress = THREE.MathUtils.lerp(
          busDoorOpenProgress,
          0,
          1 - Math.exp(-8 * dt)
        );

        if (busDist < 1.35) {
          busLastStoppedWaypoint = -1;
          busWaypointIndex = (busWaypointIndex + 1) % busRouteWaypoints.length;
        } else {
          const dirX = busDx / busDist;
          const dirZ = busDz / busDist;
          busWaitingAtTrafficLight = shouldVehicleStopForTrafficLight(
            busGroup.position.x,
            busGroup.position.z,
            dirX,
            dirZ
          );

          // Yield cleanly if Cyber-Valkyrie GT is stopped ahead in the bus's lane
          const carDxToBus = dreamCruiserGroup.position.x - busGroup.position.x;
          const carDzToBus = dreamCruiserGroup.position.z - busGroup.position.z;
          const carAheadBus = carDxToBus * dirX + carDzToBus * dirZ;
          const carSideBus = Math.abs(carDxToBus * -dirZ + carDzToBus * dirX);
          const busYieldToCar = carAheadBus > 0.8 && carAheadBus < 7.2 && carSideBus < 2.6;

          const bx = busGroup.position.x;
          const bz = busGroup.position.z;
          const isBridgeSegment = bx > 52 && bx < 144 && Math.abs(bz) < 8;
          const isExpresswayOrSkybridge =
            (bz < -45 && bz > -780 && Math.abs(bx) < 12) ||
            getSkybridgeSurfaceInfo(bx, bz, 6.8).onDeck;
          const isApproachingStop = Boolean(matchingBusStop && busDist < 11.5);
          const desiredBusYaw = Math.atan2(dirX, dirZ);
          const busYawDiff = normalizeAngle(desiredBusYaw - busGroup.rotation.y);
          const cornerSlowdown = Math.abs(busYawDiff) > 0.35 ? 0.65 : 1.0;

          const baseBusSpeed = isExpresswayOrSkybridge
            ? 14.5
            : isBridgeSegment
            ? 10.6
            : 6.6;

          const targetBusSpeed =
            busWaitingAtTrafficLight || busYieldToCar
              ? 0
              : isApproachingStop
              ? THREE.MathUtils.clamp((busDist / 11.5) * 6.8, 1.5, 6.8)
              : baseBusSpeed * cornerSlowdown;

          busCurrentSpeed = THREE.MathUtils.lerp(
            busCurrentSpeed,
            targetBusSpeed,
            1 - Math.exp((busWaitingAtTrafficLight || busYieldToCar ? -7.5 : -4.2) * dt)
          );
          const stepMove = Math.min(busDist, busCurrentSpeed * dt);

          busGroup.position.x += dirX * stepMove;
          busGroup.position.z += dirZ * stepMove;
          busGroup.position.y =
            getBridgeSurfaceElevation(busGroup.position.x, busGroup.position.z) + 0.04;

          if (busCurrentSpeed > 0.2) {
            busGroup.rotation.y += busYawDiff * (1 - Math.exp(-5.4 * dt));
          }

          // Steer front coach steering knuckles & interior driver steering wheel cleanly without wheel wobble!
          const frontSteerAngle = THREE.MathUtils.clamp(busYawDiff * 0.65, -0.42, 0.42);
          busSteerGroups[0].rotation.y = frontSteerAngle;
          busSteerGroups[1].rotation.y = frontSteerAngle;
          busSteeringWheel.rotation.z = -frontSteerAngle * 1.8;

          // Spin all 6 heavy-duty treaded bus wheels proportionally to distance traveled
          const busWheelSpin = stepMove / 0.46;
          for (let w = 0; w < busWheelGroups.length; w++) {
            busWheelGroups[w].rotation.x += busWheelSpin;
          }

          // Realistic Air-Suspension Body Roll in corners
          const targetBusRoll = THREE.MathUtils.clamp(
            -busYawDiff * (busCurrentSpeed / 8.0) * 0.16,
            -0.085,
            0.085
          );
          busRoll = THREE.MathUtils.lerp(busRoll, targetBusRoll, 1 - Math.exp(-6.5 * dt));
        }
      }

      // Realistic Pneumatic Kneeling Air-Suspension (Kneels toward right curb when stopped/parked!)
      const shouldKneelBus =
        busDoorOpenProgress > 0.25 || isBusParkedRef.current || !isBusEngineOnRef.current;
      busKneelOffset = THREE.MathUtils.lerp(
        busKneelOffset,
        shouldKneelBus ? 1.0 : 0.0,
        1 - Math.exp(-5.5 * dt)
      );

      // Realistic Air-Suspension Longitudinal Pitch (Nose-Dive when Braking, Squat when Accelerating, Pneumatic Settle)
      const busLongitudinalAccel = (busCurrentSpeed - busPrevSpeed) / Math.max(0.001, dt);
      const pneumaticSettle =
        busStopTimer > 4.2
          ? Math.sin((6.2 - busStopTimer) * 7.5) * 0.018 * Math.exp(-(6.2 - busStopTimer) * 1.5)
          : 0;
      const roadMicroWave =
        Math.sin(elapsed * 8.5) * 0.004 * THREE.MathUtils.clamp(busCurrentSpeed / 6.0, 0, 1);
      const targetBusPitch =
        THREE.MathUtils.clamp(-busLongitudinalAccel * 0.011, -0.042, 0.052) +
        pneumaticSettle +
        roadMicroWave;
      busPitch = THREE.MathUtils.lerp(busPitch, targetBusPitch, 1 - Math.exp(-7.5 * dt));

      if (busStopTimer > 0 || isBusParkedRef.current || !isBusEngineOnRef.current) {
        busRoll = THREE.MathUtils.lerp(
          busRoll,
          -busKneelOffset * 0.045, // Gentle pneumatic curb-kneel tilt toward the right doorway!
          1 - Math.exp(-6 * dt)
        );
      }

      busChassisGroup.rotation.x = busPitch;
      busChassisGroup.rotation.z = busRoll;
      busChassisGroup.position.y =
        -busKneelOffset * 0.075 +
        Math.abs(pneumaticSettle) * 0.8 +
        Math.sin(elapsed * 6.2) * 0.008 * THREE.MathUtils.clamp(busCurrentSpeed / 6.0, 0, 1);

      const distCamToBus = Math.hypot(
        busGroup.position.x - camOrbit.focusX,
        busGroup.position.z - camOrbit.focusZ
      );
      const isBusNearOrRiding = distCamToBus < 65 || isRidingBusRef.current;

      if (isBusNearOrRiding) {
        // Animate Bi-Fold Sliding Glass Entry Doors & Extendable Yellow Curbside Boarding Ramp!
        busDoorFrontLeaf.position.z = 2.04 + busDoorOpenProgress * 0.42;
        busDoorFrontLeaf.position.x = 1.18 + busDoorOpenProgress * 0.08;
        busDoorRearLeaf.position.z = 1.52 - busDoorOpenProgress * 0.42;
        busDoorRearLeaf.position.x = 1.18 + busDoorOpenProgress * 0.08;
        busBoardingRamp.position.x = 0.92 + busDoorOpenProgress * 0.54;
        busBoardingRamp.rotation.z = -busDoorOpenProgress * 0.12;

        // Animate Windshield Wipers during Rainy Weather
        if (currentWeather === 'rainy') {
          const wiperAngle = Math.sin(elapsed * 6.5) * 0.58;
          busWiperPivots.forEach((wp) => {
            wp.rotation.z = THREE.MathUtils.lerp(wp.rotation.z, wiperAngle, 0.2);
          });
        }
      }

      const isBusBrakingOrStopped =
        busLongitudinalAccel < -0.4 ||
        busStopTimer > 0 ||
        isBusParkedRef.current ||
        !isBusEngineOnRef.current ||
        busWaitingAtTrafficLight;
      busBrakeLightMat.emissiveIntensity = isBusBrakingOrStopped ? 2.8 : 1.1;
      busBlinkerMat.emissiveIntensity =
        busStopTimer > 0 ||
        isBusParkedRef.current ||
        (matchingBusStop && busDist < 8.5)
          ? Math.sin(elapsed * 10) > 0
            ? 2.6
            : 0.2
          : 0.85;

      // If Player is Riding Inside the 5-Passenger Bus, place Player in Front Co-Pilot Panoramic Seat!
      if (isRidingBusRef.current) {
        const bX = busGroup.position.x;
        const bY = busGroup.position.y + busChassisGroup.position.y;
        const bZ = busGroup.position.z;
        const bYaw = busGroup.rotation.y;
        const cosB = Math.cos(bYaw);
        const sinB = Math.sin(bYaw);

        const pBusX = bX + 0.62 * cosB + 2.35 * sinB;
        const pBusZ = bZ - 0.62 * sinB + 2.35 * cosB;

        playerState.x = pBusX;
        playerState.z = pBusZ;
        playerState.y = 0.35;
        playerState.vx = Math.sin(bYaw) * busCurrentSpeed;
        playerState.vz = Math.cos(bYaw) * busCurrentSpeed;
        playerState.rotationY = bYaw;
        playerIsSittingNow = true;

        playerRig.group.position.set(pBusX, bY + 0.35, pBusZ);
        playerRig.group.rotation.y = bYaw;
        playerRig.group.rotation.x = busPitch;
        playerRig.group.rotation.z = busRoll;
        animateHumanoidRig({
          rig: playerRig,
          isMoving: false,
          moveIntensity: 0,
          isJumping: false,
          verticalVelocity: 0,
          isSliding: false,
          isTalking: Boolean(playerActiveBubbleRef.current),
          isSitting: true,
          lookTargetAngleDelta: 0,
          elapsedTime: elapsed,
          deltaTime: dt,
          isSelected: false,
          emote: playerEmoteRef.current,
        });
      } else if (!isRidingCyberCarRef.current) {
        playerRig.group.rotation.x = 0;
      }

      // Gentle sea-breeze sway on nearby 3D Forest Trees (throttled to 30Hz & distance-culled)
      if (frameCounter % 2 === 1) {
        for (let idx = 0; idx < forestTrees.length; idx++) {
          const tree = forestTrees[idx];
          if (Math.abs(tree.position.x - camOrbit.focusX) < 75) {
            tree.rotation.z = Math.sin(elapsed * 1.3 + idx * 0.7) * 0.016;
          }
        }
      }

      if (frameCounter % 4 === 0) {
        Object.values(CITY_BUILDINGS).forEach((b) => {
          if (b.id === 'park') return;
          const cutaway = buildingCutawayRefs[b.id];
          if (!cutaway) return;

          const playerDistToHouse = Math.hypot(
            playerState.x - b.position[0],
            playerState.z - b.position[2]
          );
          const isPlayerInsideThisHouse =
            playerDistToHouse < Math.max(b.size[0], b.size[2]) * 0.58;
          const isSelectedHouse = selectedBuildingIdRef.current === b.id;
          const hasSelectedResidentInside = charactersRef.current.some(
            (c) =>
              c.id === selectedCharIdRef.current &&
              c.currentLocationId === b.id &&
              c.isInsideHouse
          );
          const hasAnyResidentInside = charactersRef.current.some(
            (c) => c.currentLocationId === b.id && c.isInsideHouse
          );

          const shouldOpenRoof =
            insideHouseModeRef.current ||
            isPlayerInsideThisHouse ||
            isSelectedHouse ||
            hasSelectedResidentInside ||
            (hasAnyResidentInside && b.category === 'residence');

          if (cutaway.roofGroup.visible === shouldOpenRoof) {
            cutaway.roofGroup.visible = !shouldOpenRoof;
            cutaway.frontUpperWall.visible = !shouldOpenRoof;
            renderer.shadowMap.needsUpdate = true;
          }
        });
      }

      // Sync & Animate AI-Created 3D World Objects (No floating text labels; tap object to inspect)
      createdObjectsRef.current.forEach((obj, idx) => {
        let meshGroup = createdMeshesById[obj.id];
        if (!meshGroup) {
          meshGroup = buildCreatedObjectMesh(obj);
          createdObjectsGroup.add(meshGroup);
          createdMeshesById[obj.id] = meshGroup;
          renderer.shadowMap.needsUpdate = true;
        }
        if (Math.abs(obj.position.x - camOrbit.focusX) < 72) {
          const spinPart = meshGroup.getObjectByName('spin_part');
          if (spinPart) {
            spinPart.rotation.y = elapsed * 1.6 + idx;
            spinPart.position.y =
              (obj.category === 'solar_bot' ? 1.02 : 1.55) + Math.sin(elapsed * 2.5 + idx) * 0.08;
          }
        }
      });

      // C. Update AI Residents Positions (True 60FPS Continuous Velocity Steering & Turn Banking), Live Appearance Edits & Player Look-At
      let closestCharId: string | null = null;
      let closestDist = 4.6;
      const nowPerfMs = Date.now();

      charactersRef.current.forEach((char, charIdx) => {
        let rig = aiRigs[char.id];
        if (!rig) {
          rig = createHumanoidRig({
            id: char.id,
            visualPreset: char.visualPreset,
            isPlayer: false,
            outfitColor: char.outfitColor,
            accentColor: char.accentColor,
            hairColor: char.hairColor,
            skinColor: char.skinColor,
            scale: char.scale,
            aoTexture: aoShadowTex,
          });
          rig.group.position.set(char.currentPosition.x, 0, char.currentPosition.z);
          rig.animState.lastWorldX = char.currentPosition.x;
          rig.animState.lastWorldZ = char.currentPosition.z;
          scene.add(rig.group);
          pickableObjects.push(...rig.pickMeshes);
          aiRigs[char.id] = rig;
        }

        const activeWardrobe = getResidentWeatherWardrobe(char, weatherRef.current);
        updateHumanoidRigAppearance(rig, {
          skinColor: char.skinColor,
          outfitColor: activeWardrobe.outfitColor,
          accentColor: activeWardrobe.accentColor,
          pantsColor: activeWardrobe.pantsColor,
          shoesColor: activeWardrobe.shoesColor,
          hairColor: char.hairColor,
          scale: char.scale,
          weather: weatherRef.current,
        });

        const prevX = rig.group.position.x;
        const prevZ = rig.group.position.z;

        // Check if this NPC is currently seated inside the Cyberpunk Supercar (with Player) OR inside one of the 5 Bus Seats!
        const isCarPassenger =
          isRidingCyberCarRef.current && cyberCarCompanionIdRef.current === char.id;
        const busSeatIdx = busPassengersRef.current.indexOf(char.id);
        const isBusPassenger = !isCarPassenger && busSeatIdx !== -1 && busSeatIdx < 5;

        if (isCarPassenger) {
          const carX = dreamCruiserGroup.position.x;
          const carY = dreamCruiserGroup.position.y;
          const carZ = dreamCruiserGroup.position.z;
          const carYaw = dreamCruiserGroup.rotation.y;
          const cosY = Math.cos(carYaw);
          const sinY = Math.sin(carYaw);

          // Right Passenger Bucket Seat inside Cyber-Valkyrie GT: local (+0.42, 0.24, -0.18)
          const compX = carX + 0.42 * cosY + -0.18 * sinY;
          const compZ = carZ - 0.42 * sinY + -0.18 * cosY;

          rig.group.position.set(compX, carY + 0.24, compZ);
          rig.group.rotation.y = carYaw;
          rig.group.rotation.x = 0;
          rig.group.rotation.z = dreamCruiserGroup.rotation.z;
          rig.animState.smoothedSpeed = 0;

          const dToFocusCar = Math.hypot(compX - camOrbit.focusX, compZ - camOrbit.focusZ);
          animateHumanoidRig({
            rig,
            isMoving: false,
            moveIntensity: 0,
            isTalking: false,
            isSitting: true,
            lookTargetAngleDelta: 0.25,
            elapsedTime: elapsed,
            deltaTime: dt,
            isSelected: false,
            emotion: 'Happiness',
            emotionIntensity: 75,
            emote: 'none',
            isDistant: dToFocusCar > 26,
          });
          return;
        }

        if (isBusPassenger) {
          const seatDef = BUS_SEAT_OFFSETS[busSeatIdx];
          const bX = busGroup.position.x;
          const bY = busGroup.position.y + busChassisGroup.position.y;
          const bZ = busGroup.position.z;
          const bYaw = busGroup.rotation.y;
          const cosB = Math.cos(bYaw);
          const sinB = Math.sin(bYaw);

          const seatWorldX = bX + seatDef.x * cosB + seatDef.z * sinB;
          const seatWorldZ = bZ - seatDef.x * sinB + seatDef.z * cosB;

          rig.group.position.set(seatWorldX, bY + seatDef.y, seatWorldZ);
          rig.group.rotation.y = bYaw;
          rig.group.rotation.x = busPitch;
          rig.group.rotation.z = busRoll;
          rig.animState.smoothedSpeed = 0;

          const dToFocusBus = Math.hypot(seatWorldX - camOrbit.focusX, seatWorldZ - camOrbit.focusZ);
          animateHumanoidRig({
            rig,
            isMoving: false,
            moveIntensity: 0,
            isTalking: false,
            isSitting: true,
            lookTargetAngleDelta: seatDef.x < 0 ? -0.25 : 0.25,
            elapsedTime: elapsed,
            deltaTime: dt,
            isSelected: false,
            emotion: 'Happiness',
            emotionIntensity: 75,
            emote: 'none',
            isDistant: dToFocusBus > 26,
          });
          return;
        }

        rig.group.rotation.x = 0;

        // Smooth 60FPS continuous steering toward target/waypoint so anonymous NPCs never stutter or step discretely
        const goalX = char.isMoving && char.targetPosition ? char.targetPosition.x : char.currentPosition.x;
        const goalZ = char.isMoving && char.targetPosition ? char.targetPosition.z : char.currentPosition.z;
        const toWayX = char.currentPosition.x - prevX;
        const toWayZ = char.currentPosition.z - prevZ;
        const distToWaypoint = Math.hypot(toWayX, toWayZ);

        let nextX = prevX;
        let nextZ = prevZ;

        if (distToWaypoint > 18) {
          // Instant teleport if NPC was reset or jumped across cities
          nextX = char.currentPosition.x;
          nextZ = char.currentPosition.z;
        } else if (distToWaypoint > 0.015) {
          const isBridgeCruising = prevX > 50 && prevX < 148;
          const maxAiSpeed = isBridgeCruising ? 6.2 : 2.35;
          const desiredStep = Math.min(
            distToWaypoint,
            Math.max(distToWaypoint * 5.2, Math.min(maxAiSpeed, distToWaypoint * 2.8)) * dt
          );
          nextX = prevX + (toWayX / distToWaypoint) * desiredStep;
          nextZ = prevZ + (toWayZ / distToWaypoint) * desiredStep;
        } else if (char.isMoving) {
          const dxG = goalX - prevX;
          const dzG = goalZ - prevZ;
          const dGoal = Math.hypot(dxG, dzG);
          if (dGoal > 0.25) {
            const glideSpeed = Math.min(1.85, dGoal * 1.4) * dt;
            nextX = prevX + (dxG / dGoal) * glideSpeed;
            nextZ = prevZ + (dzG / dGoal) * glideSpeed;
          }
        }

        // Funnel AI residents cleanly across the Golden Horizon Bridge when traversing between City 1 and City 2
        if (nextX > 52 && nextX < 146) {
          nextZ = THREE.MathUtils.clamp(nextZ, -2.6, 2.6);
        }

        // Verify physical 3D seat under the character before allowing sitting (NEVER sit in thin air!)
        const verifiedSeat =
          char.isSitting && !char.isMoving
            ? findNearestSeatForPosition(char.currentPosition.x, char.currentPosition.z, 1.55)
            : null;
        if (verifiedSeat && Math.hypot(verifiedSeat.x - nextX, verifiedSeat.z - nextZ) < 0.85) {
          nextX = THREE.MathUtils.lerp(nextX, verifiedSeat.x, 1 - Math.exp(-14 * dt));
          nextZ = THREE.MathUtils.lerp(nextZ, verifiedSeat.z, 1 - Math.exp(-14 * dt));
        }

        const aiBridgeY = getBridgeSurfaceElevation(nextX, nextZ);
        rig.group.position.set(nextX, aiBridgeY, nextZ);

        // Compute real-time world velocity for smooth walk-to-idle blend weight
        const frameSpeed = Math.hypot(nextX - prevX, nextZ - prevZ) / Math.max(0.001, dt);
        rig.animState.smoothedSpeed = THREE.MathUtils.lerp(
          rig.animState.smoothedSpeed,
          frameSpeed,
          1 - Math.exp(-11 * dt)
        );
        const aiMoveIntensity = THREE.MathUtils.clamp(rig.animState.smoothedSpeed / 2.05, 0, 1.15);
        const aiActuallyMoving =
          !verifiedSeat &&
          (rig.animState.smoothedSpeed > 0.12 || (char.isMoving && distToWaypoint > 0.08));

        const dToPlayer = Math.hypot(
          rig.group.position.x - playerState.x,
          rig.group.position.z - playerState.z
        );
        if (dToPlayer < closestDist) {
          closestDist = dToPlayer;
          closestCharId = char.id;
        }

        const isSel = selectedCharIdRef.current === char.id;
        const isCloseToPlayer = dToPlayer < 5.2 || isSel;
        const dToFocus = Math.hypot(
          rig.group.position.x - camOrbit.focusX,
          rig.group.position.z - camOrbit.focusZ
        );

        // Orient toward movement velocity when walking, seat forward angle when sitting, or neutral orientation
        const targetBodyRotY = verifiedSeat
          ? verifiedSeat.rotationY
          : rig.animState.smoothedSpeed > 0.18
          ? Math.atan2(nextX - prevX, nextZ - prevZ)
          : char.rotationY;
        const headLookDelta: number | null = null;

        const rotDiff = normalizeAngle(targetBodyRotY - rig.group.rotation.y);
        rig.group.rotation.y += rotDiff * (1 - Math.exp(-10 * dt));

        // Subtle realistic turn-banking on NPCs while walking around corners
        const aiBank = THREE.MathUtils.clamp(-rotDiff * aiMoveIntensity * 0.16, -0.14, 0.14);
        rig.group.rotation.z = THREE.MathUtils.lerp(
          rig.group.rotation.z,
          aiActuallyMoving ? aiBank : 0,
          1 - Math.exp(-9 * dt)
        );

        const activeCharEmote: EmoteType =
          char.activeEmote && char.activeEmote.expiresAt > nowPerfMs
            ? char.activeEmote.type
            : 'none';

        const isFarNpc = dToFocus > 48 && !isSel;
        const isVeryFarNpc = dToFocus > 88 && !isSel;
        const shouldAnimateRig =
          !isFarNpc ||
          (isVeryFarNpc ? frameCounter % 3 === charIdx % 3 : frameCounter % 2 === charIdx % 2);

        if (shouldAnimateRig) {
          animateHumanoidRig({
            rig,
            isMoving: aiActuallyMoving,
            moveIntensity: aiMoveIntensity,
            isTalking: false,
            isSitting: Boolean(
              verifiedSeat &&
                !aiActuallyMoving &&
                activeCharEmote !== 'dance' &&
                activeCharEmote !== 'cheer'
            ),
            lookTargetAngleDelta: headLookDelta,
            elapsedTime: elapsed,
            deltaTime: dt * (isVeryFarNpc ? 3 : isFarNpc ? 2 : 1),
            isSelected: false,
            emotion: weatherRef.current === 'rainy' ? 'Calmness' : 'Happiness',
            emotionIntensity: 68,
            emote: activeCharEmote,
            isDistant: dToFocus > 26,
          });
        }
      });

      if (elapsed - lastReportTime > 0.2) {
        lastReportTime = elapsed;
        livePlayerPosRef.current.x = playerState.x;
        livePlayerPosRef.current.z = playerState.z;
        if (cameraViewModeRef.current === 'drone') {
          setDroneAltitudeUi(Math.round(droneFlightRef.current.y * 10) / 10);
        } else if (cameraViewModeRef.current === 'satellite') {
          setSatelliteZoomUi(Math.round(satellitePanRef.current.altitude));
        }
        AudioManager.updateSpatialState({
          playerX: playerState.x,
          playerZ: playerState.z,
          isRidingCar: isRidingCyberCarRef.current,
          isRidingBus: isRidingBusRef.current,
          carX: dreamCruiserGroup.position.x,
          carZ: dreamCruiserGroup.position.z,
          busX: busGroup.position.x,
          busZ: busGroup.position.z,
        });
        callbacksRef.current.onPlayerPositionChange(
          {
            x: Number(playerState.x.toFixed(2)),
            z: Number(playerState.z.toFixed(2)),
            rotationY: Number(playerState.rotationY.toFixed(3)),
          },
          closestCharId
        );
        callbacksRef.current.onVehiclePositionsChange?.({
          car: {
            x: Number(dreamCruiserGroup.position.x.toFixed(2)),
            z: Number(dreamCruiserGroup.position.z.toFixed(2)),
            rotationY: Number(dreamCruiserGroup.rotation.y.toFixed(3)),
            speedKmh: Math.round(carCurrentSpeed * 6.8),
            isMoving: carCurrentSpeed > 0.3,
          },
          bus: {
            x: Number(busGroup.position.x.toFixed(2)),
            z: Number(busGroup.position.z.toFixed(2)),
            rotationY: Number(busGroup.rotation.y.toFixed(3)),
            speedKmh: Math.round(busCurrentSpeed * 6.8),
            isMoving: busCurrentSpeed > 0.3,
          },
        });
        callbacksRef.current.onBusStatusUpdate?.({
          ...busUiStatusRef.current,
          speedKmh: Math.round(busCurrentSpeed * 6.8),
          isEngineOn: isBusEngineOnRef.current,
          isParked: isBusParkedRef.current,
          driveMode: busDriveModeRef.current,
          showStopMarkers: showBusStopMarkersRef.current,
        });
      }

      // D. Smooth Camera Follow, Screen Rotation Damping, Velocity Look-Ahead & Dynamic FOV
      let desiredFocusX = playerState.x;
      let desiredFocusZ = playerState.z;

      if (isRidingCyberCarRef.current) {
        desiredFocusX = dreamCruiserGroup.position.x;
        desiredFocusZ = dreamCruiserGroup.position.z;
      } else if (isRidingBusRef.current) {
        desiredFocusX = busGroup.position.x;
        desiredFocusZ = busGroup.position.z;
      } else if (selectedCharIdRef.current) {
        const selRig = aiRigs[selectedCharIdRef.current];
        if (selRig) {
          desiredFocusX = selRig.group.position.x;
          desiredFocusZ = selRig.group.position.z;
        }
      } else if (cameraOverrideRef.current) {
        desiredFocusX = cameraOverrideRef.current.x;
        desiredFocusZ = cameraOverrideRef.current.z;
      } else {
        // Subtle velocity look-ahead when controlling character in Chase or Close Action view
        const lookAheadMult =
          cameraViewModeRef.current === 'action'
            ? 0.28
            : cameraViewModeRef.current === 'chase'
            ? 0.22
            : 0.08;
        camOrbit.lookAheadX = THREE.MathUtils.lerp(
          camOrbit.lookAheadX,
          playerState.vx * lookAheadMult,
          1 - Math.exp(-5.5 * dt)
        );
        camOrbit.lookAheadZ = THREE.MathUtils.lerp(
          camOrbit.lookAheadZ,
          playerState.vz * lookAheadMult,
          1 - Math.exp(-5.5 * dt)
        );
        desiredFocusX += camOrbit.lookAheadX;
        desiredFocusZ += camOrbit.lookAheadZ;
      }

      // Smooth auto-follow behind vehicle heading when driving
      const isVehicleActive = isRidingCyberCarRef.current || isRidingBusRef.current;
      const vehicleSpeed = isRidingCyberCarRef.current
        ? carCurrentSpeed
        : isRidingBusRef.current
        ? busCurrentSpeed
        : playerSpeed;
      const vehicleRotY = isRidingCyberCarRef.current
        ? dreamCruiserGroup.rotation.y
        : isRidingBusRef.current
        ? busGroup.rotation.y
        : playerState.rotationY;

      if ((cameraViewModeRef.current === 'vehicle' || isVehicleActive) && autoFollowCameraRef.current) {
        const timeSinceManualRotate = (performance.now() - camOrbit.lastManualRotateTime) / 1000;
        if (timeSinceManualRotate > 0.8 && vehicleSpeed > 0.35) {
          const behindVehicleAzimuth = vehicleRotY + Math.PI;
          const diff =
            ((behindVehicleAzimuth - camOrbit.targetAzimuth + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          const alignSpeed = Math.min(3.8 * dt, 0.12);
          camOrbit.targetAzimuth += diff * alignSpeed;
        }
      }

      const camSmooth = 1 - Math.exp(-10.5 * dt);
      camOrbit.azimuth = THREE.MathUtils.lerp(
        camOrbit.azimuth,
        camOrbit.targetAzimuth,
        camSmooth
      );
      camOrbit.polar = THREE.MathUtils.lerp(camOrbit.polar, camOrbit.targetPolar, camSmooth);
      camOrbit.distance = THREE.MathUtils.lerp(
        camOrbit.distance,
        camOrbit.targetDistance,
        camSmooth
      );
      camOrbit.lookAtY = THREE.MathUtils.lerp(
        camOrbit.lookAtY,
        camOrbit.targetLookAtY + playerState.y * 0.45,
        camSmooth
      );

      // Dynamic FOV boost when sprinting, sliding, or streaking across the Bridge in Fast Travel!
      const speedFovBoost = playerState.fastTravel.active
        ? 10.5
        : playerState.slideTimer > 0
        ? 5.5
        : playerSpeed > 7.2
        ? 3.5
        : 0;
      const nextFov = THREE.MathUtils.lerp(
        camera.fov,
        camOrbit.targetFov + speedFovBoost,
        1 - Math.exp(-7 * dt)
      );
      if (Math.abs(nextFov - camera.fov) > 0.02) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }

      const focusLerp = 1 - Math.exp(-8.5 * dt);
      camOrbit.focusX = THREE.MathUtils.lerp(camOrbit.focusX, desiredFocusX, focusLerp);
      camOrbit.focusZ = THREE.MathUtils.lerp(camOrbit.focusZ, desiredFocusZ, focusLerp);

      if (cameraViewModeRef.current === 'first_person') {
        // 🥷 Ninja POV: Eye-level first-person perspective looking directly through the shinobi's eyes
        const eyeHeight = 1.62 + playerState.y;
        const forwardX = Math.sin(playerState.rotationY);
        const forwardZ = Math.cos(playerState.rotationY);
        camera.position.set(playerState.x + forwardX * 0.22, eyeHeight, playerState.z + forwardZ * 0.22);
        camera.lookAt(
          playerState.x + forwardX * 14,
          eyeHeight + (camOrbit.polar - 1.5) * -7,
          playerState.z + forwardZ * 14
        );
      } else if (cameraViewModeRef.current === 'satellite') {
        // 🛰️ Orbital Satellite: Tactical overhead view with free pan and zoom
        satellitePanRef.current.altitude = THREE.MathUtils.lerp(
          satellitePanRef.current.altitude,
          satellitePanRef.current.targetAltitude,
          1 - Math.exp(-8.0 * dt)
        );
        const satX = satellitePanRef.current.x;
        const satZ = satellitePanRef.current.z;
        const satAlt = THREE.MathUtils.clamp(satellitePanRef.current.altitude, 45.0, 320.0);
        camera.position.set(satX, satAlt, satZ + 0.05);
        camera.lookAt(satX, 0, satZ);
      } else if (cameraViewModeRef.current === 'drone') {
        // 🛸 Free-Flight Recon Drone: Complete 3D freedom across all cities and countryside
        const dX = droneFlightRef.current.x;
        const dY = droneFlightRef.current.y;
        const dZ = droneFlightRef.current.z;
        const yaw = droneFlightRef.current.yaw;
        const pitch = droneFlightRef.current.pitch;
        camera.position.set(dX, dY, dZ);
        const lookDist = 24.0;
        const cosPitch = Math.cos(pitch);
        camera.lookAt(
          dX + Math.sin(yaw) * cosPitch * lookDist,
          dY + Math.sin(pitch) * lookDist,
          dZ + Math.cos(yaw) * cosPitch * lookDist
        );
      } else if (cameraViewModeRef.current === 'movie') {
        // 🎬 Cinematic World Tour: Smooth Hermite traversal through key city and landscape points
        const tour = movieTourRef.current;
        if (tour.isPlaying) {
          tour.sceneElapsed += dt * tour.speed;
        }
        let curScene = tour.scenes[tour.sceneIndex];
        if (tour.sceneElapsed >= curScene.duration) {
          tour.sceneElapsed = 0;
          tour.sceneIndex = (tour.sceneIndex + 1) % tour.scenes.length;
          curScene = tour.scenes[tour.sceneIndex];
          setMovieTourUi({
            title: curScene.title,
            subtitle: curScene.subtitle,
            index: tour.sceneIndex,
            total: tour.scenes.length,
            isPlaying: tour.isPlaying,
            speed: tour.speed,
          });
        }
        const t = Math.min(1.0, Math.max(0.0, curScene.duration > 0 ? tour.sceneElapsed / curScene.duration : 0));
        const smoothT = t * t * (3 - 2 * t);
        const camPos = new THREE.Vector3().lerpVectors(curScene.camStart, curScene.camEnd, smoothT);
        const lookPos = new THREE.Vector3().lerpVectors(curScene.lookStart, curScene.lookEnd, smoothT);
        camera.position.copy(camPos);
        camera.lookAt(lookPos);
      } else {
        // Chase, Action, Vehicle, Panoramic, Sky
        const horizDist = Math.sin(camOrbit.polar) * camOrbit.distance;
        const camX = camOrbit.focusX + Math.sin(camOrbit.azimuth) * horizDist;
        const camZ = camOrbit.focusZ + Math.cos(camOrbit.azimuth) * horizDist;
        const surfaceElevation = getBridgeSurfaceElevation(camX, camZ);
        const minCamY = surfaceElevation + (cameraViewModeRef.current === 'vehicle' ? 1.6 : 1.25);
        const camY = Math.max(
          minCamY,
          Math.cos(camOrbit.polar) * camOrbit.distance +
            (isRidingCyberCarRef.current || isRidingBusRef.current ? 1.4 : playerState.y * 0.35)
        );

        camera.position.set(camX, camY, camZ);
        camera.lookAt(camOrbit.focusX, camOrbit.lookAtY, camOrbit.focusZ);
      }

      renderer.render(scene, camera);
    };

    animFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointercancel', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      puddleAlphaTex.dispose();
      puddleRippleNormalTex.dispose();
      cloudCanopyTex.dispose();
      puddleGeo.dispose();
      puddleMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      splashGeo.dispose();
      splashMat.dispose();
      cloudCanopyMat.dispose();
      cloudExtraMat.dispose();
      sharedCloudPuffGeo.dispose();
      playerAnimationManager?.dispose();
      if (loadedPlayerInstance) {
        disposeObject3DResources(loadedPlayerInstance.root, {
          disposeGeometriesAndMaterials: false,
          disposeMaterialsOnly: true,
        });
      }
      previewLoadToken++;
      clearActivePreviewResources(true);
      if (assetPreviewControllerRef && assetPreviewControllerRef.current === previewController) {
        assetPreviewControllerRef.current = null;
      }
      previewGrid.geometry.dispose();
      if (Array.isArray(previewGrid.material)) {
        previewGrid.material.forEach((m) => m.dispose());
      } else {
        previewGrid.material.dispose();
      }
      previewPedestalGeo.dispose();
      previewPedestalMat.dispose();
      previewPedestalRingGeo.dispose();
      previewPedestalRingMat.dispose();
      renderer.dispose();
    };
  }, []);

  const nowMs = Date.now();

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* Three.js Canvas Mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Contextual Interactions: Benches/Chairs, Car, Bus (hidden in Movie, Drone & Asset Preview modes) */}
      {!isAssetPreviewOpen && cameraViewMode !== 'movie' && cameraViewMode !== 'drone' && (
        <>
          {/* 1. Stand Up (when seated on bench or chair) */}
          {playerSittingSpot && (
            <div className="fixed bottom-6 right-6 z-20 pointer-events-auto">
              <button
                type="button"
                onClick={() => callbacksRef.current.onPlayerStandUp?.()}
                className="h-11 px-5 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm backdrop-blur-md border border-emerald-400/40 shadow-xl flex items-center gap-2 active:scale-95 transition"
                aria-label="Stand Up"
              >
                <span className="text-emerald-400 text-base">⬆️</span>
                <span>Stand Up</span>
              </button>
            </div>
          )}

          {/* 2. Sit / Relax (when approaching a bench or chair) */}
          {!playerSittingSpot &&
            !isRidingCyberCar &&
            !isRidingBus &&
            contextualInteraction.type === 'seat' && (
              <div className="fixed bottom-6 right-6 z-20 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => {
                    if (contextualInteraction.seatInfo) {
                      callbacksRef.current.onSelectSeat?.(contextualInteraction.seatInfo);
                    }
                  }}
                  className="h-11 px-5 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm backdrop-blur-md border border-amber-400/40 shadow-xl flex items-center gap-2 active:scale-95 transition"
                  aria-label="Sit or Relax on bench"
                >
                  <span className="text-base">🪑</span>
                  <span>Sit / Relax</span>
                </button>
              </div>
            )}

          {/* 3. Enter Car (when approaching the supercar) */}
          {!playerSittingSpot &&
            !isRidingCyberCar &&
            !isRidingBus &&
            contextualInteraction.type === 'car' && (
              <div className="fixed bottom-6 right-6 z-20 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => boardCyberCarActionRef.current?.()}
                  className="h-11 px-5 rounded-full bg-cyan-950/90 hover:bg-cyan-900 text-white font-semibold text-xs sm:text-sm backdrop-blur-md border border-cyan-400/40 shadow-xl flex items-center gap-2 active:scale-95 transition"
                  aria-label="Enter Car"
                >
                  <span className="text-base">🏎️</span>
                  <span>Enter Car</span>
                </button>
              </div>
            )}

          {/* 4. In-Car Controls (when seated inside supercar) */}
          {isRidingCyberCar && (
            <div className="fixed bottom-6 right-6 z-20 pointer-events-auto flex flex-col items-end gap-2">
              {isCarAutopilotActive && activeGpsRoute && (
                <div className="px-3.5 py-2 rounded-2xl bg-slate-950/92 backdrop-blur-md border border-emerald-400/45 text-white text-xs shadow-xl flex items-center gap-2.5 max-w-[300px]">
                  <span className="text-emerald-300 font-bold shrink-0">AUTOPILOT</span>
                  <span className="text-slate-400">·</span>
                  <span className="truncate font-semibold">{activeGpsRoute.destination.shortName}</span>
                  <span className="text-sky-300 font-bold tabular-nums shrink-0">
                    {formatDistanceMeters(activeGpsRoute.remainingDistanceMeters)}
                  </span>
                </div>
              )}

              <div className="px-3.5 py-1.5 rounded-full bg-slate-950/90 backdrop-blur-md border border-cyan-500/30 text-white text-xs font-semibold flex items-center gap-2 shadow-lg">
                <span
                  className={`w-2 h-2 rounded-full ${
                    cyberCarTelemetry.trafficLightWait
                      ? 'bg-rose-400'
                      : isCarAutopilotActive
                      ? 'bg-emerald-400'
                      : 'bg-cyan-400'
                  }`}
                />
                <span className="tabular-nums">{cyberCarTelemetry.speedKmh} km/h</span>
                <span className="text-slate-400">·</span>
                <span className="text-cyan-300">Gear {cyberCarTelemetry.gear}</span>
                {cyberCarTelemetry.trafficLightWait && (
                  <>
                    <span className="text-slate-400">·</span>
                    <span className="text-rose-300">Red Light</span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {isCarAutopilotActive ? (
                  <button
                    type="button"
                    onClick={() => onStopCarAutopilot?.('user_stopped')}
                    className="min-h-[44px] px-4 rounded-full bg-rose-950/95 hover:bg-rose-900 text-white font-bold text-xs sm:text-sm backdrop-blur-md border border-rose-400/50 shadow-xl flex items-center gap-1.5 active:scale-95 transition"
                    aria-label="Stop Autopilot"
                  >
                    <span>STOP AUTOPILOT</span>
                  </button>
                ) : activeGpsRoute && !activeGpsRoute.vehicleUnavailableReason ? (
                  <button
                    type="button"
                    onClick={() => onStartCarAutopilot?.()}
                    className="min-h-[44px] px-4 rounded-full bg-emerald-950/95 hover:bg-emerald-900 text-white font-bold text-xs sm:text-sm backdrop-blur-md border border-emerald-400/50 shadow-xl flex items-center gap-1.5 active:scale-95 transition"
                    aria-label="Start Autopilot"
                  >
                    <span>START AUTOPILOT</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenWorldMap?.()}
                    className="min-h-[44px] px-4 rounded-full bg-sky-950/90 hover:bg-sky-900 text-sky-100 font-semibold text-xs sm:text-sm backdrop-blur-md border border-sky-400/40 shadow-xl flex items-center gap-1.5 active:scale-95 transition"
                    aria-label="Open Map for Autopilot"
                  >
                    <span>Set Map Route</span>
                  </button>
                )}

                {!isCarAutopilotActive && (
                  <button
                    type="button"
                    onClick={() => toggleCyberCarMoveRef.current?.()}
                    className={`min-h-[44px] px-4 rounded-full font-semibold text-xs sm:text-sm backdrop-blur-md border shadow-xl flex items-center gap-1.5 active:scale-95 transition ${
                      isCyberCarMoving
                        ? 'bg-rose-950/90 hover:bg-rose-900 text-white border-rose-500/40'
                        : 'bg-emerald-950/90 hover:bg-emerald-900 text-white border-emerald-500/40'
                    }`}
                    aria-label={isCyberCarMoving ? 'Stop Car' : 'Drive Car'}
                  >
                    <span>{isCyberCarMoving ? 'Stop' : 'Drive'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => exitCyberCarActionRef.current?.()}
                  className="min-h-[44px] px-4 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm backdrop-blur-md border border-white/20 shadow-xl flex items-center gap-1.5 active:scale-95 transition"
                  aria-label="Exit Car"
                >
                  <span>Exit Car</span>
                </button>
              </div>
            </div>
          )}

          {/* 5. Enter Bus (when approaching the transit coach) */}
          {!playerSittingSpot &&
            !isRidingCyberCar &&
            !isRidingBus &&
            contextualInteraction.type === 'bus' && (
              <div className="fixed bottom-6 right-6 z-20 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => boardBusActionRef.current?.()}
                  className="h-11 px-5 rounded-full bg-amber-950/90 hover:bg-amber-900 text-white font-semibold text-xs sm:text-sm backdrop-blur-md border border-amber-400/40 shadow-xl flex items-center gap-2 active:scale-95 transition"
                  aria-label="Enter Bus"
                >
                  <span className="text-base">🚌</span>
                  <span>Enter Bus</span>
                </button>
              </div>
            )}

          {/* 6. In-Bus Controls (when seated inside bus) */}
          {isRidingBus && (
            <div className="fixed bottom-6 right-6 z-20 pointer-events-auto flex flex-col items-end gap-2">
              <div className="px-3.5 py-1.5 rounded-full bg-slate-950/90 backdrop-blur-md border border-amber-500/30 text-white text-xs font-semibold flex items-center gap-2 shadow-lg max-w-[280px]">
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                <span className="tabular-nums">🚌 {busUiStatus.speedKmh} km/h</span>
                <span className="text-slate-400">·</span>
                <span className="text-amber-300 truncate">{busUiStatus.stopName}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextMode = busDriveMode === 'auto_route' ? 'manual' : 'auto_route';
                    setBusDriveMode(nextMode);
                    busDriveModeRef.current = nextMode;
                  }}
                  className="h-11 px-3.5 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white font-semibold text-xs backdrop-blur-md border border-white/20 shadow-xl flex items-center gap-1.5 active:scale-95 transition"
                  aria-label="Toggle Route or Manual Drive"
                >
                  <span>{busDriveMode === 'auto_route' ? '🧭 Auto Route' : '🕹️ Manual Drive'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => exitBusActionRef.current?.()}
                  className="h-11 px-4 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm backdrop-blur-md border border-white/20 shadow-xl flex items-center gap-1.5 active:scale-95 transition"
                  aria-label="Exit Bus"
                >
                  <span>🚪 Exit Bus</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* 7. Compact Movie Tour HUD (Title, Play/Pause, Exit only) */}
      {!isAssetPreviewOpen && cameraViewMode === 'movie' && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-30 pointer-events-auto max-w-[94vw]">
          <div className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 rounded-full bg-slate-950/85 backdrop-blur-xl border border-amber-400/35 shadow-2xl text-white">
            <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-amber-50 truncate max-w-[170px] sm:max-w-[260px]">
              {movieTourUi.title}
            </span>
            <button
              type="button"
              onClick={toggleMoviePlay}
              className="h-8 px-3 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-semibold text-amber-200 shrink-0 active:scale-95 transition"
              aria-label={movieTourUi.isPlaying ? 'Pause Tour' : 'Play Tour'}
            >
              {movieTourUi.isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() =>
                switchCameraMode(isRidingCyberCar || isRidingBus ? 'vehicle' : 'chase')
              }
              className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-slate-100 shrink-0 active:scale-95 transition"
              aria-label="Exit Movie Tour"
            >
              Exit
            </button>
          </div>
        </div>
      )}

      {/* 8. Clean Recon Drone HUD (Exit + compact flight controls, no player joystick) */}
      {!isAssetPreviewOpen && cameraViewMode === 'drone' && (
        <>
          {/* Top Compact Drone Status & Exit */}
          <div className="fixed top-3 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-950/85 backdrop-blur-xl border border-cyan-400/35 shadow-2xl text-white text-xs max-w-[94vw]">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
            <span className="font-semibold tracking-wide text-cyan-200 shrink-0">Drone</span>
            <span className="text-slate-500">·</span>
            <span className="tabular-nums font-mono text-cyan-100 font-semibold shrink-0">
              {Math.round(droneAltitudeUi)}m
            </span>
            <button
              type="button"
              onClick={() =>
                switchCameraMode(isRidingCyberCar || isRidingBus ? 'vehicle' : 'chase')
              }
              className="ml-1 h-7 px-3 rounded-full bg-rose-500/25 hover:bg-rose-500/35 border border-rose-400/40 text-rose-100 text-xs font-semibold shrink-0 transition active:scale-95"
              aria-label="Exit Drone"
            >
              Exit Drone
            </button>
          </div>

          {/* Bottom-Left Compact Flight Direction Buttons (Drag screen to steer 360°) */}
          <div className="fixed bottom-5 left-5 z-30 pointer-events-auto grid grid-cols-3 gap-1.5 w-[124px]">
            <div />
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                droneTouchThrustRef.current.forward = 1;
              }}
              onPointerUp={() => {
                droneTouchThrustRef.current.forward = 0;
              }}
              onPointerCancel={() => {
                droneTouchThrustRef.current.forward = 0;
              }}
              onPointerLeave={() => {
                droneTouchThrustRef.current.forward = 0;
              }}
              className="w-10 h-10 rounded-xl bg-slate-950/80 hover:bg-cyan-950/85 active:bg-cyan-900 border border-cyan-400/35 backdrop-blur-md shadow-lg flex items-center justify-center text-cyan-200 text-sm font-bold select-none touch-none active:scale-95 transition"
              aria-label="Fly Drone Forward"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                droneTouchThrustRef.current.strafe = -1;
              }}
              onPointerUp={() => {
                droneTouchThrustRef.current.strafe = 0;
              }}
              onPointerCancel={() => {
                droneTouchThrustRef.current.strafe = 0;
              }}
              onPointerLeave={() => {
                droneTouchThrustRef.current.strafe = 0;
              }}
              className="w-10 h-10 rounded-xl bg-slate-950/80 hover:bg-cyan-950/85 active:bg-cyan-900 border border-cyan-400/35 backdrop-blur-md shadow-lg flex items-center justify-center text-cyan-200 text-sm font-bold select-none touch-none active:scale-95 transition"
              aria-label="Fly Drone Left"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                droneTouchThrustRef.current.forward = -1;
              }}
              onPointerUp={() => {
                droneTouchThrustRef.current.forward = 0;
              }}
              onPointerCancel={() => {
                droneTouchThrustRef.current.forward = 0;
              }}
              onPointerLeave={() => {
                droneTouchThrustRef.current.forward = 0;
              }}
              className="w-10 h-10 rounded-xl bg-slate-950/80 hover:bg-cyan-950/85 active:bg-cyan-900 border border-cyan-400/35 backdrop-blur-md shadow-lg flex items-center justify-center text-cyan-200 text-sm font-bold select-none touch-none active:scale-95 transition"
              aria-label="Fly Drone Backward"
            >
              ▼
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                droneTouchThrustRef.current.strafe = 1;
              }}
              onPointerUp={() => {
                droneTouchThrustRef.current.strafe = 0;
              }}
              onPointerCancel={() => {
                droneTouchThrustRef.current.strafe = 0;
              }}
              onPointerLeave={() => {
                droneTouchThrustRef.current.strafe = 0;
              }}
              className="w-10 h-10 rounded-xl bg-slate-950/80 hover:bg-cyan-950/85 active:bg-cyan-900 border border-cyan-400/35 backdrop-blur-md shadow-lg flex items-center justify-center text-cyan-200 text-sm font-bold select-none touch-none active:scale-95 transition"
              aria-label="Fly Drone Right"
            >
              ▶
            </button>
          </div>

          {/* Bottom-Right Vertical Ascend / Descend Controls */}
          <div className="fixed bottom-5 right-5 z-30 pointer-events-auto flex flex-col gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                droneFlightRef.current.verticalVelocity = 18.0;
              }}
              onPointerUp={() => {
                droneFlightRef.current.verticalVelocity = 0;
              }}
              onPointerCancel={() => {
                droneFlightRef.current.verticalVelocity = 0;
              }}
              onPointerLeave={() => {
                droneFlightRef.current.verticalVelocity = 0;
              }}
              className="w-12 h-11 rounded-xl bg-slate-950/80 hover:bg-cyan-950/85 active:bg-cyan-900 border border-cyan-400/35 backdrop-blur-md shadow-lg flex flex-col items-center justify-center text-cyan-200 select-none touch-none active:scale-95 transition"
              aria-label="Ascend Drone"
            >
              <span className="text-xs leading-none font-bold">▲</span>
              <span className="text-[9px] font-semibold uppercase mt-0.5">Up</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                droneFlightRef.current.verticalVelocity = -18.0;
              }}
              onPointerUp={() => {
                droneFlightRef.current.verticalVelocity = 0;
              }}
              onPointerCancel={() => {
                droneFlightRef.current.verticalVelocity = 0;
              }}
              onPointerLeave={() => {
                droneFlightRef.current.verticalVelocity = 0;
              }}
              className="w-12 h-11 rounded-xl bg-slate-950/80 hover:bg-cyan-950/85 active:bg-cyan-900 border border-cyan-400/35 backdrop-blur-md shadow-lg flex flex-col items-center justify-center text-cyan-200 select-none touch-none active:scale-95 transition"
              aria-label="Descend Drone"
            >
              <span className="text-xs leading-none font-bold">▼</span>
              <span className="text-[9px] font-semibold uppercase mt-0.5">Down</span>
            </button>
          </div>
        </>
      )}

      {/* 9. Satellite Tactical Overhead HUD */}
      {!isAssetPreviewOpen && cameraViewMode === 'satellite' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-30 pointer-events-auto w-[94%] max-w-lg flex flex-col items-center gap-2">
          {/* Top Satellite Bar */}
          <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-950/92 backdrop-blur-xl border border-sky-400/40 shadow-2xl text-white text-xs">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
            <span className="font-bold tracking-wider text-sky-300 uppercase">🛰️ Satellite View</span>
            <span className="text-slate-400">·</span>
            <span className="tabular-nums font-mono text-sky-100 font-semibold">{satelliteZoomUi}m</span>
            <span className="text-slate-400">·</span>
            <button
              type="button"
              onClick={() => {
                satellitePanRef.current.targetAltitude = THREE.MathUtils.clamp(
                  satellitePanRef.current.targetAltitude - 35,
                  50,
                  280
                );
              }}
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold flex items-center justify-center text-xs active:scale-95"
              aria-label="Zoom In"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => {
                satellitePanRef.current.targetAltitude = THREE.MathUtils.clamp(
                  satellitePanRef.current.targetAltitude + 35,
                  50,
                  280
                );
              }}
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold flex items-center justify-center text-xs active:scale-95"
              aria-label="Zoom Out"
            >
              −
            </button>
            <span className="text-slate-400">·</span>
            <button
              type="button"
              onClick={() => switchCameraMode('chase')}
              className="h-6 px-2.5 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-200 text-[11px] font-semibold transition active:scale-95"
              aria-label="Exit Satellite View"
            >
              ✕ Exit
            </button>
          </div>

          {/* Quick-Jump Locations Bar */}
          <div className="w-full flex items-center gap-1.5 overflow-x-auto pb-1 px-1 scrollbar-none justify-start sm:justify-center">
            <button
              type="button"
              onClick={() => jumpSatelliteTo(0, 0, 140)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-[11px] font-semibold text-slate-200 shadow-md active:scale-95 transition"
            >
              🏙️ Fonima
            </button>
            <button
              type="button"
              onClick={() => jumpSatelliteTo(99, 0, 110)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-[11px] font-semibold text-slate-200 shadow-md active:scale-95 transition"
            >
              🌉 Golden Bridge
            </button>
            <button
              type="button"
              onClick={() => jumpSatelliteTo(198, 0, 140)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-[11px] font-semibold text-slate-200 shadow-md active:scale-95 transition"
            >
              ⚡ Vision City
            </button>
            <button
              type="button"
              onClick={() => jumpSatelliteTo(99, -367.5, 160)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-[11px] font-semibold text-slate-200 shadow-md active:scale-95 transition"
            >
              🌁 Great Naruto Bridge
            </button>
            <button
              type="button"
              onClick={() => jumpSatelliteTo(0, -562, 130)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-[11px] font-semibold text-slate-200 shadow-md active:scale-95 transition"
            >
              🌊 Canyon Falls
            </button>
            <button
              type="button"
              onClick={() => jumpSatelliteTo(0, -844, 140)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-[11px] font-semibold text-slate-200 shadow-md active:scale-95 transition"
            >
              🍃 Hidden Leaf
            </button>
            <button
              type="button"
              onClick={() => jumpSatelliteTo(livePlayerPosRef.current.x, livePlayerPosRef.current.z, 120)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-400/40 text-[11px] font-semibold text-emerald-200 shadow-md active:scale-95 transition"
            >
              📍 Player
            </button>
          </div>
        </div>
      )}
      {webglLost && (
        <div className="absolute inset-0 z-30 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center">
          <p className="font-display text-xl text-white mb-2">Restoring 3D Viewport...</p>
          <p className="text-sm text-slate-400 max-w-sm">
            Graphics context was temporarily suspended by your device. Tap any resident below to
            continue conversing.
          </p>
        </div>
      )}
    </div>
  );
};
