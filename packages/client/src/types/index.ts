// Product types
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  images: string[];
  category: string;
  categoryId: string;
  tags: string[];
  sales: number;
  stock: number;
  unit: string;
  minOrder: number;
  skus: ProductSku[];
  specs: ProductSpec[];
  details: string;
  detail?: string;
  techParams?: { key: string; value: string }[];
  createdAt: string;
}

export interface ProductSku {
  id: string;
  name: string;
  specs: Record<string, string>;
  price: number;
  originalPrice?: number;
  stock: number;
  image?: string;
  images?: string[];
  techParams?: { key: string; value: string }[];
  unit?: string;
  minOrder?: number;
}
export interface ProductSpec {
  name: string;
  values: SpecValue[];
}

export interface SpecValue {
  label: string;
  value: string;
  image?: string;
  images?: string[];
  techParams?: { key: string; value: string }[];
  disabled?: boolean;
}

// Category types
export interface Category {
  id: string;
  name: string;
  icon?: string;
  image?: string;
  images?: string[];
  techParams?: { key: string; value: string }[];
  children?: Category[];
}

// Cart types
export interface CartItem {
  id: string;
  productId: string;
  skuId: string;
  name: string;
  image: string;
  specs: Record<string, string>;
  price: number;
  quantity: number;
  stock: number;
  checked: boolean;
  unit?: string;
  minOrder?: number;
}

// Banner types
export interface Banner {
  id: string;
  image: string;
  title: string;
  subtitle?: string;
  link?: string;
}

// Search & Filter
export interface SearchParams {
  keyword?: string;
  categoryId?: string;
  sortBy?: 'price_asc' | 'price_desc' | 'sales' | 'newest';
  minPrice?: number;
  maxPrice?: number;
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// User types
export interface User {
  id: string;
  username: string;
  nickname: string;
  avatar?: string;
  phone?: string;
  email?: string;
  company?: string;
  companyAddress?: string;
  contactName?: string;
  contactPhone?: string;
}

// Address types
export interface Address {
  id: string;
  name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  provinceCode?: string;
  cityCode?: string;
  districtCode?: string;
  detail: string;
  isDefault: boolean;
  tag?: string;
}

// Order types
export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'completed' | 'cancelled' | 'refunding' | 'refunded';

export interface OrderItem {
  id: string;
  productId: string;
  skuId: string;
  name: string;
  image: string;
  specs: Record<string, string>;
  price: number;
  quantity: number;
  unit?: string;
}

export interface Order {
  id: string;
  orderNo: string;
  status: OrderStatus;
  items: OrderItem[];
  totalAmount: number;
  payAmount: number;
  freight: number;
  address: Address;
  payMethod: string;
  remark?: string;
  createdAt: string;
  paidAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  logistics?: LogisticsInfo;
  invoice?: InvoiceInfo;
  refund?: RefundInfo;
}

export interface LogisticsInfo {
  company: string;
  trackingNo: string;
  tracks: LogisticsTrack[];
}

export interface LogisticsTrack {
  time: string;
  content: string;
}

export interface InvoiceInfo {
  type: 'personal' | 'company';
  title: string;
  taxNo?: string;
  status: 'pending' | 'issued' | 'rejected';
}

export interface RefundInfo {
  id: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  reason: string;
  amount: number;
  description?: string;
  images?: string[];
  createdAt: string;
  processedAt?: string;
}

// Fund types
export interface FundAccount {
  balance: number;
  frozenAmount: number;
}

export interface Transaction {
  id: string;
  type: 'recharge' | 'payment' | 'refund' | 'withdraw';
  amount: number;
  balance: number;
  description: string;
  status: 'success' | 'pending' | 'failed';
  createdAt: string;
  orderNo?: string;
}

export interface RechargeRecord {
  id: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  paymentMethod: string;
  voucher?: string;
  createdAt: string;
  processedAt?: string;
  remark?: string;
}
