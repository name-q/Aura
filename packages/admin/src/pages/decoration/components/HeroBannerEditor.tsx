import React from 'react';
import { Input, Switch, InputNumber, Button } from 'antd';
import { PlusOutlined, DeleteOutlined, PictureOutlined } from '@ant-design/icons';
import type { HeroBannerModule, HeroBannerSlide } from '../types';
import LinkConfigPicker from './LinkConfigPicker';
import ImageRadiusPicker from './ImageRadiusPicker';
import ImagePicker, { useImagePicker } from '@/components/ImagePicker';

interface Props {
  module: HeroBannerModule;
  onChange: (module: HeroBannerModule) => void;
}

const HeroBannerEditor: React.FC<Props> = ({ module, onChange }) => {
  const { config } = module;
  const { open, pickerProps } = useImagePicker();

  const updateConfig = (patch: Partial<typeof config>) => {
    onChange({ ...module, config: { ...config, ...patch } });
  };

  const updateSlide = (id: string, patch: Partial<HeroBannerSlide>) => {
    const slides = config.slides.map((s) => (s.id === id ? { ...s, ...patch } : s));
    updateConfig({ slides });
  };

  const addSlide = () => {
    const newSlide: HeroBannerSlide = {
      id: crypto.randomUUID(),
      image: '',
      title: '',
      subtitle: '',
      ctaText: '立即选购',
      ctaLink: { type: 'none', value: '' },
      imageRadius: 'none',
    };
    updateConfig({ slides: [...config.slides, newSlide] });
  };

  const removeSlide = (id: string) => {
    updateConfig({ slides: config.slides.filter((s) => s.id !== id) });
  };

  return (
    <div className="editor-section">
      {/* 全局设置 */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 500 }}>自动轮播</span>
          <Switch
            size="small"
            checked={config.autoPlay}
            onChange={(v) => updateConfig({ autoPlay: v })}
          />
        </div>
        {config.autoPlay && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, color: '#999' }}>间隔</span>
            <InputNumber
              size="small"
              min={2}
              max={15}
              value={config.interval}
              onChange={(v) => updateConfig({ interval: v || 5 })}
              style={{ width: 70 }}
            />
            <span style={{ fontSize: 12, color: '#999' }}>秒</span>
          </div>
        )}
      </div>

      {/* 幻灯片列表 */}
      <div style={{ marginBottom: 8, fontSize: 13, fontWeight: 500 }}>幻灯片 ({config.slides.length})</div>
      {config.slides.map((slide, idx) => (
        <div
          key={slide.id}
          style={{
            border: '1px solid #f0f0f0',
            borderRadius: 8,
            padding: 12,
            marginBottom: 12,
            background: '#fafafa',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: '#666' }}>#{idx + 1}</span>
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={() => removeSlide(slide.id)}
              disabled={config.slides.length <= 1}
            />
          </div>

          {/* 图片 */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>背景图片</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <Input
                size="small"
                placeholder="图片URL"
                value={slide.image}
                onChange={(e) => updateSlide(slide.id, { image: e.target.value })}
                style={{ flex: 1 }}
              />
              <Button
                size="small"
                icon={<PictureOutlined />}
                onClick={() => open((url) => updateSlide(slide.id, { image: url }))}
              />
            </div>
            {slide.image && (
              <div style={{ marginTop: 6 }}>
                <img
                  src={slide.image}
                  alt="预览"
                  style={{
                    width: '100%',
                    height: 80,
                    objectFit: 'cover',
                    borderRadius: slide.imageRadius === 'full' ? '50%' : slide.imageRadius === 'large' ? 16 : slide.imageRadius === 'small' ? 4 : slide.imageRadius === 'medium' ? 8 : 0,
                  }}
                />
              </div>
            )}
          </div>

          {/* 图片圆角 */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>图片圆角</div>
            <ImageRadiusPicker
              value={slide.imageRadius || 'none'}
              onChange={(v) => updateSlide(slide.id, { imageRadius: v })}
            />
          </div>

          {/* 标题 */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>标题</div>
            <Input
              size="small"
              placeholder="主标题"
              value={slide.title}
              onChange={(e) => updateSlide(slide.id, { title: e.target.value })}
            />
          </div>

          {/* 描述 */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>描述</div>
            <Input.TextArea
              size="small"
              rows={2}
              placeholder="副标题描述"
              value={slide.subtitle}
              onChange={(e) => updateSlide(slide.id, { subtitle: e.target.value })}
            />
          </div>

          {/* CTA */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>按钮文字</div>
            <Input
              size="small"
              placeholder="CTA按钮文字"
              value={slide.ctaText}
              onChange={(e) => updateSlide(slide.id, { ctaText: e.target.value })}
            />
          </div>

          {/* 跳转 */}
          <div>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>按钮跳转</div>
            <LinkConfigPicker
              value={slide.ctaLink}
              onChange={(link) => updateSlide(slide.id, { ctaLink: link })}
            />
          </div>
        </div>
      ))}

      <Button type="dashed" icon={<PlusOutlined />} block onClick={addSlide}>
        添加幻灯片
      </Button>

      <ImagePicker {...pickerProps} />
    </div>
  );
};

export default HeroBannerEditor;
