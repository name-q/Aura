import OSS from 'ali-oss';
import { settingService } from './setting.service.js';
import { logger } from '../utils/logger.js';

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
  // 规范化 endpoint: trim + 确保 https 协议
  let endpoint = (config.endpoint || '').trim();

  // 如果开启内网访问，替换 endpoint
  if (config.internal) {
    // oss-cn-hangzhou.aliyuncs.com -> oss-cn-hangzhou-internal.aliyuncs.com
    endpoint = endpoint.replace('.aliyuncs.com', '-internal.aliyuncs.com');
  }

  if (!endpoint.startsWith('http')) {
    endpoint = `https://${endpoint}`;
  }

  // 当 endpoint 明确指定时，不传 region 参数以避免海外节点格式校验问题
  return new OSS({
    accessKeyId: config.accessKeyId,
    accessKeySecret: config.accessKeySecret,
    bucket: config.bucket,
    endpoint,
    secure: true,
    timeout: '120s',
  });
}

/**
 * 从 endpoint 提取 region（兼容国内和海外节点）
 * oss-cn-hangzhou.aliyuncs.com -> oss-cn-hangzhou
 * oss-us-west-1.aliyuncs.com -> oss-us-west-1
 * oss-ap-southeast-1.aliyuncs.com -> oss-ap-southeast-1
 */
function extractRegion(endpoint: string): string {
  const match = endpoint.match(/(oss-[a-z0-9-]+?)\.aliyuncs/);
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
 * 判断 URL 是否为 OSS 地址
 */
export function isOssUrl(url: string): boolean {
  return url.includes('aliyuncs.com');
}

/**
 * 从 OSS URL 中提取 ossKey（对象路径）
 * 例如: https://bucket.oss-cn-hangzhou.aliyuncs.com/uploads/xxx.jpg -> uploads/xxx.jpg
 */
export function extractOssKeyFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    // 去掉开头的 /
    const key = parsed.pathname.replace(/^\//, '');
    return key || null;
  } catch {
    return null;
  }
}

/**
 * 从 OSS 删除对象
 */
export async function deleteFromOss(config: OssConfig, ossKey: string): Promise<void> {
  try {
    const client = createOssClient(config);
    await client.delete(ossKey);
    logger.info(`[OSS] Deleted: ${ossKey}`);
  } catch (err) {
    logger.error(`[OSS] Failed to delete ${ossKey}: ${(err as Error).message}`);
    // 不抛出异常，OSS 删除失败不应阻塞业务流程
  }
}

/**
 * 批量从 OSS 删除对象
 */
export async function batchDeleteFromOss(config: OssConfig, ossKeys: string[]): Promise<void> {
  if (ossKeys.length === 0) return;
  try {
    const client = createOssClient(config);
    await client.deleteMulti(ossKeys, { quiet: true });
    logger.info(`[OSS] Batch deleted ${ossKeys.length} objects`);
  } catch (err) {
    logger.error(`[OSS] Batch delete failed: ${(err as Error).message}`);
  }
}

/**
 * 尝试删除 URL 对应的 OSS 对象（如果是 OSS 地址）
 * 便捷方法：自动判断是否 OSS 地址，是则删除
 */
export async function tryDeleteOssObject(url: string): Promise<void> {
  if (!isOssUrl(url)) return;

  const config = await getOssConfig();
  if (!config) return;

  const ossKey = extractOssKeyFromUrl(url);
  if (!ossKey) return;

  await deleteFromOss(config, ossKey);
}

/**
 * 批量尝试删除 URL 对应的 OSS 对象
 */
export async function tryBatchDeleteOssObjects(urls: string[]): Promise<void> {
  const ossUrls = urls.filter(isOssUrl);
  if (ossUrls.length === 0) return;

  const config = await getOssConfig();
  if (!config) return;

  const ossKeys = ossUrls
    .map(extractOssKeyFromUrl)
    .filter((key): key is string => key !== null);

  if (ossKeys.length === 0) return;

  await batchDeleteFromOss(config, ossKeys);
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
