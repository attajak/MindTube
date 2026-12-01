import { registerWebModule, NativeModule } from 'expo'

class MindTubeViewModule extends NativeModule {
  setSettings() {}

  extractTakeoutCsvFiles() {
    throw new Error('extractTakeoutCsvFiles is only available on Android')
  }

  async setSleepTimer() {
    throw new Error('sleep timer is only available on Android')
  }

  async clearSleepTimer() {
    throw new Error('sleep timer is only available on Android')
  }

  async getSleepTimerRemainingMs() {
    return null
  }

  getSystemCaptionStyle() {
    return null
  }
}

export default registerWebModule(MindTubeViewModule, 'MindTubeViewModule')
