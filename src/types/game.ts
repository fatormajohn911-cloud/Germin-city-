export type TimePhase = 'dawn' | 'morning' | 'afternoon' | 'sunset' | 'night';

export type WeatherType = 'sunny' | 'cloudy' | 'rainy';

export type WeatherIntensity = 'light' | 'moderate' | 'heavy';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type BusDriveMode = 'auto_route' | 'manual';

export interface BusUiStatus {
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
  isEngineOn: boolean;
  isParked: boolean;
  driveMode: BusDriveMode;
  showStopMarkers: boolean;
}

export interface BusControls {
  startEngine: () => void;
  stopAndPark: () => void;
  parkAtDepot: () => void;
  stopNow: () => void;
  boardNearby: () => void;
  dispatchToStop: (stopId: string) => void;
  setShowStopMarkers: (show: boolean) => void;
  setDriveMode: (mode: BusDriveMode) => void;
}

export type EmoteType = 'none' | 'dance' | 'laugh' | 'wave' | 'cheer' | 'think' | 'clap';

export type NpcVisualPreset =
  | 'preset_01'
  | 'preset_02'
  | 'preset_03'
  | 'preset_04'
  | 'preset_05'
  | 'preset_06'
  | 'preset_07'
  | 'preset_08'
  | 'preset_09'
  | 'preset_10'
  | 'preset_11'
  | 'preset_12'
  | 'preset_13'
  | 'preset_14';

export type CreatedObjectCategory =
  | 'lantern_arch'
  | 'solar_bot'
  | 'espresso_cart'
  | 'sound_sculpture'
  | 'story_easel'
  | 'holo_globe';

export interface CreatedWorldObject {
  id: string;
  name: string;
  category: CreatedObjectCategory;
  locationId: BuildingId;
  position: { x: number; z: number };
  primaryColor: string;
  accentColor: string;
  createdAtTime: string;
}

export type BuildingId =
  | 'solaris_house'
  | 'lin_cottage'
  | 'hearth_villa'
  | 'cafe'
  | 'school'
  | 'park'
  | 'alie_villa'
  | 'joseph_loft'
  | 'iysha_bungalow'
  | 'amie_manor'
  | 'hawa_sanctuary'
  | 'neo_plaza'
  | 'hokage_mansion'
  | 'ninja_academy'
  | 'ichiraku_ramen'
  | 'training_grounds'
  | 'uchiha_clan_compound'
  | 'chunin_arena';

export interface BuildingInfo {
  id: BuildingId;
  cityId?: 'city1' | 'city2' | 'city3';
  name: string;
  subtitle: string;
  category: 'residence' | 'cafe' | 'school' | 'park';
  description: string;
  position: [number, number, number];
  size: [number, number, number];
  entrance: [number, number, number];
  gatherSpots: [number, number][];
  interiorSpots?: [number, number][];
  wallColor: string;
  roofColor: string;
  accentColor: string;
  residentIds: string[];
}

export interface RoutineStep {
  startHour: number;
  endHour: number;
  locationId: BuildingId;
  activity: string;
}

export type TwoPlaceSpotId =
  | 'gemini_river_pergola'
  | 'gemini_harbor_lounge'
  | 'neo_starlight_bench'
  | 'neo_sakura_terrace'
  | 'leaf_ramen_terrace'
  | 'leaf_hokage_overlook';

export interface TwoPlaceSeatCoord {
  x: number;
  z: number;
  rotationY: number;
  seatType: 'bench' | 'chair';
}

export interface TwoPlaceSpotInfo {
  id: TwoPlaceSpotId;
  cityId: 'city1' | 'city2' | 'city3';
  name: string;
  subtitle: string;
  description: string;
  nearestBuildingId: BuildingId;
  center: { x: number; z: number };
  seatA: TwoPlaceSeatCoord;
  seatB: TwoPlaceSeatCoord;
  chairA: TwoPlaceSeatCoord;
  chairB: TwoPlaceSeatCoord;
  accentColor: string;
}

export interface AICharacter {
  id: string;
  visualPreset: NpcVisualPreset;
  cityId: 'city1' | 'city2' | 'city3';
  homeId: BuildingId;
  outfitColor: string;
  accentColor: string;
  hairColor: string;
  skinColor: string;
  scale: number;
  routines: RoutineStep[];
  currentPosition: { x: number; z: number };
  targetPosition: { x: number; z: number };
  rotationY: number;
  currentActivity: string;
  currentLocationId: BuildingId;
  sittingSpotId?: TwoPlaceSpotId | string | null;
  isMoving: boolean;
  isSitting?: boolean;
  isInsideHouse?: boolean;
  activeEmote?: {
    type: EmoteType;
    label?: string;
    expiresAt: number;
  } | null;
}

export type ExplorerOutfitStyle =
  | 'cyber_explorer'
  | 'royal_commander'
  | 'street_hoodie'
  | 'tactical_suit'
  | 'safari_blazer'
  | 'naruto_sage'
  | 'akatsuki_cloak'
  | 'jonin_vest'
  | 'hokage_cloak';

export type ExplorerHeadgear =
  | 'visor'
  | 'crown'
  | 'cap'
  | 'headphones'
  | 'shinobi_headband'
  | 'hokage_hat'
  | 'anbu_mask'
  | 'none';

export type ExplorerBackGear =
  | 'jetpack'
  | 'cape'
  | 'backpack'
  | 'giant_scroll'
  | 'katana_pack'
  | 'katana_sheath'
  | 'uchiha_fan'
  | 'none';

export interface ExplorerProfile {
  name: string;
  skinColor: string;
  outfitColor: string;
  secondaryColor?: string;
  pantsColor?: string;
  shoesColor?: string;
  hairColor: string;
  outfitStyle?: ExplorerOutfitStyle;
  headgear?: ExplorerHeadgear;
  backGear?: ExplorerBackGear;
}

export type CameraViewMode =
  | 'chase'
  | 'vehicle'
  | 'movie'
  | 'drone'
  | 'satellite'
  | 'first_person'
  | 'panoramic'
  | 'sky'
  | 'action';
