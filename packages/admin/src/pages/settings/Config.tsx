import React, { useState, useEffect } from 'react';
import {
  Card, Form, Input, InputNumber, Button, message, Spin, Space, Typography, Tabs, Upload,
} from 'antd';
import { SaveOutlined, UploadOutlined } from '@ant-design/icons';
import { getSettings, updateSettings, updateFinanceSettings } from '@/services/settings';
import request from '@/services/request';
import './Config.less';

const { Text } = Typography;

const ConfigPage: React.FC = () => {
  const [form] = Form.useForm();
  const [financeForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [financeSubmitting, setFinanceSubmitting] = useState(false);

  // Register banner state
  const [bannerUrl, setBannerUrl] = useState('');
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerLoading, setBannerLoading] = useState(false);
  const [bannerSubmitting, setBannerSubmitting] = useState(false);

  // Logo state
  const [logoUrl, setLogoUrl] = useState('');
  const [logoLoading, setLogoLoading] = useState(false);
  const [logoSubmitting, setLogoSubmitting] = useState(false);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res: any = await getSettings();
      const data = res.data || {};
      const flat: Record<string, any> = {};
      if (typeof data === 'object') {
        for (const group of Object.values(data)) {
          if (typeof group === 'object' && group !== null) {
            Object.assign(flat, group);
          }
        }
      }
      // 转换数字类型字段
      const numericFields = ['shippingFee', 'shippingFreeThreshold', 'orderAutoCloseMinutes', 'orderAutoConfirmDays'];
      for (const field of numericFields) {
        if (flat[field] !== undefined) {
          flat[field] = Number(flat[field]) || undefined;
        }
      }
      form.setFieldsValue(Object.keys(flat).length > 0 ? flat : data);

      // 设置财务表单
      financeForm.setFieldsValue({
        bankAccountName: flat.bankAccountName || '',
        bankName: flat.bankName || '',
        bankAccountNo: flat.bankAccountNo || '',
        billingDay: flat.billingDay ? Number(flat.billingDay) : 1,
        initialCredit: flat.initialCredit ? Number(flat.initialCredit) : 30000,
      });
    } catch (e: any) {
      message.error(e.message || '获取配置失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchBanner = async () => {
    setBannerLoading(true);
    try {
      const res: any = await request.get('/settings/register-banner');
      const data = res?.data || {};
      setBannerUrl(data.url || '');
      setBannerTitle(data.title || '');
      setBannerSubtitle(data.subtitle || '');
    } catch {
      // Banner not configured yet, that's fine
    } finally {
      setBannerLoading(false);
    }
  };

  const fetchLogo = async () => {
    setLogoLoading(true);
    try {
      const res: any = await request.get('/settings/logo');
      const data = res?.data || {};
      setLogoUrl(data.url || '');
    } catch {
      // Logo not configured yet
    } finally {
      setLogoLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
    fetchBanner();
    fetchLogo();
  }, []);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      await updateSettings(values);
      message.success('保存成功');
    } catch (e: any) {
      if (e.message) message.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinanceSave = async () => {
    try {
      const values = await financeForm.validateFields();
      setFinanceSubmitting(true);
      await updateFinanceSettings(values);
      message.success('财务配置保存成功');
    } catch (e: any) {
      if (e.message) message.error(e.message);
    } finally {
      setFinanceSubmitting(false);
    }
  };

  // Banner upload handler
  const handleBannerUpload = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res: any = await request.post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.data?.url;
      if (url) {
        setBannerUrl(url);
        message.success('图片上传成功');
      }
    } catch (e: any) {
      message.error(e.message || '上传失败');
    }
    return false; // prevent antd default upload
  };

  const handleBannerSave = async () => {
    setBannerSubmitting(true);
    try {
      await request.put('/settings/register-banner', {
        url: bannerUrl,
        title: bannerTitle,
        subtitle: bannerSubtitle,
      });
      message.success('注册页配置保存成功');
    } catch (e: any) {
      message.error(e.message || '保存失败');
    } finally {
      setBannerSubmitting(false);
    }
  };

  // Logo upload handler
  const handleLogoUpload = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res: any = await request.post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.data?.url;
      if (url) {
        setLogoUrl(url);
        message.success('Logo 上传成功');
      }
    } catch (e: any) {
      message.error(e.message || '上传失败');
    }
    return false;
  };

  const handleLogoSave = async () => {
    setLogoSubmitting(true);
    try {
      await request.put('/settings/logo', { url: logoUrl });
      message.success('Logo 保存成功');
    } catch (e: any) {
      message.error(e.message || '保存失败');
    } finally {
      setLogoSubmitting(false);
    }
  };

  const tabItems = [
    {
      key: 'general',
      label: '基础设置',
      children: (
        <Spin spinning={loading || logoLoading}>
          <Form form={form} layout="vertical" requiredMark="optional">
            {/* Logo 配置 */}
            <div className="config-section">
              <div className="section-title">Logo 配置</div>
              <p style={{ color: '#666', marginBottom: 16, fontSize: 13 }}>
                配置商城 Logo，将在 C 端和管理后台展示。建议尺寸 218×218px，支持 PNG/JPG/SVG 格式。未配置时使用默认 Logo。
              </p>

              {logoUrl && (
                <div style={{ marginBottom: 16 }}>
                  <img
                    src={logoUrl}
                    alt="Logo 预览"
                    style={{
                      maxWidth: 120,
                      maxHeight: 120,
                      objectFit: 'contain',
                      borderRadius: 8,
                      border: '1px solid #f0f0f0',
                      padding: 8,
                      background: '#fafafa',
                    }}
                  />
                </div>
              )}

              <Space direction="vertical" size="middle">
                <Upload
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  showUploadList={false}
                  beforeUpload={(file) => {
                    handleLogoUpload(file);
                    return false;
                  }}
                >
                  <Button icon={<UploadOutlined />}>
                    {logoUrl ? '更换 Logo' : '上传 Logo'}
                  </Button>
                </Upload>

                <Space>
                  <Button
                    type="primary"
                    icon={<SaveOutlined />}
                    onClick={handleLogoSave}
                    loading={logoSubmitting}
                  >
                    保存 Logo
                  </Button>
                  {logoUrl && (
                    <Button
                      danger
                      onClick={() => {
                        setLogoUrl('');
                        message.info('已清除，点击保存生效');
                      }}
                    >
                      清除 Logo
                    </Button>
                  )}
                </Space>
              </Space>
            </div>

            {/* 基本信息 */}
            <div className="config-section">
              <div className="section-title">商城信息</div>
              <Form.Item
                name="siteName"
                label="商城名称"
                rules={[{ required: true, message: '请输入商城名称' }]}
              >
                <Input placeholder="请输入商城名称" maxLength={30} />
              </Form.Item>
              <Form.Item
                name="contactPhone"
                label="联系电话"
                rules={[{ required: true, message: '请输入联系电话' }]}
              >
                <Input placeholder="客服或商务联系电话" maxLength={20} />
              </Form.Item>
              <Form.Item name="contactEmail" label="联系邮箱">
                <Input placeholder="如 support@example.com" maxLength={50} />
              </Form.Item>
              <Form.Item name="address" label="公司地址">
                <Input.TextArea rows={2} placeholder="公司或仓库地址" maxLength={200} />
              </Form.Item>
            </div>

            {/* 运费规则 */}
            <div className="config-section">
              <div className="section-title">运费规则</div>
              <Form.Item
                name="shippingFee"
                label="基础运费（元）"
                rules={[{ required: true, message: '请输入运费' }]}
              >
                <InputNumber min={0} precision={2} style={{ width: '100%' }} placeholder="0.00" />
              </Form.Item>
              <Form.Item
                name="shippingFreeThreshold"
                label="免运费门槛（元）"
                extra="订单金额达到此值免运费，设为 0 表示不免运费"
              >
                <InputNumber min={0} precision={2} style={{ width: '100%' }} placeholder="如 99.00" />
              </Form.Item>
            </div>

            {/* 订单规则 */}
            <div className="config-section">
              <div className="section-title">订单规则</div>
              <Form.Item
                name="orderAutoCloseMinutes"
                label="自动关闭时间（分钟）"
                extra="未支付订单超过此时间自动关闭"
              >
                <InputNumber min={1} max={10080} style={{ width: '100%' }} placeholder="如 30" />
              </Form.Item>
              <Form.Item
                name="orderAutoConfirmDays"
                label="自动确认收货（天）"
                extra="发货后超过此天数自动确认收货"
              >
                <InputNumber min={1} max={30} style={{ width: '100%' }} placeholder="如 7" />
              </Form.Item>
            </div>

            {/* 其他信息 */}
            <div className="config-section">
              <div className="section-title">其他信息</div>
              <Form.Item name="copyright" label="版权信息">
                <Input placeholder="如 © 2025 Aura 灵光" maxLength={100} />
              </Form.Item>
              <Form.Item name="icp" label="ICP 备案号">
                <Input placeholder="如 京ICP备XXXXXXXX号" maxLength={50} />
              </Form.Item>
            </div>

            <div className="form-actions">
              <Space>
                <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} loading={submitting}>
                  保存配置
                </Button>
                <Button onClick={() => fetchConfig()}>重置</Button>
              </Space>
            </div>
          </Form>
        </Spin>
      ),
    },
    {
      key: 'finance',
      label: '财务配置',
      children: (
        <Spin spinning={loading}>
          <Form form={financeForm} layout="vertical" requiredMark="optional">
            <div className="config-section">
              <div className="section-title">收款账户信息</div>
              <Form.Item
                name="bankAccountName"
                label="收款账户名"
                rules={[{ required: true, message: '请输入收款账户名' }]}
              >
                <Input placeholder="如 AURA MALL 零售有限公司" maxLength={100} />
              </Form.Item>
              <Form.Item
                name="bankName"
                label="开户银行"
                rules={[{ required: true, message: '请输入开户银行' }]}
              >
                <Input placeholder="如 招商银行 上海分行" maxLength={100} />
              </Form.Item>
              <Form.Item
                name="bankAccountNo"
                label="银行账号"
                rules={[{ required: true, message: '请输入银行账号' }]}
              >
                <Input placeholder="如 6225 8800 1234 5678" maxLength={30} />
              </Form.Item>
            </div>

            <div className="config-section">
              <div className="section-title">结账规则</div>
              <Form.Item
                name="billingDay"
                label="结账日（每月几号）"
                rules={[{ required: true, message: '请输入结账日' }]}
                extra="每月该日期为结账日，余额不足时禁止余额支付"
              >
                <InputNumber min={1} max={28} style={{ width: '100%' }} placeholder="如 1" />
              </Form.Item>
              <Form.Item
                name="initialCredit"
                label="初始额度（元）"
                rules={[{ required: true, message: '请输入初始额度' }]}
                extra="余额低于此额度时，结账日将禁止余额支付"
              >
                <InputNumber min={0} precision={2} style={{ width: '100%' }} placeholder="如 30000" />
              </Form.Item>
            </div>

            <div className="form-actions">
              <Space>
                <Button type="primary" icon={<SaveOutlined />} onClick={handleFinanceSave} loading={financeSubmitting}>
                  保存财务配置
                </Button>
                <Button onClick={() => fetchConfig()}>重置</Button>
              </Space>
            </div>
          </Form>
        </Spin>
      ),
    },
    {
      key: 'register',
      label: '注册页配置',
      children: (
        <Spin spinning={bannerLoading}>
          <div className="config-section">
            <div className="section-title">注册页文案配置</div>
            <p style={{ color: '#666', marginBottom: 16, fontSize: 13 }}>
              配置注册页右侧展示的标题和副标题文案。留空时使用默认文案。
            </p>
            <div style={{ marginBottom: 24 }}>
              <div style={{ marginBottom: 12 }}>
                <Text strong style={{ display: 'block', marginBottom: 4 }}>标题</Text>
                <Input
                  value={bannerTitle}
                  onChange={(e) => setBannerTitle(e.target.value)}
                  placeholder="如：提升您的采购体验"
                  maxLength={50}
                />
              </div>
              <div>
                <Text strong style={{ display: 'block', marginBottom: 4 }}>副标题</Text>
                <Input
                  value={bannerSubtitle}
                  onChange={(e) => setBannerSubtitle(e.target.value)}
                  placeholder="如：加入 Aura 灵光商城，体验无缝的高端企业采购"
                  maxLength={100}
                />
              </div>
            </div>

            <div className="section-title">注册页右侧欢迎图片</div>
            <p style={{ color: '#666', marginBottom: 16, fontSize: 13 }}>
              配置 C 端注册页面右侧展示的欢迎图片。不配置时使用默认图片。
            </p>

            {bannerUrl && (
              <div style={{ marginBottom: 16 }}>
                <img
                  src={bannerUrl}
                  alt="注册页Banner预览"
                  style={{
                    maxWidth: 400,
                    maxHeight: 240,
                    objectFit: 'contain',
                    borderRadius: 8,
                    border: '1px solid #f0f0f0',
                  }}
                />
              </div>
            )}

            <Space direction="vertical" size="middle">
              <Upload
                accept="image/*"
                showUploadList={false}
                beforeUpload={(file) => {
                  handleBannerUpload(file);
                  return false;
                }}
              >
                <Button icon={<UploadOutlined />}>
                  {bannerUrl ? '更换图片' : '上传图片'}
                </Button>
              </Upload>

              <Space>
                <Button
                  type="primary"
                  icon={<SaveOutlined />}
                  onClick={handleBannerSave}
                  loading={bannerSubmitting}
                >
                  保存配置
                </Button>
                {bannerUrl && (
                  <Button
                    danger
                    onClick={() => {
                      setBannerUrl('');
                      message.info('已清除，点击保存生效');
                    }}
                  >
                    清除图片
                  </Button>
                )}
              </Space>
            </Space>
          </div>
        </Spin>
      ),
    },
  ];

  return (
    <div className="config-page">
      <Card bordered={false}>
        <div className="page-header">
          <h3>系统设置</h3>
          <Text type="secondary">配置商城基本信息、运营规则和财务参数</Text>
        </div>
        <Tabs items={tabItems} />
      </Card>
    </div>
  );
};

export default ConfigPage;
