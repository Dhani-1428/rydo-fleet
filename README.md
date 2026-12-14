# RYDO Fleet (Expo Go)

## Website (Vercel)
The marketing site and fleet panel are static HTML exported from `src/appHtml.js` into `public/index.html`.

```bash
node scripts/export-web.js
```

Deploy on Vercel with **Root Directory** = this repo. `vercel.json` builds `public/` and serves it. Do not set the entry to `index.js` (that file is only for Expo Go).

## Run it on your phone
1. Install Node.js 22.13 or newer (LTS) on your computer.
2. Install or update **Expo Go** on your phone. This project targets Expo SDK 58.
3. Unzip this folder, open a terminal inside it and run:

       npm install
       npx expo install --fix
       npx expo start

4. Put the phone and computer on the same Wi-Fi. iPhone: scan the QR code with the Camera app. Android: scan it inside Expo Go.
5. If the phone cannot connect, run `npx expo start --tunnel`.

To run another RYDO app at the same time, start it in its own terminal with `npx expo start --port 8082`.

## What is inside
- `App.js`: native shell (full screen, safe areas, sounds with expo-audio, haptics, Android back button).
- `src/appHtml.js`: the screens, built with HTML, CSS and JavaScript and shown in a WebView. They are not React Native components.
- `assets/sounds/`: original sounds generated for RYDO.

## Sample data only
Maps are illustrations. Fleet, drivers, vehicles, trips, earnings, payouts, document upload and approval are simulated. The website pages and the fleet panel are both inside this app.
Nothing is sent to a server. A real service needs a backend, a maps provider, a payment provider,
document verification and TVDE legal compliance.

## If something fails
- "Project is incompatible with this version of Expo Go": update Expo Go. If it still differs, run `npx expo install expo@latest --fix`.
- No sound: raise the media volume and check Sounds is On in the app settings.
- Fonts need an internet connection the first time. The app falls back to system fonts without it.

## Size
`src/appHtml.js` is about 5 MB because the demo video is embedded. The first bundle can take a minute.
