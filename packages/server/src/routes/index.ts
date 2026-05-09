import { Router } from 'express';
import authRouter from './auth.js';

const router = Router();

router.use('/auth', authRouter);

// 后续路由在此注册
// router.use('/products', productsRouter);
// router.use('/orders', ordersRouter);
// router.use('/enterprises', enterprisesRouter);
// router.use('/finance', financeRouter);
// router.use('/invoices', invoicesRouter);
// router.use('/system', systemRouter);

export default router;
