import * as THREE from 'three';

export type SignboardStyle =
  | 'fonima_civic'
  | 'vision_futuristic'
  | 'hidden_leaf_timber'
  | 'naruto_bridge_monument'
  | 'banana_island_welcome';

export interface ArchitecturalSignOptions {
  title: string;
  subtitle?: string;
  badge?: string;
  style: SignboardStyle;
  accentHex?: string;
  width?: number;
  height?: number;
  postHeight?: number;
  doubleSided?: boolean;
}

export type BeachAdArtworkVariant =
  | 'pier_sunrise'
  | 'palm_sunset'
  | 'lighthouse_vista'
  | 'boardwalk_breeze'
  | 'coastal_roadside'
  | 'lagoon_shells';

export type BeachAdFrameFormat =
  | 'large_pergola_billboard'
  | 'large_modern_billboard'
  | 'arched_coastal_stand'
  | 'vertical_totem';

export interface BeachAdBoardSpec {
  variant: BeachAdArtworkVariant;
  format: BeachAdFrameFormat;
  slogan: string;
  eyebrow?: string;
  doubleSided?: boolean;
}

export type AnimeFrameVariant =
  | 'scroll_pavilion'
  | 'torii_arch'
  | 'cedar_stele'
  | 'lantern_gallery';

export interface AnimePortraitSpec {
  id: string;
  name: string;
  roleTitle: string;
  quote: string;
  frameVariant: AnimeFrameVariant;
  bgTop: string;
  bgBottom: string;
  accentColor: string;
  hairStyle:
    | 'naruto'
    | 'kakashi'
    | 'jiraiya'
    | 'tobirama'
    | 'hashirama'
    | 'tsunade'
    | 'minato'
    | 'guy';
  skinColor: string;
  hairColor: string;
  outfitColor: string;
  collarColor: string;
}

