import api from './api';

// ==================== Types ====================

export interface InvoiceOrderItem {
  productName: string;
  specsSnapshot: Record<string, string>;
  price: string;
  quantity: number;
  taxRate: number;
  taxAmount: string;
  image: string | null;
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

export interface InvoiceLog {
  id: string;
  invoiceId: string;
  action: 'CREATED' | 'APPROVED' | 'REJECTED' | 'ISSUED' | 'UPDATED' | 'UPLOADED';
  operatorId: string;
  operatorName: string;
  content: any;
  createdAt: string;
}

export interface InvoiceFile {
  id: string;
  invoiceId: string;
  fileUrl: string;
  fileName: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface InvoiceData {
  id: string;
  enterpriseId: string;
  orderIds: string[];
  amount: string;
  taxAmount: string | null;
  type: 'NORMAL' | 'SPECIAL';
  title: string;
  taxNo: string | null;
  bankName: string | null;
  bankAccount: string | null;
  companyAddr: string | null;
  companyPhone: string | null;
  userRemark: string | null;
  status: 'PENDING' | 'APPROVED' | 'ISSUED' | 'REJECTED';
  fileUrl: string | null;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
  invoiceOrders?: InvoiceOrder[];
  logs?: InvoiceLog[];
  files?: InvoiceFile[];
  _count?: { invoiceOrders: number };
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
  bankName?: string;
  bankAccount?: string;
  companyAddr?: string;
  companyPhone?: string;
  userRemark?: string;
}

export interface AvailableOrder {
  id: string;
  orderNo: string;
  totalAmount: string;
  status: string;
  createdAt: string;
  items: Array<{
    productName: string;
    specsSnapshot: Record<string, string>;
    price: string;
    quantity: number;
    taxRate: number;
    image: string | null;
  }>;
}

// ==================== Service ====================

export const invoiceService = {
  /** 获取发票列表 */
  getInvoices: async (params: { page?: number; pageSize?: number; status?: string } = {}): Promise<InvoiceListResponse> => {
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

  /** 获取可开票的订单列表 */
  getAvailableOrders: async (): Promise<AvailableOrder[]> => {
    const res: any = await api.get('/client/invoices/orders/available');
    return Array.isArray(res) ? res : [];
  },
};
