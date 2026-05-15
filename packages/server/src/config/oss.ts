import OSS from 'ali-oss';

export const ossConfig = {
  region: process.env.OSS_REGION || 'oss-cn-shanghai',
  accessKeyId: process.env.OSS_ACCESS_KEY_ID || '',
  accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || '',
  bucket: process.env.OSS_BUCKET || 'aura-assets',
};

let ossClient: OSS | null = null;

export function getOSSClient(): OSS {
  if (!ossClient) {
    if (!ossConfig.accessKeyId || !ossConfig.accessKeySecret) {
      throw new Error('OSS credentials not configured');
    }
    ossClient = new OSS(ossConfig);
  }
  return ossClient;
}
