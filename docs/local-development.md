# Development
Use Node 22 and pnpm. Install with pnpm install --frozen-lockfile. Set DATABASE_URL in .env.local to a dedicated test PostgreSQL connection supported by Neon. Run node --env-file=.env.local apply.mjs then pnpm dev. Use vercel dev for upgrade handling. A room requires database connectivity even in solo play.
