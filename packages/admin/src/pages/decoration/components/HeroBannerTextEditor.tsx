import React from 'react';
import { Input, Button } from 'antd';
import { PictureOutlined } from '@ant-design/icons';
import type { HeroBannerTextModule } from '../types';
import LinkConfigPicker from './LinkConfigPicker';
import ImagePicker, { useImagePicker } from '@/components/ImagePicker';

interface Props {
  module: HeroBannerTextModule;
  onChange: (module: HeroBannerTextModule) => void;
}

const HeroBannerTextEditor: React.FC<Props> = ({ module, onChange }) => {
  const { config } = module;
  const { open, pickerProps } = useImagePicker();

  const updateConfig = (patch: Partial<typeof config>) => {
    onChange({ ...module, config: { ...config, ...patch } });
  };

  return (
    <div className="editor-section">
      {/* 标题 */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>标题</div>
        <Input
          size="small"
          placeholder="主标题文字"
          value={config.heading}
          onChange={(e) => updateConfig({ heading: e.target.value })}
        />
      </div>

      {/* 描述 */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>描述</div>
        <Input.TextArea
          size="small"
          rows={3}
          placeholder="描述文字"
          value={config.description}
          onChange={(e) => updateConfig({ description: e.target.value })}
        />
      </div>

      {/* 主按钮 */}
      <div style={{ marginBottom: 12, padding: 12, background: '#fafafa', borderRadius: 8 }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>主按钮（黑底白字）</div>
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>按钮文字</div>
          <Input
            size="small"
            placeholder="如：立即探索"
            value={config.primaryBtnText}
            onChange={(e) => updateConfig({ primaryBtnText: e.target.value })}
          />
        </div>
        <div>
          <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>跳转链接</div>
          <LinkConfigPicker
            value={config.primaryBtnLink}
            onChange={(link) => updateConfig({ primaryBtnLink: link })}
          />
        </div>
      </div>

      {/* 次按钮 */}
      <div style={{ marginBottom: 12, padding: 12, background: '#fafafa', borderRadius: 8 }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>次按钮（边框样式）</div>
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>按钮文字</div>
          <Input
            size="small"
            placeholder="如：了解方案"
            value={config.secondaryBtnText}
            onChange={(e) => updateConfig({ secondaryBtnText: e.target.value })}
          />
        </div>
        <div>
          <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>跳转链接</div>
          <LinkConfigPicker
            value={config.secondaryBtnLink}
            onChange={(link) => updateConfig({ secondaryBtnLink: link })}
          />
        </div>
      </div>

      {/* 右侧图片 */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>右侧图片</div>
        <div style={{ display: 'flex', gap: 6 }}>
          <Input
            size="small"
            placeholder="图片URL"
            value={config.image}
            onChange={(e) => updateConfig({ image: e.target.value })}
            style={{ flex: 1 }}
          />
          <Button
            size="small"
            icon={<PictureOutlined />}
            onClick={() => open((url) => updateConfig({ image: url }))}
          />
        </div>
        {config.image && (
          <div style={{ marginTop: 6 }}>
            <img
              src={config.image}
              alt="预览"
              style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8 }}
            />
          </div>
        )}
      </div>

      <ImagePicker {...pickerProps} />
    </div>
  );
};

export default HeroBannerTextEditor;
