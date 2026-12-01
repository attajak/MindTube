import * as React from 'react'
import { MindTubeViewProps } from './MindTubeView.types'

export default function MindTubeView(props: MindTubeViewProps) {
  // @ts-expect-error x
  return <webview {...props} />
}
