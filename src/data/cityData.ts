import {
  AICharacter,
  BuildingId,
  BuildingInfo,
  CreatedWorldObject,
  EmoteType,
  ExplorerProfile,
  RoutineStep,
  TimePhase,
  TwoPlaceSeatCoord,
  TwoPlaceSpotId,
  TwoPlaceSpotInfo,
  WeatherType,
} from '../types/game';

let uniqueIdCounter = 0;
export function createUniqueId(prefix = 'id'): string {
  uniqueIdCounter += 1;
  return `${prefix}_${Date.now()}_${uniqueIdCounter}_${Math.random().toString(36).slice(2, 7)}`;
}

export const DEFAULT_EXPLORER_PROFILE: ExplorerProfile = {
  name: 'Explorer',
  skinColor: '#E5B887',
  outfitColor: '#F59E0B',
  secondaryColor: '#38BDF8',
  pantsColor: '#0F172A',
  shoesColor: '#F59E0B',
  hairColor: '#1E293B',
  outfitStyle: 'cyber_explorer',
  headgear: 'visor',
  backGear: 'jetpack',
};

export const CITY_BUILDINGS: Record<BuildingId, BuildingInfo> = {
  solaris_house: {
    id: 'solaris_house',
    cityId: 'city1',
    name: 'West Maple Design Loft',
    subtitle: 'West Maple Avenue · No. 12',
    category: 'residence',
    description:
      'A handcrafted two-story timber, stone, and glass architectural home with a wrap-around front porch, gabled roof dormers, solar arrays, and a landscaped cedar-fenced courtyard.',
    position: [-22, 0, -19.8],
    size: [8.4, 5.4, 6.8],
    entrance: [-22, 0, -14.2],
    gatherSpots: [
      [-23.6, -14.2],
      [-20.4, -14.2],
      [-16.0, -14.2],
      [-22.0, -13.0],
      [-27.2, -20.0],
    ],
    interiorSpots: [
      [-23.8, -20.0],
      [-20.2, -20.0],
      [-22.0, -18.2],
    ],
    wallColor: '#FFF3E2',
    roofColor: '#B93829',
    accentColor: '#F59E0B',
    residentIds: ['npc_01', 'npc_03'],
  },
  lin_cottage: {
    id: 'lin_cottage',
    cityId: 'city1',
    name: 'East Blossom Conservatory',
    subtitle: 'East Blossom Lane · No. 4',
    category: 'residence',
    description:
      'A picturesque botanical cottage and acoustic studio with clapboard siding, louvered shutters, a glass greenhouse wing, and a picket-fenced flower garden beside Sakura Creek.',
    position: [22, 0, -19.4],
    size: [8.0, 5.2, 6.4],
    entrance: [22, 0, -14.0],
    gatherSpots: [
      [20.2, -14.5],
      [23.8, -14.5],
      [26.2, -14.5],
      [22.0, -12.9],
      [27.0, -21.0],
    ],
    interiorSpots: [
      [20.4, -19.6],
      [23.6, -19.6],
      [22.0, -17.8],
    ],
    wallColor: '#ECFDF5',
    roofColor: '#1E6052',
    accentColor: '#10B981',
    residentIds: ['npc_04', 'npc_05'],
  },
  hearth_villa: {
    id: 'hearth_villa',
    cityId: 'city1',
    name: 'Hearthstone Civic Commons',
    subtitle: 'South Harbor Promenade · No. 8',
    category: 'residence',
    description:
      'A grand neighborhood manor and co-living villa overlooking the South Harbor Pier, featuring warm brick chimneys, a timber veranda, wrought-iron estate gates, and manicured lawns.',
    position: [22, 0, 21.0],
    size: [8.4, 5.4, 6.8],
    entrance: [22, 0, 15.4],
    gatherSpots: [
      [20.2, 15.2],
      [23.8, 15.2],
      [16.0, 14.8],
      [22.0, 13.0],
      [27.0, 24.0],
    ],
    interiorSpots: [
      [20.2, 21.2],
      [23.8, 21.2],
      [22.0, 19.4],
    ],
    wallColor: '#F5EFE6',
    roofColor: '#4338CA',
    accentColor: '#818CF8',
    residentIds: ['npc_02'],
  },
  cafe: {
    id: 'cafe',
    cityId: 'city1',
    name: 'Sunbeam Espresso Café',
    subtitle: 'Southwest Harbor Corner Plaza',
    category: 'cafe',
    description:
      'A warm masonry roastery and bistro terrace featuring striped awnings, an open brick-and-brass customer plaza, and umbrella-shaded courtyard café tables.',
    position: [-22.5, 0, 20.6],
    size: [8.6, 5.0, 6.8],
    entrance: [-16.2, 0, 15.4],
    gatherSpots: [
      [-16.2, 15.4],
      [-15.2, 17.8],
      [-15.2, 20.6],
      [-22.5, 14.4],
      [-13.6, 15.4],
    ],
    wallColor: '#FFF7ED',
    roofColor: '#C2410C',
    accentColor: '#FB923C',
    residentIds: ['npc_02'],
  },
  school: {
    id: 'school',
    cityId: 'city1',
    name: 'Horizon Innovation Academy',
    subtitle: 'Northeast Campus Boulevard · No. 1',
    category: 'school',
    description:
      'Fonima’s architectural research institute and civic hall, crowned with a gabled clock tower, columned portico, and a landscaped campus courtyard beside East Avenue.',
    position: [20.2, 0, -31.8],
    size: [11.8, 6.8, 7.4],
    entrance: [20.2, 0, -25.6],
    gatherSpots: [
      [17.4, -25.4],
      [23.0, -25.4],
      [20.2, -25.4],
      [14.6, -25.8],
      [20.2, -37.2],
    ],
    wallColor: '#F8FAFC',
    roofColor: '#1D4ED8',
    accentColor: '#38BDF8',
    residentIds: ['npc_01', 'npc_03', 'npc_05'],
  },
  park: {
    id: 'park',
    cityId: 'city1',
    name: 'Central Starlight Park',
    subtitle: 'Emerald Heart of Fonima',
    category: 'park',
    description:
      'An expansive central sanctuary with a tiered crystal fountain, sakura & oak groves, music gazebo, and scenic footpaths radiating out to the island’s forests and sea coast.',
    position: [0, 0, 1],
    size: [14, 1, 14],
    entrance: [0, 0, 4.4],
    gatherSpots: [
      [-3.8, 2.6],
      [3.8, 2.6],
      [-3.4, -1.8],
      [3.4, -1.8],
      [0, 5.0],
      [0, 36],
      [-36, 2],
      [36, 2],
    ],
    wallColor: '#DCFCE7',
    roofColor: '#16A34A',
    accentColor: '#34D399',
    residentIds: ['npc_04'],
  },
  alie_villa: {
    id: 'alie_villa',
    cityId: 'city2',
    name: 'Cyber-Solar Villa',
    subtitle: 'City 2 · North Neon Horizon Blvd · No. 1',
    category: 'residence',
    description:
      'A smart solar-powered residence and engineering studio in Vision City featuring a glowing cyan roof array and timber-glass veranda.',
    position: [186, 0, -34],
    size: [8.2, 5.2, 6.6],
    entrance: [186, 0, -28.6],
    gatherSpots: [
      [184.2, -28.0],
      [187.8, -28.0],
      [186.0, -26.5],
      [176.0, -28.0],
    ],
    interiorSpots: [
      [184.4, -34.2],
      [187.6, -34.2],
      [186.0, -32.6],
    ],
    wallColor: '#EFF6FF',
    roofColor: '#0284C7',
    accentColor: '#22D3EE',
    residentIds: ['npc_06'],
  },
  joseph_loft: {
    id: 'joseph_loft',
    cityId: 'city2',
    name: 'Quantum Prism Loft',
    subtitle: 'City 2 · Northeast Lagoon Terrace · No. 2',
    category: 'residence',
    description:
      'A sleek architectural loft and acoustics studio overlooking the bioluminescent cyan lagoon of Vision City.',
    position: [240, 0, -16],
    size: [8.0, 5.2, 6.4],
    entrance: [240, 0, -10.8],
    gatherSpots: [
      [238.2, -10.2],
      [241.8, -10.2],
      [240.0, -8.8],
      [232.0, -10.0],
    ],
    interiorSpots: [
      [238.4, -16.2],
      [241.6, -16.2],
      [240.0, -14.6],
    ],
    wallColor: '#FAF5FF',
    roofColor: '#7C3AED',
    accentColor: '#A855F7',
    residentIds: ['npc_07'],
  },
  iysha_bungalow: {
    id: 'iysha_bungalow',
    cityId: 'city2',
    name: 'Emerald Bio-Villa',
    subtitle: 'City 2 · Northwest Conservatory Lane · No. 3',
    category: 'residence',
    description:
      'A lush botanical bungalow and eco-design conservatory in Vision City surrounded by glowing crystal-sakura trees and cedar woodwork.',
    position: [155, 0, -16],
    size: [8.0, 5.2, 6.4],
    entrance: [155, 0, -10.8],
    gatherSpots: [
      [153.2, -10.2],
      [156.8, -10.2],
      [155.0, -8.8],
      [163.0, -10.0],
    ],
    interiorSpots: [
      [153.4, -16.2],
      [156.6, -16.2],
      [155.0, -14.6],
    ],
    wallColor: '#ECFDF5',
    roofColor: '#0D9488',
    accentColor: '#2DD4BF',
    residentIds: ['npc_08'],
  },
  amie_manor: {
    id: 'amie_manor',
    cityId: 'city2',
    name: 'Starlight Couture Manor',
    subtitle: 'City 2 · Southwest Lagoon Promenade · No. 4',
    category: 'residence',
    description:
      'A vibrant design studio and lounge near the Solstice Geodesic Bio-Dome in Vision City.',
    position: [154, 0, 16],
    size: [8.2, 5.2, 6.6],
    entrance: [154, 0, 10.6],
    gatherSpots: [
      [152.2, 10.0],
      [155.8, 10.0],
      [154.0, 8.6],
      [164.0, 12.0],
    ],
    interiorSpots: [
      [152.4, 16.2],
      [155.6, 16.2],
      [154.0, 14.6],
    ],
    wallColor: '#FFF1F2',
    roofColor: '#DB2777',
    accentColor: '#F472B6',
    residentIds: ['npc_09'],
  },
  hawa_sanctuary: {
    id: 'hawa_sanctuary',
    cityId: 'city2',
    name: 'Astral Sanctuary Villa',
    subtitle: 'City 2 · Southeast Horizon Overlook · No. 5',
    category: 'residence',
    description:
      'A serene domed observatory villa overlooking the eastern ocean in Vision City.',
    position: [241, 0, 16],
    size: [8.0, 5.2, 6.4],
    entrance: [241, 0, 10.8],
    gatherSpots: [
      [239.2, 10.2],
      [242.8, 10.2],
      [241.0, 8.8],
      [233.0, 12.0],
    ],
    interiorSpots: [
      [239.4, 16.2],
      [242.6, 16.2],
      [241.0, 14.6],
    ],
    wallColor: '#FFFBEB',
    roofColor: '#D97706',
    accentColor: '#FBBF24',
    residentIds: ['npc_10'],
  },
  neo_plaza: {
    id: 'neo_plaza',
    cityId: 'city2',
    name: 'Vision City Cyber-Core Plaza',
    subtitle: 'City 2 · Anti-Gravity Fountain & Central Hub',
    category: 'park',
    description:
      'The luminous heart of Vision City featuring the levitating Anti-Gravity Gyroscope Fountain and futuristic promenade.',
    position: [198, 0, 0],
    size: [16, 1, 16],
    entrance: [198, 0, 4.8],
    gatherSpots: [
      [193.5, 3.2],
      [202.5, 3.2],
      [193.5, -3.2],
      [202.5, -3.2],
      [198.0, 5.8],
      [184.0, -2.5],
      [172.0, 16.0],
      [222.0, 16.0],
    ],
    wallColor: '#E0F2FE',
    roofColor: '#0284C7',
    accentColor: '#22D3EE',
    residentIds: ['npc_06', 'npc_07', 'npc_08', 'npc_09', 'npc_10'],
  },
  hokage_mansion: {
    id: 'hokage_mansion',
    cityId: 'city3',
    name: 'Crimson Hokage Residence & Shinobi HQ',
    subtitle: 'Hidden Leaf Village · Central Kage Plaza · North',
    category: 'residence',
    description:
      'The crimson cylindrical administrative fortress at the foot of the Monument Mountain, crowned with sweeping pagoda roofs.',
    position: [0, 0, -942],
    size: [26.0, 14.0, 22.0],
    entrance: [0, 0, -927.5],
    gatherSpots: [
      [-5.0, -925.5],
      [5.0, -925.5],
      [0, -923.5],
      [-9.5, -928.0],
      [9.5, -928.0],
    ],
    interiorSpots: [
      [-2.5, -942.0],
      [2.5, -942.0],
      [0, -940.0],
    ],
    wallColor: '#FEE2E2',
    roofColor: '#DC2626',
    accentColor: '#FBBF24',
    residentIds: ['npc_11', 'npc_14'],
  },
  ninja_academy: {
    id: 'ninja_academy',
    cityId: 'city3',
    name: 'Hidden Leaf Shinobi Academy',
    subtitle: 'Hidden Leaf Village · West Academy Courtyard',
    category: 'school',
    description:
      'The historic multi-winged Academy featuring a courtyard tree swing, training grounds, and red-tiled pagoda roofs.',
    position: [-62, 0, -900],
    size: [18.2, 8.5, 12.8],
    entrance: [-62, 0, -886.0],
    gatherSpots: [
      [-59.5, -884.5],
      [-56.0, -885.0],
      [-64.5, -884.5],
      [-62.0, -882.0],
    ],
    interiorSpots: [
      [-64.0, -900.0],
      [-60.0, -900.0],
    ],
    wallColor: '#FEF3C7',
    roofColor: '#B91C1C',
    accentColor: '#F59E0B',
    residentIds: ['npc_13'],
  },
  ichiraku_ramen: {
    id: 'ichiraku_ramen',
    cityId: 'city3',
    name: 'Ichiraku Ramen Shop',
    subtitle: 'Hidden Leaf Village · Central Market Lantern Street',
    category: 'cafe',
    description:
      'A cozy hand-pulled miso & tonkotsu ramen stand glowing with warm paper lanterns, noren curtains, and wooden counter stools.',
    position: [24, 0, -832],
    size: [11.2, 5.4, 9.4],
    entrance: [24, 0, -824.5],
    gatherSpots: [
      [21.6, -824.2],
      [24.0, -824.2],
      [26.4, -824.2],
      [24.0, -822.2],
    ],
    interiorSpots: [
      [22.5, -831.5],
      [25.5, -831.5],
    ],
    wallColor: '#FEF3C7',
    roofColor: '#15803D',
    accentColor: '#F97316',
    residentIds: ['npc_11'],
  },
  training_grounds: {
    id: 'training_grounds',
    cityId: 'city3',
    name: 'Shinobi Training Grounds #3',
    subtitle: 'Hidden Leaf Village · West Riverside Park',
    category: 'park',
    description:
      'A riverside training field featuring wooden training posts, bullseye targets, and a crimson timber bridge over the village stream.',
    position: [-62, 0, -848],
    size: [26.0, 4.0, 26.0],
    entrance: [-62, 0, -836.0],
    gatherSpots: [
      [-65.2, -846.0],
      [-62.0, -846.0],
      [-58.8, -846.0],
      [-62.0, -839.0],
    ],
    wallColor: '#DCFCE7',
    roofColor: '#15803D',
    accentColor: '#22C55E',
    residentIds: ['npc_14', 'npc_11', 'npc_12', 'npc_13'],
  },
  uchiha_clan_compound: {
    id: 'uchiha_clan_compound',
    cityId: 'city3',
    name: 'Uchiha Clan Compound & Ancestral Hall',
    subtitle: 'Hidden Leaf Village · Northeast Walled District',
    category: 'residence',
    description:
      'A serene walled traditional compound with dark slate roofs, timber verandas, and quiet training courtyards.',
    position: [98, 0, -942],
    size: [26.0, 7.2, 22.0],
    entrance: [98, 0, -928.5],
    gatherSpots: [
      [95.5, -927.0],
      [100.5, -927.0],
      [98.0, -924.5],
    ],
    interiorSpots: [
      [96.0, -942.0],
      [100.0, -942.0],
    ],
    wallColor: '#F8FAFC',
    roofColor: '#1E293B',
    accentColor: '#EF4444',
    residentIds: ['npc_12'],
  },
  chunin_arena: {
    id: 'chunin_arena',
    cityId: 'city3',
    name: 'Chunin Exam Arena & Pagoda Tower',
    subtitle: 'Hidden Leaf Village · Southeast East-Bank Colosseum',
    category: 'school',
    description:
      'A grand multi-tiered circular colosseum crowned with emerald pagoda roofs and ceremonial banners.',
    position: [98, 0, -844],
    size: [25.0, 12.4, 25.0],
    entrance: [98, 0, -828.5],
    gatherSpots: [
      [95.0, -826.0],
      [101.0, -826.0],
      [98.0, -823.5],
    ],
    interiorSpots: [
      [96.5, -844.0],
      [99.5, -844.0],
    ],
    wallColor: '#FEF3C7',
    roofColor: '#15803D',
    accentColor: '#DC2626',
    residentIds: ['npc_12', 'npc_14'],
  },
};

