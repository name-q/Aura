/**
 * 阿里云 OSS 图片处理工具函数
 * 通过 OSS 图片处理参数实现质量压缩和尺寸调整
 */

interface ImageOptions {
  /** 目标宽度（像素），用于列表缩略图 */
  width?: number;
  /** 图片质量 1-100，默认 90 */
  quality?: number;
}

/**
 * 判断是否为阿里云 OSS 地址
 */
function isOssUrl(url: string): boolean {
  return url.includes('aliyuncs.com');
}

/**
 * 获取经过 OSS 图片处理的 URL
 * - OSS 地址：自动拼接质量压缩和可选的 resize 参数
 * - 非 OSS 地址：原样返回
 *
 * @example
 * // 仅质量压缩（详情大图）
 * getImageUrl('https://xxx.oss-cn-hangzhou.aliyuncs.com/img.jpg')
 * // => https://xxx.oss-cn-hangzhou.aliyuncs.com/img.jpg?x-oss-process=image/quality,q_90
 *
 * // 质量压缩 + 缩放（列表缩略图）
 * getImageUrl('https://xxx.oss-cn-hangzhou.aliyuncs.com/img.jpg', { width: 400 })
 * // => https://xxx.oss-cn-hangzhou.aliyuncs.com/img.jpg?x-oss-process=image/resize,w_400/quality,q_90
 *
 * // 非 OSS 地址原样返回
 * getImageUrl('/uploads/local.jpg')
 * // => /uploads/local.jpg
 */
export function getImageUrl(url: string | undefined | null, opts?: ImageOptions): string {
  if (!url) return '';

  if (!isOssUrl(url)) return url;

  const quality = opts?.quality ?? 90;
  const width = opts?.width;

  let process = 'image/';
  if (width) {
    process += `resize,w_${width}/`;
  }
  process += `quality,q_${quality}`;

  // 处理已有 query 参数的情况
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}x-oss-process=${process}`;
}
