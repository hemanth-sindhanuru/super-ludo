# Prompts Directory

This directory contains the AI prompts used to generate each part of the Super Ludo codebase.

## How to use

1. Open a new Claude Code conversation in this project directory
2. Paste the contents of any prompt file into the chat
3. Claude will regenerate or modify that part of the codebase

## Files

| File | What it generates |
|---|---|
| `01-scaffold.md` | Project initialization, dependencies, tsconfig |
| `02-types.md` | `types/game.ts` — all TypeScript interfaces |
| `03-ludo-engine.md` | `party/ludoEngine.ts` — core Ludo rules (pure functions) |
| `04-game-state.md` | `party/gameState.ts` — state factory and reducer |
| `05-partykit-server.md` | `party/index.ts` — WebSocket game server |
| `06-superpower-engine.md` | `party/superpowerEngine.ts` — superpower reducers |
| `07-board-rendering.md` | `components/board/*`, `lib/ludo/*` |
| `08-lobby.md` | `components/lobby/*`, `app/api/rooms/*` |
| `09-hud-superpowers.md` | `components/hud/*`, `hooks/useSuperpower.ts` |
| `10-deploy.md` | Deployment to Vercel + PartyKit + Supabase |
