import request from './request';

export interface ShippingCarrier {
  id: string;
  name: string;
  trackingUrl: string | null;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingCarrierPayload {
  name: string;
  trackingUrl?: string;
  enabled?: boolean;
}

export const getShippingCarriers = (params?: { page?: number; pageSize?: number; keyword?: string }) =>
  request.get('/shipping-carriers', { params });

export const getEnabledCarriers = () =>
  request.get('/shipping-carriers/enabled');

export const createShippingCarrier = (data: ShippingCarrierPayload) =>
  request.post('/shipping-carriers', data);

export const updateShippingCarrier = (id: string, data: Partial<ShippingCarrierPayload>) =>
  request.put(`/shipping-carriers/${id}`, data);

export const deleteShippingCarrier = (id: string) =>
  request.delete(`/shipping-carriers/${id}`);
