import { CITY_BUILDINGS } from '../data/cityData';
import { BuildingId } from '../types/game';

/**
 * Canonical 3D World <-> 2D Overhead Map Coordinate System
 * ---------------------------------------------------------
 * Three.js World Axes (in meters):
 *   +X = East  (right on map)     |  -X = West  (left on map)
 *   -Z = North (up on map)        |  +Z = South (down on map)
 *
 * All map regions, buildings, roads, bridges, and GPS waypoints use exact 1:1 Three.js (x, z) meters.
 */
export interface WorldPoint2D {
  x: number;
  z: number;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const WORLD_MAP_BOUNDS: WorldBounds = {
  minX: -145,
  maxX: 270,
  minZ: -1012,
  maxZ: 92,
};

export type CityZoneId = 'city1' | 'city2' | 'city3' | 'highway' | 'bridge';

export type DestinationCategory =
  | 'city_hub'
  | 'residence'
  | 'cafe'
  | 'school'
  | 'park'
  | 'landmark'
  | 'bridge_highway';

export type RouteMode = 'pedestrian' | 'vehicle';

export interface VehicleMarkerPose {
  x: number;
  z: number;
  rotationY: number;
  speedKmh?: number;
  isMoving?: boolean;
}

export interface WorldDestination {
  id: string;
  buildingId?: BuildingId;
  name: string;
  shortName: string;
  subtitle: string;
  cityId: CityZoneId;
  category: DestinationCategory;
  x: number;
  z: number;
  roadNodeId: string;
  vehicleAccessible: boolean;
  vehicleRoadNodeId?: string;
  accentColor: string;
}

export type RoadKind = 'highway' | 'bridge' | 'avenue' | 'village_street' | 'walkway';

export interface RoadNode {
  id: string;
  x: number;
  z: number;
  roadName: string;
  zone: CityZoneId;
}

export interface RoadEdge {
  id: string;
  from: string;
  to: string;
  kind: RoadKind;
  roadName: string;
  length: number;
  vehicleAllowed: boolean;
}

export interface RoadProjection {
  edge: RoadEdge;
  nodeA: RoadNode;
  nodeB: RoadNode;
  projX: number;
  projZ: number;
  t: number;
  distFromPoint: number;
}

export interface GpsRoute {
  destination: WorldDestination;
  mode: RouteMode;
  waypoints: WorldPoint2D[];
  nodeNames: string[];
  totalDistanceMeters: number;
  initialTotalDistanceMeters: number;
  remainingDistanceMeters: number;
  progressPercent: number;
  currentInstruction: string;
  nextTurnDirection: 'straight' | 'left' | 'right' | 'u_turn' | 'arrive';
  nextTurnDistanceMeters: number;
  cardinalDirection: string;
  isOffRoute: boolean;
  calculatedAtMs: number;
  vehicleUnavailableReason?: string | null;
}

export interface MapRegionPreset {
  id: 'all' | 'city1' | 'city2' | 'city3';
  label: string;
  centerX: number;
  centerZ: number;
  spanMeters: number;
}

export const MAP_REGION_PRESETS: MapRegionPreset[] = [
  {
    id: 'all',
    label: 'All World',
    centerX: 62,
    centerZ: -460,
    spanMeters: 1120,
  },
  {
    id: 'city1',
    label: 'Fonima',
    centerX: 0,
    centerZ: 0,
    spanMeters: 138,
  },
  {
    id: 'city2',
    label: 'Vision City',
    centerX: 198,
    centerZ: 0,
    spanMeters: 132,
  },
  {
    id: 'city3',
    label: 'Hidden Leaf',
    centerX: 0,
    centerZ: -885,
    spanMeters: 245,
  },
];

// ============================================================================
// 0. SHARED SUNLIT BAY ISLAND & SKYBRIDGE / CAUSEWAY GEOMETRY HELPERS
// ============================================================================

export const SUNLIT_ISLAND_CENTER: WorldPoint2D = { x: 218, z: -130 };

export function getSunlitIslandRadiusAtAngle(theta: number): number {
  return 33.5 + 3.0 * Math.cos(2 * theta - 0.4) + 1.8 * Math.sin(3 * theta + 0.9);
}

export function isPointOnSunlitIsland(x: number, z: number, margin = 0): boolean {
  const dx = x - SUNLIT_ISLAND_CENTER.x;
  const dz = z - SUNLIT_ISLAND_CENTER.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 46 + margin) return false;
  const theta = Math.atan2(dz, dx);
  return dist <= getSunlitIslandRadiusAtAngle(theta) + margin;
}

export function clampPointToSunlitIsland(
  x: number,
  z: number,
  inset = 1.0
): WorldPoint2D {
  const dx = x - SUNLIT_ISLAND_CENTER.x;
  const dz = z - SUNLIT_ISLAND_CENTER.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.001) return { x, z };
  const theta = Math.atan2(dz, dx);
  const maxR = Math.max(4, getSunlitIslandRadiusAtAngle(theta) - inset);
  if (dist <= maxR) return { x, z };
  return {
    x: SUNLIT_ISLAND_CENTER.x + (dx / dist) * maxR,
    z: SUNLIT_ISLAND_CENTER.z + (dz / dist) * maxR,
  };
}

export interface SkybridgeSpinePoint {
  x: number;
  z: number;
  y: number;
}

function buildSkybridgeSpineSamples(): SkybridgeSpinePoint[] {
  const pts: SkybridgeSpinePoint[] = [];
  const smoothstep = (t: number) => t * t * (3 - 2 * t);

  // 1) South Approach Curve: (174, -48) -> control (174, -56) -> (171.5, -66)
  const sSteps = 6;
  for (let i = 0; i < sSteps; i++) {
    const u = i / sSteps;
    const inv = 1 - u;
    const x = inv * inv * 174 + 2 * inv * u * 174 + u * u * 171.5;
    const z = inv * inv * -48 + 2 * inv * u * -56 + u * u * -66;
    const y = 0.095 + (0.42 - 0.095) * smoothstep(u);
    pts.push({ x, z, y });
  }

  // 2) Main Elevated Straight Span: (171.5, -66) -> (20.0, -694)
  const mSteps = 42;
  for (let i = 0; i <= mSteps; i++) {
    const t = i / mSteps;
    const x = 171.5 + (20.0 - 171.5) * t;
    const z = -66 + (-694 - -66) * t;
    const arch = Math.max(0, 4 * t * (1 - t));
    const y = 0.42 + arch * 3.1;
    pts.push({ x, z, y });
  }

  // 3) North Hermite S-Ramp: (20.0, -694) -> (0, -728) flush onto Shinobi Expressway
  const nSteps = 8;
  const p0x = 20.0, p0z = -694;
  const t0x = -9.4, t0z = -39.0;
  const p1x = 0, p1z = -728;
  const t1x = 0, t1z = -35.0;
  for (let i = 1; i <= nSteps; i++) {
    const s = i / nSteps;
    const s2 = s * s;
    const s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1;
    const h10 = s3 - 2 * s2 + s;
    const h01 = -2 * s3 + 3 * s2;
    const h11 = s3 - s2;
    const x = h00 * p0x + h10 * t0x + h01 * p1x + h11 * t1x;
    const z = h00 * p0z + h10 * t0z + h01 * p1z + h11 * t1z;
    const y = 0.42 + (0.11 - 0.42) * smoothstep(s);
    pts.push({ x, z, y });
  }

  return pts;
}

export const SKYBRIDGE_SPINE_SAMPLES: SkybridgeSpinePoint[] = buildSkybridgeSpineSamples();

export function getIslandCausewaySurfaceInfo(
  px: number,
  pz: number
): { onCauseway: boolean; y: number; dist: number } {
  const dx = Math.abs(px - 198);
  if (dx <= 5.0 && pz <= -47.5 && pz >= -104.5) {
    const smoothstep = (t: number) => t * t * (3 - 2 * t);
    let y = 0.24;
    if (pz > -56) {
      const t = Math.max(0, Math.min(1, (-48 - pz) / 8));
      y = 0.095 + (0.24 - 0.095) * smoothstep(t);
    } else if (pz < -96) {
      const t = Math.max(0, Math.min(1, (pz - -104) / 8));
      y = 0.095 + (0.24 - 0.095) * smoothstep(t);
    }
    return { onCauseway: true, y, dist: dx };
  }
  return { onCauseway: false, y: 0, dist: Infinity };
}

export function getSkybridgeSurfaceInfo(
  px: number,
  pz: number,
  halfWidth = 5.6
): { onDeck: boolean; y: number; dist: number; segIndex: number } {
  let bestDist = Infinity;
  let bestY = 0;
  let bestIdx = -1;
  const pts = SKYBRIDGE_SPINE_SAMPLES;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz;
    if (lenSq < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((px - a.x) * abx + (pz - a.z) * abz) / lenSq));
    const cx = a.x + abx * t;
    const cz = a.z + abz * t;
    const d = Math.hypot(px - cx, pz - cz);
    if (d < bestDist) {
      bestDist = d;
      bestY = a.y + (b.y - a.y) * t;
      bestIdx = i;
    }
  }
  return {
    onDeck: bestDist <= halfWidth,
    y: bestDist <= halfWidth ? bestY : 0,
    dist: bestDist,
    segIndex: bestIdx,
  };
}

// ============================================================================
// 1. EXACT ROAD NETWORK GRAPH (Matched 1:1 to CityViewport3D & ninjaVillageBuilder)
// ============================================================================

