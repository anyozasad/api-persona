import { next } from '@vercel/functions/middleware';

export const config = { matcher: '/api/auth/recovery-dni' };

// Verificar solo la búsqueda de cuenta. El cambio con código usa otra ruta.
export default async function middleware(request) {
  const path = new URL(request.url).pathname.replace(/\/$/, '');
  if (request.method !== 'POST' || path !== '/api/auth/recovery-dni') return next();

  // Conservar el cuerpo original para la reescritura hacia Laravel.
  const datos = await request.clone().json().catch(() => null);
  if (typeof datos?.dni === 'string' && /^[0-9]{8}$/.test(datos.dni)) return next();

  const mensaje = 'El DNI debe tener exactamente 8 números.';
  return Response.json({ mensaje, errors: { dni: [mensaje] } }, {
    status: 422,
    headers: { 'Cache-Control': 'no-store' }
  });
}
