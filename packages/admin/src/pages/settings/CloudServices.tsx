import React, { useState, useEffect, useCallback } from 'react';
import { Switch, App, Spin } from 'antd';
import { MessageOutlined, CloudUploadOutlined, DatabaseOutlined, CloudServerOutlined, RobotOutlined } from '@ant-design/icons';
import {
  getCloudServices,
  updateSmsConfig,
  updateOssConfig,
  updateAiConfig,
  CloudServiceData,
} from '@/services/cloudService';
import OssConfigModal from './OssConfigModal';
import SmsConfigModal from './SmsConfigModal';
import AiConfigModal from './AiConfigModal';
import './CloudServices.less';

const CloudServices: React.FC = () => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<CloudServiceData | null>(null);
  const [ossModalOpen, setOssModalOpen] = useState(false);
  const [smsModalOpen, setSmsModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [switchLoading, setSwitchLoading] = useState<'sms' | 'oss' | 'ai' | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await getCloudServices();
      setData(res.data);
    } catch {
      message.error('获取云服务配置失败');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSmsSwitch = async (checked: boolean) => {
    if (!data?.sms.config && checked) {
      message.warning('请先完成 SMS 配置');
      setSmsModalOpen(true);
      return;
    }
    setSwitchLoading('sms');
    try {
      await updateSmsConfig({ enabled: checked });
      message.success(checked ? 'SMS 服务已启用' : 'SMS 服务已关闭');
      fetchData();
    } catch {
      message.error('操作失败');
    } finally {
      setSwitchLoading(null);
    }
  };

  const handleOssSwitch = async (checked: boolean) => {
    if (!data?.oss.config && checked) {
      message.warning('请先完成 OSS 配置');
      setOssModalOpen(true);
      return;
    }
    setSwitchLoading('oss');
    try {
      await updateOssConfig({ enabled: checked });
      message.success(checked ? 'OSS 服务已启用' : 'OSS 服务已关闭');
      fetchData();
    } catch {
      message.error('操作失败');
    } finally {
      setSwitchLoading(null);
    }
  };

  const handleAiSwitch = async (checked: boolean) => {
    if (!data?.ai.configured && checked) {
      message.warning('请先完成 AI 配置');
      setAiModalOpen(true);
      return;
    }
    setSwitchLoading('ai');
    try {
      await updateAiConfig({ enabled: checked });
      message.success(checked ? 'AI 服务已启用' : 'AI 服务已关闭');
      fetchData();
    } catch {
      message.error('操作失败');
    } finally {
      setSwitchLoading(null);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  const smsEnabled = data?.sms.enabled || false;
  const smsConfigured = !!data?.sms.config;
  const ossEnabled = data?.oss.enabled || false;
  const ossConfigured = !!data?.oss.config;
  const aiEnabled = data?.ai?.enabled || false;
  const aiConfigured = data?.ai?.configured || false;

  return (
    <div className="cloud-services-page">
      <div className="page-header">
        <h2>云服务设置</h2>
        <p className="page-desc">管理连接到 Aura Enterprise 的第三方云基础架构及通信服务。</p>
      </div>

      {/* SMS Section */}
      <div className="service-section">
        <div className="section-header">
          <h3>短信服务 (SMS)</h3>
          <div className="section-divider" />
        </div>
        <div className="service-cards-grid">
          {/* Aliyun SMS Card */}
          <div className="service-card">
            <div className="card-header">
              <div className="card-info">
                <div className="card-icon">
                  <MessageOutlined />
                </div>
                <div className="card-titles">
                  <h4>阿里云 SMS</h4>
                  <div className="card-provider">ALIYUN CLOUD</div>
                </div>
              </div>
              <Switch
                size="small"
                checked={smsEnabled}
                onChange={handleSmsSwitch}
                loading={switchLoading === 'sms'}
              />
            </div>
            <div className="card-status">
              <span className={`status-dot ${smsEnabled ? 'active' : ''}`} />
              <span className="status-text">
                {smsEnabled ? '服务运行中' : smsConfigured ? '已配置未启用' : '未配置'}
              </span>
            </div>
            <div className="card-footer">
              <span className="card-tag">国内/国际短信</span>
              <button className="card-action-btn" onClick={() => setSmsModalOpen(true)}>
                编辑配置
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* OSS Section */}
      <div className="service-section">
        <div className="section-header">
          <h3>对象存储 (Object Storage)</h3>
          <div className="section-divider" />
        </div>
        <div className="service-cards-grid">
          {/* Aliyun OSS Card */}
          <div className="service-card">
            <div className="card-header">
              <div className="card-info">
                <div className="card-icon">
                  <CloudUploadOutlined />
                </div>
                <div className="card-titles">
                  <h4>阿里云 OSS</h4>
                  <div className="card-provider">ALIYUN CLOUD</div>
                </div>
              </div>
              <Switch
                size="small"
                checked={ossEnabled}
                onChange={handleOssSwitch}
                loading={switchLoading === 'oss'}
              />
            </div>
            <div>
              <div className="card-status">
                <span className={`status-dot ${ossEnabled ? 'active' : ''}`} />
                <span className="status-text">
                  {ossEnabled ? '服务运行中' : ossConfigured ? '已配置未启用' : '未配置'}
                </span>
              </div>
              {ossConfigured && data?.oss.config?.bucket && (
                <div className="card-extra">Bucket: {data.oss.config.bucket}</div>
              )}
            </div>
            <div className="card-footer">
              <span className="card-tag">主存储桶</span>
              <button className="card-action-btn" onClick={() => setOssModalOpen(true)}>
                编辑配置
              </button>
            </div>
          </div>

          {/* AWS S3 Placeholder */}
          <div className="service-card placeholder-card">
            <div className="card-header">
              <div className="card-info">
                <div className="card-icon">
                  <DatabaseOutlined />
                </div>
                <div className="card-titles">
                  <h4>AWS S3</h4>
                  <div className="card-provider">AMAZON WEB SERVICES</div>
                </div>
              </div>
              <Switch size="small" disabled />
            </div>
            <div className="card-status">
              <span className="status-dot" />
              <span className="status-text">未配置</span>
            </div>
            <div className="card-footer">
              <span className="card-tag">备用存储</span>
              <button className="card-action-btn" disabled>即将支持</button>
            </div>
          </div>

          {/* Tencent COS Placeholder */}
          <div className="service-card placeholder-card">
            <div className="card-header">
              <div className="card-info">
                <div className="card-icon">
                  <CloudServerOutlined />
                </div>
                <div className="card-titles">
                  <h4>腾讯云 COS</h4>
                  <div className="card-provider">TENCENT CLOUD</div>
                </div>
              </div>
              <Switch size="small" disabled />
            </div>
            <div className="card-status">
              <span className="status-dot" />
              <span className="status-text">未配置</span>
            </div>
            <div className="card-footer">
              <span className="card-tag">备用存储</span>
              <button className="card-action-btn" disabled>即将支持</button>
            </div>
          </div>
        </div>
      </div>

      {/* AI Section */}
      <div className="service-section">
        <div className="section-header">
          <h3>AI 服务 (AI Service)</h3>
          <div className="section-divider" />
        </div>
        <div className="service-cards-grid">
          {/* MiMo Card */}
          <div className="service-card">
            <div className="card-header">
              <div className="card-info">
                <div className="card-icon">
                  <RobotOutlined />
                </div>
                <div className="card-titles">
                  <h4>小米 MiMo</h4>
                  <div className="card-provider">XIAOMI MIMO</div>
                </div>
              </div>
              <Switch
                size="small"
                checked={aiEnabled}
                onChange={handleAiSwitch}
                loading={switchLoading === 'ai'}
              />
            </div>
            <div className="card-status">
              <span className={`status-dot ${aiEnabled ? 'active' : ''}`} />
              <span className="status-text">
                {aiEnabled ? '服务运行中' : aiConfigured ? '已配置未启用' : '未配置'}
              </span>
            </div>
            <div className="card-footer">
              <span className="card-tag">智能导购</span>
              <button className="card-action-btn" onClick={() => setAiModalOpen(true)}>
                编辑配置
              </button>
            </div>
          </div>
        </div>
      </div>

      <SmsConfigModal
        open={smsModalOpen}
        initialValues={data?.sms.config || undefined}
        onClose={() => setSmsModalOpen(false)}
        onSuccess={() => {
          setSmsModalOpen(false);
          fetchData();
        }}
      />

      <OssConfigModal
        open={ossModalOpen}
        initialValues={data?.oss.config || undefined}
        onClose={() => setOssModalOpen(false)}
        onSuccess={() => {
          setOssModalOpen(false);
          fetchData();
        }}
      />

      <AiConfigModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onSuccess={() => {
          setAiModalOpen(false);
          fetchData();
        }}
      />
    </div>
  );
};

export default CloudServices;