const RAW_NODES: RoadNode[] = [
  // --- VISIONS CITY (city1, center 0, 0) ---
  { id: 'v_nw', x: -10.5, z: -10.5, roadName: 'North Blvd & West Ave', zone: 'city1' },
  { id: 'v_n', x: 0, z: -10.5, roadName: 'North Blvd & Expressway Junction', zone: 'city1' },
  { id: 'v_ne', x: 10.5, z: -10.5, roadName: 'North Blvd & East Ave', zone: 'city1' },
  { id: 'v_w', x: -10.5, z: 0, roadName: 'West Avenue', zone: 'city1' },
  { id: 'v_e', x: 10.5, z: 0, roadName: 'East Ave & Bridge Approach', zone: 'city1' },
  { id: 'v_sw', x: -10.5, z: 10.5, roadName: 'South Blvd & West Ave', zone: 'city1' },
  { id: 'v_s', x: 0, z: 10.5, roadName: 'South Blvd & Harbor Promenade', zone: 'city1' },
  { id: 'v_se', x: 10.5, z: 10.5, roadName: 'South Blvd & East Ave', zone: 'city1' },

  { id: 'v_n_end', x: 0, z: -38.5, roadName: 'North Expressway Portal', zone: 'city1' },
  { id: 'v_west_north', x: -10.5, z: -30, roadName: 'West Avenue North', zone: 'city1' },
  { id: 'v_west_south', x: -10.5, z: 30, roadName: 'West Avenue South', zone: 'city1' },
  { id: 'v_east_academy', x: 10.5, z: -25.8, roadName: 'East Ave (Academy Walk)', zone: 'city1' },
  { id: 'v_east_north', x: 10.5, z: -30, roadName: 'East Avenue North', zone: 'city1' },
  { id: 'v_east_south', x: 10.5, z: 30, roadName: 'East Avenue South', zone: 'city1' },

  { id: 'v_nb_solaris', x: -22, z: -10.5, roadName: 'North Blvd (West Maple)', zone: 'city1' },
  { id: 'v_nb_west_end', x: -36, z: -10.5, roadName: 'North Blvd West Trail', zone: 'city1' },
  { id: 'v_nb_blossom', x: 22, z: -10.5, roadName: 'North Blvd (East Blossom)', zone: 'city1' },
  { id: 'v_nb_east_end', x: 36, z: -10.5, roadName: 'North Blvd East Trail', zone: 'city1' },

  { id: 'v_sb_cafe', x: -22.5, z: 10.5, roadName: 'South Blvd (Sunbeam Café)', zone: 'city1' },
  { id: 'v_sb_west_end', x: -36, z: 10.5, roadName: 'South Blvd West Trail', zone: 'city1' },
  { id: 'v_sb_hearth', x: 22, z: 10.5, roadName: 'South Blvd (Hearthstone)', zone: 'city1' },
  { id: 'v_sb_east_end', x: 36, z: 10.5, roadName: 'South Blvd East Trail', zone: 'city1' },

  { id: 'v_cafe_east_gate', x: -10.5, z: 15.6, roadName: 'West Ave (Sunbeam Café Gate)', zone: 'city1' },
  { id: 'v_solaris_ent', x: -22, z: -14.2, roadName: 'West Maple Loft Entrance', zone: 'city1' },
  { id: 'v_blossom_ent', x: 22, z: -14.0, roadName: 'East Blossom Gate', zone: 'city1' },
  { id: 'v_hearth_ent', x: 22, z: 15.4, roadName: 'Hearthstone Estate Gate', zone: 'city1' },
  { id: 'v_cafe_ent', x: -16.2, z: 15.4, roadName: 'Sunbeam Café Plaza', zone: 'city1' },
  { id: 'v_academy_ent', x: 20.2, z: -25.6, roadName: 'Horizon Academy Forecourt', zone: 'city1' },
  { id: 'v_park_ent', x: 0, z: 4.4, roadName: 'Central Starlight Park', zone: 'city1' },
  { id: 'v_harbor_mid', x: 0, z: 42, roadName: 'South Harbor Promenade', zone: 'city1' },
  { id: 'v_harbor_pier', x: 0, z: 74, roadName: 'South Harbor Beach & Pier', zone: 'city1' },
  { id: 'v_bridge_approach', x: 36.5, z: 0, roadName: 'East Bay Bridge Approach', zone: 'city1' },

  // --- GOLDEN HORIZON SUSPENSION BRIDGE (z = 0, x = 58..140) ---
  { id: 'bridge_west', x: 58, z: 0, roadName: 'Golden Horizon Bridge West', zone: 'bridge' },
  { id: 'bridge_mid', x: 99, z: 0, roadName: 'Golden Horizon Suspension Bridge', zone: 'bridge' },
  { id: 'bridge_east', x: 140, z: 0, roadName: 'Golden Horizon Bridge East', zone: 'bridge' },

  // --- J-TECH CITY (city2, center 198, 0) ---
  { id: 'j_w_ave_0', x: 174, z: 0, roadName: 'Neon Horizon & West Inner Ave', zone: 'city2' },
  { id: 'j_w_ave_nw', x: 174, z: -10.8, roadName: 'West Inner Ave North', zone: 'city2' },
  { id: 'j_w_ave_n', x: 174, z: -28.6, roadName: 'Northwest Horizon Loop', zone: 'city2' },
  { id: 'j_w_ave_sw', x: 174, z: 10.8, roadName: 'West Inner Ave South', zone: 'city2' },
  { id: 'j_w_ave_s', x: 174, z: 24, roadName: 'West Bio-Dome Ave', zone: 'city2' },

  { id: 'j_plaza_w', x: 186.5, z: 0, roadName: 'Cyber-Core Plaza West', zone: 'city2' },
  { id: 'j_plaza_n', x: 198, z: -10.2, roadName: 'Cyber-Core Plaza North', zone: 'city2' },
  { id: 'j_plaza_e', x: 209.5, z: 0, roadName: 'Cyber-Core Plaza East', zone: 'city2' },
  { id: 'j_plaza_s', x: 198, z: 10.2, roadName: 'Cyber-Core Plaza South', zone: 'city2' },
  { id: 'j_plaza_ent', x: 198, z: 4.8, roadName: 'Cyber-Core Fountain', zone: 'city2' },

  { id: 'j_n_mid', x: 198, z: -28.6, roadName: 'North Synthwave Blvd', zone: 'city2' },
  { id: 'j_n_end', x: 198, z: -42, roadName: 'North Synthwave Terrace', zone: 'city2' },
  { id: 'j_n_interchange', x: 198, z: -48, roadName: 'Vision City North Coastal Interchange', zone: 'city2' },
  { id: 'j_nw_connector', x: 174, z: -48, roadName: 'North Coastal Great Naruto Bridge Ramp', zone: 'city2' },
  { id: 'j_direct_bridge_start', x: 171.5, z: -66, roadName: 'Great Naruto Bridge South Portal', zone: 'bridge' },
  { id: 'j_s_end', x: 198, z: 42, roadName: 'South Synthwave Blvd', zone: 'city2' },

  // --- BANANA ISLAND & CAUSEWAY (center 218, -130) ---
  { id: 'j_island_causeway', x: 198, z: -78, roadName: 'Banana Island Causeway Bridge', zone: 'bridge' },
  { id: 'j_island_entry', x: 198, z: -104, roadName: 'Banana Island Arrival Road', zone: 'city2' },
  { id: 'j_island_approach', x: 198, z: -118, roadName: 'Banana Island Station Entry Curve', zone: 'city2' },
  { id: 'j_island_station', x: 216, z: -124, roadName: 'Banana Island Bus Station', zone: 'city2' },
  { id: 'j_island_turn', x: 229, z: -116, roadName: 'Banana Island Bus Turnaround', zone: 'city2' },
  { id: 'j_island_return', x: 205, z: -110, roadName: 'Banana Island Return Lane', zone: 'city2' },
  { id: 'j_island_lawn', x: 224, z: -140, roadName: 'Banana Island Open Coastal Lawn', zone: 'city2' },

  { id: 'j_e_ave_0', x: 222, z: 0, roadName: 'Neon Horizon & East Inner Ave', zone: 'city2' },
  { id: 'j_e_ave_ne', x: 222, z: -10.8, roadName: 'East Inner Ave North', zone: 'city2' },
  { id: 'j_e_ave_n', x: 222, z: -28, roadName: 'Northeast Horizon Loop', zone: 'city2' },
  { id: 'j_e_ave_se', x: 222, z: 10.8, roadName: 'East Inner Ave South', zone: 'city2' },
  { id: 'j_e_ave_s', x: 222, z: 24, roadName: 'East Synth-Pyramid Ave', zone: 'city2' },
  { id: 'j_overlook', x: 248, z: 0, roadName: 'Eastern Horizon Ocean Overlook', zone: 'city2' },

  { id: 'j_alie_ent', x: 186, z: -28.6, roadName: 'Cyber-Solar Villa Entrance', zone: 'city2' },
  { id: 'j_iysha_ent', x: 155, z: -10.8, roadName: 'Emerald Bio-Villa Entrance', zone: 'city2' },
  { id: 'j_amie_ent', x: 154, z: 10.6, roadName: 'Starlight Couture Manor', zone: 'city2' },
  { id: 'j_joseph_ent', x: 240, z: -10.8, roadName: 'Quantum Prism Loft Entrance', zone: 'city2' },
  { id: 'j_hawa_ent', x: 241, z: 10.8, roadName: 'Astral Sanctuary Villa', zone: 'city2' },
  { id: 'j_biodome_ent', x: 170, z: 14, roadName: 'Solstice Bio-Dome Plaza', zone: 'city2' },
  { id: 'j_pyramid_ent', x: 226, z: 14, roadName: 'Nova Synth-Pyramid Plaza', zone: 'city2' },

  // --- GREAT NARUTO BRIDGE (VISION CITY <-> HIDDEN LEAF VILLAGE) ---
  { id: 'direct_bridge_q1', x: 133.6, z: -223, roadName: 'Great Naruto Bridge South Span', zone: 'bridge' },
  { id: 'direct_bridge_mid', x: 95.75, z: -380, roadName: 'Great Naruto Bridge Mid-Span', zone: 'bridge' },
  { id: 'direct_bridge_q3', x: 57.9, z: -537, roadName: 'Great Naruto Bridge North Span', zone: 'bridge' },
  { id: 'direct_bridge_n_ramp', x: 20, z: -694, roadName: 'Great Naruto Bridge North Approach', zone: 'bridge' },

  // --- EXTENDED NORTHERN SHINOBI HIGHWAY (x = 0, z = -38.5..-788) ---
  { id: 'hwy_outskirts', x: 0, z: -80, roadName: 'Shinobi Hwy · City Outskirts', zone: 'highway' },
  { id: 'hwy_rest', x: 0, z: -168, roadName: 'Shinobi Hwy · Traveler Rest Plaza', zone: 'highway' },
  { id: 'hwy_farms', x: 0, z: -282, roadName: 'Shinobi Hwy · Countryside Farms', zone: 'highway' },
  { id: 'hwy_sakura', x: 0, z: -386, roadName: 'Sakura Crossing Settlement', zone: 'highway' },
  { id: 'hwy_forest', x: 0, z: -482, roadName: 'Shinobi Hwy · Forest Road', zone: 'highway' },
  { id: 'hwy_canyon', x: 0, z: -562, roadName: 'Great Canyon Arch Bridge', zone: 'highway' },
  { id: 'hwy_tunnel', x: 0, z: -678, roadName: 'Mountain Pass Rock Tunnel', zone: 'highway' },
  { id: 'hwy_jtech_jct', x: 0, z: -728, roadName: 'Great Naruto Bridge & Torii Junction', zone: 'highway' },

  // --- HIDDEN LEAF VILLAGE (city3, root z = -480) ---
  { id: 'k_gate', x: 0, z: -788, roadName: 'Hidden Leaf Main Gate', zone: 'city3' },
  { id: 'k_c_ave1', x: 0, z: -816, roadName: 'Grand Central & Market Ave', zone: 'city3' },
  { id: 'k_c_rotunda', x: 0, z: -844, roadName: 'Central Pagoda Archway', zone: 'city3' },
  { id: 'k_c_ave2', x: 0, z: -872, roadName: 'Grand Central & Academy Ave', zone: 'city3' },
  { id: 'k_c_ave3', x: 0, z: -924, roadName: 'Kage Plaza & North Ave', zone: 'city3' },
  { id: 'k_hokage_ent', x: 0, z: -927.5, roadName: 'Crimson Hokage HQ', zone: 'city3' },

  // Ave 1 (South Market & Arena Ave, z = -816)
  { id: 'k_fw_ave1_end', x: -102, z: -816, roadName: 'Ave 1 West End', zone: 'city3' },
  { id: 'k_fw_ave1', x: -82, z: -816, roadName: 'Ave 1 & Far-West Lane', zone: 'city3' },
  { id: 'k_t_south_1', x: -62, z: -816, roadName: 'Ave 1 (Training Approach)', zone: 'city3' },
  { id: 'k_w_ave1', x: -42, z: -816, roadName: 'Ave 1 & West Connector St', zone: 'city3' },
  { id: 'k_food_south', x: -22, z: -816, roadName: 'Ave 1 (Ramen Pavilion)', zone: 'city3' },
  { id: 'k_ich_south', x: 24, z: -816, roadName: 'Ave 1 (Ichiraku & Bazaar)', zone: 'city3' },
  { id: 'k_bridge_south', x: 60.2, z: -816, roadName: 'South Market-Arena River Bridge', zone: 'city3' },
  { id: 'k_eb_ave1', x: 74, z: -816, roadName: 'Ave 1 & East-Bank Ave', zone: 'city3' },
  { id: 'k_arena_south', x: 98, z: -816, roadName: 'Ave 1 (Chunin Arena Approach)', zone: 'city3' },

  // Ave 2 (Mid Training & Academy Ave, z = -872)
  { id: 'k_fw_ave2_end', x: -102, z: -872, roadName: 'Ave 2 West End', zone: 'city3' },
  { id: 'k_fw_ave2', x: -82, z: -872, roadName: 'Ave 2 & Far-West Lane', zone: 'city3' },
  { id: 'k_t_north_2', x: -62, z: -872, roadName: 'Ave 2 (Academy & Training)', zone: 'city3' },
  { id: 'k_w_ave2', x: -42, z: -872, roadName: 'Ave 2 & West Connector St', zone: 'city3' },
  { id: 'k_civic_2', x: -24, z: -872, roadName: 'Ave 2 (Civic Hall)', zone: 'city3' },
  { id: 'k_hosp_2', x: 26, z: -872, roadName: 'Ave 2 (Hospital Approach)', zone: 'city3' },
  { id: 'k_bridge_mid', x: 57.8, z: -872, roadName: 'Central Academy River Bridge', zone: 'city3' },
  { id: 'k_eb_ave2', x: 74, z: -872, roadName: 'Ave 2 & East-Bank Ave', zone: 'city3' },
  { id: 'k_eacad_2', x: 98, z: -872, roadName: 'Ave 2 (East-Bank Campus)', zone: 'city3' },

  // Ave 3 (North Admin, Hospital & Uchiha Ave, z = -924)
  { id: 'k_fw_ave3_end', x: -102, z: -924, roadName: 'Ave 3 West End', zone: 'city3' },
  { id: 'k_fw_ave3', x: -82, z: -924, roadName: 'Ave 3 & Far-West Lane', zone: 'city3' },
  { id: 'k_w_ave3', x: -42, z: -924, roadName: 'Ave 3 & West Connector St', zone: 'city3' },
  { id: 'k_ewalk_3', x: 20.2, z: -924, roadName: 'Ave 3 & Hokage East Walk', zone: 'city3' },
  { id: 'k_bridge_north', x: 55.4, z: -924, roadName: 'North Clan River Bridge', zone: 'city3' },
  { id: 'k_eb_ave3', x: 74, z: -924, roadName: 'Ave 3 & East-Bank Ave', zone: 'city3' },
  { id: 'k_uchiha_3', x: 98, z: -924, roadName: 'Ave 3 (Uchiha Compound Gate)', zone: 'city3' },

  // Hokage Mountain Overlook Promenade (z = -964)
  { id: 'k_prom_west', x: -78, z: -964, roadName: 'Hokage Promenade West', zone: 'city3' },
  { id: 'k_w_promenade', x: -42, z: -964, roadName: 'Hokage Promenade & West St', zone: 'city3' },
  { id: 'k_hokage_overlook', x: 0, z: -964, roadName: 'Hokage Mountain Overlook', zone: 'city3' },
  { id: 'k_e_promenade', x: 20.2, z: -964, roadName: 'Hokage Promenade & East Walk', zone: 'city3' },
  { id: 'k_prom_east', x: 42, z: -964, roadName: 'Hokage Promenade East', zone: 'city3' },

  // Hidden Leaf Landmark Spurs & Training Stream Bridge
  { id: 'k_stream_bridge', x: -62, z: -829, roadName: 'Training Stream Red Footbridge', zone: 'city3' },
  { id: 'k_training_ent', x: -62, z: -836, roadName: 'Shinobi Training Grounds #3', zone: 'city3' },
  { id: 'k_training_east_path', x: -50, z: -848, roadName: 'Training Grounds Perimeter Path', zone: 'city3' },
  { id: 'k_training_north_path', x: -62, z: -862, roadName: 'Training Grounds North Exit', zone: 'city3' },
  { id: 'k_academy_ent', x: -62, z: -886, roadName: 'Hidden Leaf Shinobi Academy', zone: 'city3' },
  { id: 'k_civic_ent', x: -24, z: -891, roadName: 'Blue Civic Hall Forecourt', zone: 'city3' },
  { id: 'k_hospital_ent', x: 26, z: -891, roadName: 'Hidden Leaf General Hospital', zone: 'city3' },
  { id: 'k_food_ent', x: -22, z: -809, roadName: 'Ramen Pavilion Forecourt', zone: 'city3' },
  { id: 'k_market_ent', x: 25, z: -805, roadName: 'Market Bazaar Square', zone: 'city3' },
  { id: 'k_ichiraku_ent', x: 24, z: -824.5, roadName: 'Ichiraku Ramen Street', zone: 'city3' },
  { id: 'k_arena_ent', x: 98, z: -828.5, roadName: 'Chunin Exam Arena Plaza', zone: 'city3' },
  { id: 'k_e_academy_ent', x: 98, z: -882, roadName: 'East-Bank Academy Campus', zone: 'city3' },
  { id: 'k_uchiha_ent', x: 98, z: -928.5, roadName: 'Uchiha Clan Compound Gate', zone: 'city3' },
];