export const ANIME_ROADSIDE_SIGNBOARDS: (AnimePortraitSpec & {
  x: number;
  z: number;
  rotationY: number;
})[] = [
  {
    id: 'anime_sign_naruto',
    name: 'NARUTO UZUMAKI',
    roleTitle: 'Seventh Hokage · Spirited Hero of Hidden Leaf',
    quote: 'A warm smile and unwavering grit turn every long road into a grand adventure.',
    frameVariant: 'scroll_pavilion',
    bgTop: '#7c2d12',
    bgBottom: '#1e1b4b',
    accentColor: '#f59e0b',
    hairStyle: 'naruto',
    skinColor: '#f8d2b2',
    hairColor: '#facc15',
    outfitColor: '#f97316',
    collarColor: '#1e293b',
    x: -9.4,
    z: -76,
    rotationY: 0.28,
  },
  {
    id: 'anime_sign_kakashi',
    name: 'KAKASHI HATAKE',
    roleTitle: 'Sixth Hokage · Calm Tactician of the Leaf',
    quote: 'Look beneath the surface, stay calm, and always protect those beside you.',
    frameVariant: 'cedar_stele',
    bgTop: '#0f172a',
    bgBottom: '#1e3a5f',
    accentColor: '#38bdf8',
    hairStyle: 'kakashi',
    skinColor: '#f3d3be',
    hairColor: '#cbd5e1',
    outfitColor: '#3f6212',
    collarColor: '#1e293b',
    x: 9.4,
    z: -138,
    rotationY: -0.28,
  },
  {
    id: 'anime_sign_minato',
    name: 'MINATO NAMIKAZE',
    roleTitle: 'Fourth Hokage · Swift Beacon of Peace',
    quote: 'Move swiftly with kindness and purpose, and let your light guide everyone home.',
    frameVariant: 'lantern_gallery',
    bgTop: '#78350f',
    bgBottom: '#1e293b',
    accentColor: '#fde047',
    hairStyle: 'minato',
    skinColor: '#f7d5b8',
    hairColor: '#fde047',
    outfitColor: '#f8fafc',
    collarColor: '#dc2626',
    x: -9.4,
    z: -220,
    rotationY: 0.28,
  },
  {
    id: 'anime_sign_jiraiya',
    name: 'JIRAIYA',
    roleTitle: 'Legendary Toad Sage · Wandering Storyteller',
    quote: 'True strength grows when we carry hope forward and believe in a peaceful tomorrow.',
    frameVariant: 'torii_arch',
    bgTop: '#7f1d1d',
    bgBottom: '#1c1917',
    accentColor: '#fbbf24',
    hairStyle: 'jiraiya',
    skinColor: '#f3ccb0',
    hairColor: '#f1f5f9',
    outfitColor: '#991b1b',
    collarColor: '#65a30d',
    x: 9.4,
    z: -304,
    rotationY: -0.28,
  },
  {
    id: 'anime_sign_tsunade',
    name: 'TSUNADE SENJU',
    roleTitle: 'Fifth Hokage · Guardian Healer of the Village',
    quote: 'Stand tall with fierce heart, mend what is broken, and cherish the future ahead.',
    frameVariant: 'scroll_pavilion',
    bgTop: '#064e3b',
    bgBottom: '#1e293b',
    accentColor: '#34d399',
    hairStyle: 'tsunade',
    skinColor: '#fae0cb',
    hairColor: '#facc15',
    outfitColor: '#15803d',
    collarColor: '#475569',
    x: 9.4,
    z: -334,
    rotationY: -0.28,
  },
  {
    id: 'anime_sign_tobirama',
    name: 'TOBIRAMA SENJU',
    roleTitle: 'Second Hokage · Architect of Civic Order',
    quote: 'Clear vision, steady discipline, and thoughtful craft build a village that endures.',
    frameVariant: 'cedar_stele',
    bgTop: '#1e3a8a',
    bgBottom: '#0f172a',
    accentColor: '#60a5fa',
    hairStyle: 'tobirama',
    skinColor: '#f1d4c2',
    hairColor: '#e2e8f0',
    outfitColor: '#1d4ed8',
    collarColor: '#f8fafc',
    x: 9.4,
    z: -472,
    rotationY: -0.28,
  },
  {
    id: 'anime_sign_hashirama',
    name: 'HASHIRAMA SENJU',
    roleTitle: 'First Hokage · Founder of Hidden Leaf Village',
    quote: 'Like mighty trees from tiny seeds, friendship binds the whole land in harmony.',
    frameVariant: 'torii_arch',
    bgTop: '#14532d',
    bgBottom: '#0c1912',
    accentColor: '#fbbf24',
    hairStyle: 'hashirama',
    skinColor: '#edc4a0',
    hairColor: '#451a03',
    outfitColor: '#991b1b',
    collarColor: '#d97706',
    x: -9.4,
    z: -608,
    rotationY: 0.28,
  },
  {
    id: 'anime_sign_guy',
    name: 'MIGHT GUY',
    roleTitle: 'Noble Jonin · Champion of Youthful Effort',
    quote: 'Every step walked with joyful passion brings your brightest self to life!',
    frameVariant: 'lantern_gallery',
    bgTop: '#166534',
    bgBottom: '#0f172a',
    accentColor: '#fb923c',
    hairStyle: 'guy',
    skinColor: '#efc09b',
    hairColor: '#090d16',
    outfitColor: '#15803d',
    collarColor: '#ea580c',
    x: -9.4,
    z: -722,
    rotationY: 0.28,
  },
];

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  startY: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);

  lines.forEach((line, idx) => {
    ctx.fillText(line, cx, startY + idx * lineHeight);
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawLeafSpiralMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 3.1; a += 0.2) {
    const r = 1.6 + a * 1.45;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (a === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(9, -10);
  ctx.lineTo(18, -1);
  ctx.lineTo(9, 8);
  ctx.stroke();
  ctx.restore();
}

export function createArchitecturalSignTexture(opts: ArchitecturalSignOptions): THREE.CanvasTexture {
  const isWideMonument = opts.style === 'naruto_bridge_monument' || opts.style === 'banana_island_welcome';
  const cw = isWideMonument ? 1024 : 640;
  const ch = isWideMonument ? 384 : 256;

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  if (opts.style === 'vision_futuristic') {
    const accent = opts.accentHex || '#22d3ee';
    const grad = ctx.createLinearGradient(0, 0, cw, ch);
    grad.addColorStop(0, '#091124');
    grad.addColorStop(0.5, '#0f172a');
    grad.addColorStop(1, '#111c36');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle cyber grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1.5;
    for (let x = 32; x < cw; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ch);
      ctx.stroke();
    }

    // Glowing double neon frame
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    drawRoundedRectPath(ctx, 10, 10, cw - 20, ch - 20, 18);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, 22, 22, cw - 44, ch - 44, 12);
    ctx.stroke();

    // Corner LED brackets
    ctx.fillStyle = accent;
    ctx.fillRect(26, 26, 34, 5);
    ctx.fillRect(cw - 60, 26, 34, 5);
    ctx.fillRect(26, ch - 31, 34, 5);
    ctx.fillRect(cw - 60, ch - 31, 34, 5);

    if (opts.badge) {
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.fillStyle = accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.badge.toUpperCase(), cw / 2, 54);
    }

    ctx.font = 'bold 42px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.title, cw / 2, opts.badge ? 124 : 108, cw - 76);

    if (opts.subtitle) {
      ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#bae6fd';
      ctx.fillText(opts.subtitle, cw / 2, 192, cw - 80);
    }
  } else if (opts.style === 'hidden_leaf_timber') {
    const accent = opts.accentHex || '#fbbf24';
    const woodGrad = ctx.createLinearGradient(0, 0, 0, ch);
    woodGrad.addColorStop(0, '#3e2313');
    woodGrad.addColorStop(0.5, '#54301a');
    woodGrad.addColorStop(1, '#2c170b');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle wood grain horizontal streaks
    ctx.fillStyle = 'rgba(255, 224, 178, 0.05)';
    for (let y = 12; y < ch; y += 16) {
      ctx.fillRect(0, y, cw, 3);
    }

    // Outer bronze-gold border + inner cream calligraphy trim
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, cw - 20, ch - 20);
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(22, 22, cw - 44, ch - 44);

    // Subtle Leaf Spiral Crest corner stamp
    drawLeafSpiralMotif(ctx, 64, 62, 0.9, 'rgba(251, 191, 36, 0.45)');
    drawLeafSpiralMotif(ctx, cw - 64, 62, 0.9, 'rgba(251, 191, 36, 0.45)');

    if (opts.badge) {
      ctx.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.badge.toUpperCase(), cw / 2, 54);
    }

    ctx.font = 'bold 42px "Fraunces", Georgia, serif';
    ctx.fillStyle = '#fffbeb';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.title, cw / 2, opts.badge ? 124 : 106, cw - 110);

    if (opts.subtitle) {
      ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#fcd34d';
      ctx.fillText(opts.subtitle, cw / 2, 192, cw - 84);
    }
  } else if (opts.style === 'naruto_bridge_monument') {
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, '#0b172a');
    grad.addColorStop(0.55, '#13263f');
    grad.addColorStop(1, '#0c1b2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle wave motif along bottom
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 4;
    for (let x = 40; x < cw - 40; x += 64) {
      ctx.beginPath();
      ctx.arc(x, ch - 34, 24, Math.PI, 0);
      ctx.stroke();
    }

    // Gold outer border + Crimson lacquer inner trim
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 12;
    drawRoundedRectPath(ctx, 12, 12, cw - 24, ch - 24, 16);
    ctx.stroke();

    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5;
    drawRoundedRectPath(ctx, 26, 26, cw - 52, ch - 52, 10);
    ctx.stroke();

    drawLeafSpiralMotif(ctx, 88, 92, 1.35, '#fbbf24');
    drawLeafSpiralMotif(ctx, cw - 88, 92, 1.35, '#fbbf24');

    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LANDMARK EXPRESS CROSSING', cw / 2, 74);

    ctx.font = 'bold 64px "Fraunces", Georgia, serif';
    ctx.fillStyle = '#fffbeb';
    ctx.fillText(opts.title, cw / 2, 174, cw - 110);

    // Decorative divider bar
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cw / 2 - 220, 232, 440, 4);

    ctx.font = 'bold 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(opts.subtitle || 'VISION CITY ↔ HIDDEN LEAF VILLAGE', cw / 2, 294, cw - 90);
  } else if (opts.style === 'banana_island_welcome') {
    const grad = ctx.createLinearGradient(0, 0, cw, ch);
    grad.addColorStop(0, '#0f2933');
    grad.addColorStop(0.5, '#11424c');
    grad.addColorStop(1, '#0d313d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 12;
    drawRoundedRectPath(ctx, 12, 12, cw - 24, ch - 24, 22);
    ctx.stroke();

    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 4;
    drawRoundedRectPath(ctx, 26, 26, cw - 52, ch - 52, 14);
    ctx.stroke();

    ctx.font = 'bold 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#5eead4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.badge || 'SCENIC COASTAL DESTINATION', cw / 2, 78);

    ctx.font = 'bold 68px "Fraunces", Georgia, serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(opts.title, cw / 2, 178, cw - 100);

    ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(opts.subtitle || 'Coastal Bus Terminal · Open Nature Reserve', cw / 2, 286, cw - 90);
  } else {
    // fonima_civic
    const accent = opts.accentHex || '#b45309';
    const creamGrad = ctx.createLinearGradient(0, 0, 0, ch);
    creamGrad.addColorStop(0, '#fffaf0');
    creamGrad.addColorStop(1, '#f3e7d3');
    ctx.fillStyle = creamGrad;
    ctx.fillRect(0, 0, cw, ch);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    drawRoundedRectPath(ctx, 10, 10, cw - 20, ch - 20, 14);
    ctx.stroke();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    drawRoundedRectPath(ctx, 22, 22, cw - 44, ch - 44, 8);
    ctx.stroke();

    if (opts.badge) {
      ctx.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.badge.toUpperCase(), cw / 2, 56);
    }

    ctx.font = 'bold 40px "Fraunces", Georgia, serif';
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.title, cw / 2, opts.badge ? 124 : 106, cw - 76);

    if (opts.subtitle) {
      ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText(opts.subtitle, cw / 2, 190, cw - 80);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createAnimeSignboardTexture(spec: AnimePortraitSpec): THREE.CanvasTexture {
  const cw = 512;
  const ch = 640;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  // 1. Rich Atmospheric Background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
  bgGrad.addColorStop(0, spec.bgTop);
  bgGrad.addColorStop(0.65, spec.bgBottom);
  bgGrad.addColorStop(1, '#090d16');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, cw, ch);

  // Radial hero halo behind portrait
  const halo = ctx.createRadialGradient(256, 200, 28, 256, 200, 220);
  halo.addColorStop(0, `${spec.accentColor}55`);
  halo.addColorStop(0.6, `${spec.accentColor}1a`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, cw, 420);

  // Subtle decorative Konoha leaf watermark crest in top corners
  drawLeafSpiralMotif(ctx, 56, 56, 0.85, `${spec.accentColor}44`);
  drawLeafSpiralMotif(ctx, cw - 56, 56, 0.85, `${spec.accentColor}44`);

  // 2. Stylized Anime Vector Portrait (Centered x = 256, y = 215)
  ctx.save();
  ctx.beginPath();
  ctx.rect(24, 24, cw - 48, 376);
  ctx.clip();

  // Back hair layer (behind head & shoulders)
  ctx.fillStyle = spec.hairColor;
  if (spec.hairStyle === 'jiraiya') {
    // Broad sweeping spiky white mane
    ctx.beginPath();
    ctx.moveTo(118, 395);
    ctx.lineTo(132, 165);
    ctx.lineTo(175, 76);
    ctx.lineTo(256, 54);
    ctx.lineTo(338, 76);
    ctx.lineTo(380, 165);
    ctx.lineTo(394, 395);
    ctx.closePath();
    ctx.fill();
  } else if (spec.hairStyle === 'hashirama' || spec.hairStyle === 'tsunade') {
    ctx.beginPath();
    ctx.moveTo(154, 395);
    ctx.quadraticCurveTo(154, 150, 195, 108);
    ctx.lineTo(317, 108);
    ctx.quadraticCurveTo(358, 150, 358, 395);
    ctx.closePath();
    ctx.fill();
  }

  // Shoulders & Shinobi Outfit / Haori / Armor
  ctx.fillStyle = spec.outfitColor;
  ctx.beginPath();
  ctx.moveTo(86, 410);
  ctx.quadraticCurveTo(108, 312, 185, 294);
  ctx.lineTo(327, 294);
  ctx.quadraticCurveTo(404, 312, 426, 410);
  ctx.closePath();
  ctx.fill();

  // Armor / Jacket Collar Details
  ctx.fillStyle = spec.collarColor;
  ctx.beginPath();
  ctx.moveTo(166, 300);
  ctx.lineTo(205, 368);
  ctx.lineTo(256, 395);
  ctx.lineTo(307, 368);
  ctx.lineTo(346, 300);
  ctx.lineTo(325, 278);
  ctx.lineTo(187, 278);
  ctx.closePath();
  ctx.fill();

  if (spec.hairStyle === 'tobirama') {
    // Iconic fluffy white fur collar rim
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(256, 316, 86, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = spec.skinColor;
  ctx.fillRect(226, 250, 60, 58);
  ctx.fillStyle = 'rgba(120, 65, 35, 0.22)';
  ctx.beginPath();
  ctx.ellipse(256, 266, 32, 12, 0, 0, Math.PI);
  ctx.fill();

  // Head / Chin / Jawline
  ctx.fillStyle = spec.skinColor;
  ctx.beginPath();
  ctx.moveTo(184, 152);
  ctx.quadraticCurveTo(180, 224, 212, 260);
  ctx.quadraticCurveTo(256, 292, 300, 260);
  ctx.quadraticCurveTo(332, 224, 328, 152);
  ctx.quadraticCurveTo(324, 102, 256, 102);
  ctx.quadraticCurveTo(188, 102, 184, 152);
  ctx.closePath();
  ctx.fill();

  // Ears
  for (const side of [-1, 1]) {
    ctx.fillStyle = spec.skinColor;
    ctx.beginPath();
    ctx.ellipse(256 + side * 74, 198, 11, 22, side * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Signature Face Markings & Eyes
  const eyeY = 192;
  if (spec.hairStyle === 'kakashi') {
    // Dark Ninja Face Mask over nose & mouth
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(185, 204);
    ctx.quadraticCurveTo(256, 194, 327, 204);
    ctx.lineTo(314, 266);
    ctx.quadraticCurveTo(256, 295, 198, 266);
    ctx.closePath();
    ctx.fill();
  } else {
    // Nose bridge shadow
    ctx.strokeStyle = 'rgba(120, 65, 35, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(256, 196);
    ctx.lineTo(252, 224);
    ctx.lineTo(260, 226);
    ctx.stroke();

    // Smile / Determined mouth
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (spec.hairStyle === 'naruto' || spec.hairStyle === 'guy') {
      ctx.arc(256, 240, 18, 0.15 * Math.PI, 0.85 * Math.PI);
    } else {
      ctx.moveTo(240, 246);
      ctx.quadraticCurveTo(256, 250, 272, 246);
    }
    ctx.stroke();
  }

  // Naruto Cheek Whiskers
  if (spec.hairStyle === 'naruto') {
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2.6;
    for (const side of [-1, 1]) {
      for (let w = -1; w <= 1; w++) {
        const y = 216 + w * 9;
        ctx.beginPath();
        ctx.moveTo(256 + side * 34, y);
        ctx.lineTo(256 + side * 62, y + w * 2.5);
        ctx.stroke();
      }
    }
  }

  // Jiraiya Crimson Tear Stripes
  if (spec.hairStyle === 'jiraiya') {
    ctx.fillStyle = '#dc2626';
    for (const side of [-1, 1]) {
      ctx.fillRect(256 + side * 30 - 4, 205, 8, 46);
    }
  }

  // Tobirama Three Crimson Markings
  if (spec.hairStyle === 'tobirama') {
    ctx.fillStyle = '#dc2626';
    for (const side of [-1, 1]) {
      ctx.fillRect(256 + side * 38 - 3, 214, 6, 28);
    }
    ctx.fillRect(253, 254, 6, 16);
  }

  // Anime Eyes & Brows
  const drawEye = (ex: number, irisHex: string, extraThickBrow = false) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = irisHex;
    ctx.beginPath();
    ctx.arc(ex, eyeY, 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ex, eyeY, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 2.8, eyeY - 2.8, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(ex - 16, eyeY - 6);
    ctx.quadraticCurveTo(ex, eyeY - 12, ex + 16, eyeY - 5);
    ctx.stroke();

    // Eyebrow
    ctx.strokeStyle = spec.hairStyle === 'guy' ? '#090d16' : '#334155';
    ctx.lineWidth = extraThickBrow ? 7.5 : 3.4;
    ctx.beginPath();
    ctx.moveTo(ex - 17, eyeY - 16);
    ctx.quadraticCurveTo(ex, eyeY - 22, ex + 17, eyeY - 16);
    ctx.stroke();
  };

  if (spec.hairStyle === 'kakashi') {
    // Right eye visible (calm obsidian/slate), left covered by tilted headband
    drawEye(226, '#1e293b');
    // Subtle vertical scar across masked eye side
    ctx.strokeStyle = '#9f1239';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(286, 180);
    ctx.lineTo(286, 224);
    ctx.stroke();
  } else {
    const irisColor =
      spec.hairStyle === 'naruto' || spec.hairStyle === 'minato'
        ? '#0284c7'
        : spec.hairStyle === 'tobirama'
        ? '#dc2626'
        : spec.hairStyle === 'tsunade'
        ? '#b45309'
        : '#334155';
    drawEye(224, irisColor, spec.hairStyle === 'guy');
    drawEye(288, irisColor, spec.hairStyle === 'guy');
  }

  // Headband / Forehead Protector
  if (spec.hairStyle === 'tobirama') {
    // Silver Happuri face-framing guard
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(176, 134);
    ctx.lineTo(336, 134);
    ctx.lineTo(336, 212);
    ctx.lineTo(320, 212);
    ctx.lineTo(318, 166);
    ctx.lineTo(194, 166);
    ctx.lineTo(192, 212);
    ctx.lineTo(176, 212);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.strokeRect(224, 138, 64, 24);
    drawLeafSpiralMotif(ctx, 256, 150, 0.45, '#1e293b');
  } else if (spec.hairStyle === 'tsunade') {
    // Forehead Strength of a Hundred Diamond Seal
    ctx.fillStyle = '#6d28d9';
    ctx.beginPath();
    ctx.moveTo(256, 146);
    ctx.lineTo(265, 160);
    ctx.lineTo(256, 174);
    ctx.lineTo(247, 160);
    ctx.closePath();
    ctx.fill();
  } else if (spec.hairStyle === 'guy') {
    // Guy wears headband as waist belt/collar accent; clean bowl-cut forehead!
    ctx.fillStyle = spec.hairColor;
    ctx.beginPath();
    ctx.moveTo(174, 168);
    ctx.quadraticCurveTo(256, 140, 338, 168);
    ctx.quadraticCurveTo(334, 92, 256, 86);
    ctx.quadraticCurveTo(178, 92, 174, 168);
    ctx.closePath();
    ctx.fill();
    // Hair shine arc
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 138, 52, Math.PI * 1.15, Math.PI * 1.65);
    ctx.stroke();
  } else {
    // Fabric headband + Metal forehead plate
    ctx.save();
    if (spec.hairStyle === 'kakashi') {
      ctx.translate(256, 168);
      ctx.rotate(-0.24);
      ctx.translate(-256, -168);
    }
    const bandColor = spec.hairStyle === 'hashirama' || spec.hairStyle === 'jiraiya' ? '#7f1d1d' : '#1e3a8a';
    ctx.fillStyle = bandColor;
    ctx.fillRect(178, 142, 156, 28);

    // Metal plate
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    drawRoundedRectPath(ctx, 218, 141, 76, 30, 5);
    ctx.fill();
    ctx.stroke();

    if (spec.hairStyle === 'jiraiya') {
      // Horned Oil ("油") Sage Plate
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('油', 256, 157);
    } else {
      drawLeafSpiralMotif(ctx, 256, 156, 0.45, '#1e293b');
    }
    ctx.restore();
  }

  // Front Hair Spikes / Bangs
  ctx.fillStyle = spec.hairColor;
  if (
    spec.hairStyle === 'naruto' ||
    spec.hairStyle === 'minato' ||
    spec.hairStyle === 'tobirama' ||
    spec.hairStyle === 'kakashi'
  ) {
    const tilt = spec.hairStyle === 'kakashi' ? 24 : 0;
    ctx.beginPath();
    ctx.moveTo(176, 146);
    ctx.lineTo(156, 112);
    ctx.lineTo(196, 116);
    ctx.lineTo(194, 76);
    ctx.lineTo(232, 98);
    ctx.lineTo(258 + tilt * 0.4, 60);
    ctx.lineTo(282, 98);
    ctx.lineTo(320 + tilt * 0.4, 76);
    ctx.lineTo(318, 118);
    ctx.lineTo(356 + tilt * 0.5, 110);
    ctx.lineTo(334, 148);
    ctx.quadraticCurveTo(256, 134, 176, 146);
    ctx.closePath();
    ctx.fill();

    // Side locks for Minato & Naruto
    if (spec.hairStyle === 'minato') {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(256 + side * 72, 144);
        ctx.lineTo(256 + side * 86, 245);
        ctx.lineTo(256 + side * 66, 224);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (spec.hairStyle === 'hashirama' || spec.hairStyle === 'tsunade') {
    // Center-parted bangs framing face
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(256, 102);
      ctx.quadraticCurveTo(256 + side * 78, 104, 256 + side * 84, 175);
      ctx.lineTo(256 + side * 78, 286);
      ctx.lineTo(256 + side * 62, 260);
      ctx.lineTo(256 + side * 60, 152);
      ctx.quadraticCurveTo(256 + side * 32, 134, 256, 136);
      ctx.closePath();
      ctx.fill();
    }
  } else if (spec.hairStyle === 'jiraiya') {
    // Framing white side locks + forehead bangs
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(256 + side * 68, 138);
      ctx.lineTo(256 + side * 90, 290);
      ctx.lineTo(256 + side * 66, 262);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 3. Gold / Accent Inner Portrait Border
  ctx.strokeStyle = spec.accentColor;
  ctx.lineWidth = 6;
  drawRoundedRectPath(ctx, 20, 20, cw - 40, 384, 14);
  ctx.stroke();

  // 4. Lower Title & Motivational Quote Plaque
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  drawRoundedRectPath(ctx, 20, 418, cw - 40, 200, 14);
  ctx.fill();
  ctx.strokeStyle = spec.accentColor;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 34px "Fraunces", Georgia, serif';
  ctx.fillStyle = '#fffbeb';
  ctx.fillText(spec.name, cw / 2, 456, cw - 68);

  ctx.font = 'bold 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = spec.accentColor;
  ctx.fillText(spec.roleTitle.toUpperCase(), cw / 2, 490, cw - 68);

  // Subtle divider line
  ctx.fillStyle = `${spec.accentColor}66`;
  ctx.fillRect(68, 512, cw - 136, 2);

  ctx.font = 'italic 600 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  drawWrappedText(ctx, `“${spec.quote}”`, cw / 2, 542, cw - 82, 26);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBeachAdTexture(spec: BeachAdBoardSpec): THREE.CanvasTexture {
  const isPortrait = spec.format === 'vertical_totem';
  const cw = isPortrait ? 640 : 1024;
  const ch = isPortrait ? 840 : 576;

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  // Variant color palettes inspired by sunlit tropical coasts
  const palettes: Record<
    BeachAdArtworkVariant,
    {
      skyTop: string;
      skyMid: string;
      skyHoriz: string;
      sunColor: string;
      seaDeep: string;
      seaShallow: string;
      sandTop: string;
      sandDeep: string;
      accent: string;
      badgeBg: string;
    }
  > = {
    pier_sunrise: {
      skyTop: '#0284c7',
      skyMid: '#38bdf8',
      skyHoriz: '#fde68a',
      sunColor: '#fffbeb',
      seaDeep: '#0369a1',
      seaShallow: '#2dd4bf',
      sandTop: '#fef3c7',
      sandDeep: '#e6c280',
      accent: '#f59e0b',
      badgeBg: '#0c4a6e',
    },
    palm_sunset: {
      skyTop: '#0f766e',
      skyMid: '#fb7185',
      skyHoriz: '#fdba74',
      sunColor: '#fef08a',
      seaDeep: '#1d4ed8',
      seaShallow: '#06b6d4',
      sandTop: '#fde68a',
      sandDeep: '#d97706',
      accent: '#fb7185',
      badgeBg: '#134e4a',
    },
    lighthouse_vista: {
      skyTop: '#0369a1',
      skyMid: '#7dd3fc',
      skyHoriz: '#e0f2fe',
      sunColor: '#ffffff',
      seaDeep: '#1e40af',
      seaShallow: '#14b8a6',
      sandTop: '#fef3c7',
      sandDeep: '#d4a359',
      accent: '#ef4444',
      badgeBg: '#0f172a',
    },
    boardwalk_breeze: {
      skyTop: '#0891b2',
      skyMid: '#67e8f9',
      skyHoriz: '#fef9c3',
      sunColor: '#fffbeb',
      seaDeep: '#0284c7',
      seaShallow: '#5eead4',
      sandTop: '#fefce8',
      sandDeep: '#eab308',
      accent: '#14b8a6',
      badgeBg: '#083344',
    },
    coastal_roadside: {
      skyTop: '#0ea5e9',
      skyMid: '#38bdf8',
      skyHoriz: '#fed7aa',
      sunColor: '#fef08a',
      seaDeep: '#0369a1',
      seaShallow: '#22d3ee',
      sandTop: '#fef3c7',
      sandDeep: '#ca8a04',
      accent: '#f97316',
      badgeBg: '#0c4a6e',
    },
    lagoon_shells: {
      skyTop: '#06b6d4',
      skyMid: '#a5f3fc',
      skyHoriz: '#fef08a',
      sunColor: '#ffffff',
      seaDeep: '#0284c7',
      seaShallow: '#2dd4bf',
      sandTop: '#fffbeb',
      sandDeep: '#e5ba73',
      accent: '#f43f5e',
      badgeBg: '#164e63',
    },
  };

  const p = palettes[spec.variant];
  const horizonY = Math.round(ch * (isPortrait ? 0.50 : 0.54));
  const shoreY = Math.round(ch * (isPortrait ? 0.68 : 0.73));

  // 1. Tropical Sky Backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, p.skyTop);
  skyGrad.addColorStop(0.58, p.skyMid);
  skyGrad.addColorStop(1, p.skyHoriz);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, cw, horizonY + 4);

  // Sun Disc + Radiant Corona
  const sunX = spec.variant === 'lighthouse_vista' ? cw * 0.24 : cw * 0.72;
  const sunY = horizonY - ch * 0.16;
  const sunR = cw * 0.075;
  const corona = ctx.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 3.2);
  corona.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
  corona.addColorStop(0.35, 'rgba(253, 230, 138, 0.42)');
  corona.addColorStop(1, 'rgba(253, 230, 138, 0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = p.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Soft Trade-Wind Clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (const [cx, cy, rx, ry] of [
    [cw * 0.2, ch * 0.17, cw * 0.12, ch * 0.032],
    [cw * 0.31, ch * 0.16, cw * 0.08, ch * 0.025],
    [cw * 0.82, ch * 0.21, cw * 0.11, ch * 0.028],
  ]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Deep Ocean -> Shallow Turquoise Lagoon
  const seaGrad = ctx.createLinearGradient(0, horizonY, 0, shoreY + 26);
  seaGrad.addColorStop(0, p.seaDeep);
  seaGrad.addColorStop(0.52, '#0ea5e9');
  seaGrad.addColorStop(1, p.seaShallow);
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, horizonY, cw, shoreY - horizonY + 30);

  // Sparkling sun reflection path on water
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const y = horizonY + 8 + t * (shoreY - horizonY - 12);
    const w = 18 + t * 88;
    ctx.fillStyle = `rgba(255, 251, 235, ${0.52 - t * 0.24})`;
    ctx.fillRect(sunX - w * 0.5 + Math.sin(i * 1.9) * 14, y, w, 3.2);
  }

  // Whitecap & Shallow Foam Surf Swells
  ctx.strokeStyle = 'rgba(240, 249, 255, 0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, shoreY - 16);
  ctx.bezierCurveTo(cw * 0.3, shoreY - 30, cw * 0.7, shoreY - 2, cw, shoreY - 14);
  ctx.stroke();

  // 3. Curved Golden-Cream Sandy Beach Cove
  const sandGrad = ctx.createLinearGradient(0, shoreY - 12, 0, ch);
  sandGrad.addColorStop(0, p.sandTop);
  sandGrad.addColorStop(1, p.sandDeep);
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(0, shoreY + 14);
  ctx.bezierCurveTo(cw * 0.32, shoreY - 14, cw * 0.68, shoreY + 26, cw, shoreY - 4);
  ctx.lineTo(cw, ch);
  ctx.lineTo(0, ch);
  ctx.closePath();
  ctx.fill();

  // Creamy surf foam ribbon hugging the wet sand edge
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, shoreY + 14);
  ctx.bezierCurveTo(cw * 0.32, shoreY - 14, cw * 0.68, shoreY + 26, cw, shoreY - 4);
  ctx.stroke();

  // 4. Variant-Specific Coastal Hero Illustration
  const drawSailboat = (bx: number, by: number, scale: number, sailHex: string) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(28, 0);
    ctx.lineTo(18, 12);
    ctx.lineTo(-18, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = sailHex;
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.lineTo(-2, -52);
    ctx.lineTo(24, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(-5, -6);
    ctx.lineTo(-5, -42);
    ctx.lineTo(-22, -10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const drawPalmCluster = (px: number, py: number, s: number, lean: number) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(s, s);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lean * 0.5, -90, lean, -180);
    ctx.stroke();

    const tipX = lean;
    const tipY = -180;
    ctx.fillStyle = '#15803d';
    for (const ang of [-2.4, -1.8, -1.1, -0.4, 0.25, 0.85]) {
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(42, -18, 86, 12);
      ctx.quadraticCurveTo(40, 8, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  if (spec.variant === 'pier_sunrise' || spec.variant === 'boardwalk_breeze') {
    // Perspective Wooden Pier leading toward the sparkling horizon
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(cw * 0.42, ch);
    ctx.lineTo(cw * 0.58, ch);
    ctx.lineTo(cw * 0.525, horizonY + 18);
    ctx.lineTo(cw * 0.475, horizonY + 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    for (let r = 0; r < 9; r++) {
      const t = r / 9;
      const py = horizonY + 26 + t * (ch - horizonY - 34);
      const hw = cw * (0.025 + t * 0.052);
      ctx.beginPath();
      ctx.moveTo(cw * 0.5 - hw, py);
      ctx.lineTo(cw * 0.5 + hw, py);
      ctx.stroke();
    }
    drawSailboat(cw * 0.22, horizonY + 24, 1.0, '#f97316');
    drawSailboat(cw * 0.80, horizonY + 34, 0.85, '#10b981');
  } else if (spec.variant === 'lighthouse_vista') {
    // Coastal Rocky Headland + Iconic Red-and-White Lighthouse
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(cw * 0.66, shoreY + 16);
    ctx.quadraticCurveTo(cw * 0.78, shoreY - 46, cw * 0.96, shoreY + 18);
    ctx.lineTo(cw, ch);
    ctx.lineTo(cw * 0.64, ch);
    ctx.closePath();
    ctx.fill();

    const lhx = cw * 0.82;
    const lhy = shoreY - 12;
    // Lighthouse glow beam
    const beamGrad = ctx.createLinearGradient(lhx, lhy - 135, lhx - 240, lhy - 165);
    beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(lhx, lhy - 132);
    ctx.lineTo(lhx - 240, lhy - 190);
    ctx.lineTo(lhx - 240, lhy - 95);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(lhx - 22, lhy);
    ctx.lineTo(lhx + 22, lhy);
    ctx.lineTo(lhx + 13, lhy - 125);
    ctx.lineTo(lhx - 13, lhy - 125);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(lhx - 18, lhy - 78, 36, 30);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(lhx - 13, lhy - 144, 26, 19);
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(lhx - 18, lhy - 144);
    ctx.lineTo(lhx + 18, lhy - 144);
    ctx.lineTo(lhx, lhy - 166);
    ctx.closePath();
    ctx.fill();
    drawSailboat(cw * 0.24, horizonY + 34, 0.95, '#38bdf8');
  } else {
    drawPalmCluster(cw * 0.11, ch - 18, isPortrait ? 0.85 : 1.0, 26);
    drawPalmCluster(cw * 0.90, ch - 22, isPortrait ? 0.75 : 0.92, -32);
    drawSailboat(cw * 0.34, horizonY + 26, 0.9, '#fb7185');
    drawSailboat(cw * 0.78, horizonY + 36, 0.75, '#f59e0b');
  }

  // 5. Tourism Advertising Header & Frosted Coastal Typography Card
  // Subtle coastal frame border inside poster
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 6;
  drawRoundedRectPath(ctx, 14, 14, cw - 28, ch - 28, 16);
  ctx.stroke();

  // Top Tourism Ribbon Badge
  const eyebrowText = (spec.eyebrow || 'FONIMA COASTAL DESTINATION · OPEN ALL YEAR').toUpperCase();
  const ribbonW = Math.min(cw - 84, 610);
  const ribbonH = 38;
  const ribbonX = (cw - ribbonW) * 0.5;
  const ribbonY = isPortrait ? 44 : 36;
  ctx.fillStyle = p.badgeBg;
  drawRoundedRectPath(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 19);
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(eyebrowText, cw / 2, ribbonY + ribbonH * 0.5, ribbonW - 36);

  // Main Headline: SOUTH HARBOR BEACH (high-readability travel poster banner)
  const titleY = isPortrait ? 136 : 126;
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.58)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#ffffff';
  ctx.font = isPortrait
    ? 'bold 54px "Fraunces", Georgia, serif'
    : 'bold 72px "Fraunces", Georgia, serif';
  if (isPortrait) {
    ctx.fillText('SOUTH HARBOR', cw / 2, titleY, cw - 68);
    ctx.fillText('BEACH', cw / 2, titleY + 62, cw - 68);
  } else {
    ctx.fillText('SOUTH HARBOR BEACH', cw / 2, titleY, cw - 88);
  }
  ctx.restore();

  // Warm gold accent underline under main title
  const underY = isPortrait ? titleY + 104 : titleY + 48;
  ctx.fillStyle = p.accent;
  drawRoundedRectPath(ctx, cw * 0.5 - 120, underY, 240, 5, 3);
  ctx.fill();

  // Bottom Slogan Banner Card
  const cardW = cw - (isPortrait ? 72 : 140);
  const cardH = isPortrait ? 104 : 84;
  const cardX = (cw - cardW) * 0.5;
  const cardY = ch - cardH - (isPortrait ? 38 : 30);

  ctx.fillStyle = 'rgba(12, 74, 110, 0.84)';
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = isPortrait
    ? 'italic bold 25px "Fraunces", Georgia, serif'
    : 'italic bold 29px "Fraunces", Georgia, serif';
  ctx.fillStyle = '#fffbeb';
  ctx.fillText(
    `“${spec.slogan}”`,
    cw / 2,
    cardY + (isPortrait ? 38 : 32),
    cardW - 44
  );

  ctx.font = 'bold 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#5eead4';
  ctx.fillText(
    'SANDY SHORELINE  ·  BOARDWALK PIER  ·  LIGHTHOUSE POINT',
    cw / 2,
    cardY + (isPortrait ? 76 : 62),
    cardW - 44
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export interface SignboardToolkit {
  createBuildingSign: (opts: ArchitecturalSignOptions) => THREE.Group;
  createAnimeRoadsideSign: (spec: AnimePortraitSpec) => THREE.Group;
  createGreatNarutoBridgeMonument: () => THREE.Group;
  createBananaIslandWelcomeSign: () => THREE.Group;
  createBeachAdvertisementSign: (spec: BeachAdBoardSpec) => THREE.Group;
}

export function createSignboardToolkit(): SignboardToolkit {
  // Shared reusable PBR materials (low draw-state overhead for mobile GPUs)
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: '#452311', roughness: 0.78 });
  const warmCedarMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.72 });
  const crimsonLacquerMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.42 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.82 });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    metalness: 0.65,
    roughness: 0.28,
  });
  const bronzeGoldMat = new THREE.MeshStandardMaterial({
    color: '#d97706',
    metalness: 0.6,
    roughness: 0.3,
  });
  const roofSlateMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.62 });
  const warmLanternMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  const cyanLedMat = new THREE.MeshStandardMaterial({
    color: '#67e8f9',
    emissive: '#06b6d4',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Shared unit geometries scaled/positioned cleanly per sign
  const unitPostCyl = new THREE.CylinderGeometry(0.08, 0.1, 1, 10);
  const unitPostSq = new THREE.BoxGeometry(0.18, 1, 0.18);
  const unitPlinth = new THREE.BoxGeometry(0.38, 0.34, 0.38);

  const createBuildingSign = (opts: ArchitecturalSignOptions): THREE.Group => {
    const group = new THREE.Group();
    const w = opts.width ?? 2.85;
    const h = opts.height ?? 1.14;
    const postH = opts.postHeight ?? 2.35;
    const tex = createArchitecturalSignTexture(opts);

    const isFuturistic = opts.style === 'vision_futuristic';
    const isTimber = opts.style === 'hidden_leaf_timber';
    const postMat = isFuturistic ? titaniumMat : isTimber ? darkTimberMat : graniteMat;
    const frameMat = isFuturistic ? titaniumMat : isTimber ? darkTimberMat : bronzeGoldMat;

    const spanX = w * 0.42;
    const panelCenterY = postH - h * 0.5 - 0.12;

    for (const sx of [-spanX, spanX]) {
      const plinth = new THREE.Mesh(unitPlinth, graniteMat);
      plinth.position.set(sx, 0.17, 0);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      group.add(plinth);

      const post = new THREE.Mesh(isFuturistic ? unitPostCyl : unitPostSq, postMat);
      post.scale.y = postH;
      post.position.set(sx, postH * 0.5, 0);
      post.castShadow = true;
      group.add(post);

      if (isFuturistic) {
        const ledCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 10), cyanLedMat);
        ledCap.position.set(sx, postH + 0.06, 0);
        group.add(ledCap);
      } else {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.24), bronzeGoldMat);
        cap.position.set(sx, postH + 0.05, 0);
        group.add(cap);
      }
    }

    // Main backing frame
    const backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.12), frameMat);
    backing.position.set(0, panelCenterY, 0);
    backing.castShadow = true;
    group.add(backing);

    // Traditional gable cap for Hidden Leaf timber signs
    if (isTimber) {
      const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 0.52, 0.14, 0.46), roofSlateMat);
      eave.position.set(0, panelCenterY + h * 0.5 + 0.16, 0);
      eave.castShadow = true;
      group.add(eave);
    } else if (isFuturistic) {
      const neonBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.07, 0.16), cyanLedMat);
      neonBar.position.set(0, panelCenterY + h * 0.5 + 0.11, 0);
      group.add(neonBar);
    }

    // Crisp face material (gentle emissive boost so legible at night)
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: '#ffffff',
      emissiveMap: tex,
      emissiveIntensity: isFuturistic ? 0.55 : 0.22,
      roughness: 0.42,
    });

    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
    frontFace.position.set(0, panelCenterY, 0.068);
    group.add(frontFace);

    if (opts.doubleSided !== false) {
      const backFace = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
      backFace.position.set(0, panelCenterY, -0.068);
      backFace.rotation.y = Math.PI;
      group.add(backFace);
    }

    group.traverse((obj) => {
      obj.userData = { type: 'decor' };
    });
    return group;
  };

  const createAnimeRoadsideSign = (spec: AnimePortraitSpec): THREE.Group => {
    const group = new THREE.Group();
    const tex = createAnimeSignboardTexture(spec);

    const panelW = 2.48;
    const panelH = 3.1;
    const panelY = 2.25;
    const postHalfSpan = 1.44;
    const postTopY = 4.05;

    const postMat =
      spec.frameVariant === 'torii_arch'
        ? crimsonLacquerMat
        : spec.frameVariant === 'cedar_stele'
        ? warmCedarMat
        : darkTimberMat;

    for (const sx of [-postHalfSpan, postHalfSpan]) {
      const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.46), graniteMat);
      stoneBase.position.set(sx, 0.21, 0);
      stoneBase.castShadow = true;
      stoneBase.receiveShadow = true;
      group.add(stoneBase);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, postTopY, 10), postMat);
      post.position.set(sx, postTopY * 0.5, 0);
      post.castShadow = true;
      group.add(post);
    }

    // Varied frame silhouette crowns
    if (spec.frameVariant === 'torii_arch') {
      const kasagi = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.24, 0.44), crimsonLacquerMat);
      kasagi.position.set(0, postTopY + 0.12, 0);
      kasagi.castShadow = true;
      group.add(kasagi);

      const nuki = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.16, 0.26), darkTimberMat);
      nuki.position.set(0, postTopY - 0.22, 0);
      group.add(nuki);
    } else if (spec.frameVariant === 'scroll_pavilion') {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 0.72, 4), roofSlateMat);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.12, 1, 0.42);
      roof.position.set(0, postTopY + 0.34, 0);
      roof.castShadow = true;
      group.add(roof);
    } else if (spec.frameVariant === 'cedar_stele') {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 0.54), roofSlateMat);
      beam.position.set(0, postTopY + 0.1, 0);
      beam.castShadow = true;
      group.add(beam);
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 0.32), bronzeGoldMat);
      goldTrim.position.set(0, panelY - panelH * 0.5 - 0.12, 0);
      group.add(goldTrim);
    } else {
      // lantern_gallery
      const eave = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.2, 0.48), warmCedarMat);
      eave.position.set(0, postTopY + 0.08, 0);
      eave.castShadow = true;
      group.add(eave);

      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.44, 12), warmLanternMat);
      lantern.position.set(postHalfSpan + 0.26, postTopY - 0.32, 0.18);
      group.add(lantern);
    }

    // Backing board
    const frameBoard = new THREE.Mesh(
      new THREE.BoxGeometry(panelW + 0.18, panelH + 0.18, 0.14),
      darkTimberMat
    );
    frameBoard.position.set(0, panelY, 0);
    frameBoard.castShadow = true;
    group.add(frameBoard);

    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: '#ffffff',
      emissiveMap: tex,
      emissiveIntensity: 0.28,
      roughness: 0.38,
    });

    // Double-sided so approaching traffic from both North & South sees the artwork clearly
    const front = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), faceMat);
    front.position.set(0, panelY, 0.075);
    group.add(front);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), faceMat);
    back.position.set(0, panelY, -0.075);
    back.rotation.y = Math.PI;
    group.add(back);

    group.traverse((obj) => {
      obj.userData = { type: 'decor' };
    });
    return group;
  };

  const createGreatNarutoBridgeMonument = (): THREE.Group => {
    const group = new THREE.Group();
    const tex = createArchitecturalSignTexture({
      title: 'GREAT NARUTO BRIDGE',
      subtitle: 'VISION CITY ↔ HIDDEN LEAF VILLAGE',
      style: 'naruto_bridge_monument',
    });

    // Stepped stone plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.48, 1.35), graniteMat);
    plinth.position.set(0, 0.24, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Twin crimson-lacquer Torii-inspired monument columns
    for (const sx of [-2.95, 2.95]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.35, 14), crimsonLacquerMat);
      col.position.set(sx, 2.4, 0);
      col.castShadow = true;
      group.add(col);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 14), bronzeGoldMat);
      collar.position.set(sx, 0.56, 0);
      group.add(collar);

      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.45, 12), warmLanternMat);
      lantern.position.set(sx, 4.72, 0);
      group.add(lantern);
    }

    // Sweeping dark slate kasagi bridge lintel roof
    const lintelTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 0.65), roofSlateMat);
    lintelTop.position.set(0, 4.42, 0);
    lintelTop.castShadow = true;
    group.add(lintelTop);

    const backing = new THREE.Mesh(new THREE.BoxGeometry(5.65, 2.18, 0.2), darkTimberMat);
    backing.position.set(0, 2.65, 0);
    backing.castShadow = true;
    group.add(backing);

    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: '#ffffff',
      emissiveMap: tex,
      emissiveIntensity: 0.42,
      roughness: 0.34,
    });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(5.45, 2.02), faceMat);
    front.position.set(0, 2.65, 0.11);
    group.add(front);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(5.45, 2.02), faceMat);
    back.position.set(0, 2.65, -0.11);
    back.rotation.y = Math.PI;
    group.add(back);

    group.traverse((obj) => {
      obj.userData = { type: 'decor' };
    });
    return group;
  };

  const createBananaIslandWelcomeSign = (): THREE.Group => {
    const group = new THREE.Group();
    const tex = createArchitecturalSignTexture({
      title: 'BANANA ISLAND',
      badge: 'SCENIC COASTAL DESTINATION',
      subtitle: 'Coastal Bus Terminal · Future Beach Reserve',
      style: 'banana_island_welcome',
    });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.4, 1.05), graniteMat);
    plinth.position.set(0, 0.2, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    for (const sx of [-2.35, 2.35]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 12), warmCedarMat);
      post.position.set(sx, 2.0, 0);
      post.castShadow = true;
      group.add(post);

      const light = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), warmLanternMat);
      light.position.set(sx, 3.92, 0);
      group.add(light);
    }

    const backing = new THREE.Mesh(new THREE.BoxGeometry(4.55, 1.76, 0.16), darkTimberMat);
    backing.position.set(0, 2.45, 0);
    backing.castShadow = true;
    group.add(backing);

    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: '#ffffff',
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.36,
    });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(4.38, 1.62), faceMat);
    front.position.set(0, 2.45, 0.09);
    group.add(front);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(4.38, 1.62), faceMat);
    back.position.set(0, 2.45, -0.09);
    back.rotation.y = Math.PI;
    group.add(back);

    group.traverse((obj) => {
      obj.userData = { type: 'decor' };
    });
    return group;
  };

  const whitewashedBeachWoodMat = new THREE.MeshStandardMaterial({
    color: '#f1f5f9',
    roughness: 0.65,
  });
  const coastalTealMat = new THREE.MeshStandardMaterial({
    color: '#0f766e',
    roughness: 0.42,
    metalness: 0.15,
  });

  const createBeachAdvertisementSign = (spec: BeachAdBoardSpec): THREE.Group => {
    const group = new THREE.Group();
    const tex = createBeachAdTexture(spec);

    const isPortrait = spec.format === 'vertical_totem';
    const isLarge =
      spec.format === 'large_pergola_billboard' || spec.format === 'large_modern_billboard';

    const panelW = isPortrait ? 1.85 : isLarge ? 4.15 : 2.95;
    const panelH = isPortrait ? 2.42 : isLarge ? 2.34 : 1.86;
    const postH = isPortrait ? 3.25 : isLarge ? 3.85 : 3.05;
    const panelCenterY = isPortrait ? 1.82 : isLarge ? 2.42 : 1.98;
    const spanX = panelW * 0.44;

    const postMat =
      spec.format === 'large_modern_billboard' ? titaniumMat : whitewashedBeachWoodMat;
    const trimMat =
      spec.format === 'arched_coastal_stand' ? bronzeGoldMat : coastalTealMat;

    // 1. Coastal Sandstone Plinth + Twin Posts
    const baseWidth = panelW + 0.72;
    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(baseWidth, 0.34, 0.76),
      graniteMat
    );
    basePlinth.position.set(0, 0.17, 0);
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    group.add(basePlinth);

    for (const sx of [-spanX, spanX]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.105, 0.13, postH, 12),
        postMat
      );
      post.position.set(sx, postH * 0.5 + 0.12, 0);
      post.castShadow = true;
      group.add(post);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.17, 0.16, 12),
        bronzeGoldMat
      );
      collar.position.set(sx, 0.42, 0);
      group.add(collar);
    }

    // 2. Coastal Frame Crown Silhouette (Pergola / Arched Wave Canopy / Modern Hood)
    if (spec.format === 'large_pergola_billboard') {
      const pergolaBeam = new THREE.Mesh(
        new THREE.BoxGeometry(panelW + 0.95, 0.2, 0.72),
        warmCedarMat
      );
      pergolaBeam.position.set(0, postH + 0.16, 0);
      pergolaBeam.castShadow = true;
      group.add(pergolaBeam);

      for (let rx = -panelW * 0.45; rx <= panelW * 0.45 + 0.01; rx += 0.55) {
        const rafter = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.14, 0.96),
          whitewashedBeachWoodMat
        );
        rafter.position.set(rx, postH + 0.32, 0);
        rafter.castShadow = true;
        group.add(rafter);
      }
    } else if (spec.format === 'arched_coastal_stand') {
      const archCap = new THREE.Mesh(
        new THREE.CylinderGeometry(panelW * 0.54, panelW * 0.54, 0.24, 24, 1, false, 0, Math.PI),
        trimMat
      );
      archCap.rotation.z = Math.PI / 2;
      archCap.rotation.y = Math.PI / 2;
      archCap.scale.set(0.32, 1, 1);
      archCap.position.set(0, panelCenterY + panelH * 0.5 + 0.1, 0);
      group.add(archCap);
    } else {
      const topHood = new THREE.Mesh(
        new THREE.BoxGeometry(panelW + 0.44, 0.16, 0.48),
        trimMat
      );
      topHood.position.set(0, panelCenterY + panelH * 0.5 + 0.14, 0);
      topHood.castShadow = true;
      group.add(topHood);
    }

    // Warm Solar Spotlight Fixtures Illuminating the Ad Artwork at Dusk/Night
    for (const lx of [-panelW * 0.26, panelW * 0.26]) {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        warmLanternMat
      );
      lamp.position.set(lx, panelCenterY + panelH * 0.5 + 0.04, 0.26);
      group.add(lamp);
    }

    // 3. Tourism Artwork Frame & Illuminated Print Panel
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(panelW + 0.18, panelH + 0.18, 0.16),
      trimMat
    );
    backing.position.set(0, panelCenterY, 0);
    backing.castShadow = true;
    group.add(backing);

    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: '#ffffff',
      emissiveMap: tex,
      emissiveIntensity: 0.34,
      roughness: 0.34,
    });

    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), faceMat);
    frontFace.position.set(0, panelCenterY, 0.088);
    group.add(frontFace);

    if (spec.doubleSided !== false) {
      const backFace = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), faceMat);
      backFace.position.set(0, panelCenterY, -0.088);
      backFace.rotation.y = Math.PI;
      group.add(backFace);
    }

    group.traverse((obj) => {
      obj.userData = { type: 'decor' };
    });
    return group;
  };

  return {
    createBuildingSign,
    createAnimeRoadsideSign,
    createGreatNarutoBridgeMonument,
    createBananaIslandWelcomeSign,
    createBeachAdvertisementSign,
  };
}
