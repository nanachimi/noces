import { coreMigrations } from "@noces/core/db";
import { migrateWedding } from "@noces/core/db/migrate";

// Packages of this wedding, in dependency order (core first).
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (see .env.example)");
await migrateWedding(url, [coreMigrations]);
console.log("Migrations applied.");