export const ROAD_NODES_BY_ID: Record<string, RoadNode> = Object.fromEntries(
  RAW_NODES.map((n) => [n.id, n])
);

const RAW_EDGE_DEFS: [string, string, RoadKind, string][] = [
  // Visions City streets
  ['v_nw', 'v_n', 'avenue', 'North Boulevard'],
  ['v_n', 'v_ne', 'avenue', 'North Boulevard'],
  ['v_nb_west_end', 'v_nb_solaris', 'walkway', 'North Woodland Trail'],
  ['v_nb_solaris', 'v_nw', 'avenue', 'North Boulevard'],
  ['v_ne', 'v_nb_blossom', 'avenue', 'North Boulevard'],
  ['v_nb_blossom', 'v_nb_east_end', 'walkway', 'North Woodland Trail'],

  ['v_sw', 'v_s', 'avenue', 'South Boulevard'],
  ['v_s', 'v_se', 'avenue', 'South Boulevard'],
  ['v_sb_west_end', 'v_sb_cafe', 'walkway', 'South Woodland Trail'],
  ['v_sb_cafe', 'v_sw', 'avenue', 'South Boulevard'],
  ['v_se', 'v_sb_hearth', 'avenue', 'South Boulevard'],
  ['v_sb_hearth', 'v_sb_east_end', 'walkway', 'South Woodland Trail'],

  ['v_west_north', 'v_nw', 'avenue', 'West Avenue'],
  ['v_nw', 'v_w', 'avenue', 'West Avenue'],
  ['v_w', 'v_sw', 'avenue', 'West Avenue'],
  ['v_sw', 'v_cafe_east_gate', 'avenue', 'West Avenue'],
  ['v_cafe_east_gate', 'v_west_south', 'avenue', 'West Avenue'],

  ['v_east_north', 'v_east_academy', 'avenue', 'East Avenue'],
  ['v_east_academy', 'v_ne', 'avenue', 'East Avenue'],
  ['v_ne', 'v_e', 'avenue', 'East Avenue'],
  ['v_e', 'v_se', 'avenue', 'East Avenue'],
  ['v_se', 'v_east_south', 'avenue', 'East Avenue'],

  ['v_n', 'v_n_end', 'avenue', 'North Expressway Connector'],
  ['v_s', 'v_park_ent', 'walkway', 'Central Starlight Park Walk'],
  ['v_s', 'v_harbor_mid', 'avenue', 'South Harbor Promenade'],
  ['v_harbor_mid', 'v_harbor_pier', 'walkway', 'South Harbor Beach Pier'],

  // Visions City entrances & driveways
  ['v_nb_solaris', 'v_solaris_ent', 'walkway', 'West Maple Loft Gate'],
  ['v_nb_blossom', 'v_blossom_ent', 'walkway', 'East Blossom Cottage Gate'],
  ['v_sb_hearth', 'v_hearth_ent', 'walkway', 'Hearthstone Estate Gate'],
  ['v_cafe_east_gate', 'v_cafe_ent', 'walkway', 'Sunbeam Café Plaza'],
  ['v_sb_cafe', 'v_cafe_ent', 'walkway', 'Sunbeam Café North Walk'],
  ['v_east_academy', 'v_academy_ent', 'walkway', 'Horizon Academy Walk'],

  // Bridge Approach & Golden Horizon Suspension Bridge
  ['v_e', 'v_bridge_approach', 'avenue', 'East Bay Bridge Approach'],
  ['v_bridge_approach', 'bridge_west', 'avenue', 'East Bay Bridge Approach'],
  ['bridge_west', 'bridge_mid', 'bridge', 'Golden Horizon Suspension Bridge'],
  ['bridge_mid', 'bridge_east', 'bridge', 'Golden Horizon Suspension Bridge'],

  // J-Tech City
  ['bridge_east', 'j_w_ave_0', 'avenue', 'Neon Horizon Avenue'],
  ['j_w_ave_0', 'j_plaza_w', 'avenue', 'Neon Horizon Avenue'],
  ['j_plaza_w', 'j_plaza_n', 'avenue', 'Cyber-Core Plaza Loop'],
  ['j_plaza_n', 'j_plaza_e', 'avenue', 'Cyber-Core Plaza Loop'],
  ['j_plaza_e', 'j_plaza_s', 'avenue', 'Cyber-Core Plaza Loop'],
  ['j_plaza_s', 'j_plaza_w', 'avenue', 'Cyber-Core Plaza Loop'],
  ['j_plaza_s', 'j_plaza_ent', 'walkway', 'Cyber-Core Plaza Walk'],
  ['j_plaza_e', 'j_e_ave_0', 'avenue', 'Neon Horizon Avenue'],
  ['j_e_ave_0', 'j_overlook', 'avenue', 'Eastern Horizon Overlook'],

  ['j_plaza_n', 'j_n_mid', 'avenue', 'North Synthwave Blvd'],
  ['j_n_mid', 'j_n_end', 'avenue', 'North Synthwave Blvd'],
  ['j_n_end', 'j_n_interchange', 'avenue', 'North Synthwave Blvd'],
  ['j_n_interchange', 'j_nw_connector', 'avenue', 'North Coastal Connector'],
  ['j_w_ave_n', 'j_nw_connector', 'avenue', 'West Inner Avenue North'],
  ['j_nw_connector', 'j_direct_bridge_start', 'bridge', 'Great Naruto Bridge Approach'],
  ['j_plaza_s', 'j_s_end', 'avenue', 'South Synthwave Blvd'],

  // Banana Island Causeway & Bus Station Loop
  ['j_n_interchange', 'j_island_causeway', 'bridge', 'Banana Island Causeway Bridge'],
  ['j_island_causeway', 'j_island_entry', 'bridge', 'Banana Island Causeway Bridge'],
  ['j_island_entry', 'j_island_approach', 'avenue', 'Banana Island Road'],
  ['j_island_approach', 'j_island_station', 'avenue', 'Banana Island Bus Station Loop'],
  ['j_island_station', 'j_island_turn', 'avenue', 'Banana Island Bus Station Loop'],
  ['j_island_turn', 'j_island_return', 'avenue', 'Banana Island Bus Station Loop'],
  ['j_island_return', 'j_island_entry', 'avenue', 'Banana Island Bus Station Loop'],
  ['j_island_station', 'j_island_lawn', 'walkway', 'Banana Island Lawn'],

  ['j_w_ave_n', 'j_w_ave_nw', 'avenue', 'West Inner Avenue'],
  ['j_w_ave_nw', 'j_w_ave_0', 'avenue', 'West Inner Avenue'],
  ['j_w_ave_0', 'j_w_ave_sw', 'avenue', 'West Inner Avenue'],
  ['j_w_ave_sw', 'j_w_ave_s', 'avenue', 'West Inner Avenue'],

  ['j_e_ave_n', 'j_e_ave_ne', 'avenue', 'East Inner Avenue'],
  ['j_e_ave_ne', 'j_e_ave_0', 'avenue', 'East Inner Avenue'],
  ['j_e_ave_0', 'j_e_ave_se', 'avenue', 'East Inner Avenue'],
  ['j_e_ave_se', 'j_e_ave_s', 'avenue', 'East Inner Avenue'],

  // Vision City villa & landmark connectors
  ['j_w_ave_n', 'j_alie_ent', 'walkway', 'North Neon Horizon Blvd'],
  ['j_alie_ent', 'j_n_mid', 'walkway', 'North Neon Horizon Blvd'],
  ['j_w_ave_nw', 'j_iysha_ent', 'walkway', 'Conservatory Lane'],
  ['j_w_ave_sw', 'j_amie_ent', 'walkway', 'Lagoon Promenade'],
  ['j_w_ave_sw', 'j_biodome_ent', 'walkway', 'Solstice Bio-Dome Walk'],
  ['j_w_ave_s', 'j_biodome_ent', 'walkway', 'Solstice Bio-Dome Walk'],
  ['j_e_ave_ne', 'j_joseph_ent', 'walkway', 'Lagoon Terrace'],
  ['j_e_ave_se', 'j_hawa_ent', 'walkway', 'Horizon Overlook Walk'],
  ['j_e_ave_se', 'j_pyramid_ent', 'walkway', 'Nova Arena Walk'],
  ['j_e_ave_s', 'j_pyramid_ent', 'walkway', 'Nova Arena Walk'],

  // Great Naruto Bridge (Vision City <-> Hidden Leaf Village)
  ['j_direct_bridge_start', 'direct_bridge_q1', 'bridge', 'Great Naruto Bridge'],
  ['direct_bridge_q1', 'direct_bridge_mid', 'bridge', 'Great Naruto Bridge'],
  ['direct_bridge_mid', 'direct_bridge_q3', 'bridge', 'Great Naruto Bridge'],
  ['direct_bridge_q3', 'direct_bridge_n_ramp', 'bridge', 'Great Naruto Bridge'],
  ['direct_bridge_n_ramp', 'hwy_jtech_jct', 'bridge', 'Great Naruto Bridge North Ramp'],

  // Extended Northern Shinobi Highway
  ['v_n_end', 'hwy_outskirts', 'highway', 'Shinobi North Expressway'],
  ['hwy_outskirts', 'hwy_rest', 'highway', 'Shinobi North Expressway'],
  ['hwy_rest', 'hwy_farms', 'highway', 'Shinobi North Expressway'],
  ['hwy_farms', 'hwy_sakura', 'highway', 'Shinobi North Expressway'],
  ['hwy_sakura', 'hwy_forest', 'highway', 'Shinobi North Expressway'],
  ['hwy_forest', 'hwy_canyon', 'highway', 'Shinobi North Expressway'],
  ['hwy_canyon', 'hwy_tunnel', 'highway', 'Shinobi North Expressway'],
  ['hwy_tunnel', 'hwy_jtech_jct', 'highway', 'Shinobi North Expressway'],
  ['hwy_jtech_jct', 'k_gate', 'highway', 'Torii Gate Approach'],

  // Konoha Grand Central Hokage Avenue
  ['k_gate', 'k_c_ave1', 'village_street', 'Grand Central Hokage Ave'],
  ['k_c_ave1', 'k_c_rotunda', 'village_street', 'Grand Central Hokage Ave'],
  ['k_c_rotunda', 'k_c_ave2', 'village_street', 'Grand Central Hokage Ave'],
  ['k_c_ave2', 'k_c_ave3', 'village_street', 'Grand Central Hokage Ave'],
  ['k_c_ave3', 'k_hokage_ent', 'walkway', 'Hokage Plaza Entrance'],

  // Konoha Ave 1 (South Market & Arena Ave, across South Bridge)
  ['k_fw_ave1_end', 'k_fw_ave1', 'village_street', 'South Market Avenue'],
  ['k_fw_ave1', 'k_t_south_1', 'village_street', 'South Market Avenue'],
  ['k_t_south_1', 'k_w_ave1', 'village_street', 'South Market Avenue'],
  ['k_w_ave1', 'k_food_south', 'village_street', 'South Market Avenue'],
  ['k_food_south', 'k_c_ave1', 'village_street', 'South Market Avenue'],
  ['k_c_ave1', 'k_ich_south', 'village_street', 'South Market Avenue'],
  ['k_ich_south', 'k_bridge_south', 'bridge', 'South Market River Bridge'],
  ['k_bridge_south', 'k_eb_ave1', 'bridge', 'South Market River Bridge'],
  ['k_eb_ave1', 'k_arena_south', 'village_street', 'South Arena Avenue'],

  // Konoha Ave 2 (Mid Training & Academy Ave, across Central Bridge)
  ['k_fw_ave2_end', 'k_fw_ave2', 'village_street', 'Mid Academy Avenue'],
  ['k_fw_ave2', 'k_t_north_2', 'village_street', 'Mid Academy Avenue'],
  ['k_t_north_2', 'k_w_ave2', 'village_street', 'Mid Academy Avenue'],
  ['k_w_ave2', 'k_civic_2', 'village_street', 'Mid Academy Avenue'],
  ['k_civic_2', 'k_c_ave2', 'village_street', 'Mid Academy Avenue'],
  ['k_c_ave2', 'k_hosp_2', 'village_street', 'Mid Academy Avenue'],
  ['k_hosp_2', 'k_bridge_mid', 'bridge', 'Central Academy River Bridge'],
  ['k_bridge_mid', 'k_eb_ave2', 'bridge', 'Central Academy River Bridge'],
  ['k_eb_ave2', 'k_eacad_2', 'village_street', 'East-Bank Academy Ave'],

  // Konoha Ave 3 (North Admin & Uchiha Ave, across North Bridge)
  ['k_fw_ave3_end', 'k_fw_ave3', 'village_street', 'North Hokage Avenue'],
  ['k_fw_ave3', 'k_w_ave3', 'village_street', 'North Hokage Avenue'],
  ['k_w_ave3', 'k_c_ave3', 'village_street', 'North Hokage Avenue'],
  ['k_c_ave3', 'k_ewalk_3', 'village_street', 'North Hokage Avenue'],
  ['k_ewalk_3', 'k_bridge_north', 'bridge', 'North Clan River Bridge'],
  ['k_bridge_north', 'k_eb_ave3', 'bridge', 'North Clan River Bridge'],
  ['k_eb_ave3', 'k_uchiha_3', 'village_street', 'Uchiha District Ave'],

  // Konoha N-S Streets & Promenades
  ['k_fw_ave1', 'k_fw_ave2', 'village_street', 'Far-West Lane'],
  ['k_fw_ave2', 'k_fw_ave3', 'village_street', 'Far-West Lane'],
  ['k_w_ave1', 'k_w_ave2', 'village_street', 'West Connector Street'],
  ['k_w_ave2', 'k_w_ave3', 'village_street', 'West Connector Street'],
  ['k_w_ave3', 'k_w_promenade', 'village_street', 'West Connector Street'],
  ['k_eb_ave1', 'k_eb_ave2', 'village_street', 'East-Bank Riverside Ave'],
  ['k_eb_ave2', 'k_eb_ave3', 'village_street', 'East-Bank Riverside Ave'],
  ['k_ewalk_3', 'k_e_promenade', 'walkway', 'Hokage East Garden Walk'],

  ['k_prom_west', 'k_w_promenade', 'walkway', 'Hokage Viewing Promenade'],
  ['k_w_promenade', 'k_hokage_overlook', 'walkway', 'Hokage Viewing Promenade'],
  ['k_hokage_overlook', 'k_e_promenade', 'walkway', 'Hokage Viewing Promenade'],
  ['k_e_promenade', 'k_prom_east', 'walkway', 'Hokage Viewing Promenade'],

  // Konoha Landmark Spurs & Training Stream Red Bridge
  ['k_t_south_1', 'k_stream_bridge', 'bridge', 'Training Stream Red Bridge'],
  ['k_stream_bridge', 'k_training_ent', 'bridge', 'Training Stream Red Bridge'],
  ['k_training_ent', 'k_training_east_path', 'walkway', 'Training Grounds Path'],
  ['k_training_east_path', 'k_training_north_path', 'walkway', 'Training Grounds Path'],
  ['k_training_north_path', 'k_t_north_2', 'walkway', 'Training Grounds North Exit'],
  ['k_t_north_2', 'k_academy_ent', 'walkway', 'Academy Courtyard Walk'],
  ['k_civic_2', 'k_civic_ent', 'walkway', 'Blue Civic Hall Walk'],
  ['k_hosp_2', 'k_hospital_ent', 'walkway', 'Hospital Courtyard'],
  ['k_food_south', 'k_food_ent', 'walkway', 'Ramen Pavilion Plaza'],
  ['k_ich_south', 'k_market_ent', 'walkway', 'Market Bazaar Square'],
  ['k_ich_south', 'k_ichiraku_ent', 'walkway', 'Ichiraku Lantern Street'],
  ['k_arena_south', 'k_arena_ent', 'walkway', 'Chunin Arena Plaza'],
  ['k_eacad_2', 'k_e_academy_ent', 'walkway', 'East-Bank Campus Gate'],
  ['k_uchiha_3', 'k_uchiha_ent', 'walkway', 'Uchiha Compound Gate'],
];

