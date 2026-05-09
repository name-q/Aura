import { Router } from 'express';
import authRouter from './auth.js';
import homeRouter from './home.js';
import productsRouter from './products.js';
import cartRouter from './cart.js';

const router = Router();

router.use('/auth', authRouter);
router.use('/home', homeRouter);
router.use('/products', productsRouter);
router.use('/cart', cartRouter);

export default router;
