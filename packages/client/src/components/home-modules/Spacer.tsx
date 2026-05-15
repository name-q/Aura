import React from 'react';
import type { SpacerConfig } from './types';

interface Props {
  config: SpacerConfig;
}

const Spacer: React.FC<Props> = ({ config }) => {
  return <div style={{ height: config.height }} aria-hidden="true" />;
};

export default Spacer;
