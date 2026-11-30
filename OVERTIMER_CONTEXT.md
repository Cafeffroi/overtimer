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
- `react-native-google-mobile-ads` for the banner (native only)
- RevenueCat (`react-native-purchases`) planned for the one-time Pro purchase
- Dark theme, accent `#FF6B35`, tokens in `utils/theme.ts`

## Structure
```
app/
  index.tsx                 Redirect to /(tabs)/countdown
  _layout.tsx               Root layout, wraps everything in <TimerProvider>
  (tabs)/
    _layout.tsx             Tabs with hidden tab bar (single screen, kept for future tabs) + <AdBanner /> at the bottom
    countdown.tsx
components/
  CountdownTimer.tsx        Main countdown screen, hosts up to MAX_ACTIVE_TIMERS (4) concurrent countdowns
  CountdownCard.tsx         Compact card for one active countdown (small ring, label, counter, controls, ✕ close)
  QuickTimePicker.tsx       Preset pills (30s, 1m, 1m30, 2m, 3m, 5m) + custom mm:ss input
  TimerForm.tsx             Modal to create a saved timer, tappable number pickers (number-pad keyboard)
  SavedTimersList.tsx       Horizontal list, delete button with confirmation, highlights timers already open (`activeIds`)
  CircularProgress.tsx
  FloatingWidget.tsx        In-app draggable widget
  RadialMenu.tsx
  AdBanner.tsx              Native: AdMob banner
  AdBanner.web.tsx          Web: dev placeholder only (no native imports)
hooks/
  useCountdowns.ts
store/
  timerStore.ts
utils/
  formatTime.ts
  theme.ts
```

## Store API (`useTimerStore(selector)`)
State: `savedTimers`, `seeThrough`, `showStartCount` (a legacy `chronometerHistory` key in storage is dropped on load)

Actions: `addTimer(title, durationMs)` (returns id), `removeTimer`, `updateTimer`, `incrementStartCount`, `resetStartCount`, `toggleSeeThrough`, `toggleShowStartCount`

`SavedTimer`: `{ id, title, durationMs, startCount, createdAt, lastUsedAt }`

## `useCountdowns`
- Manages a list of concurrent countdowns (`Countdown[]`), replaces the former single `useCountdown`
- `Countdown`: `{ key, savedTimerId | null, label, totalMs, remainingMs, status, endTime, floatVisible }`
- Wall-clock based (`endTime` vs `Date.now()`), one shared 50 ms interval only while at least one countdown is running, no drift
- Status: `idle | running | paused | finished`
- State is mirrored in a ref so actions are synchronous and `onFinish(countdown)` fires once per finish
- Returns: `countdowns`, `add({ savedTimerId, label, durationMs, autoStart })` (returns key), `start(key)`, `pause(key)`, `reset(key)`, `restart(key)`, `remove(key)`, `setFloatVisible(key, bool)`
- State is not persisted (in memory only)

## Behaviors already implemented
- Multiple timers: up to `MAX_ACTIVE_TIMERS` (4, exported from `CountdownTimer.tsx`), shown as a vertical list of `CountdownCard`s. Hard cap for everyone (not a Pro feature)
- Screen order in `CountdownTimer`: active cards, quick picker (replaced by a "limit reached" text at the cap, `minHeight: 120`), options (see-through, show start counter), saved timers list at the bottom (one-hand reach)
- Quick preset → new card that starts immediately (label `Quick · 1m 30s`, no `savedTimerId`, no counter)
- Saved timer tap → new idle card. The same saved timer cannot be open twice: tapping an already open one does nothing (it is highlighted in the list). At the cap, an alert explains the limit
- Saving a new timer from `TimerForm` also opens it as an idle card if under the cap
- Closing a card (✕, top-left so it is not covered by the bubbles) removes that countdown; there is no more "New timer..." link
- Counter badge fixed height inside each card
- Start counter increments on Start (from idle) and Restart (after finished). It does NOT increment on Resume. Quick one-time timers have no `savedTimerId`, so no counter
- Counter badge (`×N ↺`) with a reset button; also available in the floating widget radial menu ("Reset ×")
- Restart is a single atomic call (`restart(key)`), no setTimeout
- See-through dims the screen when any countdown is running or paused
- Floating widget: one draggable bubble per non-idle countdown (shows its label), stacked on the right at `y = 120 + index * 92` on mount. Shown on first Start. When a countdown reaches 00:00 its bubble blinks 3 times, then shows a ▶ Restart button. Long press opens the radial menu (Reset, Reset ×, Close); Close only hides that bubble
- Deleting a saved timer asks for confirmation: `Alert.alert` on native, `window.confirm` on web

## Gotchas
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
- Production icon assets (`assets/icon.png` 1024x1024 generated, adaptive icon layers still missing)
- Tab bar is hidden (single tab). If tabs come back, swap the emoji icon placeholders for `@expo/vector-icons`
- Uncomment haptics and keep-awake in `CountdownTimer` once `expo-haptics` and `expo-keep-awake` are installed
- Replace AdMob placeholder IDs with real ones
- Ideas parked for later: workout/routine chains, premium sounds pack, themes
