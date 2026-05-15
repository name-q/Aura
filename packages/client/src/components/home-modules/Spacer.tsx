import React from 'react';
import type { SpacerConfig } from './types';

interface Props {
  config: SpacerConfig;
}

const Spacer: React.FC<Props> = ({ config }) => {
  const { height, backgroundColor } = config;

  return (
    <div
      className="w-full"
      style={{
        height,
        backgroundColor: backgroundColor || '#ffffff',
      }}
      aria-hidden="true"
    />
  );
};

export default Spacer;
