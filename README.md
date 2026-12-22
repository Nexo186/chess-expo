# Chess · Expo

The chess game as a mobile app, built with **Expo SDK 58**, **React Native 0.88** and **TypeScript**.

The chess engine is the same dependency-free TypeScript engine used by the web and desktop
versions, running on the JS thread with mobile-sized search budgets.

## Features

- Complete chess rules: castling, en passant, promotion, check, checkmate, stalemate
- Draw detection: threefold repetition, 50-move rule, insufficient material
- Engine opponent with Easy / Medium / Hard levels
- Tap-to-move board with legal-move dots, capture rings, last-move and check highlights
- Move history with review navigation, hint button, captured-material tray, evaluation bar
- Play as White or Black, undo, board flip, promotion picker
- Haptic feedback on moves, checks and game end
- PGN sharing through the native share sheet

## Commands

```bash
npm install
npm start           # Expo dev server (scan the QR code with Expo Go)
npm run android     # build and run on Android
npm run ios         # open on iOS (macOS or a device build)
npm run web         # run in a browser
npm test            # engine test suite (perft, SAN, status, search)
npm run typecheck   # tsc --noEmit
```

## Ready APK

A signed, universal APK (all ABIs) is attached to the
[v1.0.0 release](https://github.com/Nexo186/chess-expo/releases/tag/v1.0.0):
`Chess-1.0.0-universal.apk`. Sideload it on an Android device (allow installs from
unknown sources). It is signed with the debug keystore, so it is fine for personal
use but not for the Play Store.

## Building an APK locally

Requires JDK 17+, Android SDK platform 37 with build-tools 37.0.0, NDK 27.1.12297006
and CMake 3.30.3.

```bash
npm install                 # also applies the patches in patches/ via patch-package
npx expo prebuild -p android
cd android
./gradlew assembleRelease   # or -PreactNativeArchitectures=arm64-v8a for a smaller APK
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`.

Two Windows-specific build fixes are already wired in:

- `plugins/withAndroidBuildFixes.cjs` sets `android.cmakeVersion=3.30.3` and
  `expo.android.cmakeObjectPathMax=220` during prebuild, because AGP's default CMake
  ships an old Ninja that cannot create the very long codegen paths.
- `patches/` (applied on `npm install`) restores `-lc++_shared` in the
  expo-modules-core and React Native CMake projects, which otherwise drop the C++
  runtime from their link lines.

If Gradle fails with `Filename longer than 260 characters`, build from a short path
(for example `D:\ce`) or enable Win32 long paths.

The Expo template signs release builds with the debug keystore; configure a release
keystore before publishing.

## Layout

```
App.tsx              game orchestration, layout and engine turn handling
src/
  engine/            chess engine (move generation, eval, search, SAN, status) + tests
  components/        Board, Controls, StatusCard, MoveList, CapturedTray, EvalBar, PromotionDialog
  config.ts          difficulty levels and score formatting
  game.ts            immutable game history helpers + PGN writer
  pieces.ts          piece glyphs and names
  theme.ts           colors and app version
plugins/             Expo config plugin for the Android build settings
patches/             patch-package fixes for the Expo/React Native CMake files
```

## Notes

- Android application ID: `com.nexo186.chess`.
- The engine search runs synchronously after a short delay; the mobile difficulty levels use
  shallower depths than the desktop build, so the UI stays responsive on phones.
- Native project folders (`ios/`, `android/`) are generated on demand and not checked in.
- To ship a store release, use EAS: `npx eas-cli build`.
