-- Product: add import-related fields
ALTER TABLE "products" ADD COLUMN "source_url" TEXT;
ALTER TABLE "products" ADD COLUMN "source_platform" TEXT;
ALTER TABLE "products" ADD COLUMN "image_transfer_status" TEXT;
