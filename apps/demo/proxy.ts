import { createNocesProxy } from "@noces/core/proxy";

export default createNocesProxy();

// Must stay a literal (read at build time): everything but build assets and the favicon.
export const config = {
  matcher: ["/((?!_next/static/|_next/image$|favicon\\.ico$|icon\\.svg$|__nextjs).*)"],
};
