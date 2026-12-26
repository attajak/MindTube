# MindTube

A mobile YouTube and YouTube Music client built with Expo and React Native (forked from NouTube). MindTube wraps `m.youtube.com` and `music.youtube.com` in a custom native WebView and injects browser scripts for ad blocking, playback enhancements, SponsorBlock, and UI customization alongside native library, feed, and download tools.

## Features

- **YouTube & YouTube Music WebView** — Switch between `m.youtube.com` and `music.youtube.com` with multi-tab browsing, custom toolbar positioning, and pull-to-refresh.
- **Playback & Media Controls** — Background audio playback, Picture-in-Picture (PiP), sleep timer, playback speed & quality controls, swipe gestures including fullscreen swipe handling, H.264 preference, autoplay disable, a pinnable Loop toolbar button, an option to open and resume the queue on launch, customizable Android media notification buttons, and iOS lock screen Previous/Next buttons.
- **Ad Blocking & SponsorBlock** — Blocks YouTube ads and skips sponsored segments, with document-start script injection on Android, ad-wait recovery, and a User-Agent Chrome version matched to the Android WebView.
- **Distraction-Free & Customization** — Hide Shorts, mix playlists, home feed, comments, community posts, or end screens; anti-clickbait thumbnails; channel/keyword blocklist (including community posts and polls); custom CSS user styles and userscripts.
- **Library, History & Feeds** — Local bookmarks with folders, watch history, starred channel RSS/feed updates with background notifications, pull-to-refresh and header refresh for feeds, and CSV/JSON import & export.
- **Downloads** — Video and audio downloads powered by `youtubedl-android` + `ffmpeg` on Android (and native download support on iOS), with a redesigned modal, clipboard paste, and metadata/cover art embedded in Opus audio downloads.
- **iPadOS Support** — Resizable-window toolbar alignment with iPadOS 26 window controls and rotation-safe fullscreen playback.
- **On-Device Translation** — Comment translation using Google ML Kit (included in the Android `full` flavor).
- **Networking & Integrations** — HTTP/SOCKS proxy configuration, Discord Rich Presence activity, system caption style sync, and optional cloud sync via Supabase.
- **Localization** — Supports 18 languages (`de`, `en`, `es`, `fr`, `gl`, `id`, `it`, `ja`, `pl`, `pt`, `pt_BR`, `ru`, `th`, `tr`, `uk`, `vi`, `zh_Hans`, `zh_Hant`).

## App Identity

- **App Name:** `MindTube`
- **URL Scheme:** `mindtube://`
- **Bundle / Package ID:** `com.attajak.mindtube`

## Versioning & Release Notes

- App versions are defined in `package.json`: `version`, `versionCode`, `buildNumber`, and `iosVersion`.
- `CHANGELOG.md` contains the human-readable release history, and [GitHub Releases](https://github.com/attajak/MindTube/releases) powers the in-app changelog feed.
- Android/store release notes live in `metadata/en-US/changelogs/<versionCode>04.txt` (for example, `versionCode` `2` uses `204.txt`), matching the ABI-suffixed version code configured by `plugins/withAndroidPlugin.ts`.

## Android Build Flavors

MindTube defines two Android product flavors under `flavorDimensions "distribution"` in `plugins/withAndroidPlugin.ts` and `modules/mind-tube-view/android/build.gradle`:

- **`full`**: Includes Google ML Kit (`com.google.mlkit:translate` and `com.google.mlkit:language-id`) for on-device comment translation.
- **`foss`**: Excludes proprietary Google ML Kit dependencies; translation APIs return an empty language list / unavailable error.

## Tech Stack

- **Runtime & Package Manager:** Bun
- **Framework:** Expo SDK 58, Expo Router (`typedRoutes: true`), React 19, React Native 0.88.2
- **Styling:** NativeWind v4 + Tailwind CSS v3
- **State & Storage:** `@legendapp/state`, `@tanstack/react-query`, `react-native-mmkv`, `@supabase/supabase-js`
- **i18n:** `i18next` + `react-i18next` + `expo-localization`
- **Native Modules:** `modules/mind-tube-view` and `modules/mind-billing`, plus Expo config plugins in `plugins/`

## Project Structure

- `app/` — Expo Router routes (`_layout.tsx`, `index.tsx`, `+native-intent.ts`, `+not-found.tsx`, `global.css`)
- `components/` — React Native UI components (`header/`, `modal/`, `link/`, `menu/`, `feed/`, `bookmark/`, etc.)
- `content/` — Browser-side TypeScript injected into the WebView (bundled to `assets/scripts/main.bjs`)
- `lib/` — Shared utilities, queries, sync, notifications, URL/intent helpers, and unit tests (`*.test.ts`)
- `states/` — `@legendapp/state` stores persisted via MMKV
- `modules/` — Local Expo native modules (`mind-tube-view`, `mind-billing`)
- `plugins/` — Expo config plugins (`withAndroidPlugin.ts`, `withIosPlugin.ts`)
- `locales/` — i18next translation JSON files
- `assets/` — App icons, splash screen, and generated `assets/scripts/main.bjs`
- `scripts/` — Build and release helper scripts
- `metadata/` — Store release notes (`metadata/en-US/changelogs/`)
- `test/` — Bun test preload (`test/setup.ts`)

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/)
- Android Studio / Android SDK (for Android native builds) or Xcode (for iOS native builds)

### Install & Build WebView Bundle

```shell
bun install
```

`postinstall` automatically runs `bun run bundle` to compile `content/main.ts` into `assets/scripts/main.bjs`. Whenever you edit files in `content/`, rebuild the bundle:

```shell
# One-off build
bun run bundle

# Watch mode during development
bun run dev
```

### Run the App

```shell
# Start Expo dev server
bun start

# Prebuild native Android project
bun run prebuild

# Run Android (fullDebug variant)
bun run android

# Run iOS
bun run ios

# Build Android preview with EAS
bun run eas:build:preview
```

For iOS downloads, prepare the bundled yt-dlp/Python frameworks before building with Xcode:

```shell
bash scripts/prepare-ios-ytdlp.sh
```

### Testing, Linting & Typechecking

```shell
# Run unit tests
bun test

# Lint
bun run lint

# TypeScript check
bunx tsc --noEmit

# Inspect public Expo config
bunx expo config --type public
```
