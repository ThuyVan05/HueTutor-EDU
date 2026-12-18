-- CreateTable
CREATE TABLE "class_messages" (
    "id" SERIAL NOT NULL,
    "class_id" INTEGER NOT NULL,
    "sender_id" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "class_messages_class_id_created_at_idx" ON "class_messages"("class_id", "created_at");

-- CreateIndex
CREATE INDEX "class_messages_class_id_is_read_idx" ON "class_messages"("class_id", "is_read");

-- AddForeignKey
ALTER TABLE "class_messages" ADD CONSTRAINT "class_messages_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_messages" ADD CONSTRAINT "class_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
