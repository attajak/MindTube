import { mindtubeSettingsEvent } from './mindtube'

// On iOS the lock screen and Control Center draw their buttons from the page's
// Media Session, not from the app's MPRemoteCommandCenter: WebKit publishes its
// own command set, and YouTube registers 10s seekbackward/seekforward handlers,
// which take the slots beside play. The previous/next track buttons only show
// once those are gone, so the media button settings are applied here: YouTube's
// seek handlers are withheld while their button is off, and the track handlers
// go to the app's own MindTube.prev/next, which also know the app's queue.

type Handler = ((details: unknown) => void) | null
type ButtonSettings = { prev: boolean; next: boolean; rewind: boolean; forward: boolean }

const readButtons = (): ButtonSettings => {
  const settings = (window.MindTube?.getSettings?.() || window.MindTubeInitialSettings || {}) as Record<string, unknown>
  return {
    prev: settings.showMediaNotificationPrevButton !== false,
    next: settings.showMediaNotificationNextButton !== false,
    rewind: settings.showMediaNotificationRewindButton !== false,
    forward: settings.showMediaNotificationForwardButton !== false,
  }
}

export function installIOSMediaSession() {
  const session = navigator.mediaSession as any
  if (!window.MindTubeIOS || !session?.setActionHandler || session.__mindIOSButtons) {
    return
  }
  // Same as guardMediaSessionHandlers: a collected wrapper would come back
  // without the patch below.
  ;(window as any).__mindIOSMediaSession = session
  session.__mindIOSButtons = true

  const original = session.setActionHandler.bind(session)
  const pageHandlers: Record<string, Handler> = {}

  const prev = () => (window.MindTube as any)?.prev?.()
  const next = () => (window.MindTube as any)?.next?.()

  const apply = () => {
    const buttons = readButtons()
    const set = (action: string, handler: Handler) => {
      try {
        original(action, handler)
      } catch {}
    }
    set('seekbackward', buttons.rewind ? (pageHandlers.seekbackward ?? null) : null)
    set('seekforward', buttons.forward ? (pageHandlers.seekforward ?? null) : null)
    set('previoustrack', buttons.prev ? prev : null)
    set('nexttrack', buttons.next ? next : null)
  }

  session.setActionHandler = (action: string, handler: Handler) => {
    if (action === 'seekbackward' || action === 'seekforward' || action === 'previoustrack' || action === 'nexttrack') {
      pageHandlers[action] = handler
      apply()
      return
    }
    return original(action, handler)
  }

  window.addEventListener(mindtubeSettingsEvent, apply)
  apply()
}
