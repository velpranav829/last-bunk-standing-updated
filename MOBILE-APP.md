# Mobile app build

The Android project uses Capacitor and bundles the 3D game inside the app. The game can be played in solo mode without a network connection. Online rooms and the shared leaderboard need the backend deployed to a public HTTPS address with WebSocket support.

## Android

The Android project is in `android/`. Android Studio and the Android SDK are needed to build or sign it.

1. Install Android Studio and its Android SDK on the computer used to build the release.
2. If the backend has a public address, set it before building so online play connects to it. In PowerShell, replace the example with the real address:

   ```powershell
   $env:GAME_SERVER_URL = "https://your-game-server.example"
   $env:GAME_ALLOWED_ORIGINS = "capacitor://localhost,https://localhost,http://localhost"
   ```

   Add the deployed website origin to `GAME_ALLOWED_ORIGINS` too, if the browser version is hosted on a different domain. Rebuild/redeploy the Node server after setting this variable. The mobile build embeds `GAME_SERVER_URL` at build time.

3. From this folder, run:

   ```powershell
   & ".\tools\node-v24.24.0-win-x64\npm.cmd" run cap:sync
   & ".\tools\node-v24.24.0-win-x64\npm.cmd" run cap:open:android
   ```

4. In Android Studio, choose **Build > Generate Signed Bundle / APK**, choose **Android App Bundle**, then sign the release. Google Play accepts the signed `.aab` upload.

The Android package ID is `com.lastbunkstanding.game`. Check that it is available in Play Console before the first release; changing it later creates a different app listing.

## iPhone and iPad

The iOS project is in `ios/` with the game bundle and app icon. iOS releases must be built and signed on a Mac with Xcode. Copy this project to the Mac, install dependencies with `npm install`, set `GAME_SERVER_URL` if online play is wanted, then run `npm run cap:sync` and `npm run cap:open:ios`. In Xcode, configure the signing team and create an App Store archive for App Store Connect.

## Before store submission

- Deploy and keep the backend online. The current room server keeps rooms in memory, and the shared leaderboard needs PostgreSQL.
- Test the signed app on real phones, including touch controls, reconnecting, background/resume behavior, and any online features shown in the store listing.
- Prepare the store icon, phone screenshots, description, age rating, privacy policy, and accurate data collection declarations. The game sends player names and match scores to the leaderboard when available.
- Choose a permanent package/bundle identifier and store developer account. Store review can reject apps that fail to work or offer too little app-specific value; packaging alone does not guarantee approval.

## Commands

- `npm run build:mobile` builds the bundled game for native platforms.
- `npm run cap:sync` rebuilds the game and copies it into installed Capacitor projects.
- `npm run assets:android` refreshes Android launcher icons from `assets/icon-only.png`.
- `npm run assets:ios` refreshes iOS icons after the iOS project has been created on a Mac.
