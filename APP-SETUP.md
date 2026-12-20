# Last Bunk Standing - run and install

This project is a Next.js game with Progressive Web App (PWA) support. A PWA installs from a browser and opens in its own app window. The same game can be used on a laptop or phone; a hosted HTTPS address is needed to install it on a phone.

## Run on Windows

1. Extract the ZIP folder to a normal folder, such as `Documents\Last Bunk Standing`.
2. Double-click `RUN_GAME.bat`. The ZIP includes a portable Node.js runtime, so you do not need to install Node.js separately.
3. The first run downloads the game's packages and builds it. This needs an internet connection and can take a few minutes.
4. The game opens at `http://localhost:3000`. Keep the command window open while playing.
5. In Chrome or Edge, use the install icon in the address bar, or open the browser menu and choose **Install Last Bunk Standing**.

Press Ctrl+C in the command window to stop the local app server.

## Online rooms (prototype)

The menu has an **Online Room** option. One player creates a room and shares its six-character code; friends open the same game address, enter the code, and the room creator starts the match. Rooms support up to 16 players. Room data lives in memory and is lost if the server restarts.

Online play requires the app to be served by `npm start` (the included launcher does this). The realtime room endpoint shares player positions and routes hit notifications. The game still simulates world pickups and the safe zone separately on each device, and combat is not yet validated by the server. Treat this as an early multiplayer prototype, not a public competitive release.

For friends outside your home network, deploy this Node.js app to a persistent host with HTTPS and WebSocket support. All players must use the same hosted address. A normal static-only website host will not run the room server.

## Install on a phone

The app needs to be published at an HTTPS address before a phone browser can install it. After that:

- Android: open the game in Chrome and choose **Install app** or **Add to Home screen**.
- iPhone/iPad: open the game in Safari, tap **Share**, then **Add to Home Screen**.

The ZIP has not been published online. The online leaderboard also needs a hosted PostgreSQL database; local play does not require one.

## Android and app stores

The current build is an installable web app (PWA), not an Android APK or Play Store bundle. First deploy it to an HTTPS address, then package that address as an Android app and build/sign it with Android tooling. Publishing also requires the developer's Play Console account and store listing. The web app can already run in a mobile browser; touchscreen controls are included.

## Offline use

After opening the deployed app online once, the service worker caches the app shell and game assets. The game can then launch offline. Online leaderboard features need a connection.