export const INITIAL_CHARACTERS: AICharacter[] = [
  {
    id: 'npc_01',
    visualPreset: 'preset_01',
    cityId: 'city1',
    homeId: 'solaris_house',
    outfitColor: '#2563EB',
    accentColor: '#60A5FA',
    hairColor: '#111827',
    skinColor: '#4A2E1B',
    scale: 1.04,
    routines: [
      { startHour: 6, endHour: 8, locationId: 'solaris_house', activity: 'At West Maple Design Loft' },
      { startHour: 8, endHour: 12, locationId: 'school', activity: 'At Horizon Innovation Academy' },
      { startHour: 12, endHour: 14, locationId: 'cafe', activity: 'At Sunbeam Espresso Café' },
      { startHour: 14, endHour: 18, locationId: 'park', activity: 'Walking in Central Starlight Park' },
      { startHour: 18, endHour: 21, locationId: 'hearth_villa', activity: 'At Hearthstone Civic Commons' },
      { startHour: 21, endHour: 6, locationId: 'solaris_house', activity: 'Resting at West Maple Loft' },
    ],
    currentPosition: { x: -21.5, z: -14.0 },
    targetPosition: { x: -21.5, z: -14.0 },
    rotationY: 0,
    currentActivity: 'Walking in Fonima',
    currentLocationId: 'solaris_house',
    isMoving: false,
  },
  {
    id: 'npc_02',
    visualPreset: 'preset_02',
    cityId: 'city1',
    homeId: 'hearth_villa',
    outfitColor: '#D97706',
    accentColor: '#FBBF24',
    hairColor: '#1C1917',
    skinColor: '#52321E',
    scale: 1.06,
    routines: [
      { startHour: 6, endHour: 14, locationId: 'cafe', activity: 'At Sunbeam Espresso Café' },
      { startHour: 14, endHour: 17, locationId: 'park', activity: 'Strolling in Central Starlight Park' },
      { startHour: 17, endHour: 19, locationId: 'cafe', activity: 'At Sunbeam Espresso Café' },
      { startHour: 19, endHour: 6, locationId: 'hearth_villa', activity: 'At Hearthstone Civic Commons' },
    ],
    currentPosition: { x: -15.8, z: 15.4 },
    targetPosition: { x: -15.8, z: 15.4 },
    rotationY: 0.8,
    currentActivity: 'Outside Sunbeam Espresso Café',
    currentLocationId: 'cafe',
    isMoving: false,
  },
  {
    id: 'npc_03',
    visualPreset: 'preset_03',
    cityId: 'city1',
    homeId: 'solaris_house',
    outfitColor: '#059669',
    accentColor: '#34D399',
    hairColor: '#1E293B',
    skinColor: '#8D5524',
    scale: 0.98,
    routines: [
      { startHour: 6, endHour: 8, locationId: 'solaris_house', activity: 'At West Maple Design Loft' },
      { startHour: 8, endHour: 13, locationId: 'school', activity: 'At Horizon Innovation Academy' },
      { startHour: 13, endHour: 17, locationId: 'park', activity: 'Exploring Central Starlight Park' },
      { startHour: 17, endHour: 19, locationId: 'cafe', activity: 'At Sunbeam Espresso Café' },
      { startHour: 19, endHour: 22, locationId: 'hearth_villa', activity: 'At Hearthstone Civic Commons' },
      { startHour: 22, endHour: 6, locationId: 'solaris_house', activity: 'At West Maple Design Loft' },
    ],
    currentPosition: { x: -2.5, z: 2.5 },
    targetPosition: { x: -2.5, z: 2.5 },
    rotationY: 0,
    currentActivity: 'Walking in Central Starlight Park',
    currentLocationId: 'park',
    isMoving: false,
  },
  {
    id: 'npc_04',
    visualPreset: 'preset_04',
    cityId: 'city1',
    homeId: 'lin_cottage',
    outfitColor: '#7C3AED',
    accentColor: '#C084FC',
    hairColor: '#1E1B4B',
    skinColor: '#D4A373',
    scale: 1.0,
    routines: [
      { startHour: 6, endHour: 11, locationId: 'park', activity: 'Walking in Central Starlight Park' },
      { startHour: 11, endHour: 13.5, locationId: 'cafe', activity: 'At Sunbeam Espresso Café' },
      { startHour: 13.5, endHour: 18, locationId: 'park', activity: 'In Central Starlight Park' },
      { startHour: 18, endHour: 21, locationId: 'lin_cottage', activity: 'At East Blossom Conservatory' },
      { startHour: 21, endHour: 23, locationId: 'park', activity: 'Evening stroll in Central Park' },
      { startHour: 23, endHour: 6, locationId: 'lin_cottage', activity: 'At East Blossom Conservatory' },
    ],
    currentPosition: { x: 2.8, z: 1.8 },
    targetPosition: { x: 2.8, z: 1.8 },
    rotationY: 0,
    currentActivity: 'In Central Starlight Park',
    currentLocationId: 'park',
    isMoving: false,
  },
  {
    id: 'npc_05',
    visualPreset: 'preset_05',
    cityId: 'city1',
    homeId: 'lin_cottage',
    outfitColor: '#DB2777',
    accentColor: '#F472B6',
    hairColor: '#1E1B4B',
    skinColor: '#E0AC69',
    scale: 0.98,
    routines: [
      { startHour: 6, endHour: 8.5, locationId: 'lin_cottage', activity: 'At East Blossom Conservatory' },
      { startHour: 8.5, endHour: 12.5, locationId: 'school', activity: 'At Horizon Innovation Academy' },
      { startHour: 12.5, endHour: 16, locationId: 'cafe', activity: 'At Sunbeam Espresso Café' },
      { startHour: 16, endHour: 19, locationId: 'park', activity: 'Strolling through Central Park' },
      { startHour: 19, endHour: 22, locationId: 'hearth_villa', activity: 'At Hearthstone Civic Commons' },
      { startHour: 22, endHour: 6, locationId: 'lin_cottage', activity: 'At East Blossom Conservatory' },
    ],
    currentPosition: { x: 18.8, z: -25.4 },
    targetPosition: { x: 18.8, z: -25.4 },
    rotationY: 0,
    currentActivity: 'Outside Horizon Innovation Academy',
    currentLocationId: 'school',
    isMoving: false,
  },
  {
    id: 'npc_06',
    visualPreset: 'preset_06',
    cityId: 'city2',
    homeId: 'alie_villa',
    outfitColor: '#0284C7',
    accentColor: '#22D3EE',
    hairColor: '#0F172A',
    skinColor: '#4A2E1B',
    scale: 1.05,
    routines: [
      { startHour: 6, endHour: 9, locationId: 'alie_villa', activity: 'At Cyber-Solar Villa' },
      { startHour: 9, endHour: 11.5, locationId: 'neo_plaza', activity: 'At Vision City Cyber-Core Plaza' },
      { startHour: 11.5, endHour: 17, locationId: 'park', activity: 'Visiting Fonima Park' },
      { startHour: 17, endHour: 21.5, locationId: 'neo_plaza', activity: 'At Vision City Cyber-Core Plaza' },
      { startHour: 21.5, endHour: 6, locationId: 'alie_villa', activity: 'At Cyber-Solar Villa' },
    ],
    currentPosition: { x: 194.5, z: 2.8 },
    targetPosition: { x: 194.5, z: 2.8 },
    rotationY: 0,
    currentActivity: 'Walking in Vision City Cyber-Core Plaza',
    currentLocationId: 'neo_plaza',
    isMoving: false,
  },
  {
    id: 'npc_07',
    visualPreset: 'preset_07',
    cityId: 'city2',
    homeId: 'joseph_loft',
    outfitColor: '#7C3AED',
    accentColor: '#C084FC',
    hairColor: '#1E1B4B',
    skinColor: '#52321E',
    scale: 1.04,
    routines: [
      { startHour: 6, endHour: 9.5, locationId: 'joseph_loft', activity: 'At Quantum Prism Loft' },
      { startHour: 9.5, endHour: 12, locationId: 'neo_plaza', activity: 'At Vision City Cyber-Core Plaza' },
      { startHour: 12, endHour: 17, locationId: 'cafe', activity: 'Visiting Fonima Café' },
      { startHour: 17, endHour: 22, locationId: 'neo_plaza', activity: 'At Vision City Cyber-Core Plaza' },
      { startHour: 22, endHour: 6, locationId: 'joseph_loft', activity: 'At Quantum Prism Loft' },
    ],
    currentPosition: { x: 201.5, z: -2.6 },
    targetPosition: { x: 201.5, z: -2.6 },
    rotationY: 0,
    currentActivity: 'Walking in Vision City Cyber-Core Plaza',
    currentLocationId: 'neo_plaza',
    isMoving: false,
  },
  {
    id: 'npc_08',
    visualPreset: 'preset_08',
    cityId: 'city2',
    homeId: 'iysha_bungalow',
    outfitColor: '#0D9488',
    accentColor: '#2DD4BF',
    hairColor: '#111827',
    skinColor: '#8D5524',
    scale: 1.0,
    routines: [
      { startHour: 6, endHour: 9, locationId: 'iysha_bungalow', activity: 'At Emerald Bio-Villa' },
      { startHour: 9, endHour: 11.5, locationId: 'neo_plaza', activity: 'At Vision City Cyber-Core Plaza' },
      { startHour: 11.5, endHour: 17, locationId: 'park', activity: 'Visiting Fonima Park' },
      { startHour: 17, endHour: 21.5, locationId: 'neo_plaza', activity: 'At Vision City Cyber-Core Plaza' },
      { startHour: 21.5, endHour: 6, locationId: 'iysha_bungalow', activity: 'At Emerald Bio-Villa' },
    ],
    currentPosition: { x: 195.8, z: 3.1 },
    targetPosition: { x: 195.8, z: 3.1 },
    rotationY: 0,
    currentActivity: 'Walking in Vision City Cyber-Core Plaza',
    currentLocationId: 'neo_plaza',
    isMoving: false,
  },
  {
    id: 'npc_09',
    visualPreset: 'preset_09',
    cityId: 'city2',
    homeId: 'amie_manor',
    outfitColor: '#DB2777',
    accentColor: '#F472B6',
    hairColor: '#1E1B4B',
    skinColor: '#4A2E1B',
    scale: 0.99,
    routines: [
      { startHour: 6, endHour: 9.5, locationId: 'amie_manor', activity: 'At Starlight Couture Manor' },
      { startHour: 9.5, endHour: 12, locationId: 'neo_plaza', activity: 'At Vision City Cyber-Core Plaza' },
      { startHour: 12, endHour: 17, locationId: 'cafe', activity: 'Visiting Fonima Café' },
      { startHour: 17, endHour: 22, locationId: 'neo_plaza', activity: 'At Vision City Cyber-Core Plaza' },
      { startHour: 22, endHour: 6, locationId: 'amie_manor', activity: 'At Starlight Couture Manor' },
    ],
    currentPosition: { x: 202.8, z: -2.2 },
    targetPosition: { x: 202.8, z: -2.2 },
    rotationY: 0,
    currentActivity: 'Walking in Vision City Cyber-Core Plaza',
    currentLocationId: 'neo_plaza',
    isMoving: false,
  },
  {
    id: 'npc_10',
    visualPreset: 'preset_10',
    cityId: 'city2',
    homeId: 'hawa_sanctuary',
    outfitColor: '#D97706',
    accentColor: '#FBBF24',
    hairColor: '#1C1917',
    skinColor: '#52321E',
    scale: 1.01,
    routines: [
      { startHour: 6, endHour: 9.5, locationId: 'hawa_sanctuary', activity: 'At Astral Sanctuary Villa' },
      { startHour: 9.5, endHour: 11.5, locationId: 'neo_plaza', activity: 'At Vision City Cyber-Core Plaza' },
      { startHour: 11.5, endHour: 17, locationId: 'school', activity: 'Visiting Horizon Academy' },
      { startHour: 17, endHour: 22, locationId: 'neo_plaza', activity: 'At Vision City Cyber-Core Plaza' },
      { startHour: 22, endHour: 6, locationId: 'hawa_sanctuary', activity: 'At Astral Sanctuary Villa' },
    ],
    currentPosition: { x: 198.0, z: 5.2 },
    targetPosition: { x: 198.0, z: 5.2 },
    rotationY: 0,
    currentActivity: 'Walking in Vision City Cyber-Core Plaza',
    currentLocationId: 'neo_plaza',
    isMoving: false,
  },
  {
    id: 'npc_11',
    visualPreset: 'preset_11',
    cityId: 'city3',
    homeId: 'hokage_mansion',
    outfitColor: '#F97316',
    accentColor: '#EF4444',
    hairColor: '#FBBF24',
    skinColor: '#F5CBA7',
    scale: 1.03,
    routines: [
      { startHour: 6, endHour: 10, locationId: 'hokage_mansion', activity: 'At Crimson Hokage Residence' },
      { startHour: 10, endHour: 13, locationId: 'training_grounds', activity: 'At Shinobi Training Grounds #3' },
      { startHour: 13, endHour: 16, locationId: 'ichiraku_ramen', activity: 'At Ichiraku Ramen Shop' },
      { startHour: 16, endHour: 20, locationId: 'ninja_academy', activity: 'At Hidden Leaf Shinobi Academy' },
      { startHour: 20, endHour: 6, locationId: 'hokage_mansion', activity: 'At Crimson Hokage Residence' },
    ],
    currentPosition: { x: 24.0, z: -824.2 },
    targetPosition: { x: 24.0, z: -824.2 },
    rotationY: 0,
    currentActivity: 'Outside Ichiraku Ramen Shop',
    currentLocationId: 'ichiraku_ramen',
    isMoving: false,
  },
  {
    id: 'npc_12',
    visualPreset: 'preset_12',
    cityId: 'city3',
    homeId: 'uchiha_clan_compound',
    outfitColor: '#312E81',
    accentColor: '#EF4444',
    hairColor: '#0F172A',
    skinColor: '#F5D6C6',
    scale: 1.04,
    routines: [
      { startHour: 6, endHour: 10, locationId: 'uchiha_clan_compound', activity: 'At Ancestral Hall' },
      { startHour: 10, endHour: 14, locationId: 'training_grounds', activity: 'At Shinobi Training Grounds #3' },
      { startHour: 14, endHour: 18, locationId: 'chunin_arena', activity: 'At Chunin Exam Arena' },
      { startHour: 18, endHour: 22, locationId: 'hokage_mansion', activity: 'At Crimson Hokage Residence' },
      { startHour: 22, endHour: 6, locationId: 'uchiha_clan_compound', activity: 'At Ancestral Hall' },
    ],
    currentPosition: { x: -58.8, z: -846.0 },
    targetPosition: { x: -58.8, z: -846.0 },
    rotationY: 0,
    currentActivity: 'At Shinobi Training Grounds #3',
    currentLocationId: 'training_grounds',
    isMoving: false,
  },
  {
    id: 'npc_13',
    visualPreset: 'preset_13',
    cityId: 'city3',
    homeId: 'ninja_academy',
    outfitColor: '#E11D48',
    accentColor: '#FDA4AF',
    hairColor: '#F472B6',
    skinColor: '#F5D6C6',
    scale: 0.99,
    routines: [
      { startHour: 6, endHour: 11, locationId: 'ninja_academy', activity: 'At Hidden Leaf Shinobi Academy' },
      { startHour: 11, endHour: 14, locationId: 'training_grounds', activity: 'At Shinobi Training Grounds #3' },
      { startHour: 14, endHour: 17, locationId: 'ichiraku_ramen', activity: 'At Ichiraku Ramen Shop' },
      { startHour: 17, endHour: 21, locationId: 'hokage_mansion', activity: 'At Crimson Hokage Residence' },
      { startHour: 21, endHour: 6, locationId: 'ninja_academy', activity: 'At Hidden Leaf Shinobi Academy' },
    ],
    currentPosition: { x: -56.0, z: -885.0 },
    targetPosition: { x: -56.0, z: -885.0 },
    rotationY: 0,
    currentActivity: 'Outside Hidden Leaf Shinobi Academy',
    currentLocationId: 'ninja_academy',
    isMoving: false,
  },
  {
    id: 'npc_14',
    visualPreset: 'preset_14',
    cityId: 'city3',
    homeId: 'training_grounds',
    outfitColor: '#1E293B',
    accentColor: '#22C55E',
    hairColor: '#E2E8F0',
    skinColor: '#F5D6C6',
    scale: 1.05,
    routines: [
      { startHour: 6, endHour: 11, locationId: 'training_grounds', activity: 'At Shinobi Training Grounds #3' },
      { startHour: 11, endHour: 15, locationId: 'hokage_mansion', activity: 'At Crimson Hokage Residence' },
      { startHour: 15, endHour: 18, locationId: 'chunin_arena', activity: 'At Chunin Exam Arena' },
      { startHour: 18, endHour: 22, locationId: 'ichiraku_ramen', activity: 'At Ichiraku Ramen Shop' },
      { startHour: 22, endHour: 6, locationId: 'training_grounds', activity: 'At Shinobi Training Grounds #3' },
    ],
    currentPosition: { x: -62.0, z: -839.0 },
    targetPosition: { x: -62.0, z: -839.0 },
    rotationY: 0,
    currentActivity: 'At Shinobi Training Grounds #3',
    currentLocationId: 'training_grounds',
    isMoving: false,
  },
];

