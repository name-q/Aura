/**
 * 金额计算公共库
 * 使用整数分（cent）进行计算，避免 JS 浮点精度问题
 * 所有金额在内部以"分"为单位存储和计算，对外以"元"为单位展示
 */

/**
 * 将元转换为分（整数）
 * 支持 string | number | null | undefined 输入
 */
export function yuanToCent(yuan: string | number | null | undefined): number {
  if (yuan === null || yuan === undefined || yuan === '') return 0;
  const num = typeof yuan === 'string' ? parseFloat(yuan) : yuan;
  if (isNaN(num) || !isFinite(num)) return 0;
  // 使用 Math.round 避免浮点误差（如 19.9 * 100 = 1989.9999...）
  return Math.round(num * 100);
}

/**
 * 将分转换为元（字符串，保留2位小数）
 */
export function centToYuan(cent: number): string {
  if (isNaN(cent) || !isFinite(cent)) return '0.00';
  return (cent / 100).toFixed(2);
}

/**
 * 安全解析金额字符串为数字（元）
 * 处理 null/undefined/NaN/空字符串，返回安全的数字
 */
export function parseAmount(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0;
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num) || !isFinite(num)) return 0;
  return num;
}

/**
 * 格式化金额为显示字符串（带千分位，保留2位小数）
 * @param value 金额值（元），支持 string | number | null | undefined
 * @param prefix 前缀，默认 '¥'
 */
export function formatMoney(
  value: string | number | null | undefined,
  prefix = '¥'
): string {
  const num = parseAmount(value);
  const formatted = num.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${prefix}${formatted}`;
}

/**
 * 金额加法（以分为单位计算，避免浮点误差）
 */
export function addMoney(a: string | number | null | undefined, b: string | number | null | undefined): string {
  const centA = yuanToCent(a);
  const centB = yuanToCent(b);
  return centToYuan(centA + centB);
}

/**
 * 金额减法（以分为单位计算）
 */
export function subtractMoney(a: string | number | null | undefined, b: string | number | null | undefined): string {
  const centA = yuanToCent(a);
  const centB = yuanToCent(b);
  return centToYuan(centA - centB);
}

/**
 * 金额乘法（金额 × 数量）
 */
export function multiplyMoney(amount: string | number | null | undefined, quantity: number): string {
  const cent = yuanToCent(amount);
  return centToYuan(Math.round(cent * quantity));
}
