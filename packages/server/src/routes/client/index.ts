import { Router } from 'express';
import authRouter from './auth.js';
import homeRouter from './home.js';
import productsRouter from './products.js';
import searchRouter from './search.js';
import cartRouter from './cart.js';
import addressRouter from './address.js';
import orderRouter from './order.js';
import balanceRouter from './balance.js';
import invoiceRouter from './invoice.js';
import configRouter from './config.js';
import notificationRouter from './notification.js';
import userRouter from './user.js';
import pageConfigRouter from './pageConfig.js';
import shippingCarrierRouter from './shippingCarrier.js';
import enterpriseRouter from './enterprise.js';
import aiRouter from './ai.js';
import footerRouter from './footer.js';
import pagesRouter from './pages.js';

const router = Router();

router.use('/auth', authRouter);
router.use('/home', homeRouter);
router.use('/products', searchRouter); // 搜索路由挂在 /products 下（search, suggest, hot-searches）
router.use('/products', productsRouter);
router.use('/cart', cartRouter);
router.use('/addresses', addressRouter);
router.use('/orders', orderRouter);
router.use('/balance', balanceRouter);
router.use('/invoices', invoiceRouter);
router.use('/config', configRouter);
router.use('/notifications', notificationRouter);
router.use('/user', userRouter);
router.use('/page-config', pageConfigRouter);
router.use('/shipping-carriers', shippingCarrierRouter);
router.use('/enterprise', enterpriseRouter);
router.use('/ai', aiRouter);
router.use('/footer', footerRouter);
router.use('/pages', pagesRouter);

export default router;
