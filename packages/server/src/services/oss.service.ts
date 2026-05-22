import OSS from 'ali-oss';
import { settingService } from './setting.service.js';

export interface OssConfig {
  accessKeyId: string;
  accessKeySecret: string;
  endpoint: string;
  bucket: string;
  internal?: boolean;
}

/**
 * 获取 OSS 配置
 */
export async function getOssConfig(): Promise<OssConfig | null> {
  const enabled = await settingService.get('cloud:oss:enabled');
  if (enabled !== 'true') return null;

  const configStr = await settingService.get('cloud:oss:config');
  if (!configStr) return null;

  try {
    return JSON.parse(configStr) as OssConfig;
  } catch {
    return null;
  }
}

/**
 * 创建 OSS 客户端
 */
export function createOssClient(config: OssConfig): OSS {
  // 如果开启内网访问，替换 endpoint
  let endpoint = config.endpoint;
  if (config.internal) {
    // oss-cn-hangzhou.aliyuncs.com -> oss-cn-hangzhou-internal.aliyuncs.com
    endpoint = endpoint.replace('.aliyuncs.com', '-internal.aliyuncs.com');
  }

  return new OSS({
    region: extractRegion(endpoint),
    accessKeyId: config.accessKeyId,
    accessKeySecret: config.accessKeySecret,
    bucket: config.bucket,
    endpoint: endpoint.startsWith('http') ? endpoint : `https://${endpoint}`,
    secure: true,
  });
}

/**
 * 从 endpoint 提取 region
 * oss-cn-hangzhou.aliyuncs.com -> oss-cn-hangzhou
 */
function extractRegion(endpoint: string): string {
  const match = endpoint.match(/(oss-[a-z]+-[a-z0-9]+)/);
  return match ? match[1] : 'oss-cn-hangzhou';
}

/**
 * 上传文件到 OSS
 */
export async function uploadToOss(
  config: OssConfig,
  filename: string,
  buffer: Buffer,
  mimeType?: string
): Promise<string> {
  const client = createOssClient(config);
  const ossPath = `uploads/${filename}`;

  const options: OSS.PutObjectOptions = {};
  if (mimeType) {
    options.headers = { 'Content-Type': mimeType };
  }

  const result = await client.put(ossPath, buffer, options);
  return result.url;
}

/**
 * 测试 OSS 连接
 */
export async function testOssConnection(config: OssConfig): Promise<{ success: boolean; message: string }> {
  try {
    const client = createOssClient(config);
    // 尝试列出 bucket 中的文件（最多1个）来验证连接
    await client.list({ 'max-keys': 1 }, {});
    return { success: true, message: 'OSS 连接成功' };
  } catch (e: any) {
    const msg = e.code === 'InvalidAccessKeyId'
      ? 'AccessKey ID 无效'
      : e.code === 'SignatureDoesNotMatch'
        ? 'AccessKey Secret 不正确'
        : e.code === 'NoSuchBucket'
          ? 'Bucket 不存在'
          : e.message || '连接失败';
    return { success: false, message: msg };
  }
}
