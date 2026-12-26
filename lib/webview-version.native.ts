import MindTubeViewModule from '@/modules/mind-tube-view'

// Read once: Android restarts the app when its WebView is updated.
export const webviewChromeVersion: number | null = MindTubeViewModule.getWebViewChromeVersion?.() ?? null
