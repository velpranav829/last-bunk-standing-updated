# Put the game online on Render

The Render blueprint in `render.yaml` creates the Node web service, enables the public HTTPS address used by the game, and connects a PostgreSQL database for scores. The service listens on Render's `PORT` setting and accepts WebSocket connections for online rooms.

## Set up the first test deployment

1. Create a private GitHub repository for this project and push the project source to its `main` branch. Do not upload `.env` files, passwords, or access tokens.
2. Sign in to Render and connect that GitHub repository.
3. In Render, choose **New > Blueprint**, select the repository, and review the `render.yaml` resources before creating them.
4. Deploy the Blueprint. Wait for the service health check to pass, then copy its address, for example `https://last-bunk-standing.onrender.com`.
5. Open the HTTPS address in a browser. For the mobile app build, set the address as `GAME_SERVER_URL` before running `npm run cap:sync` so the app connects to this hosted service.

The Blueprint uses Render's free web service and free Postgres for an initial test. Free web services sleep after 15 minutes idle, so a new connection can take about a minute and a restart clears online rooms. The free Postgres database expires 30 days after creation. These free plans are for previewing and are not suitable for a permanent public release. Render's current paid starting prices are about $7/month for a continuously available web service plus $6/month for a small Postgres database; confirm the current dashboard price before upgrading.

## Before a public release

- Upgrade to paid service and database plans so the game stays awake and the database does not expire.
- Use a single service instance for rooms: the prototype keeps room state in memory and does not share it across multiple instances.
- Update the Next.js dependency to a patched release before deploying. The current lockfile still uses Next.js 16.4.2; the package registry was unreachable from this computer during setup.
- Test room creation/joining and the leaderboard through the hosted URL. The health page is `https://YOUR-SERVICE/api/health`.

The game room server is an early multiplayer prototype: room state is in memory, and the client simulates parts of each match locally. It is suitable for a small test, not competitive or high-traffic play.
