import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Allow cross-origin requests and embedding in AI Studio / Google previews
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.removeHeader('X-Frame-Options');
  res.header('Content-Security-Policy', "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com *;");
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json({ limit: '4mb' }));

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'gemini_city_db.json');

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Ignore fs errors in read-only environments
  }
}

// Persistent World-State Endpoints (Saves Player Profile, World Weather, Day, Created Landmarks & Anonymous NPC Positions)
app.get('/api/world-state', (_req, res) => {
  try {
    ensureDataDir();
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return res.json({ found: true, data: parsed });
    }
  } catch {
    // Ignore read errors
  }
  return res.json({ found: false, data: null });
});

app.post('/api/world-state', (req, res) => {
  try {
    ensureDataDir();
    const { explorerProfile, characters, createdObjects, weather, weatherIntensity, dayNumber } = req.body || {};
    if (!Array.isArray(characters)) {
      return res.status(400).json({ error: 'Invalid characters array' });
    }

    const persistedCharacters = characters.map((c: Record<string, unknown>) => ({
      id: c.id,
      visualPreset: c.visualPreset,
      cityId: c.cityId,
      homeId: c.homeId,
      outfitColor: c.outfitColor,
      accentColor: c.accentColor,
      hairColor: c.hairColor,
      skinColor: c.skinColor,
      scale: c.scale,
      currentPosition: c.currentPosition,
      targetPosition: c.targetPosition,
      rotationY: c.rotationY,
      currentLocationId: c.currentLocationId,
      sittingSpotId: c.sittingSpotId ?? null,
      isMoving: false,
      isSitting: Boolean(c.isSitting),
      isInsideHouse: Boolean(c.isInsideHouse),
    }));

    const dbPayload = {
      updatedAt: new Date().toISOString(),
      explorerProfile,
      characters: persistedCharacters,
      createdObjects: Array.isArray(createdObjects) ? createdObjects : [],
      weather: weather || 'sunny',
      weatherIntensity: weatherIntensity || 'moderate',
      dayNumber: typeof dayNumber === 'number' && dayNumber >= 1 ? dayNumber : 1,
    };

    fs.writeFileSync(DB_FILE, JSON.stringify(dbPayload, null, 2), 'utf-8');
    return res.json({ ok: true });
  } catch {
    return res.json({ ok: false });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`World server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
