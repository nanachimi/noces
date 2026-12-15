/*
 * The modules the app offers, injected by the app: it aliases `@noces/app` to its own
 * `noces.config.ts` (tsconfig `paths` and Next.js `turbopack.resolveAlias`). Packages import them
 * from here; which wedding a request serves is decided per request from its address.
 */
declare module "@noces/app" {
  export const modules: readonly import("../modules").NocesModule[];
}
