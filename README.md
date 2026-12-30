# PoE Overlay

Overlay para Path of Exile 2 que mostra o que fazer agora para seguir uma build: gemas, suportes, itens e bônus permanentes da campanha. Para as passivas, ele mostra como abrir o Build Planner do jogo, que destaca na árvore o que selecionar.

Ele lê o log do jogo (`Client.txt`) e os arquivos `.build`. Os dados ficam no seu PC, e nenhum comando é enviado ao jogo.

## Como usar

1. Na página da build no Mobalytics, clique em **Download Build File**.
2. Extraia os arquivos `.build` em `Documentos\My Games\Path of Exile 2\BuildPlanner`.
3. Baixe o `PoE-Overlay-<versão>.exe` em [Releases](https://github.com/Tomahaawk/poe-overlay/releases/latest) e abra. O Windows pode avisar que o editor é desconhecido, porque o app não é assinado.
4. Escolha a build e o seu personagem, e salve.
5. Jogue em janela ou em janela sem bordas.

| Atalho | O que faz |
|---|---|
| `Ctrl+F9` | Mostra ou esconde o painel |
| `Ctrl+F10` | Libera o painel para mover, redimensionar, trocar de aba, marcar dicas e abrir as configurações (⚙) |

Com o painel liberado, escolha o ato e a aba (Skills, Suportes, Equipamentos, Bônus ou Passivas). Clicar numa dica marca como feita; clicar de novo desmarca. Ao travar, o painel volta ao ato atual e mantém a aba escolhida.

Para mudar o tamanho, libere o painel e arraste o canto inferior direito. Clicar duas vezes nesse canto volta ao tamanho padrão.

Para recomeçar, use **Resetar progresso** nas configurações. Ele apaga as dicas marcadas do personagem na build atual e lê de novo o ato e os pontos de missão do log.

Abrir o `.exe` de novo também mostra as configurações.

## Limites conhecidos

- Só entende o log do jogo em inglês.
- O log não diz quais gemas e itens você equipou, então essas dicas são marcadas à mão.
- Dos bônus permanentes, o log só registra os pontos de passiva, sem dizer de qual missão vieram. O app marca os que consegue identificar pelo local; os outros são marcados à mão.
- A aba Bônus depende de a build ter um arquivo por ato.
- O log registra uma passiva já no clique, mesmo que você cancele. Por isso o app não acompanha as passivas.
- A fase avança ao entrar em um ato novo. Se você jogar com outro personagem enquanto o app acompanha o principal, abra o ato certo e clique em **Estou neste ato**.
- Gemas adicionadas em patches futuros podem aparecer com o nome aproximado até a tabela ser atualizada com `scripts/update-gems.mjs`.

## Desenvolvimento

`npm install`, depois `npm start` para rodar, `npm test` para testar e `npm run dist` para gerar o `.exe` em `release/`. Se o Electron não abrir, rode `node node_modules/electron/install.js`.

Os nomes das gemas vêm do [RePoE](https://github.com/repoe-fork/poe2) (licença MIT), exportação da versão 1.0.1.2.2 do jogo.

A lista de bônus permanentes (`src/core/bonuses.ts`) foi conferida em dezembro de 2026, na versão 1.0.1 do jogo, no [Maxroll](https://maxroll.gg/poe2/getting-started/permanent-stats-from-campaign), no [MaxDPS](https://maxdps.com/poe2/campaign-checklist) e no [PoExile](https://poexile.com/campaign/).

Não é afiliado à Grinding Gear Games nem ao Mobalytics.
