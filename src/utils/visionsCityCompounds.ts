import * as THREE from 'three';

export interface CompoundAabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Thin collision boxes for Visions City property boundary fences/walls and exterior solid walls.
 * All entrance gates, private driveways, doorways, sidewalks, and driving lanes remain 100% open.
 */
export const VISIONS_COMPOUND_OBSTACLES: CompoundAabb[] = [
  // --- Solaris House Compound: x in [-28.2, -14.2], z in [-25.6, -13.6] ---
  // North back fence
  { minX: -28.35, maxX: -14.05, minZ: -25.75, maxZ: -25.45 },
  // West river-side fence
  { minX: -28.35, maxX: -28.05, minZ: -25.65, maxZ: -13.55 },
  // East avenue-side fence
  { minX: -14.35, maxX: -14.05, minZ: -25.65, maxZ: -13.55 },
  // South front fence segments (gates open at x in [-23.3, -20.7] and driveway x in [-17.6, -14.4])
  { minX: -28.25, maxX: -23.3, minZ: -13.75, maxZ: -13.45 },
  { minX: -20.7, maxX: -17.6, minZ: -13.75, maxZ: -13.45 },

  // --- East Blossom Cottage Compound: x in [14.2, 28.2], z in [-24.4, -13.6] ---
  // North back fence
  { minX: 14.05, maxX: 28.35, minZ: -24.55, maxZ: -24.25 },
  // West avenue-side fence
  { minX: 14.05, maxX: 14.35, minZ: -24.45, maxZ: -13.55 },
  // East creek-side fence
  { minX: 28.05, maxX: 28.35, minZ: -24.45, maxZ: -13.55 },
  // South front picket segments (gates open at x in [20.8, 23.2] and driveway x in [24.7, 27.7])
  { minX: 14.15, maxX: 20.8, minZ: -13.75, maxZ: -13.45 },
  { minX: 23.2, maxX: 24.7, minZ: -13.75, maxZ: -13.45 },

  // --- Hearth Villa Compound: x in [14.2, 28.2], z in [13.6, 27.0] ---
  // South rear estate wall
  { minX: 14.05, maxX: 28.35, minZ: 26.85, maxZ: 27.15 },
  // West avenue-side estate wall
  { minX: 14.05, maxX: 14.35, minZ: 13.55, maxZ: 27.05 },
  // East creek-side estate wall
  { minX: 28.05, maxX: 28.35, minZ: 13.55, maxZ: 27.05 },
  // North front estate wall (gates open at driveway x in [14.4, 17.6] and manor gate x in [20.6, 23.4])
  { minX: 17.6, maxX: 20.6, minZ: 13.45, maxZ: 13.75 },
  { minX: 23.4, maxX: 28.25, minZ: 13.45, maxZ: 13.75 },

  // --- Sunbeam Café Compound Planter Borders: x in [-28.2, -14.2], z in [13.6, 26.6] ---
  // South rear planter wall
  { minX: -28.35, maxX: -14.05, minZ: 26.45, maxZ: 26.75 },
  // West river-side planter wall
  { minX: -28.35, maxX: -28.05, minZ: 13.55, maxZ: 26.65 },
  // East bistro railing (wide customer entrance open at z in [14.1, 17.1], service gate open at z in [23.2, 25.8])
  { minX: -14.35, maxX: -14.05, minZ: 17.1, maxZ: 23.2 },
  // North bistro railing (customer entrance open at x in [-23.8, -21.2])
  { minX: -28.25, maxX: -23.8, minZ: 13.45, maxZ: 13.75 },
  { minX: -21.2, maxX: -14.15, minZ: 13.45, maxZ: 13.75 },
];

