# OverTimer — Project Context

Cross-platform (iOS/Android) timer app. Repo: `https://github.com/Cafeffroi/overtimer`. First mobile project of the author (background: .NET / TypeScript web dev).

## Working conventions

- Do not add comments to generated code
- Return only the changed snippets, not whole files
- Do not refactor working code without a clear gain
- If a request is ambiguous, ask; when offering choices, prefix them with letters (A, B, C)

## Stack

- Expo SDK 54, React Native, TypeScript
- Expo Router (file-based routing)
- State: React Context + AsyncStorage (`store/timerStore.ts`). Zustand was removed because v5 ships `import.meta.env`, which breaks Metro web bundling
- `react-native-svg` for the progress ring
- `react-native-google-mobile-ads` for the banner (native only). **Ads are currently disabled** via `ads.config.json` (see Ads switch below)
- RevenueCat (`react-native-purchases`) planned for the one-time Pro purchase
- Dark coffee theme: warm brown neutrals, secondary coffee `#6F4E37` (`secondaryLight` `#B08968` for text/thumbs on dark), accent `#FF6B35` for highlights, tokens in `utils/theme.ts`
- On web, `Switch` ignores `thumbColor` when on: `CountdownTimer` passes `activeThumbColor` via `webActiveThumb()`

## Structure

```
app/
  _layout.tsx               Root layout, wraps everything in <TimerProvider>
  (tabs)/
    _layout.tsx             Tabs with hidden tab bar (single screen, kept for future tabs) + <AdBanner /> at the bottom
    index.tsx               Timer screen, served at `/`. No <Redirect> start page: it left a blank screen when Android recreated the activity while the process was alive
components/
  CountdownTimer.tsx        Main countdown screen, hosts up to MAX_ACTIVE_TIMERS (4) concurrent countdowns
  CountdownCard.tsx         Compact card for one active countdown (small ring, label, counter, controls, ✕ close)
  QuickTimePicker.tsx       Preset pills (30s, 1m, 1m30, 2m, 3m, 5m) + custom mm:ss input
  TimerForm.tsx             Modal to create a saved timer, tappable number pickers (number-pad keyboard)
  SavedTimersList.tsx       Horizontal list, delete button with confirmation, highlights timers already open (`activeIds`), tappable side arrows shown only when there is more to scroll in that direction
  CircularProgress.tsx
  FloatingWidget.tsx        In-app draggable widget
  RadialMenu.tsx
  AdBanner.tsx              Native gate: renders AdMobBanner only when ads.config.json enabled (lazy require)
  AdMobBanner.tsx           Native: AdMob banner implementation
  AdBanner.web.tsx          Web: dev placeholder only (no native imports)
hooks/
  useCountdowns.ts
  useBlinkLoop.ts           Looping opacity Animated.Value while `active`
i18n/
  index.ts                  Picks the language once at startup (expo-localization, first device locale), exports `t` and `lang`
  en.ts                     Source dictionary, defines the `Translations` type (strings + interpolation functions)
  fr.ts                     Must satisfy `Translations` (tsc fails on missing keys)
store/
  timerStore.ts
utils/
  formatTime.ts
  theme.ts
```

## Store API (`useTimerStore(selector)`)

State: `savedTimers`, `bubbleOpacity` (0.1 to 1, replaces the old `seeThrough` boolean, migrated on load), `showStartCount`, `vibrateOnFinish` (a legacy `chronometerHistory` key in storage is dropped on load)

Actions: `addTimer(title, durationMs)` (returns id), `removeTimer`, `updateTimer`, `incrementStartCount`, `resetStartCount`, `setBubbleOpacity`, `toggleShowStartCount`, `toggleVibrateOnFinish`

`SavedTimer`: `{ id, title, durationMs, startCount, createdAt, lastUsedAt }`

## `useCountdowns`

