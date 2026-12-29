import { build } from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
await Promise.all([
  build({
    entryPoints: { main: 'src/main/main.ts', preload: 'src/main/preload.ts' },
    outdir: 'dist', outExtension: { '.js': '.cjs' }, bundle: true, platform: 'node', format: 'cjs',
    external: ['electron'], define: { 'import.meta.dirname': '__dirname' },
  }),
  build({ entryPoints: ['src/ui/overlay.ts', 'src/ui/settings.ts'], outdir: 'dist', bundle: true, format: 'iife' }),
  ...['overlay.html', 'overlay.css', 'settings.html', 'settings.css'].map((f) => copyFile(`src/ui/${f}`, `dist/${f}`)),
]);
