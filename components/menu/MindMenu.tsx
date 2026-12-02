import { ReactNode } from 'react'

export interface Item {
  label: string
  handler: () => void
  icon?: ReactNode
  systemImage?: string
  disabled?: boolean
  description?: string
  kind?: 'item' | 'label' | 'separator'
  meta?: ReactNode
  metaLabel?: string
}

export const MindMenu: React.FC<{
  trigger: ReactNode
  items: Item[]
  triggerColor?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
}> = ({ trigger }) => {
  return <>{trigger}</>
}
