import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';
import { logger } from '../utils/logger.js';
import { getOssConfig, uploadToOss, type OssConfig } from './oss.service.js';

const prisma = new PrismaClient();

/**
 * 下载外链图片并上传到 OSS
 */
async function downloadAndUpload(
  url: string,
  ossConfig: OssConfig,
  prefix: string = 'import'
): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': new URL(url).origin,
      },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const contentType = response.headers.get('content-type') || 'image/jpeg';

    // 从 URL 或 content-type 推断扩展名
    const ext = getExtFromContentType(contentType) || getExtFromUrl(url) || '.jpg';
    const filename = `${prefix}/${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;

    const ossUrl = await uploadToOss(ossConfig, filename, buffer, contentType);
    return ossUrl;
  } catch (err) {
    logger.error(`[ImageTransfer] Failed to download/upload: ${url} - ${(err as Error).message}`);
    return null;
  }
}

function getExtFromContentType(ct: string): string | null {
  const map: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/gif': '.gif',
    'image/webp': '.webp',
    'image/svg+xml': '.svg',
  };
  return map[ct.split(';')[0].trim()] || null;
}

function getExtFromUrl(url: string): string | null {
  try {
    const pathname = new URL(url).pathname;
    const match = pathname.match(/\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i);
    return match ? `.${match[1].toLowerCase()}` : null;
  } catch {
    return null;
  }
}

/**
 * 替换 HTML 中的外链图片为 OSS 地址
 */
async function replaceHtmlImages(
  html: string,
  ossConfig: OssConfig,
  prefix: string
): Promise<{ html: string; failed: string[] }> {
  const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  const failed: string[] = [];
  const replacements: Array<{ original: string; replacement: string }> = [];

  let match: RegExpExecArray | null;
  while ((match = imgRegex.exec(html)) !== null) {
    const imgUrl = match[1];
    // 跳过已是 OSS 地址或相对路径
    if (imgUrl.includes('aliyuncs.com') || imgUrl.startsWith('/') || imgUrl.startsWith('data:')) {
      continue;
    }
    replacements.push({ original: imgUrl, replacement: '' });
  }

  // 并发下载并上传（限制并发数为 5）
  const batchSize = 5;
  for (let i = 0; i < replacements.length; i += batchSize) {
    const batch = replacements.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map((r) => downloadAndUpload(r.original, ossConfig, prefix))
    );
    results.forEach((ossUrl, idx) => {
      if (ossUrl) {
        batch[idx].replacement = ossUrl;
      } else {
        failed.push(batch[idx].original);
      }
    });
  }

  // 执行替换
  let result = html;
  for (const r of replacements) {
    if (r.replacement) {
      result = result.replace(r.original, r.replacement);
    }
  }

  return { html: result, failed };
}

/**
 * 异步转存商品的所有外链图片
 */
export async function transferProductImages(productId: string): Promise<void> {
  logger.info(`[ImageTransfer] Starting transfer for product ${productId}`);

  const ossConfig = await getOssConfig();
  if (!ossConfig) {
    logger.error(`[ImageTransfer] OSS not configured, skipping transfer for ${productId}`);
    await prisma.product.update({
      where: { id: productId },
      data: { imageTransferStatus: 'failed' },
    });
    return;
  }

  // 更新状态为 transferring
  await prisma.product.update({
    where: { id: productId },
    data: { imageTransferStatus: 'transferring' },
  });

  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { images: true, skus: true },
  });

  if (!product) {
    logger.error(`[ImageTransfer] Product ${productId} not found`);
    return;
  }

  const prefix = `import/${productId.slice(0, 8)}`;
  let hasFailure = false;

  try {
    // 1. 转存 ProductImage 表中的图片
    for (const img of product.images) {
      if (img.url && !img.url.includes('aliyuncs.com') && !img.url.startsWith('/')) {
        const ossUrl = await downloadAndUpload(img.url, ossConfig, prefix);
        if (ossUrl) {
          await prisma.productImage.update({
            where: { id: img.id },
            data: { url: ossUrl },
          });
        } else {
          hasFailure = true;
        }
      }
    }

    // 2. 转存 SKU 图片
    for (const sku of product.skus) {
      // SKU 主图
      if (sku.image && !sku.image.includes('aliyuncs.com') && !sku.image.startsWith('/')) {
        const ossUrl = await downloadAndUpload(sku.image, ossConfig, prefix);
        if (ossUrl) {
          await prisma.productSku.update({
            where: { id: sku.id },
            data: { image: ossUrl },
          });
        } else {
          hasFailure = true;
        }
      }

      // SKU 多图
      const skuImages = sku.images as string[] | null;
      if (Array.isArray(skuImages) && skuImages.length > 0) {
        const newImages: string[] = [];
        for (const imgUrl of skuImages) {
          if (imgUrl && !imgUrl.includes('aliyuncs.com') && !imgUrl.startsWith('/')) {
            const ossUrl = await downloadAndUpload(imgUrl, ossConfig, prefix);
            newImages.push(ossUrl || imgUrl);
            if (!ossUrl) hasFailure = true;
          } else {
            newImages.push(imgUrl);
          }
        }
        await prisma.productSku.update({
          where: { id: sku.id },
          data: { images: newImages },
        });
      }
    }

    // 3. 转存详情 HTML 中的图片
    if (product.detail) {
      const { html, failed } = await replaceHtmlImages(product.detail, ossConfig, prefix);
      if (failed.length > 0) hasFailure = true;
      await prisma.product.update({
        where: { id: productId },
        data: { detail: html },
      });
    }

    // 更新状态
    await prisma.product.update({
      where: { id: productId },
      data: { imageTransferStatus: hasFailure ? 'partial_failed' : 'done' },
    });

    logger.info(`[ImageTransfer] Transfer completed for product ${productId}, status: ${hasFailure ? 'partial_failed' : 'done'}`);
  } catch (err) {
    logger.error(`[ImageTransfer] Transfer failed for product ${productId}: ${(err as Error).message}`);
    await prisma.product.update({
      where: { id: productId },
      data: { imageTransferStatus: 'partial_failed' },
    });
  }
}
