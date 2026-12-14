/*
 * The wedding's configuration, injected by the app: every wedding app aliases `@noces/wedding` to
 * its own `wedding.config.ts` (tsconfig `paths` and Next.js `turbopack.resolveAlias`). Packages
 * import it from here and never know which wedding they serve.
 */
declare module "@noces/wedding" {
  export const wedding: import("../config/schema").Wedding;
}
