/**
 * 安全地从 req.query 中提取字符串值
 */
export function qs(val: unknown): string | undefined {
  if (typeof val === 'string' && val.length > 0) return val;
  return undefined;
}

export function qn(val: unknown, defaultVal: number): number {
  const n = Number(val);
  return isNaN(n) ? defaultVal : n;
}