export function resolveVisionsCompoundCollision(
  x: number,
  z: number,
  radius = 0.36
): { x: number; z: number } {
  // Fast early-out outside Visions City compound zones
  if (x < -30 || x > 30 || z < -28 || z > 29) {
    return { x, z };
  }
  let outX = x;
  let outZ = z;
  for (let i = 0; i < VISIONS_COMPOUND_OBSTACLES.length; i++) {
    const b = VISIONS_COMPOUND_OBSTACLES[i];
    const expMinX = b.minX - radius;
    const expMaxX = b.maxX + radius;
    const expMinZ = b.minZ - radius;
    const expMaxZ = b.maxZ + radius;
    if (outX > expMinX && outX < expMaxX && outZ > expMinZ && outZ < expMaxZ) {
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
  return { x: outX, z: outZ };
}

export interface BuildVisionsCompoundsParams {
  worldGroup: THREE.Group;
  pickableObjects: THREE.Object3D[];
  lampBulbMats: THREE.MeshStandardMaterial[];
  plazaTex: THREE.CanvasTexture;
  woodDeckTex: THREE.CanvasTexture;
  asphaltTex: THREE.CanvasTexture;
  sidewalkTex: THREE.CanvasTexture;
  grassTex: THREE.CanvasTexture;
  cliffRockTex: THREE.CanvasTexture;
  addContactShadow: (
    parent: THREE.Object3D,
    width: number,
    depth: number,
    opacity?: number
  ) => void;
}

/**
 * Builds the 4 distinct landscaped Visions City property compounds (Solaris House,
 * East Blossom Cottage, Hearth Villa, Sunbeam Café), the relocated Horizon Innovation
 * Academy campus plaza & East Ave walkway, and the North Konoha Highway transition apron.
 */
export function buildVisionsCityCompoundsAndAccess({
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
}: BuildVisionsCompoundsParams): void {
  const root = new THREE.Group();
  root.name = 'VisionsCityCompounds';
  worldGroup.add(root);

  // Shared PBR Materials (minimizes draw-state swaps on mobile GPUs)
  const lawnMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    color: '#86efac',
    roughness: 0.86,
  });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.84 });
  const darkShrubMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.82 });
  const limeShrubMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.8 });
  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: cliffRockTex,
    color: '#e2e8f0',
    roughness: 0.72,
  });
  const creamMasonryMat = new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.65 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.78 });
  const slateWalkMat = new THREE.MeshStandardMaterial({
    map: plazaTex,
    color: '#cbd5e1',
    roughness: 0.68,
  });
  const warmPaverMat = new THREE.MeshStandardMaterial({
    map: plazaTex,
    color: '#fed7aa',
    roughness: 0.68,
  });
  const drivewayAsphaltMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    color: '#94a3b8',
    roughness: 0.76,
    metalness: 0.05,
  });
  const cobbleDriveMat = new THREE.MeshStandardMaterial({
    map: sidewalkTex,
    color: '#d6d3d1',
    roughness: 0.74,
  });
  const cedarWoodMat = new THREE.MeshStandardMaterial({
    map: woodDeckTex,
    color: '#b45309',
    roughness: 0.66,
  });
  const whiteTimberMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.52 });
  const wroughtIronMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.36,
    metalness: 0.75,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: '#92400e',
    roughness: 0.35,
    metalness: 0.72,
  });
  const terracottaPotMat = new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.72 });

  const flowerMats = [
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.62 }), // Amber / Marigold
    new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.62 }), // Crimson Rose
    new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.62 }), // Sakura Pink
    new THREE.MeshStandardMaterial({ color: '#c084fc', roughness: 0.62 }), // Lavender
    new THREE.MeshStandardMaterial({ color: '#fb923c', roughness: 0.62 }), // Tangerine
  ];

  const warmLampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#f59e0b',
    emissiveIntensity: 0.55,
    roughness: 0.18,
  });
  lampBulbMats.push(warmLampGlowMat);

  // Shared reusable geometries
  const shrubGeo = new THREE.DodecahedronGeometry(0.36, 1);
  const flowerGeo = new THREE.DodecahedronGeometry(0.16, 1);
  const bollardPostGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.52, 8);
  const bollardGlowGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.14, 8);
  const lanternPoleGeo = new THREE.CylinderGeometry(0.055, 0.075, 1.9, 8);
  const lanternGlobeGeo = new THREE.SphereGeometry(0.15, 10, 10);

  const addGroundPad = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    w: number,
    d: number,
    y: number,
    mat: THREE.Material
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.userData = { type: 'ground' };
    parent.add(m);
    pickableObjects.push(m);
    return m;
  };

  const addShrub = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    scale = 1,
    mat: THREE.Material = hedgeMat
  ) => {
    const s = new THREE.Mesh(shrubGeo, mat);
    s.position.set(x, 0.24 * scale, z);
    s.scale.set(scale * 1.12, scale * 0.84, scale * 1.12);
    s.castShadow = true;
    s.receiveShadow = true;
    parent.add(s);
  };

  const addFlowerCluster = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    matIdx: number,
    spread = 0.55
  ) => {
    const offsets: [number, number][] = [
      [0, 0],
      [spread * 0.55, spread * 0.25],
      [-spread * 0.5, spread * 0.3],
      [spread * 0.2, -spread * 0.5],
      [-spread * 0.35, -spread * 0.4],
    ];
    offsets.forEach(([ox, oz], idx) => {
      const f = new THREE.Mesh(flowerGeo, flowerMats[(matIdx + idx) % flowerMats.length]);
      f.position.set(x + ox, 0.16 + (idx % 2) * 0.04, z + oz);
      f.scale.set(1.15, 0.72, 1.15);
      parent.add(f);
    });
  };

  const addBollardLight = (parent: THREE.Object3D, x: number, z: number) => {
    const post = new THREE.Mesh(bollardPostGeo, wroughtIronMat);
    post.position.set(x, 0.28, z);
    post.castShadow = true;
    parent.add(post);

    const lens = new THREE.Mesh(bollardGlowGeo, warmLampGlowMat);
    lens.position.set(x, 0.54, z);
    parent.add(lens);
  };

  const addLanternPost = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    poleMat: THREE.Material = wroughtIronMat,
    height = 1.9
  ) => {
    const pole = new THREE.Mesh(lanternPoleGeo, poleMat);
    pole.scale.y = height / 1.9;
    pole.position.set(x, height * 0.5, z);
    pole.castShadow = true;
    parent.add(pole);

    const globe = new THREE.Mesh(lanternGlobeGeo, warmLampGlowMat);
    globe.position.set(x, height + 0.12, z);
    parent.add(globe);
  };

  // =========================================================================================
  // 1. SOLARIS HOUSE COMPOUND — Modern Cedar & Sandstone Loft Yard (-22, -19.8)
  //    Bounds: x in [-28.2, -14.2], z in [-25.6, -13.6]
  // =========================================================================================
  const solarisGroup = new THREE.Group();
  root.add(solarisGroup);

  // Crisp Compound Lawn & Rear Timber Patio Deck
  addGroundPad(solarisGroup, -21.2, -19.6, 13.8, 11.8, 0.015, lawnMat);
  addGroundPad(solarisGroup, -22.0, -24.1, 7.6, 2.2, 0.035, cedarWoodMat);

  // Paved Front Slate Walkway (Porch steps z=-14.8 -> Gate z=-13.6 -> North Blvd sidewalk z=-12.4)
  addGroundPad(solarisGroup, -22.0, -14.0, 1.75, 3.6, 0.042, slateWalkMat);
  // Side connecting walkway to driveway
  addGroundPad(solarisGroup, -19.0, -15.3, 4.6, 1.25, 0.04, slateWalkMat);

  // Short Private Basalt Driveway along East side (x = -16.0, z = -21.2 -> North Blvd z = -12.4)
  addGroundPad(solarisGroup, -16.0, -16.8, 2.75, 8.9, 0.046, drivewayAsphaltMat);
  // Driveway stone curb edging
  for (const sideX of [-17.45, -14.55]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 8.5), sandstoneMat);
    curb.position.set(sideX, 0.05, -16.8);
    solarisGroup.add(curb);
  }

  // Modern Sandstone Plinth + Horizontal Cedar Slat Boundary Fencing
  const addCedarFenceSpan = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;
    const rotY = Math.atan2(dx, dz);

    const span = new THREE.Group();
    span.position.set(cx, 0, cz);
    span.rotation.y = rotY;

    const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, len), sandstoneMat);
    stoneBase.position.y = 0.18;
    stoneBase.castShadow = true;
    span.add(stoneBase);

    for (const slatY of [0.52, 0.74, 0.96]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, len - 0.1), cedarWoodMat);
      slat.position.y = slatY;
      slat.castShadow = true;
      span.add(slat);
    }
    solarisGroup.add(span);
  };

  // Perimeter Spans (Gate open at x in [-23.3, -20.7]; Driveway open at x in [-17.6, -14.4])
  addCedarFenceSpan(-28.2, -25.6, -14.2, -25.6); // North back
  addCedarFenceSpan(-28.2, -25.6, -28.2, -13.6); // West side
  addCedarFenceSpan(-14.2, -25.6, -14.2, -13.6); // East side
  addCedarFenceSpan(-28.2, -13.6, -23.3, -13.6); // South-west front
  addCedarFenceSpan(-20.7, -13.6, -17.6, -13.6); // South-mid front

  // Corner & Gate Stone Pillars
  const solarisPillars: [number, number, number][] = [
    [-28.2, -25.6, 1.15],
    [-14.2, -25.6, 1.15],
    [-28.2, -13.6, 1.15],
    [-14.2, -13.6, 1.25],
    [-23.3, -13.6, 1.55],
    [-20.7, -13.6, 1.55],
    [-17.6, -13.6, 1.25],
  ];
  solarisPillars.forEach(([px, pz, ph]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, ph, 0.4), sandstoneMat);
    col.position.set(px, ph * 0.5, pz);
    col.castShadow = true;
    solarisGroup.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.48), cedarWoodMat);
    cap.position.set(px, ph + 0.05, pz);
    solarisGroup.add(cap);
  });

  // Architectural Timber-Steel Entrance Pergola Gate at (-22.0, -13.6)
  const solarisGateBeam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.42), cedarWoodMat);
  solarisGateBeam.position.set(-22.0, 2.28, -13.6);
  solarisGateBeam.castShadow = true;
  solarisGroup.add(solarisGateBeam);
  for (const gx of [-23.3, -20.7]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.16), wroughtIronMat);
    post.position.set(gx, 1.92, -13.6);
    solarisGroup.add(post);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.18), warmLampGlowMat);
    lamp.position.set(gx, 1.72, -13.34);
    solarisGroup.add(lamp);
  }

  // Landscaped Front Garden (Juniper shrubs, Marigolds & Bollard Path Lights)
  addShrub(solarisGroup, -24.6, -14.8, 1.15, darkShrubMat);
  addShrub(solarisGroup, -26.4, -14.6, 1.3, hedgeMat);
  addShrub(solarisGroup, -19.2, -14.7, 1.1, limeShrubMat);
  addShrub(solarisGroup, -27.2, -18.5, 1.25, darkShrubMat);
  addShrub(solarisGroup, -27.2, -22.2, 1.2, hedgeMat);
  addFlowerCluster(solarisGroup, -25.4, -15.3, 0, 0.7);
  addFlowerCluster(solarisGroup, -19.0, -16.1, 0, 0.6);
  addFlowerCluster(solarisGroup, -24.6, -24.2, 4, 0.65);
  addBollardLight(solarisGroup, -23.1, -14.6);
  addBollardLight(solarisGroup, -20.9, -14.6);
  addBollardLight(solarisGroup, -17.6, -15.4);
  addBollardLight(solarisGroup, -14.5, -15.4);

  // =========================================================================================
  // 2. EAST BLOSSOM COTTAGE COMPOUND — White Picket & Sakura Garden (22, -19.4)
  //    Bounds: x in [14.2, 28.2], z in [-24.4, -13.6]
  // =========================================================================================
  const blossomGroup = new THREE.Group();
  root.add(blossomGroup);

  addGroundPad(blossomGroup, 21.2, -19.0, 13.8, 10.6, 0.015, lawnMat);

  // Cobblestone Cottage Driveway along East side (x = 26.2, z = -20.6 -> North Blvd z = -12.4)
  addGroundPad(blossomGroup, 26.2, -16.5, 2.55, 8.3, 0.044, cobbleDriveMat);

  // Meandering Stone-Paver Garden Walkway (Arbor Gate z=-13.6 -> Cottage Porch z=-14.6 + Conservatory path)
  addGroundPad(blossomGroup, 22.0, -13.9, 1.55, 3.3, 0.04, slateWalkMat);
  addGroundPad(blossomGroup, 19.2, -15.2, 4.4, 1.15, 0.038, slateWalkMat);

  // White Picket Fence Spans with Instanced Vertical Pickets (Low draw calls!)
  const picketLocations: { x: number; z: number }[] = [];
  const addWhitePicketSpan = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;
    const rotY = Math.atan2(dx, dz);

    const railGrp = new THREE.Group();
    railGrp.position.set(cx, 0, cz);
    railGrp.rotation.y = rotY;
    for (const ry of [0.34, 0.72]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, len), whiteTimberMat);
      rail.position.y = ry;
      railGrp.add(rail);
    }
    blossomGroup.add(railGrp);

    const steps = Math.max(2, Math.floor(len / 0.34));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      picketLocations.push({ x: x1 + dx * t, z: z1 + dz * t });
    }
  };

  addWhitePicketSpan(14.2, -24.4, 28.2, -24.4); // North back
  addWhitePicketSpan(14.2, -24.4, 14.2, -13.6); // West side
  addWhitePicketSpan(28.2, -24.4, 28.2, -13.6); // East creek-side
  addWhitePicketSpan(14.2, -13.6, 20.8, -13.6); // South-west front
  addWhitePicketSpan(23.2, -13.6, 24.7, -13.6); // South-mid front

  const picketGeo = new THREE.BoxGeometry(0.11, 0.92, 0.06);
  const picketInstanced = new THREE.InstancedMesh(
    picketGeo,
    whiteTimberMat,
    picketLocations.length
  );
  const dummy = new THREE.Object3D();
  picketLocations.forEach((p, idx) => {
    dummy.position.set(p.x, 0.46, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    picketInstanced.setMatrixAt(idx, dummy.matrix);
  });
  picketInstanced.instanceMatrix.needsUpdate = true;
  picketInstanced.castShadow = true;
  blossomGroup.add(picketInstanced);

  // Corner White Timber Gate Posts
  for (const [px, pz] of [
    [14.2, -24.4],
    [28.2, -24.4],
    [14.2, -13.6],
    [28.2, -13.6],
    [24.7, -13.6],
    [27.7, -13.6],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.14, 0.22), whiteTimberMat);
    post.position.set(px, 0.57, pz);
    post.castShadow = true;
    blossomGroup.add(post);
  }

  // Rose & Sakura Arched Timber Arbor Gate at (22.0, -13.6)
  for (const gx of [20.8, 23.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.25, 0.2), whiteTimberMat);
    post.position.set(gx, 1.12, -13.6);
    post.castShadow = true;
    blossomGroup.add(post);
  }
  const arborTop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.46), whiteTimberMat);
  arborTop.position.set(22.0, 2.28, -13.6);
  arborTop.castShadow = true;
  blossomGroup.add(arborTop);
  for (let bx = 20.9; bx <= 23.1; bx += 0.44) {
    const bloom = new THREE.Mesh(shrubGeo, flowerMats[2]);
    bloom.position.set(bx, 2.42, -13.6);
    bloom.scale.set(0.65, 0.48, 0.65);
    blossomGroup.add(bloom);
  }

  // Lush Botanical Flowerbeds, Topiary Shrubs & Vintage Garden Lantern Posts
  addShrub(blossomGroup, 15.6, -14.7, 1.1, limeShrubMat);
  addShrub(blossomGroup, 17.8, -14.5, 0.95, hedgeMat);
  addShrub(blossomGroup, 24.0, -14.6, 1.05, limeShrubMat);
  addShrub(blossomGroup, 15.4, -22.5, 1.15, hedgeMat);
  addFlowerCluster(blossomGroup, 16.6, -14.4, 2, 0.72);
  addFlowerCluster(blossomGroup, 19.6, -14.3, 3, 0.62);
  addFlowerCluster(blossomGroup, 23.9, -15.4, 2, 0.55);
  addFlowerCluster(blossomGroup, 27.4, -22.2, 3, 0.65);
  addLanternPost(blossomGroup, 20.6, -14.2, wroughtIronMat, 1.85);
  addLanternPost(blossomGroup, 23.4, -14.2, wroughtIronMat, 1.85);
  addLanternPost(blossomGroup, 15.4, -15.8, wroughtIronMat, 1.65);
  addLanternPost(blossomGroup, 27.5, -14.5, wroughtIronMat, 1.75);

  // =========================================================================================
  // 3. HEARTH VILLA COMPOUND — Grand Manor Wrought-Iron Estate (22, 21.0)
  //    Bounds: x in [14.2, 28.2], z in [13.6, 27.0]
  // =========================================================================================
  const hearthGroup = new THREE.Group();
  root.add(hearthGroup);

  addGroundPad(hearthGroup, 21.2, 20.3, 13.8, 13.2, 0.015, lawnMat);

  // Formal Herringbone-Brick Manor Driveway on West Lawn (x = 16.0, South Blvd z = 12.4 -> z = 21.5)
  addGroundPad(hearthGroup, 16.0, 17.0, 2.85, 9.3, 0.046, brickMat);
  for (const sideX of [14.55, 17.45]) {
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 9.0), creamMasonryMat);
    border.position.set(sideX, 0.05, 17.0);
    hearthGroup.add(border);
  }

  // Formal Wide Limestone & Brick-Bordered Front Walkway (South Blvd z = 12.4 -> Veranda z = 16.0)
  addGroundPad(hearthGroup, 22.0, 14.3, 2.1, 4.1, 0.044, creamMasonryMat);
  addGroundPad(hearthGroup, 19.0, 16.2, 4.2, 1.35, 0.04, creamMasonryMat);

  // Cream Masonry Base Wall + Black Wrought-Iron Railing Estate Perimeter
  const addManorWallSpan = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;
    const rotY = Math.atan2(dx, dz);

    const span = new THREE.Group();
    span.position.set(cx, 0, cz);
    span.rotation.y = rotY;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.45, len), creamMasonryMat);
    plinth.position.y = 0.225;
    plinth.castShadow = true;
    span.add(plinth);

    for (const ry of [0.65, 1.08]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, len), wroughtIronMat);
      bar.position.y = ry;
      span.add(bar);
    }
    hearthGroup.add(span);
  };

  addManorWallSpan(14.2, 27.0, 28.2, 27.0); // South rear
  addManorWallSpan(14.2, 13.6, 14.2, 27.0); // West side
  addManorWallSpan(28.2, 13.6, 28.2, 27.0); // East creek-side
  addManorWallSpan(17.6, 13.6, 20.6, 13.6); // North-mid
  addManorWallSpan(23.4, 13.6, 28.2, 13.6); // North-east

  // Estate Masonry Piers with Lantern Caps
  const manorPiers: [number, number, number][] = [
    [14.2, 27.0, 1.3],
    [28.2, 27.0, 1.3],
    [14.2, 13.6, 1.4],
    [17.6, 13.6, 1.4],
    [20.6, 13.6, 1.75],
    [23.4, 13.6, 1.75],
    [28.2, 13.6, 1.3],
  ];
  manorPiers.forEach(([px, pz, ph]) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.46, ph, 0.46), creamMasonryMat);
    pier.position.set(px, ph * 0.5, pz);
    pier.castShadow = true;
    hearthGroup.add(pier);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), brickMat);
    cap.position.set(px, ph + 0.07, pz);
    hearthGroup.add(cap);
  });

  // Grand Wrought-Iron Overhead Gate Crest at (22.0, 13.6)
  const manorArch = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.12, 0.16), wroughtIronMat);
  manorArch.position.set(22.0, 2.32, 13.6);
  hearthGroup.add(manorArch);
  for (const gx of [20.6, 23.4]) {
    const ironPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.58, 8), wroughtIronMat);
    ironPost.position.set(gx, 2.04, 13.6);
    hearthGroup.add(ironPost);
    const globe = new THREE.Mesh(lanternGlobeGeo, warmLampGlowMat);
    globe.position.set(gx, 1.98, 13.6);
    hearthGroup.add(globe);
  }

  // Symmetrical Parterre Manor Garden, Rose Beds & Coach Lantern Posts
  addShrub(hearthGroup, 19.2, 14.8, 1.15, darkShrubMat);
  addShrub(hearthGroup, 24.8, 14.8, 1.15, darkShrubMat);
  addShrub(hearthGroup, 26.8, 15.2, 1.2, hedgeMat);
  addShrub(hearthGroup, 27.0, 20.5, 1.25, darkShrubMat);
  addFlowerCluster(hearthGroup, 19.2, 15.6, 1, 0.65);
  addFlowerCluster(hearthGroup, 25.0, 15.6, 1, 0.65);
  addFlowerCluster(hearthGroup, 26.8, 17.5, 3, 0.55);
  addLanternPost(hearthGroup, 20.4, 15.2, wroughtIronMat, 2.05);
  addLanternPost(hearthGroup, 23.6, 15.2, wroughtIronMat, 2.05);
  addLanternPost(hearthGroup, 14.6, 15.0, wroughtIronMat, 1.95);
  addLanternPost(hearthGroup, 17.5, 19.2, wroughtIronMat, 1.95);

  // =========================================================================================
  // 4. SUNBEAM ESPRESSO CAFÉ COURTYARD & BISTRO PLAZA (-22.5, 20.6)
  //    Bounds: x in [-28.2, -14.2], z in [13.6, 26.6]
  //    Strictly inside compound; zero tables/rails on roads or turning lanes!
  // =========================================================================================
  const cafeGroup = new THREE.Group();
  root.add(cafeGroup);
  addContactShadow(cafeGroup, 13.6, 12.6, 0.35);

  // Landscaped border lawn around rear/west + Full Terracotta & Cobble Customer Bistro Patio
  addGroundPad(cafeGroup, -21.2, 20.1, 13.8, 12.8, 0.015, lawnMat);
  // East Courtyard Bistro Patio
  addGroundPad(cafeGroup, -16.2, 19.2, 4.1, 10.6, 0.042, warmPaverMat);
  // North Café Forecourt Terrace
  addGroundPad(cafeGroup, -22.5, 15.5, 8.8, 3.4, 0.042, warmPaverMat);
  // Main Customer Entrance Walkway connecting East Gate (-14.2, 15.6) -> West Ave (-12.4)
  addGroundPad(cafeGroup, -13.4, 15.6, 2.2, 2.8, 0.045, slateWalkMat);
  // North Customer Walkway connecting North Gate (-22.5, 13.6) -> South Blvd (-22.5, 12.4)
  addGroundPad(cafeGroup, -22.5, 13.1, 2.4, 2.0, 0.045, slateWalkMat);
  // Service & Delivery Access Apron connecting South-East Gate (-14.2, 24.4) -> West Ave (-12.4)
  addGroundPad(cafeGroup, -13.6, 24.4, 2.4, 2.4, 0.044, cobbleDriveMat);

  // Low Brick Café Planter Walls & Bronze Bistro Railings (open inviting commercial boundary)
  const addCafeRailWall = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;
    const rotY = Math.atan2(dx, dz);

    const span = new THREE.Group();
    span.position.set(cx, 0, cz);
    span.rotation.y = rotY;

    const brickLow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, len), brickMat);
    brickLow.position.y = 0.24;
    brickLow.castShadow = true;
    span.add(brickLow);

    const brassRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, len), bronzeMat);
    brassRail.position.y = 0.86;
    span.add(brassRail);

    cafeGroup.add(span);
  };

  addCafeRailWall(-28.2, 26.6, -14.2, 26.6); // South rear
  addCafeRailWall(-28.2, 13.6, -28.2, 26.6); // West river-side
  addCafeRailWall(-14.2, 17.1, -14.2, 23.2); // East patio railing (main gate 14.1..17.1, service 23.2..25.8 open)
  addCafeRailWall(-28.2, 13.6, -23.8, 13.6); // North-west railing
  addCafeRailWall(-21.2, 13.6, -14.2, 13.6); // North-east railing (north gate -23.8..-21.2 open)

  // Café Customer Entrance Columns & Menu Totems
  const cafePillars: [number, number, boolean][] = [
    [-14.2, 14.1, true],
    [-14.2, 17.1, true],
    [-23.8, 13.6, true],
    [-21.2, 13.6, true],
    [-14.2, 23.2, false],
    [-14.2, 25.8, false],
    [-28.2, 13.6, false],
    [-28.2, 26.6, false],
  ];
  cafePillars.forEach(([px, pz, withSignLamp]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 0.42), brickMat);
    col.position.set(px, 0.675, pz);
    col.castShadow = true;
    cafeGroup.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5), creamMasonryMat);
    cap.position.set(px, 1.38, pz);
    cafeGroup.add(cap);
    if (withSignLamp) {
      const globe = new THREE.Mesh(lanternGlobeGeo, warmLampGlowMat);
      globe.position.set(px, 1.56, pz);
      cafeGroup.add(globe);
    }
  });

  // Organized Outdoor Café Terrace Table Sets (Strictly inside the café courtyard!)
  const cafeTableCoords: [number, number][] = [
    [-16.1, 16.8],
    [-16.1, 19.6],
    [-16.1, 22.4],
    [-25.4, 15.3],
  ];
  const tableTopMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.35 });
  const umbrellaMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.55 });
  const umbrellaCreamMat = new THREE.MeshStandardMaterial({ color: '#fff7ed', roughness: 0.55 });

  cafeTableCoords.forEach(([tx, tz], idx) => {
    const bistro = new THREE.Group();
    bistro.position.set(tx, 0.04, tz);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 0.72, 10), wroughtIronMat);
    ped.position.y = 0.36;
    bistro.add(ped);

    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 16), tableTopMat);
    top.position.y = 0.74;
    top.castShadow = true;
    bistro.add(top);

    // Two tucked bistro chairs on North/South sides of each table
    for (const cz of [-0.72, 0.72]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.36), cedarWoodMat);
      seat.position.set(0, 0.44, cz);
      bistro.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.06), wroughtIronMat);
      back.position.set(0, 0.65, cz + (cz > 0 ? 0.16 : -0.16));
      bistro.add(back);
    }

    // Umbrella pole & sunlit canopy
    const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.25, 8), bronzeMat);
    uPole.position.y = 1.12;
    bistro.add(uPole);

    const umbrella = new THREE.Mesh(
      new THREE.ConeGeometry(1.28, 0.52, 10),
      idx % 2 === 0 ? umbrellaMat : umbrellaCreamMat
    );
    umbrella.position.y = 2.18;
    umbrella.castShadow = true;
    bistro.add(umbrella);

    cafeGroup.add(bistro);
  });

  // Potted Olive/Herb Planters & Bistro Warm Lighting
  for (const [px, pz] of [
    [-14.8, 14.5],
    [-14.8, 18.2],
    [-14.8, 21.2],
    [-20.4, 14.2],
    [-27.1, 14.5],
  ]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.36, 10), terracottaPotMat);
    pot.position.set(px, 0.2, pz);
    pot.castShadow = true;
    cafeGroup.add(pot);
    addShrub(cafeGroup, px, pz, 0.68, limeShrubMat);
  }
  addFlowerCluster(cafeGroup, -26.8, 15.8, 4, 0.65);
  addFlowerCluster(cafeGroup, -19.2, 14.4, 0, 0.55);
  addBollardLight(cafeGroup, -14.6, 16.4);
  addBollardLight(cafeGroup, -14.6, 20.6);
  addLanternPost(cafeGroup, -17.6, 14.6, bronzeMat, 2.1);
  addLanternPost(cafeGroup, -17.6, 23.4, bronzeMat, 2.1);

  // =========================================================================================
  // 5. HORIZON INNOVATION ACADEMY FORECOURT & EAST AVE CAMPUS ACCESS (20.2, -31.8)
  // =========================================================================================
  const academyGroup = new THREE.Group();
  root.add(academyGroup);

  // Paved Granite Forecourt Plaza (x in [14.6, 25.8], z in [-28.0, -24.8])
  addGroundPad(academyGroup, 20.2, -26.4, 11.2, 3.2, 0.042, slateWalkMat);
  // Direct Paved Campus Access Walkway connecting Academy Forecourt -> East Avenue (x = 12.4)
  addGroundPad(academyGroup, 13.7, -25.8, 3.0, 2.4, 0.044, slateWalkMat);

  // Low Campus Planter Curbs & Ornamental Greenery framing the Forecourt
  for (const sx of [16.4, 24.0]) {
    const planterCurb = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, 0.8), sandstoneMat);
    planterCurb.position.set(sx, 0.14, -25.1);
    planterCurb.castShadow = true;
    academyGroup.add(planterCurb);
    addShrub(academyGroup, sx - 0.7, -25.1, 0.85, darkShrubMat);
    addShrub(academyGroup, sx + 0.7, -25.1, 0.85, darkShrubMat);
    addFlowerCluster(academyGroup, sx, -25.1, 0, 0.45);
  }
  addLanternPost(academyGroup, 14.6, -24.8, wroughtIronMat, 2.15);
  addLanternPost(academyGroup, 25.4, -24.8, wroughtIronMat, 2.15);

  // =========================================================================================
  // 6. NORTH KONOHA HIGHWAY TRANSITION APRON (x = 0, z = -39.0)
  //    Smoothly flares the 4.6m North Connector Avenue into the 10.5m Shinobi North Expressway
  // =========================================================================================
  const highwayApron = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.14, 4.4),
    drivewayAsphaltMat
  );
  highwayApron.position.set(0, 0.045, -39.0);
  highwayApron.receiveShadow = true;
  highwayApron.userData = { type: 'ground' };
  root.add(highwayApron);
  pickableObjects.push(highwayApron);

  for (const side of [-1, 1]) {
    const shoulderCurb = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.2, 4.4),
      cobbleDriveMat
    );
    shoulderCurb.position.set(side * 6.05, 0.08, -39.0);
    shoulderCurb.receiveShadow = true;
    shoulderCurb.userData = { type: 'ground' };
    root.add(shoulderCurb);
    pickableObjects.push(shoulderCurb);
  }
}
