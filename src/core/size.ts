/** Tamanho do painel. Sem altura escolhida, ele acompanha o conteúdo até o limite padrão. */
export interface PanelSize { width: number; height: number | null }

export const DEFAULT_SIZE: PanelSize = { width: 380, height: null };
export const DEFAULT_MAX_HEIGHT = 640;
const MIN_WIDTH = 280;
const MIN_HEIGHT = 220;

/** Mantém o painel legível e dentro do monitor, mesmo que ele tenha trocado desde o último ajuste. */
export function clampSize(size: PanelSize, area: { width: number; height: number }): PanelSize {
  const clamp = (value: number, min: number, max: number) => Math.round(Math.max(min, Math.min(value, max)));
  return {
    width: clamp(size.width, MIN_WIDTH, area.width),
    height: size.height === null ? null : clamp(size.height, MIN_HEIGHT, area.height),
  };
}
