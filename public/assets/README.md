# Germin City — 3D Asset Directory (`public/assets/`)

This directory holds downloadable 3D models (`.glb`, `.gltf` + `.bin` + textures), standalone animation files, shared materials, and optional preview thumbnails for Germin City.

---

## Folder Structure & Where to Place Files

| Folder | What Goes Here |
| --- | --- |
| `characters/player/` | Custom playable protagonist `.glb` / `.gltf` models |
| `characters/civilians/` | Future resident / pedestrian `.glb` / `.gltf` character models |
| `vehicles/cars/` | Sedan, coupe, and sports car `.glb` / `.gltf` models |
| `vehicles/buses/` | Transit bus and coach `.glb` / `.gltf` models |
| `vehicles/taxis/` | Taxi vehicle `.glb` / `.gltf` models |
| `vehicles/trucks/` | Delivery and utility truck `.glb` / `.gltf` models |
| `animations/idle/` | Standalone idle animation `.glb` / `.gltf` files |
| `animations/walking/` | Standalone walking cycle `.glb` / `.gltf` files |
| `animations/running/` | Standalone running cycle `.glb` / `.gltf` files |
| `animations/jumping/` | Standalone jump / landing animation `.glb` / `.gltf` files |
| `animations/sitting/` | Standalone sit-down / seated loop `.glb` / `.gltf` files |
| `animations/talking/` | Standalone conversation / gesture loop `.glb` / `.gltf` files |
| `animations/gestures/` | Waves, cheers, emotes, and reaction `.glb` / `.gltf` files |
| `materials/` | Shared PBR textures or material packs referenced by `.gltf` assets |
| `previews/` | Optional `.png` / `.jpg` / `.webp` thumbnails for the Asset Library UI |

---

## `.glb` vs `.gltf` Dependencies

- **`.glb` (Recommended for Web & Mobile)**: Self-contained binary file with geometry, materials, textures, and embedded animation clips bundled into one file. Drop it directly into the matching category folder (e.g. `characters/civilians/citizen_01.glb`).
- **`.gltf` (Multi-File JSON)**: References external `.bin` geometry buffers and external texture images (`textures/*.png`, etc.) using relative paths. Keep the `.gltf`, its `.bin` file, and its referenced texture subfolder together inside a clean subfolder, for example:

```text
public/assets/characters/civilians/citizen_01/
  citizen_01.gltf
  citizen_01.bin
  textures/
    diffuse.png
    normal.png
```

Never rename or separate `.bin` / texture files from the relative paths recorded inside the `.gltf` file.

---

## How to Register an Asset (`asset-manifest.json`)

Add an entry to `public/assets/asset-manifest.json` under `"assets"`:

```json
{
  "schemaVersion": 1,
  "assetRoot": "/assets",
  "assets": [
    {
      "id": "civilian_akira",
      "name": "Akira (Civilian)",
      "category": "character_civilian",
      "path": "/assets/characters/civilians/civilian_akira.glb",
      "format": "glb",
      "previewImage": "/assets/previews/civilian_akira.png",
      "targetHeightMeters": 1.75,
      "compatibleSkeleton": "Mixamo",
      "tags": ["civilian", "humanoid", "rigged"],
      "animations": [
        { "name": "Idle", "role": "idle", "description": "Standing idle loop", "loop": true },
        { "name": "Walk", "role": "walking", "description": "Casual city walk", "loop": true }
      ],
      "externalAnimations": [
        "/assets/animations/idle/humanoid_idle.glb",
        "/assets/animations/walking/humanoid_walk.glb"
      ]
    }
  ]
}
```

### Valid Categories
- Characters: `character_player`, `character_civilian`
- Vehicles: `vehicle_car`, `vehicle_bus`, `vehicle_taxi`, `vehicle_truck`
- Animations: `animation_idle`, `animation_walking`, `animation_running`, `animation_jumping`, `animation_sitting`, `animation_talking`, `animation_gesture`
- Materials: `material`

---

## Mobile Performance Guidelines (4 GB RAM Friendly)
- Prefer `.glb` files under **5–15 MB** with `1024×1024` (or `2048×2048` max) textures.
- Uncompressed Draco or KTX2-only assets require external decoders — export standard `.glb` (glTF 2.0 PBR) for zero-dependency offline compatibility.
- Assets in `asset-manifest.json` are **lazy-loaded on demand** only when requested by the Asset Library preview or an explicit loader call.