- Manages a list of concurrent countdowns (`Countdown[]`), replaces the former single `useCountdown`
- `Countdown`: `{ key, savedTimerId | null, label, totalMs, remainingMs, status, endTime, floatVisible, alerting }`
- Wall-clock based (`endTime` vs `Date.now()`), one shared 50 ms interval only while at least one countdown is running, no drift
- Status: `idle | running | paused | finished`
- State is mirrored in a ref so actions are synchronous and `onFinish(countdown)` fires once per finish
- Returns: `countdowns`, `add({ savedTimerId, label, durationMs, autoStart })` (returns key), `start(key)`, `pause(key)`, `reset(key)` (idle), `rewind(key)` (full duration, paused), `restart(key)`, `acknowledge(key)` (clears `alerting`), `remove(key)`, `setFloatVisible(key, bool)`
- Option `alertOnFinish`: when true, a countdown reaching zero gets `alerting: true`. `reset`, `rewind`, `restart` and `acknowledge` clear it
- State is not persisted (in memory only)

## Behaviors already implemented

- Multiple timers: up to `MAX_ACTIVE_TIMERS` (4, exported from `CountdownTimer.tsx`), shown as a vertical list of `CountdownCard`s. Hard cap for everyone (not a Pro feature)
- Screen order in `CountdownTimer`: active cards, saved timers list, options (bubble opacity slider, show start counter...). The quick picker is hidden for now: set `SHOW_QUICK_START` to `true` in `CountdownTimer.tsx` to bring it back (and restore its store listing paragraph)
- Quick preset → new card that starts immediately (label `Quick · 1m 30s`, no `savedTimerId`, no counter)
- Saved timer tap → new idle card. The same saved timer cannot be open twice: tapping an already open one does nothing (it is highlighted in the list). At the cap, an alert explains the limit
- Saving a new timer from `TimerForm` also opens it as an idle card if under the cap
- Closing a card (✕, top-left so it is not covered by the bubbles) removes that countdown; there is no more "New timer..." link
- Counter badge fixed height inside each card
- Start counter increments on Start (from idle) and Restart (after finished). It does NOT increment on Resume. Quick one-time timers have no `savedTimerId`, so no counter
- Counter badge (`×N ↺`) with a reset button; also available in the floating widget radial menu ("Reset ×")
- Restart is a single atomic call (`restart(key)`), no setTimeout
- `bubbleOpacity` applies to the bubbles only (in-app and overlay) until they finish. The app screen itself is never dimmed
- Closing a card (✕) resets that saved timer's set count. Close in the radial menu only hides the bubble and keeps the count
- The radial menu opens around the bubble: full circle when it fits, otherwise an arc facing the free side. Same algorithm in `utils/radialLayout.ts` and `RadialMenuView.kt`, keep them in sync
- "Vibrate when finished" setting (after "Show start counter", persisted, off by default): while any countdown is `alerting`, `CountdownTimer` runs `Vibration.vibrate([0, 800, 600], true)` (one shared loop, cancelled when none is alerting or on unmount). An alerting card shows a blinking 00:00 ring (tap it to acknowledge) and only Reset (which also acknowledges); Restart appears once acknowledged. The alerting bubble skips the 3-blink sequence and blinks 00:00 continuously (`useBlinkLoop`); a single tap acknowledges it (double tap is disabled while alerting), then ▶ Restart is shown. Turning the setting off acknowledges every alerting countdown. Android `VIBRATE` permission is declared in `app.json`. Foreground only: JS timers do not run while the app is backgrounded
- Floating widget: one draggable bubble per non-idle countdown (shows its label), stacked on the right at `y = 120 + index * 92` on mount. Shown on first Start. When a countdown reaches 00:00 its bubble blinks 3 times, then shows a ▶ Restart button. Long press opens the radial menu (Reset, Reset ×, Close); Close only hides that bubble
- Single tap on a bubble (`onTap`) toggles pause/resume immediately (running → pause, paused → `start`, no effect when finished). No delay is needed to disambiguate from double tap: the first tap toggles, the second rewinds, so a double tap always ends at full duration, paused
- Double tap on a bubble calls `rewind(key)`: back to full duration, paused, bubble stays (no start counter increment, Resume continues). Detected in the PanResponder release: a tap is a release without long press and with movement ≤ 5 px, two taps within 300 ms = double tap. On the finished ▶ Restart face the inner button takes the taps instead
- Deleting a saved timer asks for confirmation: `Alert.alert` on native, `window.confirm` on web

## System overlay (Android, `modules/overtimer-overlay`)

