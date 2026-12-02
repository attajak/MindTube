import type { FormatOption, MainClient, UpdateCheckResult } from './main-client.native'

export type { FormatOption, MainClient, UpdateCheckResult }

export const mainClient: MainClient = {
  async clearData() {},
  async toggleInterception() {},
  async listFormats() {
    return { title: '', formats: [] }
  },
  async downloadVideo() {
    throw new Error('Downloads are only supported on native builds')
  },
  async getDownloadsPath() {
    return ''
  },
  async selectFolder() {
    return null
  },
  async openFolder() {},
  async openFile() {},
  async updateYtDlp() {},
  async fetchFeed(url: string) {
    const res = await fetch(url)
    return {
      ok: res.ok,
      status: res.status,
      statusText: res.statusText,
      body: await res.text(),
    }
  },
  async setCookie() {},
  async setBlocklist() {},
  async setBlockAds() {},
  async isUpdateSupported() {
    return false
  },
  async checkForUpdate() {
    return { status: 'not-available' }
  },
  async quitAndInstall() {},
  async discordLogin() {
    return { loggedIn: false }
  },
  async discordLogout() {},
  getDiscordStatus() {
    return { loggedIn: false }
  },
  async setDiscordPlayback() {},
  async setDiscordPresence() {},
  async setProxy() {},
  async setTaskbarControls() {},
}
