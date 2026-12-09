import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarIdentificador, validarProducto } from '../src/validacion.js';

test('crea datos limpios y omite identificador y fecha enviados por el cliente', () => {
  assert.deepEqual(validarProducto({ id: 99, createdAt: 'fecha falsa', nombre: ' Mochila ', precio: 25.5, categoria: ' Accesorios ' }, false),
    { nombre: 'Mochila', precio: 25.5, categoria: 'Accesorios' });
});
test('rechaza campos vacíos, precios inválidos e identificadores fuera de rango', () => {
  for (const precio of ['', '12', -1, NaN, Infinity]) {
    assert.throws(() => validarProducto({ nombre: 'Cuaderno', categoria: 'Papelería', precio }, false));
  }
  assert.throws(() => validarProducto({ nombre: ' ', categoria: 'Papelería', precio: 1 }, false));
  for (const id of ['0', '-1', '1.5', 'abc', '2147483648']) assert.throws(() => validarIdentificador(id));
  assert.equal(validarIdentificador('15'), 15);
});
test('permite actualizar solo precio o quitar foto sin sobrescribir otros campos', () => {
  assert.deepEqual(validarProducto({ precio: 0 }, true), { precio: 0 });
  assert.deepEqual(validarProducto({ fotoBase64: null }, true), { fotoBase64: null });
  assert.throws(() => validarProducto({}, true));
  assert.throws(() => validarProducto({ fotoBase64: 'data:image/jpeg;base64,abc' }, true));
});
