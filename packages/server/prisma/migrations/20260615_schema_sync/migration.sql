-- ============================================================
-- Full schema sync: add all missing tables, columns, enums, indexes
-- ============================================================

-- ==================== New Enums ====================

CREATE TYPE "StockLogType" AS ENUM ('IN', 'OUT', 'ADJUST');
CREATE TYPE "NotificationType" AS ENUM ('ORDER', 'INVENTORY', 'RECHARGE', 'ENTERPRISE', 'REFUND', 'SYSTEM');
CREATE TYPE "TargetType" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "PageStatus" AS ENUM ('DRAFT', 'PUBLISHED');
CREATE TYPE "InvoiceAction" AS ENUM ('CREATED', 'APPROVED', 'REJECTED', 'ISSUED', 'UPDATED', 'UPLOADED');

-- ==================== Missing columns on existing tables ====================

-- products: tech_params, tags
ALTER TABLE "products" ADD COLUMN "tech_params" JSONB;
ALTER TABLE "products" ADD COLUMN "tags" JSONB;

-- product_skus: tax_rate, tech_params, images
ALTER TABLE "product_skus" ADD COLUMN "tax_rate" INTEGER NOT NULL DEFAULT 13;
ALTER TABLE "product_skus" ADD COLUMN "tech_params" JSONB;
ALTER TABLE "product_skus" ADD COLUMN "images" JSONB;

-- refunds: previous_status + drop unique constraint on order_id
ALTER TABLE "refunds" ADD COLUMN "previous_status" TEXT;
DROP INDEX IF EXISTS "refunds_order_id_key";

-- invoices: new columns for enhanced invoice
ALTER TABLE "invoices" ADD COLUMN "tax_amount" DECIMAL(10,2);
ALTER TABLE "invoices" ADD COLUMN "bank_name" TEXT;
ALTER TABLE "invoices" ADD COLUMN "bank_account" TEXT;
ALTER TABLE "invoices" ADD COLUMN "company_addr" TEXT;
ALTER TABLE "invoices" ADD COLUMN "company_phone" TEXT;
ALTER TABLE "invoices" ADD COLUMN "user_remark" TEXT;

-- enterprises: license_image
ALTER TABLE "enterprises" ADD COLUMN "license_image" TEXT;

-- categories: image
ALTER TABLE "categories" ADD COLUMN "image" TEXT;

-- addresses: province_code, city_code, district_code, sort
ALTER TABLE "addresses" ADD COLUMN "province_code" TEXT;
ALTER TABLE "addresses" ADD COLUMN "city_code" TEXT;
ALTER TABLE "addresses" ADD COLUMN "district_code" TEXT;
ALTER TABLE "addresses" ADD COLUMN "sort" INTEGER NOT NULL DEFAULT 0;

-- ==================== New Tables ====================

-- Invoice Orders (many-to-many detail)
CREATE TABLE "invoice_orders" (
    "id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "order_no" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "tax_amount" DECIMAL(10,2) NOT NULL,
    "items_snapshot" JSONB NOT NULL,
    CONSTRAINT "invoice_orders_pkey" PRIMARY KEY ("id")
);

-- Invoice Logs
CREATE TABLE "invoice_logs" (
    "id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "action" "InvoiceAction" NOT NULL,
    "operator_id" TEXT NOT NULL,
    "operator_name" TEXT NOT NULL,
    "content" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "invoice_logs_pkey" PRIMARY KEY ("id")
);

-- Invoice Files
CREATE TABLE "invoice_files" (
    "id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "file_url" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "uploaded_by" TEXT NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "invoice_files_pkey" PRIMARY KEY ("id")
);

-- Regions
CREATE TABLE "regions" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parent_code" TEXT,
    "level" INTEGER NOT NULL,
    "pinyin" TEXT,
    CONSTRAINT "regions_pkey" PRIMARY KEY ("code")
);

