import api from './api';

// ==================== Types ====================

export interface BalanceInfo {
  balance: string;
  enterpriseName: string;
}

export interface BalanceRecord {
  id: string;
  type: 'RECHARGE' | 'CONSUME' | 'REFUND';
  amount: string;
  balanceAfter: string;
  remark: string | null;
  createdAt: string;
}

export interface BalanceRecordListResponse {
  list: BalanceRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface RechargeApplication {
  id: string;
  amount: string;
  proofImage: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  remark: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface RechargeListResponse {
  list: RechargeApplication[];
  total: number;
  page: number;
  pageSize: number;
}

export interface FinanceConfig {
  bankAccountName: string;
  bankName: string;
  bankAccountNo: string;
  billingDay: string;
  initialCredit: string;
}

// ==================== Service ====================

export const balanceService = {
  /** 获取余额信息 */
  getBalance: async (): Promise<BalanceInfo | null> => {
    const res: any = await api.get('/client/balance');
    return res ?? null;
  },

  /** 获取余额记录 */
  getRecords: async (params: { page?: number; pageSize?: number; type?: string } = {}): Promise<BalanceRecordListResponse> => {
    const res: any = await api.get('/client/balance/records', { params });
    return {
      list: Array.isArray(res?.list) ? res.list : [],
      total: res?.total ?? 0,
      page: res?.page ?? 1,
      pageSize: res?.pageSize ?? 20,
    };
  },

  /** 申请充值 */
  applyRecharge: async (data: { amount: number; proofImage?: string; remark?: string }): Promise<void> => {
    await api.post('/client/balance/recharge', data);
  },

  /** 获取充值记录 */
  getRechargeRecords: async (params: { page?: number; pageSize?: number; status?: string } = {}): Promise<RechargeListResponse> => {
    const res: any = await api.get('/client/balance/recharge-records', { params });
    return {
      list: Array.isArray(res?.list) ? res.list : [],
      total: res?.total ?? 0,
      page: res?.page ?? 1,
      pageSize: res?.pageSize ?? 20,
    };
  },

  /** 获取财务配置（银行转账信息、结账日、初始额度） */
  getFinanceConfig: async (): Promise<FinanceConfig> => {
    const res: any = await api.get('/client/config/finance');
    return {
      bankAccountName: res?.bankAccountName ?? '',
      bankName: res?.bankName ?? '',
      bankAccountNo: res?.bankAccountNo ?? '',
      billingDay: res?.billingDay ?? '1',
      initialCredit: res?.initialCredit ?? '30000',
    };
  },
};
