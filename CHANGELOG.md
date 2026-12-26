# Changelog

All notable changes to MindTube are documented here. Release notes are also published to [GitHub Releases](https://github.com/attajak/MindTube/releases), which powers the in-app changelog.

## v0.2.0 — 2026-12-26

### Features

- Add pull-to-refresh and a refresh button to Feeds, and retry failed feeds sooner
- Add a pinnable Loop toolbar button and an option to hide the Download button
- Add a setting to start autoplaying from the queue on launch
- Redesign the download modal with clipboard paste support and clearer download status
- Embed metadata and cover art in Opus downloads
- Apply the channel blocklist to community posts and polls
- Show Previous/Next on the iOS lock screen instead of skip buttons
- Keep the toolbar clear of iPadOS window controls and keep iPad fullscreen open on rotation
- Block ads more reliably on Android by injecting the content script at document start
- Match the user agent Chrome version to the WebView on Android
- Speed up video start by handling YouTube's ad wait and recommended-video links

### Fixes

- Fix download folder label, Clear all layout, and Opus covers on Android
- Fix invisible input text in cookie and sleep timer dialogs
- Keep Like/Dislike buttons visible when hiding the Ask button
- Fix Save to Photos crash and iOS TestFlight Python framework packaging
- Update translations
