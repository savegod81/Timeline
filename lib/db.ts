import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'prisma', 'dev.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize tables if they don't exist
export function initializeDb() {
    db.exec(`
        CREATE TABLE IF NOT EXISTS "User" (
            "id" TEXT PRIMARY KEY,
            "username" TEXT UNIQUE,
            "email" TEXT UNIQUE,
            "passwordHash" TEXT NOT NULL,
            "createdAt" DATETIME NOT NULL
        );

        CREATE TABLE IF NOT EXISTS "Category" (
            "id" TEXT PRIMARY KEY,
            "name" TEXT NOT NULL,
            "color" TEXT NOT NULL,
            "userId" TEXT,
            "createdAt" DATETIME NOT NULL
        );

        CREATE TABLE IF NOT EXISTS "Location" (
            "id" TEXT PRIMARY KEY,
            "name" TEXT NOT NULL,
            "address" TEXT,
            "userId" TEXT,
            "createdAt" DATETIME NOT NULL
        );

        CREATE TABLE IF NOT EXISTS "Event" (
            "id" TEXT PRIMARY KEY,
            "title" TEXT NOT NULL,
            "description" TEXT,
            "startDate" DATETIME NOT NULL,
            "endDate" DATETIME,
            "userId" TEXT NOT NULL,
            "categoryId" TEXT,
            "locationId" TEXT,
            "createdAt" DATETIME NOT NULL
        );

        CREATE INDEX IF NOT EXISTS "Category_userId_idx" ON "Category"("userId");
        CREATE INDEX IF NOT EXISTS "Location_userId_idx" ON "Location"("userId");
        CREATE INDEX IF NOT EXISTS "Event_userId_idx" ON "Event"("userId");
        CREATE INDEX IF NOT EXISTS "Event_startDate_idx" ON "Event"("startDate");
        CREATE INDEX IF NOT EXISTS "Event_categoryId_idx" ON "Event"("categoryId");
        CREATE INDEX IF NOT EXISTS "Event_locationId_idx" ON "Event"("locationId");
    `);
}

// Call initialization on first import
initializeDb();

export default db;