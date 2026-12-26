import { expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { intercept } from '../content/intercept'

it('filters XHR before early listeners read it, supports JSON and reuse, and preserves open arguments', () => {
  class FakeXHR {
    readyState = 0
    status = 200
    responseType = ''
    payload: any
    onreadystatechange?: () => void
    args: any[] = []
    sent: any
    send(body: any) { this.sent = body }
    get response() { return this.responseType === 'json' ? this.payload : JSON.stringify(this.payload) }
    get responseText() {
      if (this.responseType === 'json') throw new Error('InvalidStateError')
      return JSON.stringify(this.payload)
    }
    open(...args: any[]) { this.args = args; this.readyState = 1 }
    complete(payload: any) { this.payload = payload; this.readyState = 4; this.onreadystatechange?.() }
  }
  const globals = ['window', 'location', 'XMLHttpRequest'] as const
  const saved = globals.map((key) => Object.getOwnPropertyDescriptor(globalThis, key))
  const originalFetch = globalThis.fetch
  const win: any = { MindTubeNoAdRequests: true, MindTube: { getSettings: () => ({ blockAds: true }), shortsHidden: true } }
  try {
    Object.assign(globalThis, { window: win, location: { origin: 'https://m.youtube.com' }, XMLHttpRequest: FakeXHR })
    intercept()
    const short = { shortsLockupViewModel: { entityId: 'short' } }
    win.MindTube.shortsHidden = false
    win.ytInitialData = { contents: [short] }
    expect(win.ytInitialData.contents).toEqual([short])
    win.MindTube.shortsHidden = true
    win.ytInitialData = { contents: [short] }
    expect(win.ytInitialData.contents).toEqual([])
    const xhr = new FakeXHR()
    let observed: any
    xhr.onreadystatechange = () => { observed = xhr.response }
    xhr.open('POST', '/youtubei/v1/player', false, 'user', 'password')
    expect(xhr.args).toEqual(['POST', '/youtubei/v1/player', false, 'user', 'password'])
    xhr.send('{"videoId":"first"}')
    expect(JSON.parse(xhr.sent).params).toBe('oAEBogYBLg')
    xhr.complete({ adPlacements: [{}], videoDetails: { videoId: 'first' } })
    expect(JSON.parse(observed)).toEqual({ videoDetails: { videoId: 'first' } })
    expect(xhr.responseText).toBe(observed)

    xhr.open('POST', '/youtubei/v1/player')
    xhr.responseType = 'json'
    xhr.complete({ adSlots: [{}], videoDetails: { videoId: 'second' } })
    expect(observed).toEqual({ videoDetails: { videoId: 'second' } })
    expect(xhr.response).toBe(observed)
    expect(() => xhr.responseText).toThrow('InvalidStateError')

    xhr.open('GET', '/unrelated')
    xhr.send('{"params":"keep"}')
    expect(JSON.parse(xhr.sent).params).toBe('keep')
    xhr.complete({ adSlots: [{}], untouched: true })
    expect(observed).toEqual({ adSlots: [{}], untouched: true })

    win.MindTube.getSettings = () => ({ blockAds: false })
    xhr.open('POST', '/youtubei/v1/player')
    xhr.send('{"params":"keep"}')
    expect(JSON.parse(xhr.sent).params).toBe('keep')
    xhr.complete({ adPlacements: [{}] })
    expect(observed.adPlacements).toHaveLength(1)
    // Only the explicit gate enables the request changes, not the legacy
    // isAndroid flag (which is also set on iOS).
    win.MindTube.getSettings = () => ({ blockAds: true })
    win.isAndroid = true
    win.MindTubeNoAdRequests = false
    xhr.open('POST', '/youtubei/v1/player')
    xhr.send('{"params":"original"}')
    expect(JSON.parse(xhr.sent).params).toBe('original')
  } finally {
    globals.forEach((key, i) => {
      if (saved[i]) Object.defineProperty(globalThis, key, saved[i]!)
      else delete (globalThis as any)[key]
    })
    globalThis.fetch = originalFetch
  }
})

it('seeds the saved Shorts preference before content initialization on each shell', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
  const app = read('../components/page/MainPageContent.tsx')
  expect(app).toContain('window.MindTubeHideShorts = ${settings$.hideShorts.get()')
  expect(app).toContain('window.MindTubeHideShorts = ${hideShorts')
  expect(read('../content/mindtube.ts')).toContain('shortsHidden: window.MindTubeHideShorts !== false')
})

it('still filters when the page declared its data before the script ran', () => {
  class FakeXHR {
    get response() { return '' }
    get responseText() { return '' }
    open() {}
    send() {}
  }
  const globals = ['window', 'location', 'XMLHttpRequest'] as const
  const saved = globals.map((key) => Object.getOwnPropertyDescriptor(globalThis, key))
  const originalFetch = globalThis.fetch
  const originalError = console.error
  const win: any = { MindTube: { getSettings: () => ({ blockAds: true }), shortsHidden: true } }
  // What a top-level `var` leaves behind: writable, but not configurable.
  const declare = (key: string, value: any) =>
    Object.defineProperty(win, key, { value, writable: true, enumerable: true, configurable: false })
  declare('ytInitialData', { contents: [{ shortsLockupViewModel: { entityId: 'short' } }] })
  declare('ytInitialPlayerResponse', { adPlacements: [{}], videoDetails: { videoId: 'a' } })
  declare(
    'ytInitialReelWatchSequenceResponse',
    JSON.stringify({ entries: [{ command: { reelWatchEndpoint: { adClientParams: { isAd: true } } } }] }),
  )
  const xhrOpen = FakeXHR.prototype.open
  try {
    console.error = () => {}
    Object.assign(globalThis, { window: win, location: { origin: 'https://m.youtube.com' }, XMLHttpRequest: FakeXHR })
    expect(() => intercept()).not.toThrow()
    expect(win.ytInitialData.contents).toEqual([])
    expect(win.ytInitialPlayerResponse).toEqual({ videoDetails: { videoId: 'a' } })
    expect(JSON.parse(win.ytInitialReelWatchSequenceResponse).entries).toEqual([])
    expect(win.fetch).toBeFunction()
    expect(FakeXHR.prototype.open).not.toBe(xhrOpen)
  } finally {
    console.error = originalError
    globals.forEach((key, i) => {
      if (saved[i]) Object.defineProperty(globalThis, key, saved[i]!)
      else delete (globalThis as any)[key]
    })
    globalThis.fetch = originalFetch
  }
})
