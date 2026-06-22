-- ProductSku: add unit and min_order columns
ALTER TABLE "product_skus" ADD COLUMN "unit" TEXT;
ALTER TABLE "product_skus" ADD COLUMN "min_order" INTEGER;
