import test from 'node:test';
import assert from 'node:assert/strict';
import middleware from '../middleware.js';

const ruta = 'https://ejemplo.test/api/auth/recovery-dni';
const consulta = body => new Request(ruta, { method: 'POST', body, headers: { 'Content-Type': 'application/json' } });

test('solo pasa a Laravel un DNI de ocho dígitos y el cuerpo se conserva', async () => {
  const datos = { dni: '01234567' };
  const request = consulta(JSON.stringify(datos));
  const respuesta = await middleware(request);
  assert.equal(respuesta.headers.get('x-middleware-next'), '1');
  assert.deepEqual(await request.json(), datos);
});

test('rechaza longitudes incorrectas, tipos incorrectos, separadores y JSON inválido', async () => {
  const casos = ['', '1234567', '123456789', '123456789012345', '12A45678', '1234 5678', 12345678, null, undefined];
  for (const body of ['{', ...casos.map(dni => JSON.stringify({ dni }))]) {
    const respuesta = await middleware(consulta(body));
    assert.equal(respuesta.status, 422);
    assert.equal(respuesta.headers.get('Cache-Control'), 'no-store');
    assert.ok((await respuesta.json()).errors.dni.length);
  }
});

test('la validación no afecta el envío del código ni las solicitudes OPTIONS', async () => {
  for (const request of [new Request(ruta + '/reset', { method: 'POST' }), new Request(ruta, { method: 'OPTIONS' })]) {
    assert.equal((await middleware(request)).headers.get('x-middleware-next'), '1');
  }
});
