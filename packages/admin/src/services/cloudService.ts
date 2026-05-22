import request from './request';

export interface OssConfig {
  accessKeyId: string;
  accessKeySecret: string;
  endpoint: string;
  bucket: string;
  prefix?: string;
  customDomain?: string;
  internal?: boolean;
}

export interface SmsConfig {
  accessKeyId: string;
  accessKeySecret: string;
  signName: string;
  templateCode: string;
  codeExpiry?: number;
  sendInterval?: number;
}

export interface CloudServiceData {
  sms: {
    enabled: boolean;
    config: SmsConfig | null;
  };
  oss: {
    enabled: boolean;
    config: OssConfig | null;
  };
}

/** 获取所有云服务配置 */
export function getCloudServices() {
  return request.get<any, { data: CloudServiceData }>('/admin/cloud-services');
}

/** 更新 SMS 配置 */
export function updateSmsConfig(data: { enabled?: boolean; config?: SmsConfig }) {
  return request.put('/admin/cloud-services/sms', data);
}

/** 更新 OSS 配置 */
export function updateOssConfig(data: { enabled?: boolean; config?: OssConfig }) {
  return request.put('/admin/cloud-services/oss', data);
}

/** 测试 OSS 连接 */
export function testOssConnection(data: OssConfig) {
  return request.post('/admin/cloud-services/oss/test', data);
}

/** 测试 SMS 发送 */
export function testSmsConnection(data: SmsConfig) {
  return request.post('/admin/cloud-services/sms/test', data);
}
