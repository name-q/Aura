import { useEffect, useState } from 'react';
import { balanceService, type FinanceConfig } from '@/services/balance';

/**
 * 财务配置（收款账户信息、结账日、初始额度）Hook
 *
 * 收款账户信息由后台「系统设置 - 财务配置」维护，任何展示转账收款信息的
 * 地方都必须从接口读取 —— 展示过期或错误的账号会导致用户打错款。
 *
 * 模块级缓存：同一次会话内多个页面复用同一份结果，并发调用共享同一个请求。
 */
let cache: FinanceConfig | null = null;
let inflight: Promise<FinanceConfig> | null = null;

function load(): Promise<FinanceConfig> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = balanceService
      .getFinanceConfig()
      .then((data) => {
        cache = data;
        return data;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export interface UseFinanceConfigResult {
  config: FinanceConfig | null;
  loading: boolean;
}

export function useFinanceConfig(): UseFinanceConfigResult {
  const [config, setConfig] = useState<FinanceConfig | null>(cache);
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    if (cache) return;
    let active = true;
    load()
      .then((data) => {
        if (active) setConfig(data);
      })
      .catch(() => {
        // 拉取失败时保持 null，由调用方展示占位而非错误账号
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { config, loading };
}