export const ROAD_EDGES: RoadEdge[] = RAW_EDGE_DEFS.map(([from, to, kind, roadName], idx) => {
  const nA = ROAD_NODES_BY_ID[from];
  const nB = ROAD_NODES_BY_ID[to];
  if (!nA || !nB) {
    throw new Error(`Invalid road edge reference: ${from} -> ${to}`);
  }
  const vehicleAllowed =
    kind !== 'walkway' && roadName !== 'Training Stream Red Bridge';
  return {
    id: `edge_${idx}_${from}_${to}`,
    from,
    to,
    kind,
    roadName,
    length: Math.hypot(nB.x - nA.x, nB.z - nA.z),
    vehicleAllowed,
  };
});

interface AdjacencyEntry {
  to: string;
  edge: RoadEdge;
  cost: number;
}

const ADJACENCY: Record<string, AdjacencyEntry[]> = {};
for (const n of RAW_NODES) {
  ADJACENCY[n.id] = [];
}
for (const edge of ROAD_EDGES) {
  // Slight preference for main roads/bridges over tiny walkways unless closer
  const weightMult = edge.kind === 'walkway' ? 1.08 : 1.0;
  const cost = edge.length * weightMult;
  ADJACENCY[edge.from].push({ to: edge.to, edge, cost });
  ADJACENCY[edge.to].push({ to: edge.from, edge, cost });
}

// ============================================================================
// 2. WORLD DESTINATIONS & LANDMARKS DIRECTORY
// ============================================================================

function getBuildingEntrance(id: BuildingId): { x: number; z: number; name: string; subtitle: string; cityId: CityZoneId; category: DestinationCategory; accentColor: string } {
  const b = CITY_BUILDINGS[id];
  return {
    x: b.entrance[0],
    z: b.entrance[2],
    name: b.name,
    subtitle: b.subtitle,
    cityId: (b.cityId || 'city1') as CityZoneId,
    category: b.category as DestinationCategory,
    accentColor: b.accentColor,
  };
}

export const WORLD_DESTINATIONS: WorldDestination[] = [
  // --- VISIONS CITY ---
  {
    ...getBuildingEntrance('park'),
    id: 'park',
    buildingId: 'park',
    shortName: 'Starlight Park',
    roadNodeId: 'v_park_ent',
    vehicleAccessible: false,
  },
  {
    ...getBuildingEntrance('cafe'),
    id: 'cafe',
    buildingId: 'cafe',
    shortName: 'Sunbeam Café',
    roadNodeId: 'v_cafe_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'v_cafe_east_gate',
  },
  {
    ...getBuildingEntrance('school'),
    id: 'school',
    buildingId: 'school',
    shortName: 'Horizon Academy',
    roadNodeId: 'v_academy_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'v_east_academy',
  },
  {
    ...getBuildingEntrance('solaris_house'),
    id: 'solaris_house',
    buildingId: 'solaris_house',
    shortName: 'West Maple Loft',
    roadNodeId: 'v_solaris_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'v_nb_solaris',
  },
  {
    ...getBuildingEntrance('lin_cottage'),
    id: 'lin_cottage',
    buildingId: 'lin_cottage',
    shortName: 'Blossom Cottage',
    roadNodeId: 'v_blossom_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'v_nb_blossom',
  },
  {
    ...getBuildingEntrance('hearth_villa'),
    id: 'hearth_villa',
    buildingId: 'hearth_villa',
    shortName: 'Hearthstone Villa',
    roadNodeId: 'v_hearth_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'v_sb_hearth',
  },
  {
    id: 'harbor_pier',
    name: 'South Harbor Beach & Boardwalk Pier',
    shortName: 'South Harbor Beach',
    subtitle: 'Fonima · Sandy Coast & Pier',
    cityId: 'city1',
    category: 'landmark',
    x: 0,
    z: 74,
    roadNodeId: 'v_harbor_pier',
    vehicleAccessible: false,
    accentColor: '#38BDF8',
  },

  // --- BRIDGES & NORTHERN SHINOBI HIGHWAY ---
  {
    id: 'golden_bridge',
    name: 'Golden Horizon Suspension Bridge',
    shortName: 'Horizon Bridge',
    subtitle: 'Fonima ↔ Vision City',
    cityId: 'bridge',
    category: 'bridge_highway',
    x: 99,
    z: 0,
    roadNodeId: 'bridge_mid',
    vehicleAccessible: true,
    accentColor: '#FBBF24',
  },
  {
    id: 'jtech_konoha_bridge',
    name: 'Great Naruto Bridge',
    shortName: 'Great Naruto Bridge',
    subtitle: 'Vision City ↔ Hidden Leaf Village',
    cityId: 'bridge',
    category: 'bridge_highway',
    x: 95.75,
    z: -380,
    roadNodeId: 'direct_bridge_mid',
    vehicleAccessible: true,
    accentColor: '#22D3EE',
  },
  {
    id: 'highway_rest',
    name: 'Highway Traveler Rest Plaza',
    shortName: 'Highway Rest Stop',
    subtitle: 'Shinobi North Expressway',
    cityId: 'highway',
    category: 'bridge_highway',
    x: 0,
    z: -168,
    roadNodeId: 'hwy_rest',
    vehicleAccessible: true,
    accentColor: '#10B981',
  },
  {
    id: 'sakura_crossing',
    name: 'Sakura Crossing Post Town',
    shortName: 'Sakura Crossing',
    subtitle: 'Shinobi Expressway · Midpoint',
    cityId: 'highway',
    category: 'landmark',
    x: 0,
    z: -386,
    roadNodeId: 'hwy_sakura',
    vehicleAccessible: true,
    accentColor: '#F472B6',
  },
  {
    id: 'canyon_bridge',
    name: 'Great Canyon River Arch Bridge',
    shortName: 'Canyon Bridge',
    subtitle: 'Shinobi Expressway · Gorge Crossing',
    cityId: 'highway',
    category: 'bridge_highway',
    x: 0,
    z: -562,
    roadNodeId: 'hwy_canyon',
    vehicleAccessible: true,
    accentColor: '#EF4444',
  },
  {
    id: 'mountain_tunnel',
    name: 'Mountain Pass Rock Tunnel',
    shortName: 'Mountain Tunnel',
    subtitle: 'Shinobi Expressway · Alpine Pass',
    cityId: 'highway',
    category: 'bridge_highway',
    x: 0,
    z: -678,
    roadNodeId: 'hwy_tunnel',
    vehicleAccessible: true,
    accentColor: '#F59E0B',
  },

  // --- J-TECH CITY ---
  {
    ...getBuildingEntrance('neo_plaza'),
    id: 'neo_plaza',
    buildingId: 'neo_plaza',
    shortName: 'Cyber-Core Plaza',
    roadNodeId: 'j_plaza_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'j_plaza_s',
  },
  {
    ...getBuildingEntrance('alie_villa'),
    id: 'alie_villa',
    buildingId: 'alie_villa',
    shortName: 'Cyber-Solar Villa',
    roadNodeId: 'j_alie_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'j_n_mid',
  },
  {
    ...getBuildingEntrance('joseph_loft'),
    id: 'joseph_loft',
    buildingId: 'joseph_loft',
    shortName: 'Quantum Loft',
    roadNodeId: 'j_joseph_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'j_e_ave_ne',
  },
  {
    ...getBuildingEntrance('iysha_bungalow'),
    id: 'iysha_bungalow',
    buildingId: 'iysha_bungalow',
    shortName: 'Emerald Bio-Villa',
    roadNodeId: 'j_iysha_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'j_w_ave_nw',
  },
  {
    ...getBuildingEntrance('amie_manor'),
    id: 'amie_manor',
    buildingId: 'amie_manor',
    shortName: 'Couture Manor',
    roadNodeId: 'j_amie_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'j_w_ave_sw',
  },
  {
    ...getBuildingEntrance('hawa_sanctuary'),
    id: 'hawa_sanctuary',
    buildingId: 'hawa_sanctuary',
    shortName: 'Astral Sanctuary',
    roadNodeId: 'j_hawa_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'j_e_ave_se',
  },
  {
    id: 'jtech_biodome',
    name: 'Solstice Geodesic Bio-Dome',
    shortName: 'Geodesic Bio-Dome',
    subtitle: 'Vision City · Southwest Conservatory',
    cityId: 'city2',
    category: 'landmark',
    x: 170,
    z: 14,
    roadNodeId: 'j_biodome_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'j_w_ave_sw',
    accentColor: '#2DD4BF',
  },
  {
    id: 'jtech_pyramid',
    name: 'Nova Synth-Pyramid Arena',
    shortName: 'Synth-Pyramid',
    subtitle: 'Vision City · Southeast District',
    cityId: 'city2',
    category: 'landmark',
    x: 226,
    z: 14,
    roadNodeId: 'j_pyramid_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'j_e_ave_se',
    accentColor: '#E879F9',
  },
  {
    id: 'jtech_overlook',
    name: 'Eastern Horizon Ocean Overlook',
    shortName: 'East Ocean Deck',
    subtitle: 'Vision City · East End',
    cityId: 'city2',
    category: 'landmark',
    x: 248,
    z: 0,
    roadNodeId: 'j_overlook',
    vehicleAccessible: true,
    accentColor: '#38BDF8',
  },
  {
    id: 'sunlit_island_station',
    name: 'Banana Island & Bus Station',
    shortName: 'Banana Island',
    subtitle: 'Future Beach Destination · Stop 07',
    cityId: 'city2',
    category: 'landmark',
    x: 216,
    z: -124,
    roadNodeId: 'j_island_station',
    vehicleAccessible: true,
    accentColor: '#14B8A6',
  },

  // --- HIDDEN LEAF VILLAGE (city3) ---
  {
    id: 'konoha_gate',
    name: 'Hidden Leaf Main Gate',
    shortName: 'Hidden Leaf Gate',
    subtitle: 'Hidden Leaf Village · Grand South Entrance',
    cityId: 'city3',
    category: 'city_hub',
    x: 0,
    z: -788,
    roadNodeId: 'k_gate',
    vehicleAccessible: true,
    accentColor: '#22C55E',
  },
  {
    ...getBuildingEntrance('hokage_mansion'),
    id: 'hokage_mansion',
    buildingId: 'hokage_mansion',
    shortName: 'Hokage HQ',
    roadNodeId: 'k_hokage_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'k_c_ave3',
  },
  {
    ...getBuildingEntrance('ichiraku_ramen'),
    id: 'ichiraku_ramen',
    buildingId: 'ichiraku_ramen',
    shortName: 'Ichiraku Ramen',
    roadNodeId: 'k_ichiraku_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'k_ich_south',
  },
  {
    ...getBuildingEntrance('ninja_academy'),
    id: 'ninja_academy',
    buildingId: 'ninja_academy',
    shortName: 'Shinobi Academy',
    roadNodeId: 'k_academy_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'k_t_north_2',
  },
  {
    ...getBuildingEntrance('training_grounds'),
    id: 'training_grounds',
    buildingId: 'training_grounds',
    shortName: 'Training Grounds #3',
    roadNodeId: 'k_training_ent',
    vehicleAccessible: false,
  },
  {
    ...getBuildingEntrance('uchiha_clan_compound'),
    id: 'uchiha_clan_compound',
    buildingId: 'uchiha_clan_compound',
    shortName: 'Uchiha Compound',
    roadNodeId: 'k_uchiha_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'k_uchiha_3',
  },
  {
    ...getBuildingEntrance('chunin_arena'),
    id: 'chunin_arena',
    buildingId: 'chunin_arena',
    shortName: 'Chunin Arena',
    roadNodeId: 'k_arena_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'k_arena_south',
  },
  {
    id: 'konoha_central_pagoda',
    name: 'Central Village Grand Pagoda',
    shortName: 'Central Pagoda',
    subtitle: 'Hidden Leaf Village · Grand Central Avenue',
    cityId: 'city3',
    category: 'landmark',
    x: 0,
    z: -844,
    roadNodeId: 'k_c_rotunda',
    vehicleAccessible: true,
    accentColor: '#14B8A6',
  },
  {
    id: 'konoha_hospital',
    name: 'Hidden Leaf General Hospital',
    shortName: 'Leaf Hospital',
    subtitle: 'Hidden Leaf Village · Medical District',
    cityId: 'city3',
    category: 'landmark',
    x: 26,
    z: -891,
    roadNodeId: 'k_hospital_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'k_hosp_2',
    accentColor: '#EF4444',
  },
  {
    id: 'konoha_civic_hall',
    name: 'Blue-Domed Civic Hall',
    shortName: 'Civic Hall',
    subtitle: 'Hidden Leaf Village · Administration Block',
    cityId: 'city3',
    category: 'landmark',
    x: -24,
    z: -891,
    roadNodeId: 'k_civic_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'k_civic_2',
    accentColor: '#3B82F6',
  },
  {
    id: 'konoha_market',
    name: 'Hidden Leaf Market Bazaar Square',
    shortName: 'Market Bazaar',
    subtitle: 'Hidden Leaf Village · South Shopping District',
    cityId: 'city3',
    category: 'landmark',
    x: 25,
    z: -805,
    roadNodeId: 'k_market_ent',
    vehicleAccessible: true,
    vehicleRoadNodeId: 'k_ich_south',
    accentColor: '#F59E0B',
  },
  {
    id: 'hokage_overlook',
    name: 'Hokage Mountain Overlook Terrace',
    shortName: 'Hokage Overlook',
    subtitle: 'Hidden Leaf Village · 7 Hokage Stone Faces',
    cityId: 'city3',
    category: 'landmark',
    x: 0,
    z: -964,
    roadNodeId: 'k_hokage_overlook',
    vehicleAccessible: false,
    accentColor: '#FBBF24',
  },
];

