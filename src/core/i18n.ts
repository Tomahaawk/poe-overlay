import type { Tip } from './tips.ts';

export type Language = 'pt' | 'en';
export interface TipText { title: string; details: string[] }

const SLOTS: Record<Language, Record<string, string>> = {
  pt: { Weapon: 'Arma', Offhand: 'Mão secundária', Helm: 'Elmo', BodyArmour: 'Peitoral', Gloves: 'Luvas', Boots: 'Botas', Amulet: 'Amuleto', Belt: 'Cinto', Ring: 'Anel', Flask: 'Frasco', Charm: 'Charm' },
  en: { Weapon: 'Weapon', Offhand: 'Offhand', Helm: 'Helmet', BodyArmour: 'Body armour', Gloves: 'Gloves', Boots: 'Boots', Amulet: 'Amulet', Belt: 'Belt', Ring: 'Ring', Flask: 'Flask', Charm: 'Charm' },
};

export const UI = {
  pt: {
    skills: 'Skills', supports: 'Suportes', items: 'Equipamentos', passives: 'Passivas', bonuses: 'Bônus',
    open: 'A fazer', later: 'Mais adiante', done: 'Feitas', replaced: 'Já substituídas', late: 'Atrasadas', level: 'Nível', more: 'mais',
    empty: 'Nada muda aqui neste ato.', allDone: 'Tudo feito nesta aba.', marked: 'Marcada como feita', unmarked: 'Desmarcada', undo: 'Desfazer',
    planner: 'No jogo, aperte P, clique no ícone azul no canto superior esquerdo e escolha:', plannerResult: 'A árvore destaca o que selecionar.',
    resize: 'Arraste para mudar o tamanho. Clique duas vezes para voltar ao padrão.',
    here: 'Você está aqui', moveHere: 'Estou neste ato', clearLate: 'Já fiz os atos anteriores', settings: 'Configurações',
    setup: 'Abra as configurações para escolher sua build e seu personagem.', noLog: 'Log do jogo não encontrado.',
    language: 'Idioma', logPath: 'Log do jogo (Client.txt)', buildDir: 'Pasta das builds', build: 'Build', character: 'Seu personagem',
    browse: 'Procurar', choose: 'Escolha', toggleKey: 'Mostrar ou esconder', unlockKey: 'Mover, redimensionar e marcar dicas', save: 'Salvar', quit: 'Fechar o overlay',
    noBuilds: 'Nenhum arquivo .build nesta pasta.', noCharacters: 'Nenhum personagem no log. Ele aparece depois do próximo level-up.',
    badFiles: 'Não consegui ler:', badKeys: 'Atalho em uso ou inválido:',
    reset: 'Resetar progresso', resetDone: 'Progresso resetado.', confirmReset: 'Sim, resetar', cancel: 'Cancelar',
    resetWarning: 'Apaga todas as dicas marcadas nesta build, sem volta. O ato e os pontos de missão são lidos de novo do log.',
    privacy: 'O app lê só o log do jogo e os arquivos de build. Os dados ficam no seu PC e nenhum comando é enviado ao jogo.',
    disclaimer: 'Não é afiliado à Grinding Gear Games nem ao Mobalytics.',
  },
  en: {
    skills: 'Skills', supports: 'Supports', items: 'Gear', passives: 'Passives', bonuses: 'Bonuses',
    open: 'To do', later: 'Later on', done: 'Done', replaced: 'Already replaced', late: 'Overdue', level: 'Level', more: 'more',
    empty: 'Nothing changes here in this act.', allDone: 'All done in this tab.', marked: 'Marked as done', unmarked: 'Unmarked', undo: 'Undo',
    planner: 'In game, press P, click the blue icon in the top left corner and pick:', plannerResult: 'The tree highlights what to select.',
    resize: 'Drag to resize. Double-click to go back to the default.',
    here: 'You are here', moveHere: "I'm in this act", clearLate: 'I already did the earlier acts', settings: 'Settings',
    setup: 'Open settings to pick your build and character.', noLog: 'Game log not found.',
    language: 'Language', logPath: 'Game log (Client.txt)', buildDir: 'Builds folder', build: 'Build', character: 'Your character',
    browse: 'Browse', choose: 'Choose', toggleKey: 'Show or hide', unlockKey: 'Move, resize and check off tips', save: 'Save', quit: 'Quit the overlay',
    noBuilds: 'No .build files in this folder.', noCharacters: 'No characters in the log. Yours shows up after the next level-up.',
    badFiles: 'Could not read:', badKeys: 'Shortcut in use or invalid:',
    reset: 'Reset progress', resetDone: 'Progress reset.', confirmReset: 'Yes, reset', cancel: 'Cancel',
    resetWarning: 'Clears every tip checked off in this build, for good. Your act and quest points are read from the log again.',
    privacy: 'The app only reads the game log and build files. Data stays on your PC and nothing is sent to the game.',
    disclaimer: 'Not affiliated with Grinding Gear Games or Mobalytics.',
  },
} satisfies Record<Language, Record<string, string>>;

const slotName = (slot: string, lang: Language) => {
  const base = slot.replace(/\d+$/, '');
  return SLOTS[lang][base] ?? base;
};

export function tipText(tip: Tip, lang: Language): TipText {
  const pt = lang === 'pt';
  switch (tip.kind) {
    case 'skill-add':
      return { title: pt ? `Pegue ${tip.gem}` : `Get ${tip.gem}`, details: [] };
    case 'skill-remove':
      return { title: pt ? `Pare de usar ${tip.gem}` : `Stop using ${tip.gem}`, details: [] };
    case 'supports': {
      const details: string[] = [];
      if (tip.add.length) details.push(`${pt ? 'Coloque' : 'Add'}: ${tip.add.join(', ')}`);
      if (tip.remove.length) details.push(`${pt ? 'Tire' : 'Remove'}: ${tip.remove.join(', ')}`);
      return { title: tip.gem, details };
    }
    case 'bonus':
      return { title: tip.bonus.reward[lang], details: [`${tip.bonus.area}: ${tip.bonus.how[lang]}`] };
    case 'item':
      return { title: `${slotName(tip.slot, lang)}: ${tip.name}`, details: tip.mods };
  }
}
