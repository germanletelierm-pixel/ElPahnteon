-- AlterTable
ALTER TABLE "User" ADD COLUMN     "email" VARCHAR(255),
ADD COLUMN     "passwordHash" VARCHAR(255),
ADD COLUMN     "username" VARCHAR(64);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
