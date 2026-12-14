import { coreMigrations } from "@noces/core/db";
import { migrateWedding } from "@noces/core/db/migrate";
import { modules } from "../wedding.config";

// Core first, then every module of this wedding that brings tables, in the order listed.
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (see .env.example)");
await migrateWedding(url, [coreMigrations, ...modules.flatMap((m) => (m.migrations ? [m.migrations] : []))]);
console.log("Migrations applied.");
