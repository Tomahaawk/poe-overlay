import { open, stat } from 'node:fs/promises';

const CHUNK = 1 << 20;
const NEWLINE = 0x0a;

/** Segue um arquivo que só cresce, entregando linhas completas. Só leitura. */
export class Tail {
  private offset = 0;
  private rest: Buffer = Buffer.alloc(0);
  private timer: NodeJS.Timeout | undefined;
  private stopped = false;
  private readonly path: string;
  private readonly onLines: (lines: string[]) => void;

  constructor(path: string, onLines: (lines: string[]) => void) {
    this.path = path;
    this.onLines = onLines;
  }

  /** Lê o conteúdo novo; falha se o arquivo não puder ser lido. */
  async read(): Promise<void> {
    const { size } = await stat(this.path);
    if (size < this.offset) {
      this.offset = 0;
      this.rest = Buffer.alloc(0);
    }
    if (size === this.offset) return;
    const file = await open(this.path, 'r');
    try {
      const chunk = Buffer.alloc(CHUNK);
      while (!this.stopped) {
        const { bytesRead } = await file.read(chunk, 0, CHUNK, this.offset);
        if (!bytesRead) break;
        this.offset += bytesRead;
        const data = Buffer.concat([this.rest, chunk.subarray(0, bytesRead)]);
        const end = data.lastIndexOf(NEWLINE) + 1;
        this.rest = data.subarray(end);
        if (end) this.onLines(data.toString('utf8', 0, end).split(/\r?\n/));
      }
    } finally {
      await file.close();
    }
  }

  follow(intervalMs = 1000): void {
    const tick = async () => {
      // O arquivo pode sumir por um instante, por exemplo numa atualização do jogo.
      await this.read().catch(() => {});
      if (!this.stopped) this.timer = setTimeout(tick, intervalMs);
    };
    this.timer = setTimeout(tick, intervalMs);
  }

  stop(): void {
    this.stopped = true;
    clearTimeout(this.timer);
  }
}
