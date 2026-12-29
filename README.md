# Las Aventuras de Antuan (Android & Web)

[![Download Latest APK](https://img.shields.io/badge/Download%20Latest%20APK-Direct%20.APK%20File-3DDC84?style=for-the-badge&logo=android&logoColor=white)](../../releases/latest/download/las-aventuras-de-antuan-debug.apk)
[![View APK on GitHub Releases](https://img.shields.io/badge/GitHub%20Releases-Show%20APK%20Files-181717?style=for-the-badge&logo=github&logoColor=white)](../../releases/latest)
[![Browse APK in Repo](https://img.shields.io/badge/Repo%20APK%20File-apk%2Flas--aventuras--de--antuan--debug.apk-0969DA?style=for-the-badge&logo=files&logoColor=white)](./apk/las-aventuras-de-antuan-debug.apk)
[![Build Android APK Workflow](https://img.shields.io/badge/GitHub%20Actions-Build%20Android%20APK-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)](../../actions/workflows/build-apk.yml)

> **One-Click Android APK Download**: Click **Download Latest APK** above to download `las-aventuras-de-antuan-debug.apk` directly, open **GitHub Releases** on the right sidebar, or download directly from [`apk/las-aventuras-de-antuan-debug.apk`](./apk/las-aventuras-de-antuan-debug.apk). Every push to `main`/`master` (or manual run in **Actions → Build Android APK → Run workflow**) automatically compiles the APK and publishes it to **Releases**, **`apk/`**, and **Actions Artifacts**.

---

## About the Game

**Las Aventuras de Antuan** is a Spanish-language 2D side-scrolling platformer engineered specifically for **landscape Android touchscreens** (and desktop keyboards):

- **6 Handcrafted Levels**: *1. El Camino*, *2. El Patio*, *3. La Plaza*, *4. La Playa*, *5. El Bosque*, and *6. La Fiesta*, each with its own original Web Audio soundtrack and illustrated parallax art.
- **5 Character Modes**: *Estándar*, *Triciclo* (smashes olive bushes & wooden fences with turbo dash), *Pala* (mid-air ground-pound with 48px shockwave), *Mate* (+1 ♥ heal, speed & jump boost), and *Dino-Tiburón* (double jump + spike immunity).
- **3 Selectable Outfits**: *Clásico*, *Granjero*, and *Gala*.
- **Mobile-First Controls**: Ergonomic multi-touch landscape thumb buttons (`◀`, `▶`, `PODER`, `SALTAR`) with haptic feedback, edge-to-edge safe areas, coyote time, jump buffering, pendulum bucket swings with smart aim-assist, and a heartwarming ending cutscene at **El Tortugón**.

---

## Architecture & Folder Tree

```text
.
├── ci/
│   └── build-apk.yml          # Self-healing Android APK & AAB CI/CD template (copy to .github/workflows/build-apk.yml on GitHub)
├── public/
│   ├── manifest.webmanifest   # Landscape fullscreen PWA manifest
│   └── assets/aistudio/       # Custom illustrated backdrops, spritesheets, UI, and outfits
├── src/
│   ├── components/
│   │   ├── TitleScreen.tsx    # Portada key-art screen with quick hub shortcuts
│   │   ├── GameHud.tsx        # World-matched hearts, stars, speedrun clock, secrets & achievement toasts
│   │   ├── TouchControls.tsx  # Customizable multi-touch Android buttons with haptics & handedness
│   │   └── GameModal.tsx      # 5-tab Storybook Hub (Adventure, Settings, Achievements, Gallery, Stats)
│   ├── game/
│   │   ├── types.ts           # Core domain, settings, stats & simulation interfaces
│   │   ├── i18n.ts            # Centralized Spanish localization strings
│   │   ├── levels.ts          # All 6 handcrafted levels, themes & 6 hidden secret treasures
│   │   ├── physics.ts         # Deterministic 60Hz platformer physics, seeded PRNG & animations
│   │   ├── physics.test.ts    # Automated node:test physics & power-up suite
│   │   ├── progression.ts     # 14 achievements, 6-item secret gallery & completion helpers
│   │   ├── progression.test.ts # Automated save migration & progression tests
│   │   ├── assets.ts          # Edge-aware #FF00FF chroma-key pipeline & sprite slicer
│   │   ├── audio.ts           # Procedural Web Audio SFX, 6 Cumbia songs, bike brrrr & biome ambience
│   │   ├── renderer.ts        # High-DPI Canvas renderer, particles & El Tortugón ending cutscene
│   │   └── storage.ts         # Versioned v2 LocalStorage persistence with v1 migration
│   ├── App.tsx                # On-demand RAF canvas shell, gamepad & mobile lifecycle handler
│   └── index.css              # Tailwind CSS v4 global mobile viewport rules
├── capacitor.config.json      # Capacitor Android wrapper config (com.antuan.aventuras)
├── index.html                 # Mobile viewport-fit=cover & app metadata
└── LICENSE                    # MIT License
```

---

## Getting Your APK on GitHub

1. Push this repository to GitHub (to `main` or `master`).
2. One-time activation on GitHub (bypasses OAuth `workflow` push restrictions):
   - Open **`ci/build-apk.yml`** in your GitHub repository and click **Copy raw file**.
   - Click **Add file → Create new file**, type **`.github/workflows/build-apk.yml`** as the filename, paste the contents, and click **Commit changes**.
3. Open the **Actions** tab on GitHub and wait ~3 minutes for **Build Android APK** to finish.
4. Open **Releases** on the right sidebar of your GitHub repository (or click **Download Latest APK** at the top of this README) — `las-aventuras-de-antuan-debug.apk` is listed right there ready to download and install on Android.

---

## Local Development & Android APK Build

### Run & Test Locally

```bash
npm install --legacy-peer-deps
npm run dev          # Starts local dev server on http://localhost:3000
npx tsx --test src/game/physics.test.ts
npm run build        # Produces production bundle in dist/
```

### Build Android APK Locally (Capacitor)

```bash
npm run build
npm install --legacy-peer-deps @capacitor/core @capacitor/cli @capacitor/android
npx cap add android   # First time only
npx cap sync android
cd android && ./gradlew assembleDebug
```

The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

### Automated GitHub Actions Release Signing (Optional)

To automatically build signed release APKs in GitHub Actions, configure these repository secrets:

- `ANDROID_KEYSTORE_BASE64`: Base64-encoded `.jks` keystore file
- `ANDROID_KEYSTORE_PASSWORD`: Keystore password
- `ANDROID_KEY_ALIAS`: Signing key alias
- `ANDROID_KEY_PASSWORD`: Signing key password
