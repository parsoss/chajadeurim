-- CreateEnum
CREATE TYPE "post_kind" AS ENUM ('lost', 'found');

-- CreateEnum
CREATE TYPE "post_status" AS ENUM ('open', 'resolved');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "nickname" VARCHAR(20) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" CHAR(64) NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "last_active_at" TIMESTAMPTZ(3) NOT NULL,
    "mfa" VARCHAR(16),
    "metadata" JSONB,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_tokens" (
    "id" CHAR(64) NOT NULL,
    "purpose" VARCHAR(32) NOT NULL,
    "user_id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "fingerprint" CHAR(64),
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "email_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" VARCHAR(32) NOT NULL,
    "name" VARCHAR(32) NOT NULL,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "posts" (
    "id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "kind" "post_kind" NOT NULL,
    "status" "post_status" NOT NULL DEFAULT 'open',
    "category_id" VARCHAR(32) NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "description" TEXT NOT NULL,
    "location_name" VARCHAR(100) NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "happened_at" TIMESTAMPTZ(3) NOT NULL,
    "resolved_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_images" (
    "id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "storage_path" TEXT NOT NULL,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "captured_at" TIMESTAMPTZ(3),
    "exif_latitude" DOUBLE PRECISION,
    "exif_longitude" DOUBLE PRECISION,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "post_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_rooms" (
    "id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "requester_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" UUID NOT NULL,
    "room_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- Keep invariants in the database as well as at the API boundary.
ALTER TABLE "users"
    ADD CONSTRAINT "users_email_kaist_check"
        CHECK ("email" ~ '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@kaist[.]ac[.]kr$'),
    ADD CONSTRAINT "users_nickname_check"
        CHECK (char_length(btrim("nickname")) BETWEEN 2 AND 20 AND "nickname" ~ '^[가-힣A-Za-z0-9_ ]+$'),
    ADD CONSTRAINT "users_password_hash_check"
        CHECK (char_length("password_hash") > 0);

ALTER TABLE "sessions"
    ADD CONSTRAINT "sessions_mfa_check"
        CHECK ("mfa" IS NULL OR "mfa" IN ('pending', 'verified')),
    ADD CONSTRAINT "sessions_time_order_check"
        CHECK ("created_at" <= "last_active_at" AND "last_active_at" <= "expires_at");

ALTER TABLE "email_tokens"
    ADD CONSTRAINT "email_tokens_purpose_check"
        CHECK ("purpose" IN ('password-reset', 'email-verification')),
    ADD CONSTRAINT "email_tokens_email_check"
        CHECK ("email" ~ '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@kaist[.]ac[.]kr$'),
    ADD CONSTRAINT "email_tokens_expiry_check"
        CHECK ("created_at" < "expires_at");

ALTER TABLE "categories"
    ADD CONSTRAINT "categories_id_check"
        CHECK ("id" ~ '^[a-z0-9-]+$'),
    ADD CONSTRAINT "categories_name_check"
        CHECK (char_length(btrim("name")) BETWEEN 1 AND 32),
    ADD CONSTRAINT "categories_sort_order_check"
        CHECK ("sort_order" >= 0);

ALTER TABLE "posts"
    ADD CONSTRAINT "posts_title_check"
        CHECK (char_length(btrim("title")) BETWEEN 1 AND 100),
    ADD CONSTRAINT "posts_description_check"
        CHECK (char_length(btrim("description")) BETWEEN 1 AND 5000),
    ADD CONSTRAINT "posts_location_name_check"
        CHECK (char_length(btrim("location_name")) BETWEEN 1 AND 100),
    ADD CONSTRAINT "posts_coordinates_check"
        CHECK (
            ("latitude" IS NULL AND "longitude" IS NULL)
            OR ("latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180)
        ),
    ADD CONSTRAINT "posts_resolution_check"
        CHECK (
            ("status" = 'open' AND "resolved_at" IS NULL)
            OR ("status" = 'resolved' AND "resolved_at" IS NOT NULL)
        );

ALTER TABLE "post_images"
    ADD CONSTRAINT "post_images_storage_path_check"
        CHECK (char_length(btrim("storage_path")) BETWEEN 1 AND 1024),
    ADD CONSTRAINT "post_images_sort_order_check"
        CHECK ("sort_order" BETWEEN 0 AND 4),
    ADD CONSTRAINT "post_images_coordinates_check"
        CHECK (
            ("exif_latitude" IS NULL AND "exif_longitude" IS NULL)
            OR ("exif_latitude" BETWEEN -90 AND 90 AND "exif_longitude" BETWEEN -180 AND 180)
        );

ALTER TABLE "chat_rooms"
    ADD CONSTRAINT "chat_rooms_distinct_members_check"
        CHECK ("owner_id" <> "requester_id");

ALTER TABLE "messages"
    ADD CONSTRAINT "messages_body_check"
        CHECK (char_length(btrim("body")) BETWEEN 1 AND 2000);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "email_tokens_user_id_purpose_idx" ON "email_tokens"("user_id", "purpose");

-- CreateIndex
CREATE INDEX "email_tokens_expires_at_idx" ON "email_tokens"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");

-- CreateIndex
CREATE INDEX "posts_created_at_id_idx" ON "posts"("created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "posts_author_id_created_at_idx" ON "posts"("author_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "posts_kind_status_category_id_created_at_idx" ON "posts"("kind", "status", "category_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "posts_id_author_id_key" ON "posts"("id", "author_id");

-- CreateIndex
CREATE UNIQUE INDEX "post_images_storage_path_key" ON "post_images"("storage_path");

-- CreateIndex
CREATE UNIQUE INDEX "post_images_post_id_sort_order_key" ON "post_images"("post_id", "sort_order");

-- CreateIndex
CREATE INDEX "chat_rooms_owner_id_created_at_idx" ON "chat_rooms"("owner_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "chat_rooms_requester_id_created_at_idx" ON "chat_rooms"("requester_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "chat_rooms_post_id_requester_id_key" ON "chat_rooms"("post_id", "requester_id");

-- CreateIndex
CREATE INDEX "messages_room_id_created_at_id_idx" ON "messages"("room_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "messages_sender_id_idx" ON "messages"("sender_id");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_tokens" ADD CONSTRAINT "email_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_images" ADD CONSTRAINT "post_images_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_rooms" ADD CONSTRAINT "chat_rooms_post_id_owner_id_fkey" FOREIGN KEY ("post_id", "owner_id") REFERENCES "posts"("id", "author_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_rooms" ADD CONSTRAINT "chat_rooms_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_rooms" ADD CONSTRAINT "chat_rooms_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "chat_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
