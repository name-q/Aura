import React from 'react';
import type { SpacerConfig } from './types';

interface Props {
  config: SpacerConfig;
}

const Spacer: React.FC<Props> = ({ config }) => {
  const { height, mobileHeight, backgroundColor } = config;
  const mobile = mobileHeight ?? height;

  return (
    <>
      {/* 移动端 */}
      <div
        className="block md:hidden w-full"
        style={{
          height: mobile,
          backgroundColor: backgroundColor || '#ffffff',
        }}
        aria-hidden="true"
      />
      {/* 桌面端 */}
      <div
        className="hidden md:block w-full"
        style={{
          height,
          backgroundColor: backgroundColor || '#ffffff',
        }}
        aria-hidden="true"
      />
    </>
  );
};

export default Spacer;
