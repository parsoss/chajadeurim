-- CreateTable
CREATE TABLE "post_recommendations" (
    "post_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "post_recommendations_pkey" PRIMARY KEY ("post_id","user_id")
);

-- CreateIndex
CREATE INDEX "post_recommendations_user_id_created_at_idx" ON "post_recommendations"("user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "post_recommendations" ADD CONSTRAINT "post_recommendations_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_recommendations" ADD CONSTRAINT "post_recommendations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
