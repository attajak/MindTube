# AGENTS.md

Instructions for coding agents working in **MindTube**.

## Project Overview

MindTube is an Expo (SDK 58) / React Native (`0.88.2`) app forked from NouTube. It wraps `m.youtube.com` and `music.youtube.com` in a custom native WebView, injects browser scripts for ad blocking, playback controls, SponsorBlock, and UI customization, and provides local library, history, feed reader, and download features.

- **App Name:** `MindTube`
- **Slug / URL Scheme:** `mindtube` (`mindtube://`, `mindtube:auth`)
- **Bundle / Package ID:** `com.attajak.mindtube` (configured in `app.config.ts`)
- **Entry Point:** `index.js` (registers `lib/i18n`, `lib/feed-notifications`, then `expo-router/entry`)

## Tech Stack

- **Runtime & Package Manager:** Bun (`bun install`, `bun test`, `bun build`)
- **Framework:** Expo 58, Expo Router (`typedRoutes: true`), React 19, React Native 0.88.2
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
- `metadata/` — Store release notes (`metadata/en-US/changelogs/<versionCode>04.txt`)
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
- **Document-start injection:** On Android the content script can run before `<head>`/`<body>` exist (`content/main.ts` uses `whenRootReady`, `pinchToZoom` waits for `DOMContentLoaded`, and early init happens before the observer starts). Guard DOM access accordingly; browser-side settings sync through `window.MindTube` and `mind:settings`.
- **App identity & internal bridge names:** Both user-facing branding (`MindTube`, `mindtube://`, `mindtube:auth`, `com.attajak.mindtube`) and internal WebView/native bridge identifiers (`window.MindTube`, `MindTubeViewModule`, `mind:settings`, `--mind-*` CSS variables, `modules/mind-tube-view`, `modules/mind-billing`) use MindTube naming — keep both sides of the bridge consistent.
- **Platform-specific files:** Native vs. web/desktop code is split using `.native.ts(x)`, `.android.tsx`, and `.ios.ts` extensions.
- **Omitted upstream workspaces:** Unlike upstream NouTube, `MindTube` does not include `desktop/`, `extension/`, `flatpak/`, or `fastlane/`. Non-native fallback files (`lib/main-client.ts`, `components/menu/MindMenu.tsx`, `components/menu/TabContextMenu.tsx`, `lib/toast.ts`, `content/types.ts`) use local mobile-safe stubs/types with no `../desktop`, `electron`, or desktop-UI dependencies.
- **Android flavors:** `plugins/withAndroidPlugin.ts` and `modules/mind-tube-view/android/build.gradle` define `full` (with Google ML Kit translation) and `foss` (without ML Kit) under `flavorDimensions "distribution"`. `bun run android` targets `fullDebug`.
- **iOS native media & window controls:** `modules/mind-tube-view/ios/MindNowPlaying.swift` owns lock screen/Control Center commands and is configured from `MindSettings.swift` via `setSettings`; `content/ios-media-session.ts` applies the lock screen button toggles to YouTube's Media Session handlers; `MindWindowControls.swift` reports iPadOS 26 window-control insets through the `windowControls` event and `getWindowControlsInsets()`.
- **Versioning & release notes:** Keep `package.json` fields `version`, `versionCode`, `buildNumber`, and `iosVersion` in sync for a release. Add the user-facing summary to `CHANGELOG.md` and the store/release notes to `metadata/en-US/changelogs/<versionCode>04.txt`. The in-app changelog reads the GitHub Releases feed at `https://github.com/attajak/MindTube/releases.atom`.
- **Testing:** `bunfig.toml` preloads `test/setup.ts` to stub `react-native` and `react-native-mmkv` for `bun test`. If an upstream reference checkout exists under `NouTube/`, exclude it with `bun test --path-ignore-patterns='NouTube/**'` and exclude it from `tsc` checks.

<!-- BEGIN EXPO AGENT CLI MANAGED BLOCK -->
<!-- Generated by `npx @expo/agent-cli agents:setup`. Everything inside the markers is overwritten on the next run. -->

## Expo project

- Project: mindtube
- SDK: 58.1.5
- Native: CNG (no native directories; they are generated by `npx expo prebuild`)
- Expo Go: not compatible (8 reasons; needs a development build, run `npx @expo/agent-cli status --json` for the details)
- Dev client: `expo-dev-client` is not installed

## Commands

Prefer these over the raw `expo` commands: they answer in a shape an agent can parse, and most of them take `--json` for the machine-readable form.

- `npx @expo/agent-cli status` — where the project is right now, and what would happen next
- `npx @expo/agent-cli status --json` — the same report as one object, with the raw project probe under `probe`
- `npx @expo/agent-cli status --explain` — the deep dive: which sources changed, whether an update can ship over the air, and whether EAS already has a build for this fingerprint
- `npx @expo/agent-cli status --assert js-only` — a gate on what a change costs: exit 20 when it costs more than the class named, 22 when nothing could be measured, 0 otherwise
- `npx @expo/agent-cli dev --android` — get the app onto that platform's device: it prints the plan, then runs it. The platform flag (--ios, --android, --web) is required; add --plan to print the steps without running them
- `npx @expo/agent-cli start` — `expo start` and nothing else: a dev server no planning may touch
- `npx @expo/agent-cli install <pkg>` — install a package and report what it changes natively
- `npx @expo/agent-cli typecheck` — run the TypeScript compiler of this project as a gate: exit 20 with the diagnostics, exit 0 when there are none. A bundle that builds and an app that does not throw do not cover this.
- `npx @expo/agent-cli runtime:eval <js>` — evaluate JavaScript in the running app
- `npx @expo/agent-cli runtime:errors` — collect the runtime errors of the running app
- `npx @expo/agent-cli navigate <route>` — open a route as a deep link on a device
- `npx @expo/agent-cli runtime:tree` — what is on the screen of the running app, by testID
- `npx @expo/agent-cli runtime:tap <testID>` — tap an element; `--verify` reports what changed
- `npx @expo/agent-cli runtime:type <text> --testID <id>` — type into an input
- `npx @expo/agent-cli skills:list` — the agent skills the installed packages ship
- `npx @expo/agent-cli new <dir>` / `npx @expo/agent-cli deploy` — create a project headlessly / deploy web and native
- `npx @expo/agent-cli smoke --android` — the whole gate in one command: the dev server bundles, the app is up, and nothing threw

Agent skills of the installed packages are linked into `.claude/skills`, `.agents/skills`. Rerun `npx @expo/agent-cli agents:setup` after installing a package.

Commands end with a `Suggested next:` section — suggested follow-up commands, not required steps. Run one only when it serves your current goal.
<!-- END EXPO AGENT CLI MANAGED BLOCK -->
