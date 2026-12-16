# QA e progresso da PR #1

A PR [#1](https://github.com/marcos-scox/dungeon-rpg/pull/1) segue aberta em rascunho na branch `feat/modo-sobrevivencia`. Os blocos de bugs, mecânicas e visual estão separados em commits. As verificações abaixo foram feitas no Chromium e nos gates do repositório. As pendências conhecidas estão listadas no fim; não marque a PR como pronta enquanto existirem.

## Bloco 1 — bugs

Os cinco itens foram corrigidos:

- O saque no chão chama `drawGround`, importada de `render/dungeon-render.js`.
- Partículas, textos flutuantes e vinheta de dano são desenhados pelos ramos de mundo aberto e Masmorras.
- O minimapa gera uma imagem-base de 1 px por tile, atualiza a máscara de exploração incrementalmente e desenha um recorte local.
- `survivalDanger()` soma coeficientes configuráveis por nível, reino e onda, sem teto fixo.
- A fila BFS comporta `(flowWindow + 1) ** 2`, ou 5.329 posições para a janela atual.

A inspeção visual no Chromium confirmou saque e texto flutuante no mundo aberto, partículas e vinheta com vida baixa, e regressão dos efeitos nas Masmorras:

- [Saque e texto flutuante na Sobrevivência](screenshots/block1-survival-loot-and-floating-text.png)
- [Partícula, texto e vinheta na Sobrevivência](screenshots/block1-survival-particle-and-vignette.png)
- [Regressão dos efeitos nas Masmorras](screenshots/block1-dungeon-effects-regression.png)

O cache do minimapa caiu de 113 ms para 13,9 ms na primeira construção. Com o cache aquecido, a mediana foi 0 ms e o p95 foi 0,1 ms. A atualização incremental após explorar tiles levou 0,4 ms. O teste sintético do BFS alcançou os 5.329 tiles da janela. O cálculo de perigo passou os casos de crescimento por nível, reino e onda: nível 20 produziu 11,45; perigo de reino 4 produziu 6; onda 20 produziu 7,65 no centro.

## Bloco 2 — mecânicas

As ondas têm cota inicial de 8 inimigos e crescem em 2 por onda. A preparação dura 30 segundos, o limite de cada onda é 45 segundos e o intervalo entre ondas é 10 segundos. As cotas verificadas foram 8, 10, 16 e 26 nas ondas 1, 2, 5 e 10. A eliminação de todos os inimigos iniciou o intervalo e depois a onda seguinte. O timeout expirou o inimigo sem ouro, saque ou eliminações. Spawns diretos foram recusados após a cota. Campeões apareceram nas ondas 5 e 10.

O limite de 50 inimigos vivos foi testado: o spawn foi recusado com 50 e aceito de 49 para 50. Uma amostra de 1.145 candidatos teve fluxo BFS entre 12 e 20 tiles. Os quatro reinos produziram spawns com fluxos observados de 14, 18, 17 e 19 tiles e as variantes `air`, `water`, `earth` e `fire`. O teste junto ao rio usou o tile de água `(57, 88)`, o jogador em `(41, 88)` e a margem oposta em `(73, 88)`. O fluxo da margem oposta foi `-1`; nenhum candidato atravessou o rio e o spawn observado permaneceu na margem do jogador.

A pontuação por abate foi 25 no centro e 75 em Ignara. Com sorteio determinístico, o ouro foi 5 no centro e 8 em Ignara. O banner de entrada exibiu o reino e seu multiplicador. O mapa `M` mostrou somente tiles explorados na partida atual; revelar outra área acrescentou 1.009 tiles.

Na morte controlada da Sobrevivência, o finalizador não chamou `showDeath` (0 chamadas monitoradas). Ouro, `this.run` e `floorState` permaneceram iguais, e a tela de resultado apareceu. A persistência de `progress.survival` foi conferida em `buildSection('progress')`, `applySnapshot` e validação com recordes zerados por padrão. A importação legada foi simulada removendo `progress.survival` de uma exportação atual e recalculando o checksum; importação, aplicação e padrão zerado passaram. Não havia arquivo real exportado antes desta branch.

A HUD e a tela de resultado foram conferidas em 390 × 844 e 844 × 390. As medições anteriores no navegador não mostraram overflow; os tamanhos das quatro imagens foram conferidos novamente:

- [HUD mobile em retrato](screenshots/block2-survival-hud-mobile-portrait.png)
- [HUD mobile em paisagem](screenshots/block2-survival-hud-mobile-landscape.png)
- [Resultado mobile em retrato](screenshots/block2-survival-results-mobile-portrait.png)
- [Resultado mobile em paisagem](screenshots/block2-survival-results-mobile-landscape.png)
- [Resultado desktop](screenshots/block2-survival-results-desktop.png)

## Roteiro manual de `docs/DEVELOPMENT.md`

| Item | Resultado no Chromium |
|---|---|
| 1. Classes, raças e prévia | Criados Cavaleiro Troll, Mago Ogro e Arqueiro Elfo. A prévia de atributos mudou ao trocar a raça. |
| 2. Primeira masmorra | Movimento, ataque, esquiva, habilidades 1–4 e poções de vida e mana acionados por teclado. Um baú foi aberto e três drops foram coletados. |
| 3. Equipar e vender | Anel de Cobre equipado pela interface. Uma poção foi vendida no acampamento. |
| 4. Exploração e retorno | Parte do andar foi explorada. A expedição foi preservada ao voltar ao acampamento. |
| 5. Mercado | Uma compra foi concluída. Ouro insuficiente e mochila cheia bloquearam compras como esperado. |
| 6. Recarregar e continuar | Após iniciar Sobrevivência, andar e recarregar, “Continuar” restaurou a expedição, o andar, a exploração, o atlas e o estado do mercado. |
| 7. Isolamento de personagens | A alternância entre `QA-warrior` e `QA-archer` preservou dados separados. |
| 8. Exportar e importar | O arquivo exportado foi importado em contexto anônimo. `world` tinha somente `run`, `location`, `exploration` e `worldSeed`; não continha `terrain` nem `props`. |
| 9. Mobile | HUD e resultado conferidos em retrato e paisagem. Viewports e imagens: 390 × 844 e 844 × 390; sem overflow nas verificações feitas. |

### Regressão da expedição e save

A expedição foi pausada no acampamento depois de explorar um trecho do andar. A Sobrevivência foi iniciada, percorrida e a página foi recarregada. “Continuar” reabriu a expedição preservando `run`, `floorState`, semente, posição explorada, layout do atlas e estado do mercado. A máscara explorada e os dados do atlas foram comparados antes e depois do reload. O snapshot exportado de `world` continha apenas os quatro campos indicados acima, sem o mundo aberto.

A compatibilidade com save sem `progress.survival` foi testada com um arquivo sintético baseado em uma exportação atual. Um arquivo real exportado antes da branch não estava disponível no workspace e não foi importado.

## Bloco 3 — visual do mundo

O gerador padrão usa a seed `202006253`. Na execução registrada, o mundo tinha 821 props, 11 estátuas marinhas de 2 × 3 tiles, 32 crateras, 155 segmentos de muro, 30 colunas quebradas, 4 escadarias, 36 props de estátua quebrada e 15 vitórias-régias. Há 377 props sólidos e 444 não sólidos. Uma amostra de props sólidos foi confirmada em `propBlocks` e `OpenWorld.solid()` no Chromium. O vazio de Altavento bloqueou passagem e um tile de lava foi caminhável.

O código inclui fronteiras deformadas por ruído, estradas curvas e bifurcações, rios e lagos, pontes e vaus, props baixos pré-renderizados por chunk e props altos ordenados por `y` com entidades. Também inclui ilhas de Altavento separadas por vazio, cristais, pilares pulsantes, crateras, basaltos, árvores carbonizadas, brasas e luz colorida por reino.

As 16 capturas versionáveis foram inspecionadas. Os arquivos desktop têm 1440 × 857; os retratos mobile têm 390 × 844. As leituras de viewport do roteiro de captura não indicaram overflow.

| Local | Desktop | Mobile retrato |
|---|---|---|
| Encruzilhada | [captura](screenshots/block3-crossroads-desktop.png) | [captura](screenshots/block3-crossroads-mobile-portrait.png) |
| Maréluz | [captura](screenshots/block3-water-desktop.png) | [captura](screenshots/block3-water-mobile-portrait.png) |
| Ignara | [captura](screenshots/block3-fire-desktop.png) | [captura](screenshots/block3-fire-mobile-portrait.png) |
| Velhapedra | [captura](screenshots/block3-earth-desktop.png) | [captura](screenshots/block3-earth-mobile-portrait.png) |
| Altavento | [captura](screenshots/block3-air-desktop.png) | [captura](screenshots/block3-air-mobile-portrait.png) |
| Ponte sobre rio | [captura](screenshots/block3-bridge-desktop.png) | [captura](screenshots/block3-bridge-mobile-portrait.png) |
| Área de lava | [captura](screenshots/block3-lava-desktop.png) | [captura](screenshots/block3-lava-mobile-portrait.png) |
| Mapa `M` | [captura](screenshots/block3-map-desktop.png) | [captura](screenshots/block3-map-mobile-portrait.png) |

## Medições finais no Chromium

As medições foram feitas na mesma máquina, com viewport 1440 × 857, DPR 1, zoom 1,8 e CPU throttling 4×. A duração de cada amostra ficou entre 6 e 8 segundos.

| Cenário | FPS | p95 por frame | Frames |
|---|---:|---:|---:|
| Masmorras, movimentando | 14,09 | 100,0 ms | 86 |
| Sobrevivência, parado na Encruzilhada | 11,30 | 116,7 ms | 69 |
| Sobrevivência, caminhando Encruzilhada → Velhapedra | 11,70 | 116,6 ms | 96 |
| Sobrevivência, 50 inimigos vivos | 10,63 | 116,7 ms | 66 |

No teste com 50 inimigos, 1.145 candidatos de spawn ficaram no fluxo BFS de 12 a 20 tiles. A medição de geração usou `console.time` com throttling 4× e seed padrão `202006253`: 457,9 ms no temporizador e 458,2 ms de tempo decorrido. A execução gerou 821 props, 11 estátuas e 32 crateras.

## Itens da especificação ainda não concluídos ou não verificados

- Não foi possível testar a importação de um arquivo real exportado antes desta branch. A compatibilidade só foi testada com save sintético sem `progress.survival`.
- As estátuas quebradas usam um prop procedural genérico. As silhuetas distintas citadas na especificação — cabeça caída, torso sem braço e pé sobre pedestal — não foram modeladas como peças separadas.
- A iluminação por reino foi implementada como gradiente radial colorido em torno do jogador. Uma camada de luz ambiente própria para todo o reino não foi implementada nem comparada visualmente entre todos os biomas.
- Os efeitos desenhados são filtrados pelo viewport, mas o renderizador ainda percorre as listas globais de props para encontrar os elementos visíveis. A indexação das animações por chunks visíveis não foi implementada.
- Uma ponte sobre rio foi capturada e o bloqueio de spawn na margem oposta foi testado. Não foi feito um percurso manual por todas as pontes e vaus gerados.

## Gates finais

`node tools/check-modules.mjs` verificou 66 módulos e não encontrou imports inválidos, exports ausentes ou dependências circulares. `git diff --check` passou sem erros.

## Atualização da PR #3 — Sobrevivência v2

Os commits publicados nesta branch são `288ac11` (Bloco 1 — lava), `f19dd22` (Bloco 2 — marcos e mapa salvo) e `1e4ac34` (Bloco 3 — poderes e Guardiões). A branch remota é `feat/sobrevivencia-v2` e a revisão está na [PR #3](https://github.com/marcos-scox/dungeon-rpg/pull/3).

### Blocos 2 e 3 verificados automaticamente

- `node tools/check-modules.mjs`: 67 módulos, imports válidos e sem ciclos.
- `node tools/check-lava.mjs`: dano, queimadura, imunidade ígnea e contorno de lava.
- `node tools/check-world.mjs`: conectividade, pontes, spawns sem lava e 13 marcos (1 + 3 por reino), alcançáveis e fora de bloqueios.
- `node tools/check-survival-abilities.mjs`: 16 poderes declarativos (4 por reino), padrões de Guardião e isolamento do chefe global.
- `git diff --check`: sem erros.

### Estado de persistência do mapa

O mapa salvo usa a chave própria `survival:world`, é carregado ao iniciar Sobrevivência, é gravado urgentemente no marco e não inclui exploração posterior ao último marco quando a sessão é descartada. O validador aceita saves antigos sem a entrada e preserva personagens separados. A exportação/importação usa a mesma seção `atlas` sem alterar o banco IndexedDB.

### Pendências honestas

Não foi possível repetir neste ambiente uma captura nova com controle explícito de CPU throttling 4x ou viewport móvel pelo DevTools, nem gerar GIF de poderes. Também não foi executado um percurso manual de todos os padrões de Guardião em navegador; a cobertura disponível é estática/automatizada e a regressão anterior registrada acima. Não houve um arquivo real exportado antes desta branch para importar; o caso legado sintético sem `progress.survival` permanece o que foi verificado. Essas limitações não foram apresentadas como medições realizadas.
