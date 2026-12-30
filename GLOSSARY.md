# PoE2 Build Overlay

Um overlay para Path of Exile 2 que diz ao jogador o que fazer agora para seguir uma build. Complementa o planner nativo do jogo, sem substituí-lo.

## Language

**Build**:
O plano completo de um personagem (passivas, gemas, itens e progressão), escrito por um autor da comunidade.
_Avoid_: Guia, personagem

**Planner Nativo**:
O recurso do próprio jogo que exibe a **Build** na árvore de passivas, nas gemas e no inventário.
_Avoid_: Overlay, Build Planner do Mobalytics

**Arquivo de Build**:
O arquivo de uma **Fase** da **Build** que o **Planner Nativo** entende, baixado pelo jogador na página da **Build**.
_Avoid_: JSON da build, pacote de dicas

**Fase**:
Um trecho da progressão da **Build**, normalmente um ato, com suas próprias passivas, gemas e itens.
_Avoid_: Variante, etapa

**Dica**:
Uma orientação curta sobre o que fazer agora, pertencente a uma **Fase** e, quando preciso, a um nível mínimo.
_Avoid_: Notificação, alerta

**Fase Atual**:
A **Fase** em que o **Personagem Ativo** está, que pode ser diferente da **Fase** que o jogador está consultando.
_Avoid_: Fase vista, ato selecionado

**Categoria**:
O tipo de assunto de uma **Dica**: skills, suportes, equipamentos ou bônus. As passivas não têm **Dicas**: ficam com o **Planner Nativo**.
_Avoid_: Aba, seção

**Bônus Permanente**:
Uma recompensa da campanha que melhora o personagem para sempre e que é igual para qualquer **Build**.
_Avoid_: Buff, recompensa de missão

**Dica Atrasada**:
Uma **Dica** de uma **Fase** anterior que o jogador ainda não marcou como feita.
_Avoid_: Dica perdida, pendência

**Pacote de Dicas**:
O conjunto de **Dicas** de uma única **Build**, que o **Overlay** exibe.
_Avoid_: Arquivo de Build, JSON da build

**Overlay**:
A janela sobre o jogo que mostra as **Dicas** relevantes para o **Personagem Ativo**.
_Avoid_: Planner

**Personagem Ativo**:
O personagem do próprio jogador que o **Overlay** está acompanhando, distinto dos membros do grupo.
_Avoid_: Jogador, conta