-- Carts
CREATE TABLE "carts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "sku_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "carts_pkey" PRIMARY KEY ("id")
);

-- Stock Logs
CREATE TABLE "stock_logs" (
    "id" TEXT NOT NULL,
    "sku_id" TEXT NOT NULL,
    "type" "StockLogType" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "stock_after" INTEGER NOT NULL,
    "remark" TEXT,
    "operator_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "stock_logs_pkey" PRIMARY KEY ("id")
);

-- Notifications
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "link" TEXT,
    "target_type" "TargetType" NOT NULL,
    "target_id" TEXT,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "related_id" TEXT,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- Page Configs
CREATE TABLE "page_configs" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "PageStatus" NOT NULL DEFAULT 'DRAFT',
    "modules" JSONB NOT NULL DEFAULT '[]',
    "version" INTEGER NOT NULL DEFAULT 1,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "page_configs_pkey" PRIMARY KEY ("id")
);

-- Page Versions
CREATE TABLE "page_versions" (
    "id" TEXT NOT NULL,
    "page_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "modules" JSONB NOT NULL,
    "operator" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "page_versions_pkey" PRIMARY KEY ("id")
);

-- Home Templates
CREATE TABLE "home_templates" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "thumbnail" TEXT,
    "modules" JSONB NOT NULL DEFAULT '[]',
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "home_templates_pkey" PRIMARY KEY ("id")
);

-- Asset Folders
CREATE TABLE "asset_folders" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parent_id" TEXT,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "asset_folders_pkey" PRIMARY KEY ("id")
);

-- Assets
CREATE TABLE "assets" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "oss_key" TEXT NOT NULL,
    "folder_id" TEXT,
    "size" INTEGER NOT NULL,
    "mime_type" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "assets_pkey" PRIMARY KEY ("id")
);

-- Shipping Carriers
CREATE TABLE "shipping_carriers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tracking_url" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "shipping_carriers_pkey" PRIMARY KEY ("id")
);

-- ==================== Indexes ====================

CREATE INDEX "regions_parent_code_idx" ON "regions"("parent_code");
CREATE INDEX "regions_level_idx" ON "regions"("level");
CREATE UNIQUE INDEX "carts_user_id_sku_id_key" ON "carts"("user_id", "sku_id");
CREATE INDEX "notifications_target_type_target_id_is_read_idx" ON "notifications"("target_type", "target_id", "is_read");
CREATE INDEX "notifications_created_at_idx" ON "notifications"("created_at");
CREATE INDEX "page_versions_page_id_idx" ON "page_versions"("page_id");
CREATE INDEX "assets_folder_id_idx" ON "assets"("folder_id");
CREATE INDEX "assets_created_at_idx" ON "assets"("created_at");

-- ==================== Foreign Keys ====================

-- invoice_orders
ALTER TABLE "invoice_orders" ADD CONSTRAINT "invoice_orders_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- invoice_logs
ALTER TABLE "invoice_logs" ADD CONSTRAINT "invoice_logs_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- invoice_files
ALTER TABLE "invoice_files" ADD CONSTRAINT "invoice_files_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- carts
ALTER TABLE "carts" ADD CONSTRAINT "carts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "carts" ADD CONSTRAINT "carts_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "carts" ADD CONSTRAINT "carts_sku_id_fkey" FOREIGN KEY ("sku_id") REFERENCES "product_skus"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- stock_logs
ALTER TABLE "stock_logs" ADD CONSTRAINT "stock_logs_sku_id_fkey" FOREIGN KEY ("sku_id") REFERENCES "product_skus"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- page_versions
ALTER TABLE "page_versions" ADD CONSTRAINT "page_versions_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "page_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- asset_folders (self-referencing)
ALTER TABLE "asset_folders" ADD CONSTRAINT "asset_folders_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "asset_folders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- assets
ALTER TABLE "assets" ADD CONSTRAINT "assets_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "asset_folders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
