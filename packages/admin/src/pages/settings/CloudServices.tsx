import React, { useState, useEffect, useCallback } from 'react';
import { Card, Switch, Button, Tag, App, Spin } from 'antd';
import { MessageOutlined, CloudUploadOutlined, SettingOutlined } from '@ant-design/icons';
import {
  getCloudServices,
  updateSmsConfig,
  updateOssConfig,
  CloudServiceData,
} from '@/services/cloudService';
import OssConfigModal from './OssConfigModal';
import SmsConfigModal from './SmsConfigModal';
import './CloudServices.less';

const CloudServices: React.FC = () => {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<CloudServiceData | null>(null);
  const [ossModalOpen, setOssModalOpen] = useState(false);
  const [smsModalOpen, setSmsModalOpen] = useState(false);
  const [switchLoading, setSwitchLoading] = useState<'sms' | 'oss' | null>(null);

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
      message.warning('请先配置 SMS 服务');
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
      message.warning('请先配置 OSS 服务');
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

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="cloud-services-page">
      <div className="page-header">
        <h2>云服务设置</h2>
        <p className="page-desc">管理第三方云服务集成，包括短信服务和对象存储服务</p>
      </div>

      <div className="service-cards">
        {/* SMS 短信服务 */}
        <Card className="service-card">
          <div className="service-card-content">
            <div className="service-info">
              <div className="service-icon sms-icon">
                <MessageOutlined />
              </div>
              <div className="service-detail">
                <div className="service-title-row">
                  <h3>SMS 短信服务</h3>
                  {data?.sms.enabled ? (
                    <Tag color="success">已启用</Tag>
                  ) : data?.sms.config ? (
                    <Tag>已配置</Tag>
                  ) : (
                    <Tag color="default">未配置</Tag>
                  )}
                </div>
                <p className="service-desc">
                  用于发送验证码、订单通知等短信消息，支持阿里云短信服务
                </p>
              </div>
            </div>
            <div className="service-actions">
              <Switch
                checked={data?.sms.enabled || false}
                onChange={handleSmsSwitch}
                loading={switchLoading === 'sms'}
              />
              <Button
                icon={<SettingOutlined />}
                onClick={() => setSmsModalOpen(true)}
              >
                配置
              </Button>
            </div>
          </div>
        </Card>

        {/* OSS 对象存储 */}
        <Card className="service-card">
          <div className="service-card-content">
            <div className="service-info">
              <div className="service-icon oss-icon">
                <CloudUploadOutlined />
              </div>
              <div className="service-detail">
                <div className="service-title-row">
                  <h3>OSS 对象存储</h3>
                  {data?.oss.enabled ? (
                    <Tag color="success">已启用</Tag>
                  ) : data?.oss.config ? (
                    <Tag>已配置</Tag>
                  ) : (
                    <Tag color="default">未配置</Tag>
                  )}
                </div>
                <p className="service-desc">
                  用于存储商品图片、用户头像等文件，支持阿里云 OSS 对象存储
                </p>
              </div>
            </div>
            <div className="service-actions">
              <Switch
                checked={data?.oss.enabled || false}
                onChange={handleOssSwitch}
                loading={switchLoading === 'oss'}
              />
              <Button
                icon={<SettingOutlined />}
                onClick={() => setOssModalOpen(true)}
              >
                配置
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <OssConfigModal
        open={ossModalOpen}
        initialValues={data?.oss.config || undefined}
        onClose={() => setOssModalOpen(false)}
        onSuccess={() => {
          setOssModalOpen(false);
          fetchData();
        }}
      />

      <SmsConfigModal
        open={smsModalOpen}
        initialValues={data?.sms.config || undefined}
        onClose={() => setSmsModalOpen(false)}
        onSuccess={() => {
          setSmsModalOpen(false);
          fetchData();
        }}
      />
    </div>
  );
};

export default CloudServices;
