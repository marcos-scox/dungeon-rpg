# QA e progresso da PR #1

A PR [#1](https://github.com/marcos-scox/dungeon-rpg/pull/1) permanece em rascunho na branch `feat/modo-sobrevivencia`. Este relatório separa o bloco de bugs concluído das mecânicas e do visual que ainda serão implementados.

## Bloco 1 — bugs

Os cinco itens do bloco foram corrigidos na branch:

- O saque no chão usa `drawGround`, importada diretamente de `render/dungeon-render.js`.
- Partículas, textos flutuantes e vinheta de dano são métodos compartilhados pelo renderizador de Masmorras e pelo mundo aberto.
- O minimapa usa uma imagem-base de 1 px por tile, máscara incremental de exploração e recorte local de 56 tiles ao redor do herói.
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

A comparação é estática e não inclui caminhada entre reinos nem a carga de 50 inimigos. O resultado de Masmorras ficou em 15,45 FPS nesta amostra; ele será medido novamente no ensaio final com a mesma máquina e condições registradas.

## Itens ainda não concluídos

### Mecânicas da Fase 2

- Ondas discretas com quantidade crescente de inimigos, conclusão por eliminação ou timeout, intervalo com countdown e Campeões a cada cinco ondas.
- Variantes elementais por reino, com IA existente e sprites procedurais próprios.
- Pontuação multiplicada pelo perigo do reino, melhorias de ouro e saque em reinos perigosos e multiplicador visível na HUD.
- Banner com o nome do reino ao cruzar fronteiras.
- Mapa `M` limitado ao terreno explorado na partida. Nesta etapa, o atlas ainda mostra o mundo inteiro.

### Visual da Fase 1

- Props com dimensões e colisão; objetos baixos pré-renderizados e objetos altos ordenados por Y.
- Fronteiras orgânicas com faixas de transição; estradas curvas, trilhas, bifurcações, barreiras naturais e clareiras.
- Maréluz com rede de rios e lagos, pontes e vaus, vegetação, flores, vitórias-régias e pelo menos oito estátuas grandes.
- Ignara com crateras, lava caminhável, basalto, árvores carbonizadas, fumaça e brasas.
- Velhapedra com ruínas sólidas, corredores, pátios, colunas, escadarias e estátuas partidas.
- Altavento com ilhas separadas por vazio intransponível, nuvens, pontes de luz, cristais e pilares pulsantes.
- Animações limitadas aos chunks visíveis e iluminação própria por reino.

Esses itens continuam pendentes até os blocos 2 e 3 serem implementados e validados. As medições de FPS, as capturas mobile e as capturas visuais dos quatro reinos serão atualizadas no relatório final.