// ============================================================================
// 3. COORDINATE HELPERS & ROAD SNAPPING
// ============================================================================

export function getPlayerZoneLabel(x: number, z: number): string {
  if (z <= -782) return 'Hidden Leaf Village';
  if (isPointOnSunlitIsland(x, z, 3.5)) return 'Banana Island & Bus Station';
  if (getIslandCausewaySurfaceInfo(x, z).onCauseway) return 'Banana Island Causeway';
  if (z < -42 && Math.abs(x) < 50) return 'Shinobi North Expressway';
  if (x > 55 && x < 143 && Math.abs(z) < 12) return 'Golden Horizon Bridge';
  if (getSkybridgeSurfaceInfo(x, z, 28).onDeck) {
    return 'Great Naruto Bridge';
  }
  if (x > 136) return 'Vision City';
  const rCity1 = Math.hypot(x, z);
  const angCity1 = Math.atan2(z, x);
  if (
    (z >= 44 && angCity1 >= 0.36 && angCity1 <= 2.78 && rCity1 >= 52 && rCity1 <= 82) ||
    (Math.abs(x) <= 3.2 && z >= 55 && z <= 82)
  ) {
    return 'South Harbor Beach';
  }
  return 'Fonima';
}

export function getCanvasHeadingAngle(rotationY: number): number {
  const fx = Math.sin(rotationY);
  const fz = Math.cos(rotationY);
  return Math.atan2(fx, -fz);
}

export function getCardinalDirectionLabel(dx: number, dz: number): string {
  const ang = (Math.atan2(dx, -dz) * 180) / Math.PI;
  const norm = (ang + 360) % 360;
  if (norm < 22.5 || norm >= 337.5) return 'N';
  if (norm < 67.5) return 'NE';
  if (norm < 112.5) return 'E';
  if (norm < 157.5) return 'SE';
  if (norm < 202.5) return 'S';
  if (norm < 247.5) return 'SW';
  if (norm < 292.5) return 'W';
  return 'NW';
}

export function formatDistanceMeters(meters: number): string {
  const rounded = Math.max(0, Math.round(meters));
  if (rounded >= 1000) {
    return `${(rounded / 1000).toFixed(2)} km`;
  }
  return `${rounded} m`;
}

export function findNearestRoadProjection(
  x: number,
  z: number,
  options?: { vehicleOnly?: boolean }
): RoadProjection {
  let best: RoadProjection | null = null;
  let bestDist = Infinity;
  const vehicleOnly = Boolean(options?.vehicleOnly);

  for (const edge of ROAD_EDGES) {
    if (vehicleOnly && !edge.vehicleAllowed) continue;
    const nodeA = ROAD_NODES_BY_ID[edge.from];
    const nodeB = ROAD_NODES_BY_ID[edge.to];
    const abX = nodeB.x - nodeA.x;
    const abZ = nodeB.z - nodeA.z;
    const lenSq = abX * abX + abZ * abZ;
    const t =
      lenSq > 1e-6
        ? Math.max(0, Math.min(1, ((x - nodeA.x) * abX + (z - nodeA.z) * abZ) / lenSq))
        : 0;
    const projX = nodeA.x + abX * t;
    const projZ = nodeA.z + abZ * t;
    const d = Math.hypot(x - projX, z - projZ);
    if (d < bestDist) {
      bestDist = d;
      best = {
        edge,
        nodeA,
        nodeB,
        projX,
        projZ,
        t,
        distFromPoint: d,
      };
    }
  }

  return best!;
}

export function distancePointToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const abX = bx - ax;
  const abZ = bz - az;
  const lenSq = abX * abX + abZ * abZ;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * abX + (pz - az) * abZ) / lenSq));
  return Math.hypot(px - (ax + abX * t), pz - (az + abZ * t));
}

export function distanceToPolyline(px: number, pz: number, points: WorldPoint2D[]): number {
  if (points.length === 0) return Infinity;
  if (points.length === 1) return Math.hypot(px - points[0].x, pz - points[0].z);
  let minDist = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const d = distancePointToSegment(
      px,
      pz,
      points[i].x,
      points[i].z,
      points[i + 1].x,
      points[i + 1].z
    );
    if (d < minDist) minDist = d;
  }
  return minDist;
}

export function computePolylineLength(points: WorldPoint2D[]): number {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    total += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].z - points[i].z);
  }
  return total;
}

// ============================================================================
// 4. A* SHORTEST-PATH ROAD ROUTING & TURN GUIDANCE
// ============================================================================

const START_VIRTUAL_ID = '__player_start__';

function runAStarFromProjection(
  startProj: RoadProjection,
  targetNodeId: string,
  vehicleOnly = false
): { nodeIds: string[]; edgeNames: string[] } | null {
  const targetNode = ROAD_NODES_BY_ID[targetNodeId];
  if (!targetNode) return null;

  const weightMult = startProj.edge.kind === 'walkway' ? 1.08 : 1.0;
  const distToA =
    Math.hypot(startProj.projX - startProj.nodeA.x, startProj.projZ - startProj.nodeA.z) *
    weightMult;
  const distToB =
    Math.hypot(startProj.projX - startProj.nodeB.x, startProj.projZ - startProj.nodeB.z) *
    weightMult;

  const gScore: Record<string, number> = { [START_VIRTUAL_ID]: 0 };
  const fScore: Record<string, number> = {
    [START_VIRTUAL_ID]: Math.hypot(targetNode.x - startProj.projX, targetNode.z - startProj.projZ),
  };
  const cameFrom: Record<string, { prev: string; roadName: string }> = {};
  const openSet = new Set<string>([START_VIRTUAL_ID]);
  const closedSet = new Set<string>();

  const getCoords = (id: string): WorldPoint2D =>
    id === START_VIRTUAL_ID
      ? { x: startProj.projX, z: startProj.projZ }
      : ROAD_NODES_BY_ID[id];

  while (openSet.size > 0) {
    let current = '';
    let bestF = Infinity;
    for (const id of openSet) {
      const f = fScore[id] ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    }

    if (!current) break;
    if (current === targetNodeId) {
      const nodeIds: string[] = [];
      const edgeNames: string[] = [];
      let trace = current;
      while (trace !== START_VIRTUAL_ID) {
        nodeIds.push(trace);
        const info = cameFrom[trace];
        if (!info) break;
        edgeNames.push(info.roadName);
        trace = info.prev;
      }
      nodeIds.push(START_VIRTUAL_ID);
      nodeIds.reverse();
      edgeNames.reverse();
      return { nodeIds, edgeNames };
    }

    openSet.delete(current);
    closedSet.add(current);

    const neighbors: { to: string; cost: number; roadName: string }[] =
      current === START_VIRTUAL_ID
        ? [
            { to: startProj.nodeA.id, cost: distToA, roadName: startProj.edge.roadName },
            { to: startProj.nodeB.id, cost: distToB, roadName: startProj.edge.roadName },
          ]
        : (ADJACENCY[current] || [])
            .filter((e) => !vehicleOnly || e.edge.vehicleAllowed)
            .map((e) => ({
              to: e.to,
              cost: e.cost,
              roadName: e.edge.roadName,
            }));

    for (const nb of neighbors) {
      if (closedSet.has(nb.to)) continue;
      const tentativeG = (gScore[current] ?? Infinity) + nb.cost;
      if (tentativeG < (gScore[nb.to] ?? Infinity)) {
        cameFrom[nb.to] = { prev: current, roadName: nb.roadName };
        gScore[nb.to] = tentativeG;
        const coords = getCoords(nb.to);
        fScore[nb.to] =
          tentativeG + Math.hypot(targetNode.x - coords.x, targetNode.z - coords.z);
        openSet.add(nb.to);
      }
    }
  }

  return null;
}

function buildGuidanceForPolyline(
  waypoints: WorldPoint2D[],
  edgeNames: string[],
  destination: WorldDestination,
  playerHeadingRad?: number
): {
  currentInstruction: string;
  nextTurnDirection: GpsRoute['nextTurnDirection'];
  nextTurnDistanceMeters: number;
  cardinalDirection: string;
} {
  if (waypoints.length < 2) {
    return {
      currentInstruction: `Arriving at ${destination.shortName}`,
      nextTurnDirection: 'arrive',
      nextTurnDistanceMeters: 0,
      cardinalDirection: 'N',
    };
  }

  const p0 = waypoints[0];
  const p1 = waypoints[1];
  const seg0Dx = p1.x - p0.x;
  const seg0Dz = p1.z - p0.z;
  const seg0Dist = Math.hypot(seg0Dx, seg0Dz);
  const cardinal = getCardinalDirectionLabel(seg0Dx, seg0Dz);
  const activeRoad = edgeNames[0] || 'City Road';

  // If player has a current heading and is far off axis (> 115 deg), suggest turning around
  if (typeof playerHeadingRad === 'number' && seg0Dist > 2) {
    const targetMoveAngle = Math.atan2(seg0Dx, seg0Dz);
    let diff = targetMoveAngle - playerHeadingRad;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > (Math.PI * 2) / 3) {
      return {
        currentInstruction: `Head ${cardinal} toward ${activeRoad}`,
        nextTurnDirection: 'u_turn',
        nextTurnDistanceMeters: Math.round(seg0Dist),
        cardinalDirection: cardinal,
      };
    }
  }

  // Look ahead for the first meaningful turn (> 28 deg bend)
  let distToTurn = seg0Dist;
  for (let i = 1; i < waypoints.length - 1; i++) {
    const a = waypoints[i - 1];
    const b = waypoints[i];
    const c = waypoints[i + 1];
    const v1x = b.x - a.x;
    const v1z = b.z - a.z;
    const v2x = c.x - b.x;
    const v2z = c.z - b.z;
    const l1 = Math.hypot(v1x, v1z);
    const l2 = Math.hypot(v2x, v2z);
    if (l1 < 0.5 || l2 < 0.5) continue;

    // Cross product in (x, z) ground plane: v1x * v2z - v1z * v2x
    // Note: in right-handed (X east, Z south) view from above, positive cross = turning RIGHT; negative cross = turning LEFT
    const dot = (v1x * v2x + v1z * v2z) / (l1 * l2);
    const cross = (v1x * v2z - v1z * v2x) / (l1 * l2);
    if (dot < 0.965) {
      const turnDir: GpsRoute['nextTurnDirection'] = cross > 0 ? 'right' : 'left';
      const verb = dot < 0.85 ? 'Turn' : 'Bear';
      const nextRoad = edgeNames[i] || destination.shortName;
      return {
        currentInstruction:
          distToTurn < 22
            ? `${verb} ${turnDir === 'right' ? 'right' : 'left'} onto ${nextRoad}`
            : `Continue ${cardinal} on ${activeRoad} · ${verb} ${turnDir} onto ${nextRoad} in ${formatDistanceMeters(distToTurn)}`,
        nextTurnDirection: turnDir,
        nextTurnDistanceMeters: Math.round(distToTurn),
        cardinalDirection: cardinal,
      };
    }
    distToTurn += l2;
  }

  return {
    currentInstruction: `Head ${cardinal} on ${activeRoad} toward ${destination.shortName}`,
    nextTurnDirection: distToTurn < 18 ? 'arrive' : 'straight',
    nextTurnDistanceMeters: Math.round(distToTurn),
    cardinalDirection: cardinal,
  };
}

