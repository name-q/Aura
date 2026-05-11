import api from './api';

// ==================== Types ====================

export interface InvoiceData {
  id: string;
  enterpriseId: string;
  orderIds: string[];
  amount: string;
  type: 'NORMAL' | 'SPECIAL';
  title: string;
  taxNo: string | null;
  status: 'PENDING' | 'APPROVED' | 'ISSUED' | 'REJECTED';
  fileUrl: string | null;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceListResponse {
  list: InvoiceData[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateInvoiceData {
  orderIds: string[];
  type: 'NORMAL' | 'SPECIAL';
  title: string;
  taxNo?: string;
}

// ==================== Service ====================

export const invoiceService = {
  /** 获取发票列表 */
  getInvoices: async (params: { page?: number; pageSize?: number } = {}): Promise<InvoiceListResponse> => {
    const res: any = await api.get('/client/invoices', { params });
    return {
      list: Array.isArray(res?.list) ? res.list : [],
      total: res?.total ?? 0,
      page: res?.page ?? 1,
      pageSize: res?.pageSize ?? 20,
    };
  },

  /** 获取发票详情 */
  getInvoiceDetail: async (id: string): Promise<InvoiceData | null> => {
    const res: any = await api.get(`/client/invoices/${id}`);
    return res ?? null;
  },

  /** 申请开票 */
  createInvoice: async (data: CreateInvoiceData): Promise<InvoiceData | null> => {
    const res: any = await api.post('/client/invoices', data);
    return res ?? null;
  },
};
