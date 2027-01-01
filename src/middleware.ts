import { defineMiddleware } from 'astro:middleware';

// Prevent stale HTML in local dev and any dynamic response.
// Production static hosting also sets this via public/_headers.
export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  const type = response.headers.get('content-type') || '';
  if (type.includes('text/html')) {
    response.headers.set('Cache-Control', 'no-store, must-revalidate');
  }
  return response;
});
