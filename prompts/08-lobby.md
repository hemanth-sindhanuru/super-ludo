# Prompt: Lobby + Room System

Build the lobby UI and API routes.

## `app/page.tsx` (Landing page)
- Dark purple/indigo gradient background
- "Super Ludo" heading
- Two options: Create Room | Join Room
- Create Room: enter nickname → POST /api/rooms → redirect to /room/[code]
- Join Room: enter nickname + room code → GET /api/rooms?code=X → redirect to /room/[code]
- Store nickname in localStorage

## `app/api/rooms/route.ts`
- POST: generate a 6-char room code (uppercase alphanumeric, no ambiguous chars), insert into Supabase `rooms` table, return `{ code }`
- GET: validate room code exists in Supabase, return room data or 404

## `app/api/stats/route.ts`
- POST: record game result (roomCode, winnerNickname, durationSeconds) into `game_results` table

## `components/lobby/WaitingRoom.tsx`
- Shows room code prominently ("Share this code with friends")
- 4 player slots (filled or "Waiting for player...")
- Player color indicator per slot
- "Start Game" button (visible when ≥2 players, any player can click)
- Live updates via Zustand store (populated by WebSocket PLAYER_JOINED messages)

## Supabase SQL (run in Supabase dashboard):
```sql
create table rooms (
  id uuid default gen_random_uuid() primary key,
  code text unique not null,
  status text not null default 'waiting',
  player_count integer not null default 1,
  created_at timestamptz default now()
);

create table game_results (
  id uuid default gen_random_uuid() primary key,
  room_code text not null,
  winner_nickname text not null,
  duration_seconds integer not null default 0,
  created_at timestamptz default now()
);
```
