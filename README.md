# OverTimer

A minimal countdown timer app for iOS and Android, built for workouts and anything that needs several rest timers at once. Run up to 4 countdowns side by side, save your favorite durations as presets, track how many times you started each one, and keep an eye on them through draggable floating bubbles.

Built with [Expo](https://expo.dev) (SDK 54), React Native and TypeScript.

## Features

- **Multiple concurrent countdowns**: up to 4 timers running at the same time, each with its own controls
- **Quick start presets**: 30s, 1m, 1m30, 2m, 3m, 5m, or a custom `mm:ss` duration
- **Saved timers**: named presets stored on the device
- **Set counter**: counts how many times each saved timer was started (one per set)
- **Floating bubbles**: one draggable bubble per active timer, tap to pause/resume, double tap to rewind it, long press for the radial menu
- **Over other apps (Android)**: the bubbles keep floating and counting on top of any app (TikTok, YouTube…) while OverTimer is in the background
- **See-through bubbles**: makes the floating bubbles slightly transparent (75% opacity)
- **Vibrate when finished** (optional): the phone vibrates and 00:00 blinks until you tap it, then Restart is offered
- **English and French**, picked automatically from the phone's language
- Dark theme

## Requirements

| Tool | Version | Notes |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 20.19+ (LTS recommended) | Includes `npm` |
| [Git](https://git-scm.com) | any recent version | To clone the repository |
| A modern browser | Chrome, Edge, Firefox or Safari | For the web preview |

No global Expo CLI install is needed: commands run through `npx expo`.

## Run it locally in the browser

```bash
# 1. Clone the repository
git clone https://github.com/Cafeffroi/overtimer.git
cd overtimer

# 2. Install dependencies
npm install

# 3. Start the web dev server
npm run web
```

The app opens at **http://localhost:8081**. If the browser does not open automatically, press `w` in the terminal or open the URL manually.

> [!NOTE]
> Ads are currently disabled. To turn them back on, set `"enabled": true` in `ads.config.json`, add real AdMob IDs, then run `npx expo prebuild --clean` and rebuild.

### Useful commands

| Command | Description |
| --- | --- |
| `npm run web` | Start the dev server and open the web version |
| `npx expo start --web --clear` | Same, after clearing the Metro cache (use it after Babel/Metro config changes or odd bundling errors) |
| `npx tsc --noEmit` | Type-check the project |
| `npx expo install <package>` | Install a package with a version compatible with the Expo SDK |

### Troubleshooting

- **Port 8081 already in use**: run `npx expo start --web --port 8082`.
- **Peer dependency conflicts during install**: run `npx expo install --fix` to align versions. Use `npm install --legacy-peer-deps` only as a last resort.
- **Stale or broken bundle**: restart with `npx expo start --web --clear`.

## Run it on a device

AdMob and other native modules do not work in Expo Go, so a development build is required:

```bash
npm run android   # npx expo run:android (Android SDK + device or emulator)
npm run ios       # npx expo run:ios (macOS + Xcode only)
```

The `android/` and `ios/` folders are generated from `app.json` and are not committed. Run `npx expo prebuild --clean` after changing native config.

Local Android builds need **JDK 17** (`JAVA_HOME`). Behind a corporate proxy that re-signs HTTPS, make Java use the Windows certificate store, otherwise Gradle cannot download plugins:

```powershell
$env:JAVA_HOME = "<path to JDK 17>"
$env:JAVA_TOOL_OPTIONS = '-Djavax.net.ssl.trustStoreType=Windows-ROOT'
```

The floating-over-other-apps feature is a local native module in `modules/overtimer-overlay` (Kotlin). It only works in a native build, not on web.

## Release (Google Play)

Builds are made with [EAS Build](https://docs.expo.dev/build/introduction/) (`eas.json`):

```bash
npm install -g eas-cli
eas login
eas build -p android --profile production   # signed .aab, versionCode auto-incremented
eas build -p android --profile preview      # installable .apk for quick device tests
```

| File | Purpose |
| --- | --- |
| `store/listing.md` | Store listing texts (EN + FR) and listing fields |
| `docs/privacy-policy.md` | Privacy policy, published with GitHub Pages |
| `assets/store/play-store-icon.png` | 512×512 store icon |
| `assets/store/feature-graphic.png` | 1024×500 feature graphic |

## Project structure

```
app/            Expo Router screens and layouts
components/     UI components (countdown cards, floating widget, pickers...)
hooks/          useCountdowns: concurrent countdown engine
store/          React Context + AsyncStorage persistence
utils/          Time formatting and theme tokens
```

## Roadmap

- [x] Translations (English, French)
- [ ] Test the saved timers limit
- [ ] Test on phone
- [ ] Show timers in the notification bar
- [x] Double tap a floating bubble to reset its timer (rewinds to full duration, paused)
