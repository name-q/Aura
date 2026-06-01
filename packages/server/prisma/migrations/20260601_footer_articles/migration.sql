CREATE TABLE "footer_categories" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "sort" INTEGER NOT NULL DEFAULT 0,
  "enterprise_id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "footer_categories_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "footer_articles" (
  "id" TEXT NOT NULL,
  "category_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "show_in_footer" BOOLEAN NOT NULL DEFAULT true,
  "sort" INTEGER NOT NULL DEFAULT 0,
  "enterprise_id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "footer_articles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "footer_articles_slug_key" ON "footer_articles"("slug");
CREATE INDEX "footer_articles_category_id_idx" ON "footer_articles"("category_id");
CREATE INDEX "footer_articles_slug_idx" ON "footer_articles"("slug");

ALTER TABLE "footer_categories" ADD CONSTRAINT "footer_categories_enterprise_id_fkey" FOREIGN KEY ("enterprise_id") REFERENCES "enterprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "footer_articles" ADD CONSTRAINT "footer_articles_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "footer_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "footer_articles" ADD CONSTRAINT "footer_articles_enterprise_id_fkey" FOREIGN KEY ("enterprise_id") REFERENCES "enterprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
