# Pexx Home Dashboard

An Android wall dashboard for a small homelab. A phone on permanent power shows live readings from a Linux server, a laptop and a desktop, with Pi-hole, network and service health on one screen.

This is a public copy of a private project. Network addresses and machine names are placeholders, and the screens in the demo use sample data.

![Dashboard with sample data](docs/dashboard.jpg)

## Stack

- React, TypeScript, Vite and Tailwind for the interface
- Capacitor for the Android app
- Python standard library for the collector and stats feed, run as systemd user services

## How it works

1. `collector/pexx-live` runs on the server. Every five seconds it reads the server's own health, asks the other machines for theirs, checks Pi-hole, and writes one JSON snapshot.
2. `collector/pexx-stats-http` serves that snapshot on the home network at `:5111/stats`. It answers only requests with the right bearer token.
3. The app fetches the snapshot, checks its shape and shows it. Readings older than 20 seconds are dimmed and marked as stale.

The laptop and desktop each need a small service on port 3102 that answers `/api/stats` with `updated`, `cpu`, `mem_used`, `mem_total`, `root_used`, `root_total` and `temp`. Those services are not in this repo.

## Security

- The login is checked against a scrypt record in the app's private storage. No login, address or token is in the app package.
- The app allows plain HTTP to one address only, and the feed is meant for the home network. Do not expose it to the internet.
- The app only reads. It has no controls for any machine.

## Try the demo

```bash
npm install
npm run dev
```

Open the address Vite prints and press **Enter** on the login screen. Demo mode exists only in the development server and accepts any login.

## Run it for real

1. On the server, copy `collector/pexx-live` and `collector/pexx-stats-http` to `~/.local/bin/` and make them executable. Copy the two `.service` files to `~/.config/systemd/user/`.
2. Copy `collector/collector.env.example` to `~/.config/pexx-industries/collector.env` and set your addresses.
3. Put a long random token in `~/.local/share/pexx-industries/stats-token`, readable only by you. Then run `systemctl --user enable --now pexx-live pexx-stats-http`.
4. Set your server's address in `android/app/src/main/res/xml/network_security_config.xml`.
5. Build with `npm run build`, `npx cap sync android`, then Gradle's `assembleRelease`. This needs JDK 21 and the Android SDK. The signing key is read from `~/Android/keys/pexx-release.properties`.
6. Fill in `config.example.json`, save it as `config.json`, and push it with a `login.json` to `/sdcard/Android/data/com.pexxindustries.mobile/files/provision/`. The app moves both into private storage when it next starts.

`login.json` holds `username`, a base64 `salt`, a base64 32-byte scrypt `hash`, and `n`: 32768, `r`: 8, `p`: 1.

## Checks

```bash
npm run lint
npm run build
```