export const OFF_ROUTE_THRESHOLD_CITY_M = 16;
export const OFF_ROUTE_THRESHOLD_HIGHWAY_M = 24;
export const ARRIVAL_THRESHOLD_M = 8.5;

export function calculateGpsRoute(
  playerPos: WorldPoint2D,
  destination: WorldDestination,
  options?: {
    playerHeadingRad?: number;
    previousInitialTotalMeters?: number;
    mode?: RouteMode;
  }
): GpsRoute {
  const mode: RouteMode = options?.mode ?? 'pedestrian';
  const isVehicleUnavailable = mode === 'vehicle' && destination.vehicleAccessible === false;
  const effectiveVehicleOnly = mode === 'vehicle' && !isVehicleUnavailable;

  const targetNodeId = effectiveVehicleOnly
    ? destination.vehicleRoadNodeId ?? destination.roadNodeId
    : destination.roadNodeId;

  const startProj = findNearestRoadProjection(playerPos.x, playerPos.z, {
    vehicleOnly: effectiveVehicleOnly,
  });
  const astar = runAStarFromProjection(startProj, targetNodeId, effectiveVehicleOnly);

  const waypoints: WorldPoint2D[] = [];
  const edgeNames: string[] = [];

  if (astar && astar.nodeIds.length > 0) {
    // Include player start if noticeably off the road centerline (>1.5m)
    if (startProj.distFromPoint > 1.5) {
      waypoints.push({ x: playerPos.x, z: playerPos.z });
      edgeNames.push(startProj.edge.roadName);
    }

    for (let i = 0; i < astar.nodeIds.length; i++) {
      const id = astar.nodeIds[i];
      const pt =
        id === START_VIRTUAL_ID
          ? { x: startProj.projX, z: startProj.projZ }
          : { x: ROAD_NODES_BY_ID[id].x, z: ROAD_NODES_BY_ID[id].z };
      const last = waypoints[waypoints.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.z - last.z) > 0.4) {
        waypoints.push(pt);
        if (i > 0) {
          edgeNames.push(astar.edgeNames[i - 1] || 'City Road');
        }
      }
    }

    // For pedestrian mode (or destinations whose exact point is on the drivable road), append destination
    const finalTargetPt =
      effectiveVehicleOnly && destination.vehicleRoadNodeId && ROAD_NODES_BY_ID[destination.vehicleRoadNodeId]
        ? ROAD_NODES_BY_ID[destination.vehicleRoadNodeId]
        : destination;
    const lastPt = waypoints[waypoints.length - 1];
    if (!lastPt || Math.hypot(finalTargetPt.x - lastPt.x, finalTargetPt.z - lastPt.z) > 0.6) {
      waypoints.push({ x: finalTargetPt.x, z: finalTargetPt.z });
      edgeNames.push(destination.shortName);
    }
  } else {
    waypoints.push({ x: playerPos.x, z: playerPos.z }, { x: destination.x, z: destination.z });
    edgeNames.push(destination.shortName);
  }

  const remainingDistanceMeters = computePolylineLength(waypoints);
  const initialTotalDistanceMeters = Math.max(
    options?.previousInitialTotalMeters ?? remainingDistanceMeters,
    remainingDistanceMeters,
    1
  );
  const progressPercent = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        ((initialTotalDistanceMeters - remainingDistanceMeters) / initialTotalDistanceMeters) * 100
      )
    )
  );

  const guidance = buildGuidanceForPolyline(
    waypoints,
    edgeNames,
    destination,
    options?.playerHeadingRad
  );

  return {
    destination,
    mode,
    waypoints,
    nodeNames: edgeNames,
    totalDistanceMeters: remainingDistanceMeters,
    initialTotalDistanceMeters,
    remainingDistanceMeters,
    progressPercent,
    ...guidance,
    isOffRoute: false,
    calculatedAtMs: Date.now(),
    vehicleUnavailableReason: isVehicleUnavailable
      ? `${destination.shortName} is pedestrian-only. Exit the car to walk inside.`
      : astar === null && effectiveVehicleOnly
      ? 'No drivable vehicle road reaches this location.'
      : null,
  };
}

/**
 * Evaluates live player movement against an existing route without redoing A* every frame.
 * Trims already-passed segments, updates distance/progress/directions, and flags off-route
 * when the player leaves the road corridor beyond threshold.
 */
export function updateLiveRouteProgress(
  currentRoute: GpsRoute,
  playerPos: WorldPoint2D,
  playerHeadingRad?: number
): {
  arrived: boolean;
  needsRecalculation: boolean;
  route: GpsRoute;
} {
  const finalWaypoint =
    currentRoute.waypoints.length > 0
      ? currentRoute.waypoints[currentRoute.waypoints.length - 1]
      : { x: currentRoute.destination.x, z: currentRoute.destination.z };
  const destDist = Math.hypot(playerPos.x - finalWaypoint.x, playerPos.z - finalWaypoint.z);
  const arrivalLimit = currentRoute.mode === 'vehicle' ? 3.2 : ARRIVAL_THRESHOLD_M;
  if (destDist <= arrivalLimit) {
    return {
      arrived: true,
      needsRecalculation: false,
      route: {
        ...currentRoute,
        remainingDistanceMeters: 0,
        progressPercent: 100,
        currentInstruction: `Arrived at ${currentRoute.destination.shortName}`,
        nextTurnDirection: 'arrive',
        nextTurnDistanceMeters: 0,
      },
    };
  }

  const offRouteDist = distanceToPolyline(playerPos.x, playerPos.z, currentRoute.waypoints);
  const onOpenHighwayOrBridge =
    playerPos.z < -45 && playerPos.z > -785
      ? true
      : playerPos.x > 55 && playerPos.x < 143;
  const threshold = onOpenHighwayOrBridge
    ? OFF_ROUTE_THRESHOLD_HIGHWAY_M
    : OFF_ROUTE_THRESHOLD_CITY_M;

  if (offRouteDist > threshold) {
    const recalculated = calculateGpsRoute(playerPos, currentRoute.destination, {
      playerHeadingRad,
      previousInitialTotalMeters: currentRoute.initialTotalDistanceMeters,
      mode: currentRoute.mode,
    });
    return {
      arrived: false,
      needsRecalculation: true,
      route: {
        ...recalculated,
        isOffRoute: true,
      },
    };
  }

  // Find closest segment along current route and slice cleanly forward from player's projection
  const pts = currentRoute.waypoints;
  if (pts.length < 2) {
    return { arrived: false, needsRecalculation: false, route: currentRoute };
  }

  let bestSegIdx = 0;
  let bestProjX = pts[0].x;
  let bestProjZ = pts[0].z;
  let bestD = Infinity;

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const abX = b.x - a.x;
    const abZ = b.z - a.z;
    const lenSq = abX * abX + abZ * abZ;
    const t =
      lenSq > 1e-6
        ? Math.max(0, Math.min(1, ((playerPos.x - a.x) * abX + (playerPos.z - a.z) * abZ) / lenSq))
        : 0;
    const px = a.x + abX * t;
    const pz = a.z + abZ * t;
    const d = Math.hypot(playerPos.x - px, playerPos.z - pz);
    if (d < bestD) {
      bestD = d;
      bestSegIdx = i;
      bestProjX = px;
      bestProjZ = pz;
    }
  }

  const trimmedWaypoints: WorldPoint2D[] = [
    { x: bestProjX, z: bestProjZ },
    ...pts.slice(bestSegIdx + 1),
  ];
  const trimmedNames = currentRoute.nodeNames.slice(bestSegIdx);
  const remainingDistanceMeters = computePolylineLength(trimmedWaypoints);
  const initialTotal = Math.max(
    currentRoute.initialTotalDistanceMeters,
    remainingDistanceMeters,
    1
  );
  const progressPercent = Math.max(
    0,
    Math.min(100, Math.round(((initialTotal - remainingDistanceMeters) / initialTotal) * 100))
  );

  const guidance = buildGuidanceForPolyline(
    trimmedWaypoints,
    trimmedNames,
    currentRoute.destination,
    playerHeadingRad
  );

  return {
    arrived: false,
    needsRecalculation: false,
    route: {
      ...currentRoute,
      waypoints: trimmedWaypoints,
      nodeNames: trimmedNames,
      remainingDistanceMeters,
      initialTotalDistanceMeters: initialTotal,
      progressPercent,
      ...guidance,
      isOffRoute: false,
    },
  };
}

// ============================================================================
// 5. SHARED CARTOGRAPHIC RENDERER (Used by both Minimap Icon & Full World Map)
// ============================================================================

export interface MapViewTransform {
  centerX: number;
  centerZ: number;
  scale: number; // CSS pixels per world meter
  width: number;
  height: number;
}

export function worldToMapPx(
  wx: number,
  wz: number,
  view: MapViewTransform
): { x: number; y: number } {
  return {
    x: view.width * 0.5 + (wx - view.centerX) * view.scale,
    y: view.height * 0.5 + (wz - view.centerZ) * view.scale,
  };
}

export function mapPxToWorld(
  px: number,
  py: number,
  view: MapViewTransform
): WorldPoint2D {
  return {
    x: view.centerX + (px - view.width * 0.5) / view.scale,
    z: view.centerZ + (py - view.height * 0.5) / view.scale,
  };
}

export interface DrawWorldMapOptions {
  ctx: CanvasRenderingContext2D;
  view: MapViewTransform;
  playerPos: WorldPoint2D;
  playerHeadingRad: number;
  activeRoute: GpsRoute | null;
  selectedDestinationId: string | null;
  isMinimap?: boolean;
  hoveredDestinationId?: string | null;
  carPose?: VehicleMarkerPose | null;
  busPose?: VehicleMarkerPose | null;
}

