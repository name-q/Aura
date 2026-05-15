import React from 'react';
import { Slider, InputNumber, ColorPicker } from 'antd';
import type { SpacerModule } from '../types';

interface Props {
  module: SpacerModule;
  onChange: (module: SpacerModule) => void;
}

const SpacerEditor: React.FC<Props> = ({ module, onChange }) => {
  const { config } = module;

  const updateConfig = (patch: Partial<typeof config>) => {
    onChange({ ...module, config: { ...config, ...patch } });
  };

  return (
    <div className="editor-section">
      {/* 高度 */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 8 }}>间距高度 (px)</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Slider
            min={8}
            max={200}
            value={config.height}
            onChange={(v) => updateConfig({ height: v })}
            style={{ flex: 1 }}
          />
          <InputNumber
            size="small"
            min={8}
            max={200}
            value={config.height}
            onChange={(v) => v && updateConfig({ height: v })}
            style={{ width: 70 }}
          />
        </div>
      </div>

      {/* 移动端高度 */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 8 }}>移动端高度 (px，留空则与桌面端一致)</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Slider
            min={0}
            max={200}
            value={config.mobileHeight ?? 0}
            onChange={(v) => updateConfig({ mobileHeight: v || undefined })}
            style={{ flex: 1 }}
          />
          <InputNumber
            size="small"
            min={0}
            max={200}
            value={config.mobileHeight ?? undefined}
            placeholder="同上"
            onChange={(v) => updateConfig({ mobileHeight: v || undefined })}
            style={{ width: 70 }}
          />
        </div>
      </div>

      {/* 背景颜色 */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 8 }}>背景颜色</div>
        <ColorPicker
          value={config.backgroundColor || '#ffffff'}
          onChange={(_, hex) => updateConfig({ backgroundColor: hex })}
          showText
          presets={[
            {
              label: '常用',
              colors: ['#ffffff', '#f9f9f9', '#f3f3f4', '#eeeeee', '#e2e2e2', '#000000', 'transparent'],
            },
          ]}
        />
      </div>

      {/* 预览 */}
      <div style={{ marginTop: 12 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>预览</div>
        <div
          style={{
            background: config.backgroundColor || '#ffffff',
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
          {config.height}px{config.mobileHeight ? ` / 移动端 ${config.mobileHeight}px` : ''}
        </div>
      </div>
    </div>
  );
};

export default SpacerEditor;
