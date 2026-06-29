-- Product: add unit and min_order columns
ALTER TABLE "products" ADD COLUMN "unit" TEXT DEFAULT '件';
ALTER TABLE "products" ADD COLUMN "min_order" INTEGER DEFAULT 1;

-- ProductSku: add unit and min_order columns
ALTER TABLE "product_skus" ADD COLUMN "unit" TEXT;
ALTER TABLE "product_skus" ADD COLUMN "min_order" INTEGER;
