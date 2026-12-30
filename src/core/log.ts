export type LogEvent =
  | { type: 'level'; name: string; className: string; level: number }
  | { type: 'area'; id: string; act: number | null }
  | { type: 'place'; name: string }
  | { type: 'joined'; name: string }
  | { type: 'points'; time: string };

export interface CharacterSummary {
  name: string;
  className: string;
  level: number;
  /** Ato da última área de campanha vista até o level-up mais recente. */
  act: number | null;
}

// O prefixo ancorado impede que uma mensagem de chat imite um evento do jogo.
const PREFIX = String.raw`^\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d \d+ [0-9a-f]+ \[\w+ Client \d+\] `;
const LEVEL = new RegExp(PREFIX + String.raw`: (\S+) \(([^)]+)\) is now level (\d+)\s*$`);
const AREA = new RegExp(PREFIX + String.raw`Generating level \d+ area "([^"]+)"`);

const PLACE = new RegExp(PREFIX + String.raw`\[SCENE\] Set Source \[([^\]]+)\]`);
const JOINED = new RegExp(PREFIX + String.raw`: (\S+) has joined the area\.`);
const POINTS = new RegExp(PREFIX + String.raw`: You have received \d+ Passive Skill Points\.`);
// O mapa do mundo e as telas de carregamento também aparecem como cena.
const NOT_A_PLACE = /^(Act \d+|\(.*\))$/;

export function actOfArea(areaId: string): number | null {
  const match = /^G(\d+)_/.exec(areaId);
  return match ? Number(match[1]) : null;
}

export function parseLine(line: string): LogEvent | null {
  const level = LEVEL.exec(line);
  if (level) return { type: 'level', name: level[1]!, className: level[2]!, level: Number(level[3]) };
  const area = AREA.exec(line);
  if (area) return { type: 'area', id: area[1]!, act: actOfArea(area[1]!) };
  const place = PLACE.exec(line);
  if (place) return NOT_A_PLACE.test(place[1]!) ? null : { type: 'place', name: place[1]! };
  const joined = JOINED.exec(line);
  if (joined) return { type: 'joined', name: joined[1]! };
  // O horário tem sempre 19 caracteres.
  if (POINTS.test(line)) return { type: 'points', time: line.slice(0, 19) };
  return null;
}

/** Pontos de passiva ganhos numa missão, com o ato e o local em que o personagem estava. */
export interface PointsGain { time: string; act: number | null; place: string }

/** Acumula o que o log revela sobre cada personagem, do mais recente ao mais antigo. */
export class LogHistory {
  private readonly characters = new Map<string, CharacterSummary>();
  private readonly party = new Set<string>();
  private readonly gains: (PointsGain & { owner: string | undefined })[] = [];
  private lastAct: number | null = null;
  private place = '';

  add(event: LogEvent): void {
    switch (event.type) {
      case 'area':
        if (event.act !== null) this.lastAct = event.act;
        return;
      case 'place':
        this.place = event.name;
        return;
      case 'joined':
        this.party.add(event.name);
        return;
      case 'points':
        this.gains.push({ time: event.time, act: this.lastAct, place: this.place, owner: this.playing() });
        return;
      case 'level': {
        this.characters.delete(event.name);
        this.characters.set(event.name, { name: event.name, className: event.className, level: event.level, act: this.lastAct });
      }
    }
  }

  get(name: string): CharacterSummary | undefined {
    return this.characters.get(name);
  }

  list(): CharacterSummary[] {
    return [...this.characters.values()].reverse();
  }

  /** O log não diz quem está jogando; supõe o último a subir de nível que não entrou na área como membro do grupo. */
  private playing(): string | undefined {
    return this.list().find(({ name }) => !this.party.has(name))?.name;
  }

  /** Ato atual de quem está jogando; para os outros, o ato do último level-up. */
  actOf(name: string): number | null {
    return this.playing() === name ? this.lastAct : this.get(name)?.act ?? null;
  }

  pointsOf(name: string, after: string): PointsGain[] {
    return this.gains.filter(({ owner, time }) => owner === name && time > after);
  }
}