- Local Expo module (Kotlin), autolinked from `modules/`. JS API in `modules/overtimer-overlay/index.ts` (`requireOptionalNativeModule`: null on iOS/web, every call is a no-op). Wired by `hooks/useSystemOverlay.ts`
- Setting `floatOverApps` (persisted, Android-only row "Float over other apps"). Turning it on opens the system "Display over other apps" screen; the flag is set when the app returns active and `canDrawOverlays()` is true. If the permission is revoked later, the flag is reset on next resume. On first launch (`overlayPrompted` false, persisted) an alert explains the feature and offers to enable it; it is shown until one of its buttons is pressed, then never again
- JS -> native: `syncOverlay(payload)` on every structural change (signature excludes `remainingMs` of running timers, so no 50 ms spam). Payload: settings + timers `{ key, label, totalMs, remainingMs, status, endTime, alerting, floatVisible }` + translated notification/restart labels
- Native shows bubbles **only while the app is in background** (`OnActivityEntersBackground`); in foreground the in-app `FloatingWidget` is used. Native ticks every 100 ms from `endTime` (JS timers are paused in background), detects finish, vibrates (`[0,800,600]` loop) if `vibrateOnFinish`, blinks 00:00 until tapped
- Native gestures: drag, tap = pause/resume (finished + alerting: acknowledge; finished: restart), double tap = rewind (full duration, paused), long press = radial menu (`RadialMenuView`, mirrors `RadialMenu.tsx`: Reset, Reset ×, Close; tap outside or Back closes it). Each action emits `onAction { action, key, status, remainingMs, endTime, alerting, floatVisible }`; JS applies it with `applyExternal` (and increments the set count on `restart`, resets it on `resetCounter`)
- Close from the overlay also acknowledges the alert, and a timer whose bubble is hidden does not alert when it finishes in background (nothing on screen could stop the vibration)
- Notification permission: `POST_NOTIFICATIONS` is declared in the module manifest and requested (Android 13+) when "Float over other apps" is turned on. If denied, bubbles still work but the notification is hidden. Tapping the notification reopens the app
- `OverlayService`: foreground service, type `specialUse` (subtype property in the module manifest), ongoing low-importance notification ("N active timers"). Started from foreground as soon as an active floating timer exists (Android 12+ forbids starting an FGS from background), stopped when none. Play Console needs the special-use FGS declaration + demo video
- Android's own Settings app force-hides third-party overlays (security): test over another app (YouTube, TikTok...)
- Verified on emulator (API 37): permission flow, FGS type, bubble over YouTube / home screen counting in background, vibration at zero, acknowledge, tap-to-restart without bringing the app to front, see-through alpha. Not yet verified by hand: pause/resume, double-tap rewind, long-press radial menu, notification permission prompt, real phone

## Internationalization

- English (default/fallback) and French, chosen from the phone's first preferred language at launch; no in-app language setting
- Usage: `import { t } from '../i18n'` then `t.start`, `t.limitMessage(max)`. No library, plain typed objects
- Units are translated too (`t.units`: fr uses `min`), used by `durationLabel` and `compactDurationLabel` (quick presets: `1m30` / `1min30`)
- Labels computed at creation time (quick timer `Quick · …`, default saved timer title) are stored in the language active at that moment
- To add a language: create `i18n/xx.ts` typed `Translations` and add it to `dictionaries` in `i18n/index.ts`
- `expo-localization` is a native module: native builds need `npx expo prebuild --clean` + rebuild

## Ads switch

- Single flag: `ads.config.json` `{ "enabled": false }`. It drives:
  - `components/AdBanner.tsx` / `AdBanner.web.tsx`: render nothing, the AdMob JS is never required
  - `app.config.js`: removes the `react-native-google-mobile-ads` config plugin and `NSUserTrackingUsageDescription` from `app.json`'s config
  - `react-native.config.js`: disables native autolinking of `react-native-google-mobile-ads` (SDK not shipped)
- To reactivate: set `enabled` to `true`, put real AdMob IDs in `app.json` + `AdMobBanner.tsx`, then `npx expo prebuild --clean` and rebuild
- After any flip, regenerate the native folder (`npx expo prebuild -p android --clean`)

