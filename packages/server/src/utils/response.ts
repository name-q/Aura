import { Response } from 'express';

export interface ApiResponse<T = unknown> {
  code: number;
  data: T;
  message: string;
}

export interface PaginatedData<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

export function success<T>(res: Response, data: T, message = 'ok') {
  return res.json({ code: 0, data, message });
}

export function paginated<T>(
  res: Response,
  list: T[],
  total: number,
  page: number,
  pageSize: number
) {
  return res.json({
    code: 0,
    data: { list, total, page, pageSize },
    message: 'ok',
  });
}

export function fail(res: Response, message: string, code = 400, statusCode?: number) {
  return res.status(statusCode || code).json({ code, data: null, message });
}
