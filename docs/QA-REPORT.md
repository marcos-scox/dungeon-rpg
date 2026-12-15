# QA e progresso da PR #1

A PR [#1](https://github.com/marcos-scox/dungeon-rpg/pull/1) permanece em rascunho na branch `feat/modo-sobrevivencia`. O bloco de bugs está enviado. O bloco de mecânicas foi validado no Chromium e será enviado em commit separado. O visual da Fase 1 e as medições finais ainda estão pendentes.

## Bloco 1 — bugs

Os cinco itens do bloco foram corrigidos na branch:

- O saque no chão usa `drawGround`, importada diretamente de `render/dungeon-render.js`.
- Partículas, textos flutuantes e vinheta de dano são métodos compartilhados pelo renderizador de Masmorras e pelo mundo aberto.
- O minimapa usa uma imagem-base de 1 px por tile, máscara incremental de exploração e recorte local ao redor do herói.
- `survivalDanger()` soma coeficientes configuráveis por nível do herói, reino e onda; não limita o valor de perigo.
- A fila do BFS comporta `(flowWindow + 1) ** 2`, ou 5.329 posições para a janela atual.

A validação visual foi feita no Chromium a 1440 × 857. As capturas mostram o saque e texto flutuante no mundo aberto, partículas e vinheta com vida baixa na Sobrevivência e a regressão dos mesmos efeitos no Modo Masmorras:

- [Saque e texto flutuante na Sobrevivência](screenshots/block1-survival-loot-and-floating-text.png)
- [Partícula, texto e vinheta na Sobrevivência](screenshots/block1-survival-particle-and-vignette.png)
- [Regressão dos efeitos no Modo Masmorras](screenshots/block1-dungeon-effects-regression.png)

Os gates `node tools/check-modules.mjs` (66 módulos) e `git diff --check` passaram. O teste sintético de BFS alcançou os 5.329 tiles da janela. O cálculo de perigo passou os casos de crescimento com nível, reino e onda: nível 20 produziu 11,45; perigo de reino 4 produziu 6; onda 20 produziu 7,65 no centro.

## Minimapa e FPS após a correção

A primeira construção do cache do minimapa caiu de 113 ms para 13,9 ms. Com o cache aquecido, a mediana das chamadas repetidas foi 0 ms e o p95 foi 0,1 ms. A atualização incremental após exploração de novos tiles levou 0,4 ms.

Comparação estática no Chromium, com CPU throttling 4×, viewport de 1440 × 857, sem inimigos e uma amostra de aproximadamente 6 segundos por modo:

| Modo | FPS médio | Mediana por frame | p95 por frame | Frames |
|---|---:|---:|---:|---:|
| Sobrevivência | 52,38 | 16,7 ms | 33,3 ms | 316 |
| Masmorras | 15,45 | 66,7 ms | 83,4 ms | 94 |

A comparação é estática e não inclui caminhada entre reinos nem a carga de 50 inimigos. O resultado de Masmorras ficou em 15,45 FPS nesta amostra; será medido novamente no ensaio final com a mesma máquina e condições registradas.

## Bloco 2 — mecânicas

As ondas agora têm cotas de 8 inimigos na primeira onda e crescem em 2 por onda. O limite de tempo é 45 segundos, seguido por um intervalo de 10 segundos. A preparação configurada é de 30 segundos. O Chromium iniciou nessa preparação; o teste acelerou o timer para verificar a transição. As cotas verificadas foram 8, 10, 16 e 26 nas ondas 1, 2, 5 e 10.

A conclusão por eliminação entrou no intervalo de 10 segundos e o countdown iniciou a onda seguinte. O timeout marcou o inimigo da onda como expirado, sem adicionar ouro, saque ou eliminações. Uma chamada direta de spawn foi recusada após completar a cota da onda. Campeões garantidos foram gerados nas ondas 5 e 10.

O teto configurado de 50 inimigos foi testado diretamente: spawn recusado com 50 vivos e sucesso de 49 para 50. Uma amostra de 1.152 candidatos de spawn teve distâncias BFS entre 12 e 20 tiles. Nos quatro reinos, os spawns observados usaram fluxos de 14, 18, 17 e 19 tiles e receberam as variantes `air`, `water`, `earth` e `fire`. Os overlays foram vistos no Canvas; a captura está em [variantes elementais](screenshots/block2-elemental-variants-desktop.png).

O teste do rio usou o tile de água `(57, 88)`, com o jogador no tile `(41, 88)` e margem oposta em `(73, 88)`. O fluxo da margem oposta ficou em `-1`, nenhum candidato atravessou o rio e o spawn observado permaneceu na margem do jogador. A pontuação do abate foi 25 no centro e 75 em Ignara. Com sorteio determinístico, o ouro foi 5 no centro e 8 em Ignara. Ao entrar em Altavento, o banner exibiu o nome do reino e recompensa `×1,5`.

O mapa `M` usa a máscara explorada da partida atual. Na validação por pixel, uma tile não explorada manteve a cor de fundo; tiles exploradas mostraram as cores do terreno. A revelação de outra área acrescentou 1.009 tiles. Capturas desktop e mobile estão em [mapa desktop](screenshots/block2-map-desktop.png) e [mapa mobile em retrato](screenshots/block2-map-mobile-portrait.png).

A regressão da expedição passou no navegador: a expedição e seu andar foram salvos no acampamento, a Sobrevivência foi iniciada e percorrida, e `Continuar` após reload restaurou a expedição, o andar, a máscara explorada e o layout do atlas. Ao reabrir o andar, os contadores de visita avançaram. A semente, o layout e a máscara explorada permaneceram iguais. O snapshot `world` continha apenas `run`, `location`, `exploration` e `worldSeed`; não continha o mundo aberto.

A morte controlada chamou o finalizador da Sobrevivência sem chamar `showDeath` (0 chamadas monitoradas). Ouro, `this.run` e `floorState` permaneceram iguais, e a tela de resultado apareceu. A persistência passou pelos três pontos: `buildSection('progress')`, `applySnapshot` e validação com recordes zerados por padrão. O save legado foi simulado removendo `progress.survival` de uma exportação atual e recalculando o checksum; importação, aplicação e padrão zerado passaram. Não havia um arquivo de exportação pré-branch disponível para testar diretamente.

HUD e tela de resultado foram conferidas no Chromium em retrato (390 × 844) e paisagem (844 × 390). Em ambos os formatos, `scrollWidth` e `scrollHeight` coincidiram com a viewport, e os painéis ficaram dentro dos limites. Capturas:

- [HUD mobile em retrato](screenshots/block2-survival-hud-mobile-portrait.png)
- [HUD mobile em paisagem](screenshots/block2-survival-hud-mobile-landscape.png)
- [Resultado desktop](screenshots/block2-survival-results-desktop.png)
- [Resultado mobile em retrato](screenshots/block2-survival-results-mobile-portrait.png)
- [Resultado mobile em paisagem](screenshots/block2-survival-results-mobile-landscape.png)

## Itens ainda não concluídos

### Visual da Fase 1

- Camada de props com dimensões, colisão própria, pré-render dos objetos baixos e ordenação por Y dos objetos altos.
- Fronteiras orgânicas com faixas de transição; estradas principais curvas, trilhas e bifurcações; barreiras naturais e clareiras.
- Maréluz com rede de rios e lagos, pontes e vaus, vegetação, flores, vitórias-régias e pelo menos oito estátuas grandes.
- Ignara com dezenas de crateras, rios e poças de lava caminháveis, basalto, árvores carbonizadas, fumaça e brasas.
- Velhapedra com muros sólidos em corredores e pátios, colunas caídas, escadarias e estátuas quebradas.
- Altavento com ilhas separadas por vazio intransponível, nuvens, pontes de luz, cristais e pilares pulsantes.
- Animações limitadas aos chunks visíveis e iluminação própria por reino.
- Capturas desktop e mobile retrato de Encruzilhada, quatro reinos, ponte, lava e mapa final.

### Validação final

- FPS com CPU 4× durante caminhada entre reinos e com cerca de 50 inimigos. A medição estática anterior não substitui esses dois ensaios.
- Tempo de geração do mundo com `console.time` e CPU throttling 4×.
- Roteiro manual completo de `docs/DEVELOPMENT.md`, itens 1 a 9. A regressão da expedição, do reload e do atlas foi executada; os outros itens do roteiro ainda não têm resultado registrado.
- Importação de um arquivo real exportado antes desta branch. A compatibilidade foi testada com um arquivo sintético sem o campo novo, pois não havia uma exportação antiga no workspace.
