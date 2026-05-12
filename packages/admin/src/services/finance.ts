import request from './request';

export function getRechargeList(params: any) {
  return request.get('/finance/recharge', { params });
}

export function auditRecharge(id: string, data: { action: 'approve' | 'reject'; remark?: string }) {
  return request.post(`/finance/recharge/${id}/audit`, data);
}

export function getBalanceRecords(params: any) {
  return request.get('/finance/balance-records', { params });
}
