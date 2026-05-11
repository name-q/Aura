import React, { useState, useEffect } from 'react';
import {
  Card, Form, Input, InputNumber, Button, message, Spin, Space, Typography,
} from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { getSettings, updateSettings } from '@/services/settings';
import './Config.less';

const { Text } = Typography;

const ConfigPage: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res: any = await getSettings();
      // 后端返回按 group 分组的对象 { general: {...}, order: {...}, ... }
      // 需要合并为扁平对象
      const data = res.data || {};
      const flat: Record<string, any> = {};
      if (typeof data === 'object') {
        // 如果是分组格式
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
    } catch (e: any) {
      message.error(e.message || '获取配置失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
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

  return (
    <div className="config-page">
      <Card bordered={false}>
        <div className="page-header">
          <h3>基础设置</h3>
          <Text type="secondary">配置商城基本信息和运营规则</Text>
        </div>

        <Spin spinning={loading}>
          <Form
            form={form}
            layout="vertical"
            requiredMark="optional"
          >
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
      </Card>
    </div>
  );
};

export default ConfigPage;