export const INITIAL_CREATED_OBJECTS: CreatedWorldObject[] = [
  {
    id: 'obj_init_arch',
    name: 'Sun-Weave Kinetic Pergola',
    category: 'lantern_arch',
    locationId: 'solaris_house',
    position: { x: -16.0, z: -16.8 },
    primaryColor: '#F59E0B',
    accentColor: '#38BDF8',
    createdAtTime: '09:15 AM',
  },
  {
    id: 'obj_init_beacon',
    name: 'Micro-Grid Autonomous Beacon',
    category: 'solar_bot',
    locationId: 'school',
    position: { x: 15.8, z: -25.8 },
    primaryColor: '#38BDF8',
    accentColor: '#10B981',
    createdAtTime: '09:20 AM',
  },
  {
    id: 'obj_init_chime',
    name: 'Harmonic Rain & Wind Sculpture',
    category: 'sound_sculpture',
    locationId: 'lin_cottage',
    position: { x: 16.0, z: -14.8 },
    primaryColor: '#10B981',
    accentColor: '#A7F3D0',
    createdAtTime: '09:25 AM',
  },
];

export function formatGameClock(hourFloat: number): string {
  const normalized = ((hourFloat % 24) + 24) % 24;
  const hours = Math.floor(normalized);
  const minutes = Math.floor((normalized - hours) * 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function getTimePhase(hourFloat: number): TimePhase {
  const h = ((hourFloat % 24) + 24) % 24;
  if (h >= 5.5 && h < 8) return 'dawn';
  if (h >= 8 && h < 12.5) return 'morning';
  if (h >= 12.5 && h < 17.5) return 'afternoon';
  if (h >= 17.5 && h < 20.5) return 'sunset';
  return 'night';
}

export function getTimePhaseLabel(phase: TimePhase): string {
  switch (phase) {
    case 'dawn':
      return 'Rose Dawn';
    case 'morning':
      return 'Sunlit Morning';
    case 'afternoon':
      return 'Golden Afternoon';
    case 'sunset':
      return 'Amber Dusk';
    case 'night':
      return 'Starlight Night';
  }
}

export const WEATHER_CONFIG: Record<WeatherType, { label: string; description: string }> = {
  sunny: {
    label: 'Sunny',
    description: 'Clear skies and warm golden sunshine across Fonima',
  },
  cloudy: {
    label: 'Cloudy',
    description: 'Soft overcast clouds and a cool, gentle breeze drifting through the plaza',
  },
  rainy: {
    label: 'Rainy',
    description: 'Steady rainfall with glistening cobblestones and cozy indoor shelter',
  },
};

export function getWeatherLabel(weather: WeatherType): string {
  return WEATHER_CONFIG[weather]?.label || 'Sunny';
}

export function getNextPeriodicWeather(current: WeatherType): WeatherType {
  const roll = Math.random();
  if (current === 'sunny') {
    return roll < 0.65 ? 'cloudy' : 'rainy';
  }
  if (current === 'cloudy') {
    return roll < 0.5 ? 'rainy' : 'sunny';
  }
  return roll < 0.6 ? 'cloudy' : 'sunny';
}

export function getActiveRoutineForHour(character: AICharacter, hourFloat: number): RoutineStep {
  const h = ((hourFloat % 24) + 24) % 24;
  for (const step of character.routines) {
    if (step.startHour < step.endHour) {
      if (h >= step.startHour && h < step.endHour) {
        return step;
      }
    } else {
      if (h >= step.startHour || h < step.endHour) {
        return step;
      }
    }
  }
  return character.routines[0];
}

export function decideAutonomousActivity(
  character: AICharacter,
  hourFloat: number,
  weather: WeatherType = 'sunny'
): {
  locationId: BuildingId;
  activity: string;
} {
  const h = ((hourFloat % 24) + 24) % 24;
  const baseRoutine = getActiveRoutineForHour(character, hourFloat);

  // Overnight rest inside home building
  if (h >= 22.5 || h < 6) {
    return {
      locationId: character.homeId,
      activity: `At ${CITY_BUILDINGS[character.homeId].name}`,
    };
  }

  // City 2 NPCs return to J-Tech City before evening
  if (character.cityId === 'city2' && h >= 18) {
    const city2Loc: BuildingId = h >= 21.5 ? character.homeId : 'neo_plaza';
    return {
      locationId: city2Loc,
      activity: `At ${CITY_BUILDINGS[city2Loc].name}`,
    };
  }

  // Seek indoor shelter during rain if scheduled outdoors
  if (weather === 'rainy') {
    const loc = baseRoutine.locationId;
    if (loc === 'park' || loc === 'neo_plaza' || loc === 'training_grounds') {
      const shelterLoc: BuildingId =
        character.cityId === 'city3'
          ? 'ichiraku_ramen'
          : character.cityId === 'city2'
          ? character.homeId
          : 'cafe';
      return {
        locationId: shelterLoc,
        activity: `Sheltering at ${CITY_BUILDINGS[shelterLoc].name}`,
      };
    }
  }

  return {
    locationId: baseRoutine.locationId,
    activity: baseRoutine.activity,
  };
}

export interface ResidentWeatherWardrobeInfo {
  weather: WeatherType;
  styleKey: 'sunny_light' | 'cloudy_layered' | 'rainy_coat';
  outfitColor: string;
  accentColor: string;
  pantsColor: string;
  shoesColor: string;
}

function normalizeWeatherType(rawWeather: unknown): WeatherType {
  if (rawWeather === 'rainy' || rawWeather === 'cloudy' || rawWeather === 'sunny') {
    return rawWeather;
  }
  return 'sunny';
}

export function getResidentWeatherWardrobe(
  character: Pick<AICharacter, 'id' | 'visualPreset' | 'outfitColor' | 'accentColor'>,
  rawWeather: WeatherType | unknown = 'sunny'
): ResidentWeatherWardrobeInfo {
  const weather = normalizeWeatherType(rawWeather);
  const styleKey = (character?.visualPreset || character?.id || '').toLowerCase();

  if (styleKey === 'preset_01') {
    if (weather === 'rainy') {
      return {
        weather,
        styleKey: 'rainy_coat',
        outfitColor: '#EAB308',
        accentColor: '#38BDF8',
        pantsColor: '#0F172A',
        shoesColor: '#CA8A04',
      };
    }
    if (weather === 'cloudy') {
      return {
        weather,
        styleKey: 'cloudy_layered',
        outfitColor: '#0F766E',
        accentColor: '#F59E0B',
        pantsColor: '#1E293B',
        shoesColor: '#334155',
      };
    }
    return {
      weather: 'sunny',
      styleKey: 'sunny_light',
      outfitColor: '#0284C7',
      accentColor: '#FBBF24',
      pantsColor: '#475569',
      shoesColor: '#0F172A',
    };
  }

  if (styleKey === 'preset_03') {
    if (weather === 'rainy') {
      return {
        weather,
        styleKey: 'rainy_coat',
        outfitColor: '#06B6D4',
        accentColor: '#A3E635',
        pantsColor: '#0F172A',
        shoesColor: '#0891B2',
      };
    }
    if (weather === 'cloudy') {
      return {
        weather,
        styleKey: 'cloudy_layered',
        outfitColor: '#4F46E5',
        accentColor: '#34D399',
        pantsColor: '#1E293B',
        shoesColor: '#312E81',
      };
    }
    return {
      weather: 'sunny',
      styleKey: 'sunny_light',
      outfitColor: '#10B981',
      accentColor: '#FACC15',
      pantsColor: '#334155',
      shoesColor: '#059669',
    };
  }

  if (styleKey === 'preset_04') {
    if (weather === 'rainy') {
      return {
        weather,
        styleKey: 'rainy_coat',
        outfitColor: '#F43F5E',
        accentColor: '#6EE7B7',
        pantsColor: '#1E1B4B',
        shoesColor: '#E11D48',
      };
    }
    if (weather === 'cloudy') {
      return {
        weather,
        styleKey: 'cloudy_layered',
        outfitColor: '#8B5CF6',
        accentColor: '#34D399',
        pantsColor: '#312E81',
        shoesColor: '#4C1D95',
      };
    }
    return {
      weather: 'sunny',
      styleKey: 'sunny_light',
      outfitColor: '#EC4899',
      accentColor: '#2DD4BF',
      pantsColor: '#3730A3',
      shoesColor: '#BE185D',
    };
  }

  if (styleKey === 'preset_02') {
    if (weather === 'rainy') {
      return {
        weather,
        styleKey: 'rainy_coat',
        outfitColor: '#0D9488',
        accentColor: '#FBBF24',
        pantsColor: '#1C1917',
        shoesColor: '#0F766E',
      };
    }
    if (weather === 'cloudy') {
      return {
        weather,
        styleKey: 'cloudy_layered',
        outfitColor: '#991B1B',
        accentColor: '#FBBF24',
        pantsColor: '#292524',
        shoesColor: '#7F1D1D',
      };
    }
    return {
      weather: 'sunny',
      styleKey: 'sunny_light',
      outfitColor: '#F97316',
      accentColor: '#FDE68A',
      pantsColor: '#292524',
      shoesColor: '#C2410C',
    };
  }

  if (styleKey === 'preset_05') {
    if (weather === 'rainy') {
      return {
        weather,
        styleKey: 'rainy_coat',
        outfitColor: '#D946EF',
        accentColor: '#FACC15',
        pantsColor: '#1E1B4B',
        shoesColor: '#A21CAF',
      };
    }
    if (weather === 'cloudy') {
      return {
        weather,
        styleKey: 'cloudy_layered',
        outfitColor: '#9333EA',
        accentColor: '#38BDF8',
        pantsColor: '#1E293B',
        shoesColor: '#6B21A8',
      };
    }
    return {
      weather: 'sunny',
      styleKey: 'sunny_light',
      outfitColor: '#F43F5E',
      accentColor: '#FDE047',
      pantsColor: '#334155',
      shoesColor: '#E11D48',
    };
  }

  if (weather === 'rainy') {
    return {
      weather,
      styleKey: 'rainy_coat',
      outfitColor: '#F59E0B',
      accentColor: '#22D3EE',
      pantsColor: '#0F172A',
      shoesColor: '#D97706',
    };
  }
  if (weather === 'cloudy') {
    return {
      weather,
      styleKey: 'cloudy_layered',
      outfitColor: '#6366F1',
      accentColor: '#FBBF24',
      pantsColor: '#1E293B',
      shoesColor: '#4338CA',
    };
  }
  return {
    weather: 'sunny',
    styleKey: 'sunny_light',
    outfitColor: character?.outfitColor || '#0EA5E9',
    accentColor: character?.accentColor || '#F97316',
    pantsColor: '#334155',
    shoesColor: '#0284C7',
  };
}

export const EMOTE_CATALOG: {
  type: Exclude<EmoteType, 'none'>;
  label: string;
}[] = [
  { type: 'dance', label: 'Dance' },
  { type: 'laugh', label: 'Laugh' },
  { type: 'wave', label: 'Wave' },
  { type: 'cheer', label: 'Cheer' },
  { type: 'think', label: 'Think' },
  { type: 'clap', label: 'Clap' },
];

export function pickAutonomousEmote(weather: WeatherType = 'sunny'): {
  type: Exclude<EmoteType, 'none'>;
  label: string;
} {
  const pool: Exclude<EmoteType, 'none'>[] =
    weather === 'rainy'
      ? ['wave', 'think', 'clap']
      : ['wave', 'cheer', 'dance', 'clap', 'laugh', 'think'];
  const picked = pool[Math.floor(Math.random() * pool.length)];
  const item = EMOTE_CATALOG.find((e) => e.type === picked) || EMOTE_CATALOG[2];
  return { type: item.type, label: item.label };
}

export const TWO_PLACE_SPOTS: Record<TwoPlaceSpotId, TwoPlaceSpotInfo> = {
  gemini_river_pergola: {
    id: 'gemini_river_pergola',
    cityId: 'city1',
    name: 'Silverbrook Riverside Rose Bench & Lounge',
    subtitle: 'Fonima · West Park & Riverbank Sanctuary',
    description:
      'A riverside pergola sanctuary featuring a shared teak loveseat bench, two cushioned wicker lounge chairs, a stone bistro table, and blooming rose arches.',
    nearestBuildingId: 'park',
    center: { x: -11.5, z: 5.4 },
    seatA: { x: -12.05, z: 4.65, rotationY: 0.16, seatType: 'bench' },
    seatB: { x: -10.95, z: 4.65, rotationY: -0.16, seatType: 'bench' },
    chairA: { x: -12.55, z: 6.25, rotationY: 1.35, seatType: 'chair' },
    chairB: { x: -10.45, z: 6.25, rotationY: -1.35, seatType: 'chair' },
    accentColor: '#F43F5E',
  },
  gemini_harbor_lounge: {
    id: 'gemini_harbor_lounge',
    cityId: 'city1',
    name: 'Blossom Overlook Two-Place Terrace & Chairs',
    subtitle: 'Fonima · East Sakura Creek & Fountain View',
    description:
      'A sunlit garden terrace overlooking Central Starlight Fountain and Sakura Creek, complete with a two-seater garden bench and twin lounge armchairs.',
    nearestBuildingId: 'park',
    center: { x: 11.5, z: 5.4 },
    seatA: { x: 10.95, z: 4.65, rotationY: 0.16, seatType: 'bench' },
    seatB: { x: 12.05, z: 4.65, rotationY: -0.16, seatType: 'bench' },
    chairA: { x: 10.45, z: 6.25, rotationY: 1.35, seatType: 'chair' },
    chairB: { x: 12.55, z: 6.25, rotationY: -1.35, seatType: 'chair' },
    accentColor: '#10B981',
  },
  neo_starlight_bench: {
    id: 'neo_starlight_bench',
    cityId: 'city2',
    name: 'Starlight Cyber-Garden Two-Place Bench & Chairs',
    subtitle: 'Vision City · Northwest Canal & Gyroscope Overlook',
    description:
      'A luminous seating sanctuary in Vision City featuring a cyan-neon & teak loveseat bench and two futuristic lounge chairs.',
    nearestBuildingId: 'neo_plaza',
    center: { x: 186.5, z: -9.5 },
    seatA: { x: 185.95, z: -10.25, rotationY: 0.16, seatType: 'bench' },
    seatB: { x: 187.05, z: -10.25, rotationY: -0.16, seatType: 'bench' },
    chairA: { x: 185.45, z: -8.65, rotationY: 1.35, seatType: 'chair' },
    chairB: { x: 187.55, z: -8.65, rotationY: -1.35, seatType: 'chair' },
    accentColor: '#22D3EE',
  },
  neo_sakura_terrace: {
    id: 'neo_sakura_terrace',
    cityId: 'city2',
    name: 'Astral Lagoon Two-Place Loveseat & Bistro Terrace',
    subtitle: 'Vision City · Southeast Starlight Canal Sanctuary',
    description:
      'A rose-gold and starlight retreat beside the bioluminescent canal, offering a shared loveseat bench and twin cyber-chairs.',
    nearestBuildingId: 'neo_plaza',
    center: { x: 209.5, z: 9.5 },
    seatA: { x: 208.95, z: 8.75, rotationY: 0.16, seatType: 'bench' },
    seatB: { x: 210.05, z: 8.75, rotationY: -0.16, seatType: 'bench' },
    chairA: { x: 208.45, z: 10.35, rotationY: 1.35, seatType: 'chair' },
    chairB: { x: 210.55, z: 10.35, rotationY: -1.35, seatType: 'chair' },
    accentColor: '#F472B6',
  },
  leaf_ramen_terrace: {
    id: 'leaf_ramen_terrace',
    cityId: 'city3',
    name: 'Ichiraku Lantern Two-Place Ramen Terrace',
    subtitle: 'Hidden Leaf Village · Central Market Lantern Sanctuary',
    description:
      'A cozy wooden bench and tea-table terrace right outside Ichiraku Ramen Shop under glowing red paper lanterns and sakura blossoms.',
    nearestBuildingId: 'ichiraku_ramen',
    center: { x: 15.0, z: -828.5 },
    seatA: { x: 14.45, z: -829.25, rotationY: 0.16, seatType: 'bench' },
    seatB: { x: 15.55, z: -829.25, rotationY: -0.16, seatType: 'bench' },
    chairA: { x: 13.95, z: -827.65, rotationY: 1.35, seatType: 'chair' },
    chairB: { x: 16.05, z: -827.65, rotationY: -1.35, seatType: 'chair' },
    accentColor: '#F97316',
  },
  leaf_hokage_overlook: {
    id: 'leaf_hokage_overlook',
    cityId: 'city3',
    name: 'Hokage Monument Two-Place Sakura Overlook',
    subtitle: 'Hidden Leaf Village · Grand Kage Plaza Sanctuary',
    description:
      'A scenic wooden loveseat and lounge terrace facing the Crimson Hokage Residence and carved stone monument.',
    nearestBuildingId: 'hokage_mansion',
    center: { x: -24.5, z: -940.0 },
    seatA: { x: -25.05, z: -940.75, rotationY: 0.16, seatType: 'bench' },
    seatB: { x: -23.95, z: -940.75, rotationY: -0.16, seatType: 'bench' },
    chairA: { x: -25.55, z: -939.15, rotationY: 1.35, seatType: 'chair' },
    chairB: { x: -23.45, z: -939.15, rotationY: -1.35, seatType: 'chair' },
    accentColor: '#EF4444',
  },
};

export const ALL_WORLD_SEATS: (TwoPlaceSeatCoord & { id: string; spotId?: TwoPlaceSpotId })[] = [
  ...Object.values(TWO_PLACE_SPOTS).flatMap((spot) => [
    { ...spot.seatA, id: `${spot.id}_seatA`, spotId: spot.id },
    { ...spot.seatB, id: `${spot.id}_seatB`, spotId: spot.id },
    { ...spot.chairA, id: `${spot.id}_chairA`, spotId: spot.id },
    { ...spot.chairB, id: `${spot.id}_chairB`, spotId: spot.id },
  ]),
  { id: 'park_west_bench_A', x: -4.3, z: 0.55, rotationY: Math.PI / 2, seatType: 'bench' },
  { id: 'park_west_bench_B', x: -4.3, z: 1.45, rotationY: Math.PI / 2, seatType: 'bench' },
  { id: 'park_east_bench_A', x: 4.3, z: 0.55, rotationY: -Math.PI / 2, seatType: 'bench' },
  { id: 'park_east_bench_B', x: 4.3, z: 1.45, rotationY: -Math.PI / 2, seatType: 'bench' },
  { id: 'park_north_bench_A', x: -0.48, z: -3.3, rotationY: 0, seatType: 'bench' },
  { id: 'park_north_bench_B', x: 0.48, z: -3.3, rotationY: 0, seatType: 'bench' },
];

export function findNearestSeatForPosition(
  x: number,
  z: number,
  maxRadius = 1.65
): (TwoPlaceSeatCoord & { id: string; spotId?: TwoPlaceSpotId }) | null {
  let best: (TwoPlaceSeatCoord & { id: string; spotId?: TwoPlaceSpotId }) | null = null;
  let bestDist = maxRadius;
  for (const s of ALL_WORLD_SEATS) {
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}
