# Prompt: Deploy to Production

Deploy Super Ludo to free hosting (Vercel + PartyKit + Supabase).

## Step 1: Supabase Setup
1. Create a project at supabase.com (free tier)
2. In the SQL editor, run:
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
3. Get your project URL and anon key from Settings → API

## Step 2: Deploy PartyKit
```bash
npx partykit login
npx partykit deploy
```
Note your deployed host: `super-ludo.YOUR-USERNAME.partykit.dev`

## Step 3: Deploy to Vercel
1. Push to GitHub main branch
2. Import the GitHub repo at vercel.com (free Hobby plan)
3. Set environment variables:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_KEY=your_service_role_key
   NEXT_PUBLIC_PARTYKIT_HOST=super-ludo.YOUR-USERNAME.partykit.dev
   ```
4. Deploy

## Step 4: Smoke test
1. Open 4 browser tabs on the production URL
2. Create a room in tab 1, join with tabs 2–4
3. Test: dice rolls, piece movement, captures, all 7 superpowers, win condition
4. Reconnect test: refresh one tab mid-game → state should rehydrate
5. AFK test: wait 30s → turn should auto-advance

## Ongoing costs: $0
- Vercel Hobby: free forever
- PartyKit: free tier (unlimited connections, 10GB egress/mo)
- Supabase: free tier (500MB database, pauses after 1 week inactivity — auto-resumes on first request)
