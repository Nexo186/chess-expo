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
npm run android     # open on Android
npm run ios         # open on iOS (macOS or a device build)
npm run web         # run in a browser
npm test            # engine test suite (perft, SAN, status, search)
npm run typecheck   # tsc --noEmit
```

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
```

## Notes

- The engine search runs synchronously after a short delay; the mobile difficulty levels use
  shallower depths than the desktop build, so the UI stays responsive on phones.
- Native project folders (`ios/`, `android/`) are generated on demand and not checked in.
- To ship a release build, use EAS: `npx eas-cli build`.
