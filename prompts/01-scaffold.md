# Prompt: Project Scaffold

I'm building a multiplayer Ludo game with superpowers called "Super Ludo". The project is at `/Users/heman/Documents/Dev/super_ludo`.

Please set up the project scaffold:

1. Run `npx create-next-app@latest . --typescript --tailwind --app --no-eslint` in the project directory
2. Install these dependencies:
   - `konva react-konva` — 2D canvas rendering for the game board
   - `zustand` — client-side state management (local mirror of server state)
   - `partysocket` — WebSocket client for PartyKit real-time server
   - `@supabase/supabase-js` — Supabase database client
   - `framer-motion` — animations for piece movement and superpower effects
3. Create `partykit.json` with entry point `party/index.ts`
4. Update `app/layout.tsx` metadata title to "Super Ludo"
5. Create a `.env.local.example` file with:
   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_KEY=
   NEXT_PUBLIC_PARTYKIT_HOST=localhost:1999
   ```

The tech stack is:
- **Frontend**: Next.js 14 App Router + TypeScript + Tailwind CSS
- **Real-time**: PartyKit (Cloudflare Workers Durable Objects)
- **Database**: Supabase (PostgreSQL) for room metadata only
- **Hosting**: Vercel (frontend) + PartyKit (real-time) — both free tiers