export function drawGerminWorldMap({
  ctx,
  view,
  playerPos,
  playerHeadingRad,
  activeRoute,
  selectedDestinationId,
  isMinimap = false,
  hoveredDestinationId = null,
  carPose = null,
  busPose = null,
}: DrawWorldMapOptions): void {
  const { width, height, scale } = view;
  const toPx = (wx: number, wz: number) => worldToMapPx(wx, wz, view);

  // 1. Deep Ocean Backdrop (GTA-inspired dark cartographic blue-slate)
  ctx.fillStyle = '#091526';
  ctx.fillRect(0, 0, width, height);

  // Subtle bathymetric grid on full map
  if (!isMinimap && scale > 0.35) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
    ctx.lineWidth = 1;
    const gridStep = scale < 1.2 ? 100 : 25;
    const startX = Math.floor((view.centerX - width / (2 * scale)) / gridStep) * gridStep;
    const endX = view.centerX + width / (2 * scale);
    const startZ = Math.floor((view.centerZ - height / (2 * scale)) / gridStep) * gridStep;
    const endZ = view.centerZ + height / (2 * scale);
    ctx.beginPath();
    for (let gx = startX; gx <= endX; gx += gridStep) {
      const p = toPx(gx, 0);
      ctx.moveTo(p.x, 0);
      ctx.lineTo(p.x, height);
    }
    for (let gz = startZ; gz <= endZ; gz += gridStep) {
      const p = toPx(0, gz);
      ctx.moveTo(0, p.y);
      ctx.lineTo(width, p.y);
    }
    ctx.stroke();
  }

  // 2. Landmasses, Highway Corridor & Valley Terrain
  // Shinobi Highway Meadow & Mountain Corridor (z = -38 to -788)
  const hwyTopLeft = toPx(-66, -788);
  const hwyBotRight = toPx(66, -38);
  ctx.fillStyle = '#1b3129';
  ctx.fillRect(
    hwyTopLeft.x,
    hwyTopLeft.y,
    hwyBotRight.x - hwyTopLeft.x,
    hwyBotRight.y - hwyTopLeft.y
  );

  // Mountain Pass Crags (z = -595..-705)
  const mtnTopLeft = toPx(-72, -705);
  const mtnBotRight = toPx(72, -595);
  ctx.fillStyle = '#292e36';
  ctx.fillRect(
    mtnTopLeft.x,
    mtnTopLeft.y,
    mtnBotRight.x - mtnTopLeft.x,
    mtnBotRight.y - mtnTopLeft.y
  );

  // Konoha / Hidden Leaf Valley Basin (x = -132..+132, z = -788..-1005)
  const kTopLeft = toPx(-132, -990);
  const kBotRight = toPx(132, -784);
  ctx.fillStyle = '#1e382b';
  ctx.beginPath();
  ctx.roundRect(
    kTopLeft.x,
    kTopLeft.y,
    kBotRight.x - kTopLeft.x,
    kBotRight.y - kTopLeft.y,
    Math.max(4, 16 * scale)
  );
  ctx.fill();

  // Hokage Mountain Sandstone Massif (north edge z = -982..-1012)
  const hmTL = toPx(-130, -1012);
  const hmBR = toPx(130, -980);
  ctx.fillStyle = '#5c4632';
  ctx.fillRect(hmTL.x, hmTL.y, hmBR.x - hmTL.x, hmBR.y - hmTL.y);

  // Visions City (Fonima) Island (center 0, 0) + South Harbor Beach shallow turquoise lagoon & golden sandy shore
  const vCenter = toPx(0, 0);
  // Shallow turquoise reef rim around South Harbor Beach (ang 0.34..2.80)
  ctx.fillStyle = '#0e5266';
  ctx.beginPath();
  ctx.arc(vCenter.x, vCenter.y, Math.max(2, 82 * scale), 0.30, 2.84);
  ctx.lineTo(vCenter.x, vCenter.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#142933';
  ctx.beginPath();
  ctx.arc(vCenter.x, vCenter.y, Math.max(2, 66 * scale), 0, Math.PI * 2);
  ctx.fill();
  // Lush green Fonima parkland base
  ctx.fillStyle = '#223833';
  ctx.beginPath();
  ctx.arc(vCenter.x, vCenter.y, Math.max(2, 62 * scale), 0, Math.PI * 2);
  ctx.fill();
  // Warm cream-golden South Harbor Beach shoreline crescent along southern coast
  ctx.fillStyle = '#d6b67c';
  ctx.beginPath();
  ctx.arc(vCenter.x, vCenter.y, Math.max(2, 73.2 * scale), 0.34, 2.80);
  ctx.arc(vCenter.x, vCenter.y, Math.max(2, 57.5 * scale), 2.80, 0.34, true);
  ctx.closePath();
  ctx.fill();

  // Visions City Central Park Lawn
  const parkTL = toPx(-8.2, -8.2);
  const parkBR = toPx(8.2, 8.2);
  ctx.fillStyle = '#1f4d3a';
  ctx.fillRect(parkTL.x, parkTL.y, parkBR.x - parkTL.x, parkBR.y - parkTL.y);

  // J-Tech City Island (center 198, 0, radius 60m)
  const jCenter = toPx(198, 0);
  ctx.fillStyle = '#0f3042';
  ctx.beginPath();
  ctx.arc(jCenter.x, jCenter.y, Math.max(2, 68 * scale), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f293b';
  ctx.beginPath();
  ctx.arc(jCenter.x, jCenter.y, Math.max(2, 59.5 * scale), 0, Math.PI * 2);
  ctx.fill();

  // Sunlit Bay Island (center 218, -130, natural organic coastal shape)
  const traceSunlitIslandPath = (radiusOffset: number) => {
    ctx.beginPath();
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const th = (i / steps) * Math.PI * 2;
      const r = getSunlitIslandRadiusAtAngle(th) + radiusOffset;
      const p = toPx(
        SUNLIT_ISLAND_CENTER.x + Math.cos(th) * r,
        SUNLIT_ISLAND_CENTER.z + Math.sin(th) * r
      );
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
  };
  ctx.fillStyle = '#0e4152';
  traceSunlitIslandPath(6.0);
  ctx.fill();
  ctx.fillStyle = '#8b7355';
  traceSunlitIslandPath(2.4);
  ctx.fill();
  ctx.fillStyle = '#244b3c';
  traceSunlitIslandPath(0);
  ctx.fill();

  // 3. Rivers & Streams
  ctx.strokeStyle = '#0e7490';
  ctx.lineCap = 'round';
  // Canyon River crossing highway at z = -562
  const crL = toPx(-72, -562);
  const crR = toPx(72, -562);
  ctx.lineWidth = Math.max(2, 18 * scale);
  ctx.beginPath();
  ctx.moveTo(crL.x, crL.y);
  ctx.lineTo(crR.x, crR.y);
  ctx.stroke();

  // Konoha East River Gorge (x ≈ 54..61, z = -784..-974)
  const erN = toPx(54, -974);
  const erS = toPx(61, -784);
  ctx.lineWidth = Math.max(2, 9 * scale);
  ctx.beginPath();
  ctx.moveTo(erN.x, erN.y);
  ctx.lineTo(erS.x, erS.y);
  ctx.stroke();

  // Konoha Western Training Stream (x = -76..-48, z = -829)
  const wsL = toPx(-76, -829);
  const wsR = toPx(-48, -829);
  ctx.lineWidth = Math.max(1.5, 4 * scale);
  ctx.beginPath();
  ctx.moveTo(wsL.x, wsL.y);
  ctx.lineTo(wsR.x, wsR.y);
  ctx.stroke();

  // 4. Building Footprints (subtle urban blocks at zoomed-in scales)
  if (scale >= 0.9) {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.18)';
    ctx.lineWidth = 1;
    for (const b of Object.values(CITY_BUILDINGS)) {
      if (b.category === 'park') continue;
      const bTL = toPx(b.position[0] - b.size[0] * 0.5, b.position[2] - b.size[2] * 0.5);
      const bw = Math.max(3, b.size[0] * scale);
      const bd = Math.max(3, b.size[2] * scale);
      ctx.fillRect(bTL.x, bTL.y, bw, bd);
      ctx.strokeRect(bTL.x, bTL.y, bw, bd);
    }
    // Konoha Hospital & Blue Civic Hall blocks
    for (const [bx, bz, bw, bd] of [
      [26, -898, 18, 13],
      [-24, -898, 16.5, 11.5],
      [25, -804, 24, 12],
      [-22, -801, 13, 13],
      [170, 24, 20, 20], // Bio-Dome
      [226, 24, 16, 16], // Synth-Pyramid
    ]) {
      const p = toPx(bx - bw * 0.5, bz - bd * 0.5);
      ctx.fillRect(p.x, p.y, bw * scale, bd * scale);
    }
  }

  // 5. All World Roads & Bridges (drawn cleanly in layered order)
  const roadOrder: RoadKind[] = ['walkway', 'village_street', 'avenue', 'highway', 'bridge'];
  for (const kind of roadOrder) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const baseWidth =
      kind === 'highway'
        ? Math.max(2.6, 10.5 * scale)
        : kind === 'bridge'
        ? Math.max(2.6, 8.2 * scale)
        : kind === 'avenue'
        ? Math.max(2, 4.6 * scale)
        : kind === 'village_street'
        ? Math.max(2, 7.2 * scale)
        : Math.max(1.2, 2.2 * scale);

    // Outer shoulder/curb stroke
    ctx.strokeStyle =
      kind === 'bridge'
        ? '#475569'
        : kind === 'walkway'
        ? 'rgba(148, 163, 184, 0.35)'
        : '#334155';
    ctx.lineWidth = baseWidth + (kind === 'walkway' ? 0 : 1.5);
    ctx.beginPath();
    for (const edge of ROAD_EDGES) {
      if (edge.kind !== kind) continue;
      const a = ROAD_NODES_BY_ID[edge.from];
      const b = ROAD_NODES_BY_ID[edge.to];
      const pa = toPx(a.x, a.z);
      const pb = toPx(b.x, b.z);
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
    }
    ctx.stroke();

    // Inner road deck fill
    ctx.strokeStyle =
      kind === 'bridge'
        ? '#94a3b8'
        : kind === 'highway'
        ? '#64748b'
        : kind === 'village_street'
        ? '#a89078'
        : kind === 'avenue'
        ? '#64748b'
        : 'rgba(203, 213, 225, 0.55)';
    ctx.lineWidth = baseWidth;
    ctx.beginPath();
    for (const edge of ROAD_EDGES) {
      if (edge.kind !== kind) continue;
      const a = ROAD_NODES_BY_ID[edge.from];
      const b = ROAD_NODES_BY_ID[edge.to];
      const pa = toPx(a.x, a.z);
      const pb = toPx(b.x, b.z);
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
    }
    ctx.stroke();
  }

  // 6. Active GPS Blue Route Line (with outer glow for GTA V legibility)
  if (activeRoute && activeRoute.waypoints.length >= 2) {
    const drawRoutePath = () => {
      ctx.beginPath();
      const first = toPx(activeRoute.waypoints[0].x, activeRoute.waypoints[0].z);
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < activeRoute.waypoints.length; i++) {
        const pt = toPx(activeRoute.waypoints[i].x, activeRoute.waypoints[i].z);
        ctx.lineTo(pt.x, pt.y);
      }
    };

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Outer dark halo
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = isMinimap ? 6.5 : 8.5;
    drawRoutePath();
    ctx.stroke();

    // Bright GPS blue core
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = isMinimap ? 3.8 : 5;
    drawRoutePath();
    ctx.stroke();

    // Inner crisp highlight
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = isMinimap ? 1.4 : 1.8;
    drawRoutePath();
    ctx.stroke();
  }

  // 7. City Labels & Landmarks (Full Map)
  if (!isMinimap) {
    // District/City titles when zoomed out or mid-zoom
    const cityTitles: { text: string; x: number; z: number; sub?: string }[] = [
      { text: 'FONIMA', x: 0, z: 28 },
      { text: 'SOUTH HARBOR BEACH', x: 0, z: 57, sub: 'SANDY COAST & PIER' },
      { text: 'VISION CITY', x: 198, z: 54 },
      { text: 'BANANA ISLAND', x: 218, z: -156, sub: 'COASTAL STATION' },
      { text: 'HIDDEN LEAF VILLAGE', x: 0, z: -996 },
    ];
    ctx.textAlign = 'center';
    for (const ct of cityTitles) {
      const p = toPx(ct.x, ct.z);
      ctx.font = '700 11px Inter, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
      ctx.fillText(ct.text, p.x, p.y);
      if (ct.sub) {
        ctx.font = '600 9px Inter, system-ui, sans-serif';
        ctx.fillStyle = 'rgba(251, 191, 36, 0.82)';
        ctx.fillText(ct.sub, p.x, p.y + 11);
      }
    }

    // Destination Markers
    for (const dest of WORLD_DESTINATIONS) {
      // Hide minor local destinations when zoomed very far out, keep hubs & selected
      const isSelected = dest.id === selectedDestinationId;
      const isHovered = dest.id === hoveredDestinationId;
      const isMajor =
        dest.category === 'city_hub' ||
        dest.category === 'park' ||
        dest.id === 'hokage_mansion' ||
        dest.id === 'golden_bridge' ||
        dest.id === 'sakura_crossing' ||
        dest.id === 'canyon_bridge' ||
        dest.id === 'jtech_konoha_bridge';
      if (scale < 0.72 && !isMajor && !isSelected && !isHovered) {
        continue;
      }

      const p = toPx(dest.x, dest.z);
      if (p.x < -24 || p.x > width + 24 || p.y < -24 || p.y > height + 24) continue;

      const r = isSelected ? 7.5 : isHovered ? 6.5 : 4.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 2, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? 'rgba(56, 189, 248, 0.35)' : 'rgba(15, 23, 42, 0.85)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#38bdf8' : dest.accentColor;
      ctx.fill();
      ctx.lineWidth = isSelected ? 2 : 1.2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      if (scale >= 1.15 || isSelected || isHovered || dest.category === 'bridge_highway') {
        ctx.font = `${isSelected ? '700' : '600'} 10px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'left';
        const textX = p.x + r + 5;
        const textY = p.y + 3.5;
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(9, 21, 38, 0.92)';
        ctx.strokeText(dest.shortName, textX, textY);
        ctx.fillStyle = isSelected ? '#e0f2fe' : '#f1f5f9';
        ctx.fillText(dest.shortName, textX, textY);
      }
    }
  } else if (activeRoute) {
    // Minimap destination pin
    const destPx = toPx(activeRoute.destination.x, activeRoute.destination.z);
    ctx.beginPath();
    ctx.arc(destPx.x, destPx.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }

  // 8. Live Vehicle Markers (Public Transit Bus & Personal Car)
  if (busPose) {
    const busPx = toPx(busPose.x, busPose.z);
    if (
      busPx.x >= -20 &&
      busPx.x <= width + 20 &&
      busPx.y >= -20 &&
      busPx.y <= height + 20
    ) {
      const busAng = getCanvasHeadingAngle(busPose.rotationY);
      ctx.save();
      ctx.translate(busPx.x, busPx.y);
      ctx.rotate(busAng);
      const bw = isMinimap ? 4.4 : 5.6;
      const bh = isMinimap ? 9.2 : 12.2;
      ctx.fillStyle = '#10b981';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 2);
      ctx.fill();
      ctx.stroke();
      // Front windshield highlight
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-bw * 0.34, -bh * 0.42, bw * 0.68, bh * 0.22);
      ctx.restore();

      if (!isMinimap && scale >= 0.85) {
        ctx.font = '700 9px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = 'rgba(9, 21, 38, 0.92)';
        ctx.strokeText('Bus', busPx.x + 8, busPx.y + 3);
        ctx.fillStyle = '#6ee7b7';
        ctx.fillText('Bus', busPx.x + 8, busPx.y + 3);
      }
    }
  }

  if (carPose) {
    const carPx = toPx(carPose.x, carPose.z);
    if (
      carPx.x >= -20 &&
      carPx.x <= width + 20 &&
      carPx.y >= -20 &&
      carPx.y <= height + 20
    ) {
      const carAng = getCanvasHeadingAngle(carPose.rotationY);
      ctx.save();
      ctx.translate(carPx.x, carPx.y);
      ctx.rotate(carAng);
      const cw = isMinimap ? 4.2 : 5.4;
      const ch = isMinimap ? 7.2 : 9.4;
      ctx.fillStyle = '#22d3ee';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -ch * 0.56);
      ctx.lineTo(cw * 0.5, ch * 0.36);
      ctx.lineTo(0, ch * 0.52);
      ctx.lineTo(-cw * 0.5, ch * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (!isMinimap && scale >= 0.85) {
        ctx.font = '700 9px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = 'rgba(9, 21, 38, 0.92)';
        ctx.strokeText('Car', carPx.x + 8, carPx.y - 3);
        ctx.fillStyle = '#67e8f9';
        ctx.fillText('Car', carPx.x + 8, carPx.y - 3);
      }
    }
  }

  // 9. Player Marker & Facing Direction Arrow
  const playerPx = toPx(playerPos.x, playerPos.z);
  const arrowAngle = getCanvasHeadingAngle(playerHeadingRad);

  ctx.save();
  ctx.translate(playerPx.x, playerPx.y);
  ctx.rotate(arrowAngle);

  // Subtle view cone
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, isMinimap ? 15 : 20, -Math.PI * 0.7, -Math.PI * 0.3);
  ctx.closePath();
  ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
  ctx.fill();

  // Crisp directional chevron
  const s = isMinimap ? 6.2 : 8.2;
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.25);
  ctx.lineTo(s * 0.88, s * 0.85);
  ctx.lineTo(0, s * 0.38);
  ctx.lineTo(-s * 0.88, s * 0.85);
  ctx.closePath();
  ctx.fillStyle = '#fbbf24';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// 6. VEHICLE OBSTACLE COLLIDERS & AUTOPILOT KINEMATICS HELPERS (STAGE 2)
// ============================================================================

export interface VehicleObstacleBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Axis-aligned 2D obstacle bounding boxes for solid buildings, fountains, walls, rivers,
 * and canyons across Visions City, J-Tech City, Shinobi Expressway, and Konoha.
 * All official streets, plazas, bridges, tunnel passes, and gate archways remain clear.
 */
export const WORLD_VEHICLE_OBSTACLES: VehicleObstacleBox[] = [
  // --- VISIONS CITY ---
  // Central Starlight Park interior block (roads ring around x = ±10.5, z = ±10.5)
  { id: 'v_park_interior', minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 },
  // 4 residential / café compounds + Horizon Academy
  { id: 'v_solaris_compound', minX: -28.2, maxX: -14.2, minZ: -25.6, maxZ: -13.6 },
  { id: 'v_blossom_compound', minX: 14.2, maxX: 28.2, minZ: -24.4, maxZ: -13.6 },
  { id: 'v_hearth_compound', minX: 14.2, maxX: 28.2, minZ: 13.6, maxZ: 27.0 },
  { id: 'v_cafe_compound', minX: -28.2, maxX: -14.2, minZ: 13.6, maxZ: 26.6 },
  { id: 'v_academy_bldg', minX: 14.0, maxX: 26.5, minZ: -36.0, maxZ: -27.5 },

  // --- SHINOBI NORTH EXPRESSWAY NATURAL BARRIERS ---
  // Canyon river gorge (arch bridge passes cleanly at x ∈ [-5.4, 5.4])
  { id: 'hwy_canyon_west', minX: -72, maxX: -5.8, minZ: -572, maxZ: -552 },
  { id: 'hwy_canyon_east', minX: 5.8, maxX: 72, minZ: -572, maxZ: -552 },
  // Mountain rock tunnel walls (tunnel road passes cleanly at x ∈ [-6.2, 6.2])
  { id: 'hwy_tunnel_west', minX: -72, maxX: -6.2, minZ: -690, maxZ: -666 },
  { id: 'hwy_tunnel_east', minX: 6.2, maxX: 72, minZ: -690, maxZ: -666 },

  // --- J-TECH CITY ---
  // Skyscrapers & Monuments (Central Cyber-Core Gyroscope Fountain at (198,0) r=3.85 handled as exact circle)
  { id: 'j_aether_spire', minX: 220.2, maxX: 231.8, minZ: -27.8, maxZ: -16.2 },
  { id: 'j_prism_west', minX: 161.0, maxX: 171.0, minZ: -27.0, maxZ: -17.0 },
  { id: 'j_prism_east', minX: 177.2, maxX: 186.8, minZ: -26.8, maxZ: -17.2 },
  { id: 'j_tower_ne', minX: 205.5, maxX: 214.5, minZ: -38.5, maxZ: -29.5 },
  { id: 'j_tower_sw', minX: 181.5, maxX: 190.5, minZ: 29.5, maxZ: 38.5 },
  { id: 'j_tower_se', minX: 205.2, maxX: 214.8, minZ: 29.2, maxZ: 38.8 },
  // J-Tech Dome, Pyramid & Villas (set outside West/East Inner Ave x=174 / 222)
  { id: 'j_biodome', minX: 159.4, maxX: 170.5, minZ: 14.0, maxZ: 34.4 },
  { id: 'j_pyramid', minX: 225.5, maxX: 235.5, minZ: 15.5, maxZ: 32.5 },
  { id: 'j_alie_villa', minX: 181.9, maxX: 190.1, minZ: -37.3, maxZ: -30.7 },
  { id: 'j_joseph_loft', minX: 235.5, maxX: 244.5, minZ: -19.8, maxZ: -12.6 },
  { id: 'j_iysha_bungalow', minX: 150.5, maxX: 159.5, minZ: -19.8, maxZ: -12.6 },
  { id: 'j_amie_manor', minX: 149.4, maxX: 158.6, minZ: 12.6, maxZ: 19.8 },
  { id: 'j_hawa_sanctuary', minX: 236.5, maxX: 245.5, minZ: 12.6, maxZ: 19.8 },

  // --- KONOHA (HIDDEN LEAF VILLAGE) ---
  // Main Gate bastions & southern fortress wall (x ∈ [-7.2, 7.2] archway clear)
  { id: 'k_gate_wall_w', minX: -112, maxX: -7.2, minZ: -790.6, maxZ: -785.4 },
  { id: 'k_gate_wall_e', minX: 7.2, maxX: 112, minZ: -790.6, maxZ: -785.4 },
  // Central Village Grand Pagoda side colonnades (x ∈ [-7.4, 7.4] clear archway)
  { id: 'k_rotunda_w', minX: -18.2, maxX: -7.4, minZ: -850.0, maxZ: -838.0 },
  { id: 'k_rotunda_e', minX: 7.4, maxX: 18.2, minZ: -850.0, maxZ: -838.0 },
  // Major Village Buildings
  { id: 'k_hokage_hq', minX: -13.0, maxX: 13.0, minZ: -953.0, maxZ: -931.0 },
  { id: 'k_civic_hall', minX: -32.8, maxX: -15.2, minZ: -904.5, maxZ: -891.5 },
  { id: 'k_hospital', minX: 16.5, maxX: 35.5, minZ: -905.0, maxZ: -891.0 },
  { id: 'k_ninja_academy', minX: -71.5, maxX: -52.5, minZ: -907.0, maxZ: -893.0 },
  { id: 'k_ichiraku', minX: 18.2, maxX: 29.8, minZ: -837.0, maxZ: -827.0 },
  { id: 'k_market_bazaar', minX: 13.0, maxX: 37.0, minZ: -810.5, maxZ: -798.0 },
  { id: 'k_yamanaka_flowers', minX: -28.4, maxX: -19.6, minZ: -835.8, maxZ: -828.2 },
  { id: 'k_dango_tea', minX: 33.8, maxX: 42.2, minZ: -835.5, maxZ: -828.5 },
  { id: 'k_training_grounds', minX: -75.0, maxX: -49.0, minZ: -861.0, maxZ: -835.0 },
  { id: 'k_uchiha_compound', minX: 85.0, maxX: 111.0, minZ: -953.0, maxZ: -931.0 },
  { id: 'k_chunin_arena', minX: 85.0, maxX: 111.0, minZ: -857.0, maxZ: -831.0 },
  // Eastern River Gorge split around bridges (Ave 1: -816, Ave 2: -872, Ave 3: -924)
  { id: 'k_river_s', minX: 54.5, maxX: 66.0, minZ: -811.2, maxZ: -791.0 },
  { id: 'k_river_mid1', minX: 53.0, maxX: 65.0, minZ: -867.2, maxZ: -820.8 },
  { id: 'k_river_mid2', minX: 51.0, maxX: 62.5, minZ: -919.2, maxZ: -876.8 },
  { id: 'k_river_n', minX: 49.5, maxX: 59.0, minZ: -974.0, maxZ: -928.8 },
];

export function resolveVehicleWorldCollision(
  x: number,
  z: number,
  radius = 1.05
): { x: number; z: number; collided: boolean; hitObstacleId?: string } {
  let outX = x;
  let outZ = z;
  let collided = false;
  let hitObstacleId: string | undefined;

  // Determine whether vehicle is currently on the raised J-Tech–Konoha Express Skybridge deck
  const onSkybridgeDeck = getSkybridgeSurfaceInfo(x, z, 5.8).onDeck;

  // Exact circular collider for J-Tech Cyber-Core Gyroscope Fountain at (198, 0), radius 3.85m
  const fdx = outX - 198;
  const fdz = outZ;
  const fDist = Math.hypot(fdx, fdz);
  const fMinR = 3.85 + radius;
  if (fDist < fMinR) {
    collided = true;
    hitObstacleId = 'j_core_fountain';
    if (fDist > 0.001) {
      outX = 198 + (fdx / fDist) * fMinR;
      outZ = (fdz / fDist) * fMinR;
    } else {
      outZ = fMinR;
    }
  }

  for (let i = 0; i < WORLD_VEHICLE_OBSTACLES.length; i++) {
    const b = WORLD_VEHICLE_OBSTACLES[i];
    if (onSkybridgeDeck && (b.id.startsWith('hwy_canyon_') || b.id.startsWith('hwy_tunnel_') || b.id.startsWith('hwy_') || b.id.startsWith('k_'))) {
      continue;
    }
    const expMinX = b.minX - radius;
    const expMaxX = b.maxX + radius;
    const expMinZ = b.minZ - radius;
    const expMaxZ = b.maxZ + radius;
    if (outX > expMinX && outX < expMaxX && outZ > expMinZ && outZ < expMaxZ) {
      collided = true;
      hitObstacleId = b.id;
      const penLeft = outX - expMinX;
      const penRight = expMaxX - outX;
      const penTop = outZ - expMinZ;
      const penBottom = expMaxZ - outZ;
      const minPen = Math.min(penLeft, penRight, penTop, penBottom);
      if (minPen === penLeft) outX = expMinX;
      else if (minPen === penRight) outX = expMaxX;
      else if (minPen === penTop) outZ = expMinZ;
      else outZ = expMaxZ;
    }
  }

  return { x: outX, z: outZ, collided, hitObstacleId };
}

export function getRoadSpeedLimitAtPosition(x: number, z: number): number {
  // Shinobi North Expressway open straight
  if (z < -42 && z > -784 && Math.abs(x) < 12) {
    // Slow slightly inside rock tunnel & canyon arch bridge
    if ((z > -700 && z < -658) || (z > -582 && z < -542)) {
      return 16.5;
    }
    return 22.5;
  }
  // Golden Horizon Suspension Bridge
  if (x > 52 && x < 144 && Math.abs(z) < 8) {
    return 15.8;
  }
  // J-Tech–Konoha Express Skybridge
  if (getSkybridgeSurfaceInfo(x, z, 8.5).onDeck) {
    return 18.5;
  }
  // Sunlit Bay Causeway & Island Station Loop
  if (getIslandCausewaySurfaceInfo(x, z).onCauseway || isPointOnSunlitIsland(x, z, 4)) {
    return 9.6;
  }
  // Konoha Village earthen / stone streets
  if (z <= -784) {
    return 9.2;
  }
  // Visions City & J-Tech City avenues
  return 11.4;
}

/**
 * Computes safe target cruise speed for autonomous car navigation, accounting for:
 * - road type speed limit (highway vs bridge vs city avenue vs Konoha village street)
 * - sharp upcoming turns along the waypoint polyline
 * - smooth deceleration when approaching the final destination
 */
export function computeAutopilotTargetSpeed(params: {
  x: number;
  z: number;
  waypoints: WorldPoint2D[];
  waypointCursor: number;
  headingYawDiffRad: number;
}): number {
  const { x, z, waypoints, waypointCursor, headingYawDiffRad } = params;
  const roadLimit = getRoadSpeedLimitAtPosition(x, z);
  const wp = waypoints[Math.min(waypointCursor, Math.max(0, waypoints.length - 1))];
  if (!wp) return 0;

  const distToWp = Math.hypot(wp.x - x, wp.z - z);
  const isFinalWp = waypointCursor >= waypoints.length - 1;

  // Turn factor from current heading error
  const absYawErr = Math.abs(headingYawDiffRad);
  let cornerScale = 1.0;
  if (absYawErr > 0.95) cornerScale = 0.42;
  else if (absYawErr > 0.55) cornerScale = 0.58;
  else if (absYawErr > 0.25) cornerScale = 0.78;

  // Upcoming intersection bend lookahead
  if (!isFinalWp && waypointCursor + 1 < waypoints.length && distToWp < 14) {
    const wpNext = waypoints[waypointCursor + 1];
    const v1x = wp.x - x;
    const v1z = wp.z - z;
    const v2x = wpNext.x - wp.x;
    const v2z = wpNext.z - wp.z;
    const l1 = Math.hypot(v1x, v1z);
    const l2 = Math.hypot(v2x, v2z);
    if (l1 > 0.4 && l2 > 0.4) {
      const cosAng = Math.max(-1, Math.min(1, (v1x * v2x + v1z * v2z) / (l1 * l2)));
      const bendRad = Math.acos(cosAng);
      if (bendRad > 0.55) {
        const proximityT = Math.max(0, Math.min(1, distToWp / 14));
        const bendLimitScale = bendRad > 1.15 ? 0.46 : 0.65;
        cornerScale = Math.min(
          cornerScale,
          bendLimitScale + (1 - bendLimitScale) * proximityT
        );
      }
    }
  }

  let speed = roadLimit * cornerScale;

  // Smooth final destination braking ramp inside 16m
  if (isFinalWp && distToWp < 16) {
    speed = Math.min(speed, Math.max(2.1, distToWp * 0.65));
  }

  return speed;
}

