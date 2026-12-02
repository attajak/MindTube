import { ReactNode } from 'react'

export interface TabMenuItem {
  label: string
  handler: () => void
  color?: string
  icon?: ReactNode
}

export const TabContextMenu: React.FC<{ children: ReactNode; items: TabMenuItem[] }> = ({ children }) => {
  return <>{children}</>
}
