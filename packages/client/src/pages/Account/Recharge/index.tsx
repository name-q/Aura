import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input, Upload, message } from 'antd';
import { ArrowLeftOutlined, UploadOutlined } from '@ant-design/icons';
import './index.less';

const presetAmounts = [500, 1000, 2000, 5000, 10000, 20000];

const RechargePage: React.FC = () => {
  const navigate = useNavigate();
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [voucher, setVoucher] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const actualAmount = selectedAmount || (customAmount ? Number(customAmount) : 0);

  const handleAmountSelect = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
  };

  const handleCustomInput = (value: string) => {
    setCustomAmount(value);
    setSelectedAmount(null);
  };

  const handleSubmit = async () => {
    if (!actualAmount || actualAmount <= 0) {
      message.warning('请选择或输入充值金额');
      return;
    }
    setSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setSubmitting(false);
    message.success('充值申请已提交，请等待审核');
    navigate('/account/recharge-records');
  };

  return (
    <div className="recharge-page">
      <div className="recharge-header">
        <button className="back-btn" onClick={() => navigate('/account/fund')}>
          <ArrowLeftOutlined />
        </button>
        <h2 className="recharge-title">余额充值</h2>
      </div>

      <div className="recharge-content">
        {/* Amount Selection */}
        <div className="recharge-section">
          <h3 className="section-label">选择充值金额</h3>
          <div className="amount-grid">
            {presetAmounts.map((amount) => (
              <button
                key={amount}
                className={`amount-item ${selectedAmount === amount ? 'active' : ''}`}
                onClick={() => handleAmountSelect(amount)}
              >
                <span className="amount-value">¥{amount.toLocaleString()}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Amount */}
        <div className="recharge-section">
          <h3 className="section-label">自定义金额</h3>
          <Input
            prefix="¥"
            placeholder="请输入充值金额"
            value={customAmount}
            onChange={(e) => handleCustomInput(e.target.value.replace(/[^\d.]/g, ''))}
            size="large"
            className="custom-amount-input"
          />
        </div>

        {/* Upload Voucher */}
        <div className="recharge-section">
          <h3 className="section-label">上传转账凭证</h3>
          <p className="section-hint">请上传银行转账截图或回单作为充值凭证</p>
          <Upload
            accept="image/*"
            maxCount={1}
            listType="picture-card"
            beforeUpload={(file) => {
              const url = URL.createObjectURL(file);
              setVoucher(url);
              return false;
            }}
            onRemove={() => setVoucher('')}
          >
            {!voucher && (
              <div className="upload-placeholder">
                <UploadOutlined />
                <span>点击上传</span>
              </div>
            )}
          </Upload>
        </div>

        {/* Payment Info */}
        <div className="recharge-section">
          <h3 className="section-label">收款账户信息</h3>
          <div className="bank-info-card">
            <div className="bank-info-row">
              <span className="bank-label">收款银行</span>
              <span className="bank-value">中国工商银行</span>
            </div>
            <div className="bank-info-row">
              <span className="bank-label">账户名称</span>
              <span className="bank-value">深圳市灵光科技有限公司</span>
            </div>
            <div className="bank-info-row">
              <span className="bank-label">银行账号</span>
              <span className="bank-value">4000 1234 5678 9012 345</span>
            </div>
            <div className="bank-info-row">
              <span className="bank-label">开户行</span>
              <span className="bank-value">工商银行深圳南山支行</span>
            </div>
          </div>
        </div>

        {/* Summary & Submit */}
        <div className="recharge-footer">
          <div className="recharge-summary">
            {actualAmount > 0 && (
              <p className="summary-text">
                充值金额：<strong>¥{actualAmount.toLocaleString()}</strong>
              </p>
            )}
          </div>
          <Button
            type="primary"
            size="large"
            className="submit-btn"
            loading={submitting}
            onClick={handleSubmit}
            disabled={!actualAmount}
          >
            提交充值申请
          </Button>
        </div>
      </div>
    </div>
  );
};

export default RechargePage;
