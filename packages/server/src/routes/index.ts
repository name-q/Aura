import { Router } from 'express';
import authRouter from './auth.js';
import setupRouter from './setup.js';
import productRouter from './product.js';
import categoryRouter from './category.js';
import uploadRouter from './upload.js';
import orderRouter from './order.js';
import enterpriseRouter from './enterprise.js';
import financeRouter from './finance.js';
import dashboardRouter from './dashboard.js';
import roleRouter, { PERMISSIONS } from './role.js';
import settingRouter from './setting.js';
import userRouter from './user.js';
import inventoryRouter from './inventory.js';
import clientRouter from './client/index.js';
import regionRouter from './region.js';
import notificationRouter from './notification.js';
import invoiceRouter from './invoice.js';
import pageConfigRouter from './pageConfig.js';
import assetRouter from './asset.js';
import templateRouter from './template.js';
import shippingCarrierRouter from './shippingCarrier.js';
import cloudServiceRouter from './cloudService.js';
import searchRouter from './search.js';
import sseRouter from './sse.js';
import publicUploadRouter from './publicUpload.js';
import footerRouter from './footer.js';
import { authenticate } from '../middlewares/auth.js';
import { success } from '../utils/response.js';

const router = Router();

router.use('/auth', authRouter);
router.use('/setup', setupRouter);
router.use('/products', productRouter);
router.use('/categories', categoryRouter);
router.use('/upload', publicUploadRouter);
router.use('/upload', uploadRouter);
router.use('/orders', orderRouter);
router.use('/enterprises', enterpriseRouter);
router.use('/finance', financeRouter);
router.use('/dashboard', dashboardRouter);
router.use('/roles', roleRouter);
router.use('/settings', settingRouter);
router.use('/users', userRouter);
router.use('/inventory', inventoryRouter);
router.use('/regions', regionRouter);
router.use('/notifications', notificationRouter);
router.use('/invoices', invoiceRouter);
router.use('/page-configs', pageConfigRouter);
router.use('/admin/assets', assetRouter);
router.use('/templates', templateRouter);
router.use('/shipping-carriers', shippingCarrierRouter);
router.use('/admin/cloud-services', cloudServiceRouter);
router.use('/admin/search', searchRouter);
router.use('/sse', sseRouter);
router.use('/footer', footerRouter);
router.use('/client', clientRouter);

// GET /api/permissions - 独立的权限列表端点
router.get('/permissions', authenticate, (_req, res) => {
  success(res, PERMISSIONS);
});

export default router;
