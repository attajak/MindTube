import type { ElectronAPI } from '@electron-toolkit/preload'

interface MindTubeI {
  onMessage: (payload: string) => void
  notify: (title: string, author: string, seconds: number, thumbnail: string) => void
  notifyProgress: (playing: boolean, pos: number) => void
  // Added in app 0.6.8; guard before calling so older shells keep working.
  // They take window.MindTubeToken, which only the main frame is given.
  setBrightness?: (token: string, value: number) => void
  getBrightness?: (token: string) => number
  getVolumeSteps?: (token: string) => number
  getVolumeIndex?: (token: string) => number
  setVolumeIndex?: (token: string, index: number) => void
  canAutoResume?: (token: string) => boolean
  setPictureInPictureVideo?: (token: string, width: number, height: number) => void
}

declare global {
  interface Window {
    _lact: number
    isAndroid: boolean
    MindTubeIOS?: boolean
    MindTubeInitialSettings?: Record<string, unknown>
    MindTubeHideShorts?: boolean
    // False on shells without yt-dlp (iOS); undefined means downloads are fine.
    MindTubeDownloads?: boolean
    MindTubeBlocklist?: import('../lib/blocklist').BlocklistSnapshot
    MindTubeUserStyles?: import('../lib/user-styles').UserStylesSnapshot
    MindTubeI: MindTubeI
    MindTubeToken?: string
    // Real app visibility fed by MindTubeView.onWindowVisibilityChanged; the
    // page itself always reports "visible" (see MindWebView).
    MindTubeBackground?: boolean
    MindTubePip?: boolean
    // Timestamp of the last explicit fullscreen request; see content/player.ts.
    MindTubeFsIntent?: number
    MindTube: any
    trustedTypes: any
    electron: ElectronAPI
  }
}
