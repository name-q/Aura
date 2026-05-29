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

export interface AiConfig {
  enabled: boolean;
  provider: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  systemPrompt: string;
  avatar: string;
  suggestedQuestions: string[];
  maxRounds: number;
  rateLimitMax: number;
  rateLimitWindow: number;
}

export interface AiModel {
  id: string;
  name: string;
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
  ai: {
    enabled: boolean;
    configured: boolean;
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
export function testSmsSend(phone: string) {
  return request.post('/admin/cloud-services/sms/test', { phone });
}

/** 获取 AI 配置 */
export function getAiConfig() {
  return request.get<any, { data: AiConfig }>('/admin/cloud-services/ai');
}

/** 保存 AI 配置 */
export function updateAiConfig(data: Partial<AiConfig>) {
  return request.put('/admin/cloud-services/ai', data);
}

/** 获取 AI 可用模型列表 */
export function getAiModels(data?: { apiKey?: string; baseUrl?: string }) {
  return request.post<any, { data: AiModel[] }>('/admin/cloud-services/ai/models', data || {}, { timeout: 35000 });
}

/** 测试 AI 连接 */
export function testAiConnection(data?: { apiKey?: string; baseUrl?: string; model?: string }) {
  return request.post<any, { data: { reply: string; model: string }; message: string }>('/admin/cloud-services/ai/test', data || {}, { timeout: 35000 });
}
