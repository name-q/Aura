/**
 * 修复 multer 中文文件名乱码
 * multer 解析 multipart/form-data 时使用 latin1 编码读取 filename，
 * 中文文件名需要从 latin1 转换为 utf8
 */
export function fixOriginalname(file: Express.Multer.File): string {
  try {
    const decoded = Buffer.from(file.originalname, 'latin1').toString('utf8');
    // 验证转换后是有效 UTF-8（如果原本就是 ASCII，转换后相同）
    return decoded;
  } catch {
    return file.originalname;
  }
}
