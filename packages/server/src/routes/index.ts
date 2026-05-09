import { Router } from 'express';
import authRouter from './auth.js';
import productRouter from './product.js';
import categoryRouter from './category.js';
import uploadRouter from './upload.js';
import orderRouter from './order.js';
import enterpriseRouter from './enterprise.js';
import financeRouter from './finance.js';
import invoiceRouter from './invoice.js';
import dashboardRouter from './dashboard.js';

const router = Router();

router.use('/auth', authRouter);
router.use('/products', productRouter);
router.use('/categories', categoryRouter);
router.use('/upload', uploadRouter);
router.use('/orders', orderRouter);
router.use('/enterprises', enterpriseRouter);
router.use('/finance', financeRouter);
router.use('/invoices', invoiceRouter);
router.use('/dashboard', dashboardRouter);

export default router;
