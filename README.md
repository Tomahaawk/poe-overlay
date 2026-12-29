# PoE Overlay

Overlay para Path of Exile 2 que mostra o que fazer agora para seguir uma build: gemas, suportes, itens e passivas da fase atual.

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
| `Ctrl+F10` | Libera o painel para mover, trocar de aba, marcar dicas e abrir as configurações (⚙) |

Com o painel liberado, escolha o ato e a aba (Skills, Suportes, Equipamentos ou Passivas). Clicar numa dica marca como feita; clicar de novo desmarca. Ao travar, o painel volta ao ato atual e mantém a aba escolhida.

Para recomeçar, use **Resetar progresso** nas configurações. Ele apaga as dicas marcadas do personagem na build atual e lê de novo o ato e as passivas do log.

Abrir o `.exe` de novo também mostra as configurações.

## Limites conhecidos

- Só entende o log do jogo em inglês.
- O log não diz quais gemas e itens você equipou, então essas dicas são marcadas à mão.
- As passivas são marcadas sozinhas quando você as pega, mas o log não mostra remoções nem de qual personagem é a passiva. Se você remover uma ou jogar com outro personagem, corrija à mão.
- A fase avança ao entrar em um ato novo. Se você jogar com outro personagem enquanto o app acompanha o principal, abra o ato certo e clique em **Estou neste ato**.
- Gemas adicionadas em patches futuros podem aparecer com o nome aproximado até a tabela ser atualizada com `scripts/update-gems.mjs`.

## Desenvolvimento

`npm install`, depois `npm start` para rodar, `npm test` para testar e `npm run dist` para gerar o `.exe` em `release/`. Se o Electron não abrir, rode `node node_modules/electron/install.js`.

Os nomes e efeitos das passivas vêm da [exportação oficial da GGG](https://github.com/grindinggear/poe2-skilltree-export), versão 1.0.1; atualize com `scripts/update-passives.mjs`. Os nomes das gemas vêm do [RePoE](https://github.com/repoe-fork/poe2) (licença MIT), exportação da versão 1.0.1.2.2 do jogo.

Não é afiliado à Grinding Gear Games nem ao Mobalytics.
