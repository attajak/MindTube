import { requireNativeView } from 'expo';
import * as React from 'react';

import { MindTubeViewProps } from './MindTubeView.types';

const NativeView: React.ComponentType<MindTubeViewProps> =
  requireNativeView('MindTubeView');

export default function MindTubeView(props: MindTubeViewProps) {
  return <NativeView {...props} />;
}
