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

// 发票管理
export function getInvoiceList(params: any) {
  return request.get('/invoices', { params });
}

export function auditInvoice(id: string, data: { action: 'approve' | 'reject'; remark?: string }) {
  return request.post(`/invoices/${id}/audit`, data);
}

export function uploadInvoiceFile(id: string, formData: FormData) {
  return request.post(`/invoices/${id}/issue`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}
