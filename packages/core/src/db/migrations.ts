import { fileURLToPath } from "node:url";

/**
 * SQL migrations shipped by a Noces package. Each package keeps its own history table
 * (`drizzle.__noces_<name>`), so modules can be added to a wedding later and migrate on their own.
 * Core comes first; a module only references core tables or modules listed before it.
 */
export type PackageMigrations = { name: string; folder: string };

export const coreMigrations: PackageMigrations = {
  name: "core",
  folder: fileURLToPath(new URL("../../drizzle", import.meta.url)),
};

export const migrationTable = (name: string) => `__noces_${name.replace(/[^a-z0-9]/g, "_")}`;
