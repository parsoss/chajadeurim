-- Existing messages are treated as read when unread counters are introduced.
ALTER TABLE "posts"
    ALTER COLUMN "happened_at" DROP NOT NULL;

ALTER TABLE "chat_rooms"
    ADD COLUMN "owner_unread_count" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "requester_unread_count" INTEGER NOT NULL DEFAULT 0,
    ADD CONSTRAINT "chat_rooms_unread_counts_check"
        CHECK ("owner_unread_count" >= 0 AND "requester_unread_count" >= 0);
