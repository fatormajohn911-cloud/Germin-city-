# 🌆 Visions City, J-Tech City & Konoha — 3D Living World

A 3D living world built with **Three.js, React 19, TypeScript, Tailwind CSS, and Express**.

### ✨ Key Features Included
- **Three Connected 3D Cities:** **Visions City (City 1)**, **J-Tech City (City 2)**, and **Konoha (City 3)** connected by the Golden Horizon Suspension Bridge, northern highways, and the direct J-Tech City–Konoha Bridge.
- **Anonymous World NPCs:** 14 anonymous NPCs populating all three cities with autonomous walking, weather-adaptive wardrobes, sitting on 3D benches/chairs, emotes, and transit riding.
- **Rideable Cyberpunk Supercar (`Cyber-Valkyrie GT` 🏎️):** Click the supercar to open its gullwing doors, sit inside, and drive across all three cities.
- **5-Passenger Autonomous Luxury Bus (`Horizon Grand 5-Seater Coach` 🚌):** Features 5 plush interior seats, 6 rotating wheels with front steering, realistic air-suspension pitch & roll physics, sliding bi-fold glass doors, and bus stations where nearby NPCs automatically board and step outside.

---

## 🌐 Hosting Options

1. **Static Hosting (GitHub Pages / Vercel / Netlify):** Builds with `npm run build` (`base: './'`) and persists player profile, weather, and world state automatically in browser `localStorage`.
2. **Full-Stack Server (`server.ts`):** Runs Express + Vite on port 3000 (`npm run dev`) with automatic JSON persistence in `data/gemini_city_db.json` via `GET/POST /api/world-state`.
