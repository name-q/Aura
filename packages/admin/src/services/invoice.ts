import request from './request';

// ===== 类型定义 =====
export interface Invoice {
  id: string;
  enterpriseId: string;
  type: 'NORMAL' | 'SPECIAL';
  title: string;
  taxNo: string;
  amount: string;
  taxAmount?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ISSUED';
  remark?: string;
  userRemark?: string;
  bankName?: string;
  bankAccount?: string;
  companyAddr?: string;
  companyPhone?: string;
  fileUrl?: string;
  createdAt: string;
  updatedAt: string;
  enterprise?: { id: string; name: string };
  invoiceOrders?: InvoiceOrder[];
  logs?: InvoiceLog[];
  files?: InvoiceFile[];
}

export interface InvoiceOrder {
  id: string;
  invoiceId: string;
  orderId: string;
  orderNo: string;
  amount: string;
  taxAmount: string;
  itemsSnapshot: InvoiceOrderItem[];
}

export interface InvoiceOrderItem {
  productName: string;
  quantity: number;
  price: string;
  taxRate: number;
  taxAmount: string;
  specs?: Record<string, string>;
}

export interface InvoiceLog {
  id: string;
  invoiceId: string;
  action: 'CREATED' | 'APPROVED' | 'REJECTED' | 'ISSUED' | 'UPDATED' | 'UPLOADED';
  operatorId?: string;
  operatorName?: string;
  content?: any;
  createdAt: string;
}

export interface InvoiceFile {
  id: string;
  invoiceId: string;
  fileUrl: string;
  fileName: string;
  uploadedBy?: string;
  uploadedAt: string;
}

export interface InvoiceListParams {
  page?: number;
  pageSize?: number;
  status?: string;
  type?: string;
  enterpriseId?: string;
  keyword?: string;
}

// ===== API 接口 =====

/** 获取发票列表 */
export function getInvoices(params: InvoiceListParams) {
  return request.get('/invoices', { params });
}

/** 获取发票详情 */
export function getInvoiceDetail(id: string) {
  return request.get(`/invoices/${id}`);
}

/** 审核发票 */
export function auditInvoice(id: string, data: { action: 'approve' | 'reject'; remark?: string }) {
  return request.post(`/invoices/${id}/audit`, data);
}

/** 修改发票信息 */
export function updateInvoice(id: string, data: Partial<Pick<Invoice, 'title' | 'taxNo' | 'remark' | 'bankName' | 'bankAccount' | 'companyAddr' | 'companyPhone'>>) {
  return request.put(`/invoices/${id}`, data);
}

/** 上传发票文件 */
export function uploadInvoiceFile(id: string, data: { fileUrl: string; fileName: string }) {
  return request.post(`/invoices/${id}/files`, data);
}

/** 删除发票文件 */
export function deleteInvoiceFile(id: string, fileId: string) {
  return request.delete(`/invoices/${id}/files/${fileId}`);
}
