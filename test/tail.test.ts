import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Tail } from '../src/main/tail.ts';
import { libraryPaths } from '../src/main/detect.ts';

test('entrega só linhas completas e recomeça se o log for zerado', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'poe-overlay-'));
  try {
    const path = join(dir, 'Client.txt');
    const seen: string[] = [];
    const tail = new Tail(path, (lines) => seen.push(...lines.filter(Boolean)));
    const bytes = Buffer.from('um\r\ndois é');
    await writeFile(path, bytes.subarray(0, -1));
    await tail.read();
    assert.deepEqual(seen, ['um']);
    await appendFile(path, Buffer.concat([bytes.subarray(-1), Buffer.from('\r\n')]));
    await tail.read();
    assert.deepEqual(seen, ['um', 'dois é']);
    await writeFile(path, 'novo\n');
    await tail.read();
    assert.deepEqual(seen, ['um', 'dois é', 'novo']);
  } finally {
    await rm(dir, { recursive: true });
  }
});

test('lê as bibliotecas da Steam', () => {
  assert.deepEqual(libraryPaths('"path"\t\t"E:\\\\SteamLibrary"'), ['E:\\SteamLibrary']);
});