## Gotchas

- `android/` and `ios/` are git-ignored (Continuous Native Generation): all native config lives in `app.json` / `app.config.js` / `react-native.config.js` and config plugins. Never hand-edit `android/`; regenerate with `npx expo prebuild --clean`. Keep the release keystore outside the repo
- Metro resolves imports at bundle time, so a `try/catch` around `require` does not protect against native-only modules on web. Use platform files (`.web.tsx`)
- AdMob does not work in Expo Go or on web. It needs a development build (`expo-dev-client`, `npx expo run:android` / `run:ios`)
- `app.json` and `AdBanner.tsx` still contain placeholder IDs (`ca-app-pub-xxxxxxxx~xxxxxxxx`, `ca-app-pub-XXXXX/YYYYY`) and a placeholder bundle id/package `com.yourname.floattimer`
- After Babel/Metro config changes, run `npx expo start --web --clear`
- Peer dependency conflicts: use `npx expo install` to align versions, `--legacy-peer-deps` as a last resort
- The floating widget is currently in-app only (see Phase 2 below)

## Monetization model

- Free: limited saved presets (3) + ad banner
- OverTimer Pro, one-time purchase (~$2.99): unlimited presets + no ads
- Implemented via RevenueCat with a single entitlement `pro`

## Next steps

### Before v1 on Google Play (decided: overlay ships in v1, Android first)

- **Android system overlay (headline feature)**: implemented (see System overlay section). Remaining: test on a real phone, record the Play FGS demo video, screenshots.
- Release prep done: `eas.json` (production = .aab, remote versionCode auto-increment), `store/listing.md` (EN/FR, lengths checked), `docs/privacy-policy.md` (EN/FR, contact francois.ringler@gmail.com, publisher Atomic Labs), `assets/store/feature-graphic.png` + `play-store-icon.png`
- Still to do: publish the privacy policy (GitHub Pages from `/docs`), phone screenshots showing a bubble over another app, `eas init` (adds the EAS projectId to app.json)
- Personal Play account: closed test with 12+ testers for 14 consecutive days before production access
- Remove the unused iOS `UIBackgroundModes: audio` before any App Store submission

### Phase 1 — Pro gating in code (no store account needed)

- `ProProvider` + `useProStatus()` hook exposing `isPro`
- `__DEV__` toggle to flip Pro on/off
- Enforce the free preset limit (3) in `addTimer` or at the UI level (`TimerForm` entry point), show an upgrade prompt when reached
- `AdBanner` (native and web variants) returns null when `isPro`
- Upgrade modal/screen with a purchase button and a "Restore purchases" button

### Phase 2 — Stores

- Google Play Console ($25 one-time), Apple Developer Program ($99/year, can be delayed)
- Create a non-consumable product "OverTimer Pro" in each store
- RevenueCat account (free tier), link stores, create entitlement `pro`

### Phase 3 — Wire purchases

- Install `react-native-purchases` and `expo-dev-client`
- Initialize RevenueCat, back `useProStatus` with the real entitlement
- Test with sandbox accounts

### Other pending work

- Native floating overlay: Android `SYSTEM_ALERT_WINDOW` + overlay service; iOS Picture-in-Picture or Live Activities (iOS 16.1+)
- Icons are generated from `assets/overtimer_icon.png` (412x462 source, a higher-res export would be sharper): `icon.png` 1024 opaque black (iOS/App Store), `store/play-store-icon.png` 512 opaque (Play listing), `adaptive-icon.png` (glyph 560px, inside the 66/108 safe zone) + `adaptive-icon-monochrome.png` on `#000000` (Android), `favicon.png` 48. Splash: `expo-splash-screen` plugin in `app.json` with `splash-logo.png` (1024 square, transparent, logo at 62% width so it fits Android 12+'s circular splash icon mask) on `#000000`
- Tab bar is hidden (single tab). If tabs come back, swap the emoji icon placeholders for `@expo/vector-icons`
- Uncomment haptics and keep-awake in `CountdownTimer` once `expo-haptics` and `expo-keep-awake` are installed
- Replace AdMob placeholder IDs with real ones
- Ideas parked for later: workout/routine chains, premium sounds pack, themes

