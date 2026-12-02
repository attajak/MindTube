import { pushToast } from '@/states/toast'

export function showToast(msg: string) {
  pushToast(msg)
}
