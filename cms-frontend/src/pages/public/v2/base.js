// Route prefix for the V2 public site.
//
// The full CMS app mounts these pages under /v2. The standalone public build
// (see vite.public.config.mjs) sets VITE_PUBLIC_BASE to an empty string so the
// exact same components serve at the site root without any management routes.
export const PUBLIC_BASE = import.meta.env?.VITE_PUBLIC_BASE ?? '/v2';

// Build an in-site path, e.g. v2Path('/sermon') -> '/v2/sermon' or '/sermon'.
export const v2Path = (path = '') => `${PUBLIC_BASE}${path}` || '/';

// True only when this build includes the member login / CMS application.
export const HAS_MEMBER_AREA = PUBLIC_BASE !== '';
