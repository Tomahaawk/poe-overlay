import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSafeShortcut } from '../src/core/keys.ts';

test('só aceita atalhos que não roubam teclas comuns do jogo', () => {
  for (const ok of ['Control+F9', 'F9', 'Ctrl+Shift+X', 'Alt+Home']) assert.ok(isSafeShortcut(ok), ok);
  for (const bad of ['', 'X', 'Shift+X', 'Banana+X', 'Control+', 'F25', 'Control+Banana']) assert.ok(!isSafeShortcut(bad), bad);
});
