# AGENTS.md

Instructions for coding agents working in **MindTube**.

## Project Overview

MindTube is an Expo (SDK 58) / React Native (`0.88.1`) app forked from NouTube. It wraps `m.youtube.com` and `music.youtube.com` in a custom native WebView, injects browser scripts for ad blocking, playback controls, SponsorBlock, and UI customization, and provides local library, history, feed reader, and download features.

- **App Name:** `MindTube`
- **Slug / URL Scheme:** `mindtube` (`mindtube://`, `mindtube:auth`)
- **Bundle / Package ID:** `com.attajak.mindtube` (configured in `app.config.ts`)
- **Entry Point:** `index.js` (registers `lib/i18n`, `lib/feed-notifications`, then `expo-router/entry`)

## Tech Stack

- **Runtime & Package Manager:** Bun (`bun install`, `bun test`, `bun build`)
- **Framework:** Expo 58, Expo Router (`typedRoutes: true`), React 19, React Native 0.88
- **Styling:** NativeWind v4 + Tailwind CSS v3 (`tailwind.config.js`, `app/global.css`)
- **State & Data:** `@legendapp/state` (`states/`), `@tanstack/react-query`, `react-native-mmkv`, `@supabase/supabase-js`
- **i18n:** `i18next` + `react-i18next` (`locales/`)
- **Native Modules:** Local Expo modules in `modules/mind-tube-view` and `modules/mind-billing`, plus config plugins in `plugins/withAndroidPlugin.ts` and `plugins/withIosPlugin.ts`

## Directory Structure

- `app/` — Expo Router routes (`_layout.tsx`, `index.tsx`, `+native-intent.ts`, `+not-found.tsx`, `global.css`)
- `components/` — React Native UI components (`header/`, `modal/`, `link/`, `menu/`, `feed/`, `bookmark/`, etc.)
- `content/` — Browser-side TypeScript injected into the YouTube WebView (bundled to `assets/scripts/main.bjs`)
- `lib/` — Shared utilities, queries, sync, notifications, URL/intent helpers, and unit tests (`*.test.ts`)
- `states/` — `@legendapp/state` stores persisted via MMKV
- `modules/` — Local Expo native modules (`mind-tube-view`, `mind-billing`)
- `plugins/` — Expo config plugins for Android & iOS prebuild
- `locales/` — Translation JSON files
- `assets/` — App icons, splash screen, and generated `assets/scripts/main.bjs`
- `scripts/` — Build/release helper scripts
- `test/` — Bun test preload (`test/setup.ts` mocks `react-native` and `react-native-mmkv`)

## Common Commands

```shell
# Install dependencies
bun install

# Build the injected WebView script bundle (required after editing content/)
bun run bundle

# Watch and rebuild content/main.ts in dev
bun run dev

# Start Expo dev server
bun start

# Prebuild native Android project
bun run prebuild

# Run native builds (requires Android SDK / Xcode)
bun run android
bun run ios

# Build Android preview with EAS
bun run eas:build:preview

# Verify Expo config
bunx expo config --type public

# Run unit tests
bun test

# Lint & typecheck
bun run lint
bunx tsc --noEmit
```

## Conventions & Gotchas

- **Injected script bundle:** `assets/scripts/main.bjs` is gitignored and loaded by Metro as a `.bjs` asset (`metro.config.js`). Always run `bun run bundle` after modifying files in `content/`.
- **App identity & internal bridge names:** Both user-facing branding (`MindTube`, `mindtube://`, `mindtube:auth`, `com.attajak.mindtube`) and internal WebView/native bridge identifiers (`window.MindTube`, `MindTubeViewModule`, `mind:settings`, `--mind-*` CSS variables, `modules/mind-tube-view`, `modules/mind-billing`) use MindTube naming — keep both sides of the bridge consistent.
- **Platform-specific files:** Native vs. web/desktop code is split using `.native.ts(x)`, `.android.tsx`, and `.ios.ts` extensions.
- **Omitted upstream workspaces:** Unlike upstream NouTube, `MindTube` does not include `desktop/`, `extension/`, `flatpak/`, or `fastlane/`. Non-native fallback files (`lib/main-client.ts`, `components/menu/MindMenu.tsx`, `components/menu/TabContextMenu.tsx`, `lib/toast.ts`, `content/types.ts`) use local mobile-safe stubs/types with no `../desktop`, `electron`, or desktop-UI dependencies.
- **Android flavors:** `plugins/withAndroidPlugin.ts` and `modules/mind-tube-view/android/build.gradle` define `full` (with Google ML Kit translation) and `foss` (without ML Kit) under `flavorDimensions "distribution"`. `bun run android` targets `fullDebug`.
- **Testing:** `bunfig.toml` preloads `test/setup.ts` to stub `react-native` and `react-native-mmkv` for `bun test`.
