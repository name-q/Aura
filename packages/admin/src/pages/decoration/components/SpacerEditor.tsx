import React from 'react';
import { Slider, InputNumber } from 'antd';
import type { SpacerModule } from '../types';

interface Props {
  module: SpacerModule;
  onChange: (module: SpacerModule) => void;
}

const SpacerEditor: React.FC<Props> = ({ module, onChange }) => {
  const { config } = module;

  const updateHeight = (height: number) => {
    onChange({ ...module, config: { ...config, height } });
  };

  return (
    <div className="editor-section">
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 8 }}>间距高度 (px)</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Slider
            min={8}
            max={200}
            value={config.height}
            onChange={updateHeight}
            style={{ flex: 1 }}
          />
          <InputNumber
            size="small"
            min={8}
            max={200}
            value={config.height}
            onChange={(v) => v && updateHeight(v)}
            style={{ width: 70 }}
          />
        </div>
      </div>
      <div
        style={{
          background: '#f5f5f5',
          border: '1px dashed #d9d9d9',
          borderRadius: 6,
          height: Math.min(config.height, 100),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#bbb',
          fontSize: 11,
        }}
      >
        {config.height}px
      </div>
    </div>
  );
};

export default SpacerEditor;
