import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SIZE, clampSize } from '../src/core/size.ts';

const area = { width: 1920, height: 1040 };

test('o tamanho do painel fica entre o mínimo legível e o monitor', () => {
  assert.deepEqual(clampSize({ width: 500.4, height: 700 }, area), { width: 500, height: 700 });
  assert.deepEqual(clampSize({ width: 10, height: 10 }, area), { width: 280, height: 220 });
  assert.deepEqual(clampSize({ width: 9999, height: 9999 }, area), area);
});

test('sem altura escolhida, o painel continua acompanhando o conteúdo', () => {
  assert.deepEqual(clampSize(DEFAULT_SIZE, area), DEFAULT_SIZE);
});
