# O app não busca dados no Mobalytics

Os termos do Mobalytics proíbem acesso por robôs, crawlers e ferramentas similares, e o site bloqueia requisições diretas com Cloudflare. Por isso, o jogador baixa o arquivo `.build` pelo botão da própria página, e o app gera as dicas a partir desse arquivo local. "Tempo real" significa reagir ao log do jogo, não consultar o site.

## Considered Options

- **Scraper ou navegador automatizado**: rejeitado por violar os termos e por depender de contornar o Cloudflare.
- **Copiar o guia à mão para um JSON**: rejeitado como fonte principal, porque o `.build` já é estruturado. O texto do guia serve só para enriquecer as dicas.

## Consequences

Se o autor atualizar a build, o jogador precisa baixar o arquivo de novo.
