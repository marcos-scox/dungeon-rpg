# Sistemas — como o jogo funciona por dentro

Este documento descreve cada sistema e onde ele fica no código. Os caminhos são relativos a `js/`.

## Laço principal e estados — `core/game.js`

- `Game` cria os subsistemas (som, entrada, UI, salvamento) e roda o laço com `requestAnimationFrame`.
- **Estados:** `menu`, `camp` (acampamento), `play` (masmorra) e `dead` (tela de morte).
- No estado `play`, sem pausa e sem painel aberto, `update(dt)` move o herói, os inimigos, os projéteis e os efeitos. Depois, `render()` desenha o quadro.
- Um relógio de 1 s atualiza o mercado (`tickMarket`) em qualquer estado.
- O fluxo de alto nível (novo personagem, continuar, acampamento, expedições, portais, morte) fica em `core/session.js`.

## Personagem — `character/`

- **Atributos efetivos** (`Player.recalc`): `(base da classe + pontos + equipamentos) × modificador racial`. A raça nunca altera os valores-base salvos, então recarregar o jogo ou subir de nível não acumula bônus.
- **Fórmulas** (as mesmas da tela do personagem):
  - vida = `(vidaBase + (nível−1) × vidaPorNível + força×2 + defesa×4 + vida dos itens) × raça`;
  - mana = `manaBase + (nível−1) × manaPorNível + inteligência×5 + mana dos itens`;
  - armadura = `defesa×2 + armadura dos itens × raça`;
  - crítico = `5% + agilidade×0,4% + itens (+5% para o Arqueiro)`, com teto de 60%.
- **Dano causado:** `poder × (0,85 a 1,15) × multiplicador da habilidade × bônus`. O crítico multiplica por 1,75. Nos inimigos, a armadura reduz por `50/(50+armadura)`.
- **Habilidades** (`character/skills.js`): os dados (`SKILLS`) e a execução (`sk_*`, `castRacial`) ficam juntos. As recargas ficam em `player.cds[0..3]`; o índice 3 é a habilidade racial.

## Combate — `combat/`

- `combat.js`: uso de habilidades, mira automática, dano em inimigos, efeitos (atordoar, congelar, queimar, expor), mortes e derrota de chefes.
- `damage.js`: dano recebido pelo herói. Calcula `100/(100+armadura)`, resistência contra projéteis e magia, Defesa Absoluta (−65%), Pele de Pedra (−50%) e a esquiva do Passo Élfico.
- `enemies.js`: inteligência artificial por tipo (`ai_melee`, `ai_ranged`, `ai_pounce`, `ai_brute`, `ai_knight`, `ai_caster`), com perseguição por mapa de fluxo, alerta e versões Campeãs.
- `bosses.js`: padrões de ataque sorteados (anéis de projéteis, invocações, investidas, ondas de choque, meteoros), avisos visuais e segunda fase.
- `projectiles.js`: projéteis de ambos os lados, perfuração, explosões em área e queimadura.

## Masmorras e exploração — `dungeon/`

- `dungeon.js`: grade de 64×64 tiles, colisão, linha de visão, caminhos (BFS e mapa de fluxo), portas, salas secretas e serialização do layout (`toLayout`/`loadLayout`).
- `map-generator.js`: geração com RNG determinístico (`mulberry32`). Cria as salas, liga tudo por árvore geradora mínima com alguns ciclos extras e distribui portas, baús, tochas, inimigos e às vezes uma sala secreta.
- **Sementes:** cada personagem tem uma `worldSeed`. A semente de cada andar vem de `floorSeed(worldSeed, masmorra, andar)`.
- `fog-of-war.js`: campo de visão por raios, área visível no quadro atual e área explorada (bitmap).
- `exploration.js` — **Atlas**:
  - Na primeira visita, o layout do andar é guardado em `game.atlas["masmorra:andar"]`.
  - Nas visitas seguintes, o andar é **reconstruído a partir do layout salvo**, sem gerar de novo.
  - As descobertas só crescem (explorado, portas e baús abertos, segredos, salas, pontos de interesse, chefe derrotado).
  - Só criar um personagem novo ou excluir o personagem reinicia o atlas.

## Inventário — `inventory/`

- `items.js`: raridades, atributos, bases de armas e armaduras, nomes, consumíveis e `makeEquipment`.
- `backpack.js`: `Inventory` e `bagCapacity(nível) = 30 + floor((nível−1)/10)×10`. Acima da capacidade, por exemplo num save importado, todos os itens são mantidos e as coletas ficam bloqueadas.
- `equipment.js`: equipar (com classe e nível necessário), desequipar e usar consumíveis.
- `loot.js`: tabelas de saque de inimigos, Campeões, baús e chefes, e coleta no chão.

## Economia e mercado — `economy/`

- `economy.js`: `MARKET_CONFIG`, com todos os números ajustáveis, e o cálculo de preço:
  - **base:** faixa da raridade interpolada pelo nível do item;
  - **poder:** atributos medidos em relação ao valor típico de cada atributo naquele nível, comparados à média de itens iguais;
  - **ajustes:** utilidade (tipo de peça, arma de outra classe) e qualidade especial *Obra-prima*.
- `shop-generator.js`: estoque com raridade sorteada por item (com nível mínimo, rampa por nível e limite por estoque), nível dos itens perto do nível do herói (às vezes acima ou abaixo) e lotes limitados de consumíveis.
- `market.js` — **relógio do mercado:**
  - Com o jogo aberto, o tempo é contado por `performance.now()`, que é monotônico e não muda com o relógio do sistema.
  - Com o jogo fechado, conta o tempo desde o maior horário já registrado (`highWater`): voltar o relógio não dá crédito, e adiantar de novo só rende depois de passar essa marca.
  - Se vários ciclos passaram, o mercado renova **uma vez** só.
  - O estado (`remainingMs`, `nextRefreshAt`, `highWater`, `cycle`, lotes) é salvo dentro de `progress.market`.

## Salvamento — `persistence/`

### Banco de dados (`database.js`)

- **Banco:** IndexedDB `cronicas-de-umbra`, versão 2.
- **Stores:** `meta`, `character`, `inventory`, `progress`, `world`, `achievements`, `settings` e `atlas`.
- **Chaves:** cada registro usa o **id do personagem** como chave (`slot`). O atlas usa `id|masmorra:andar`. As configurações de som e o último personagem jogado ficam no slot `__global__`.
- **Alternativas:** `LocalBackend` (LocalStorage) quando o IndexedDB não está disponível e `MemoryBackend` quando nada pode ser gravado.

### Gravação (`save-system.js`)

- Grava só as seções que mudaram, numa transação. Pedidos comuns são agrupados (1,2 s) e limitados a uma gravação a cada 4 s; eventos importantes gravam na hora.
- Ao ocultar ou fechar a aba, uma cópia síncrona de emergência vai para o LocalStorage. No próximo carregamento, ela só é aplicada se for mais nova que o banco.
- Um `BroadcastChannel` avisa quando o mesmo personagem está aberto em outra aba.

### Carregamento e validação (`load-system.js`, `validation.js`)

- `load-system.js` cuida da lista de personagens, do personagem ativo e das configurações globais.
- `validation.js` confere cada campo carregado ou importado (tipos, limites, itens, atlas e mercado) antes de usar. Um save danificado não é apagado: ele aparece como danificado na lista.

### Migrações (`migration.js`)

| Origem | O que acontece |
|---|---|
| LocalStorage da versão 1.0 | vira um personagem no IndexedDB, e o original fica arquivado |
| Personagem único das versões 1.1 e 1.2 (slot `principal`) | ganha um id próprio e a raça padrão (Viking), numa única transação |
| Mercador antigo | substituído pelo mercado rotativo |

### Arquivos (`save-file.js`)

Exportação em JSON com `formatVersion` 5 e soma de verificação `cyrb53`. A importação aceita os formatos 1 a 5.

**Formato das seções:** `meta` (versões e datas), `character` (id, nome, raça, classe, nível, xp, atributos-base, pontos, ouro, habilidades e recargas), `inventory` (mochila e equipamentos), `progress` (masmorras, chefes, missões, estatísticas e mercado), `world` (semente, expedição atual, local e estado da visita ao andar), `achievements` e `atlas`.

## Renderização — `render/`

- Tudo é desenhado em Canvas 2D: o andar é pré-renderizado uma vez (`dungeon-render.js`) e, a cada quadro, `renderer.js` desenha o andar, os objetos, as entidades, os efeitos, a iluminação das tochas, a neblina e o minimapa.
- Os sprites (`hero-sprite.js`, `enemy-sprites.js`) são funções de desenho. O herói muda de proporções, cor de pele e traços conforme a raça.

## Interface — `ui/`

- `ui.js` liga os botões e controla telas, painéis e diálogos. Cada tela tem o seu módulo: menus, criação de personagem, configurações, HUD, inventário, personagem, mercado e mapa.
- `icons.js` desenha os ícones de itens e habilidades em canvas e guarda o resultado em cache como imagem.

## Sobrevivência v2 — mundo, poderes e persistência

`world-data.js` mantém `WORLD_LAYOUT_VERSION` e os limites da atividade. `world-generator.js` cria 13 marcos determinísticos (1 na Encruzilhada e 3 por reino), sempre sem lava e em células caminháveis. `OpenWorld` mantém `explored`, `savedExplored` e `landmarkState`; o mapa salvo só é atualizado pela interação com o marco.

`combat/enemy-abilities.js` contém as declarações de poderes elementais. `survival.js` escolhe variantes e associa um poder por spawn; `enemies.js` só executa esse sistema quando a entidade é uma variante da Sobrevivência. Os Guardiões reutilizam os padrões declarados de `Boss` por composição, com `isGuardian` e atualização própria; não usam `Game.boss`, `wakeBoss` ou `onBossDefeated`.

`survival-camps.js` gera covis determinísticos com a seed do mundo, afastados do início, santuários, rios, pontes, praças e obstáculos. `survival.js` ativa cada covil por distância reta e fluxo caminhável, mantém vagas individuais, reaparece inimigos após 30 segundos e os despawna sem eliminação quando o herói se afasta. O limite global é 30 vivos; a ameaça e a chance de elite crescem por minuto, sem ondas.

A entrada `atlas.floors['survival:world']` é validada separadamente com `packBits`, `worldSeed`, `layoutVersion` e IDs de marcos. Saves antigos sem essa entrada continuam válidos. `DB_NAME`, `DB_VERSION` e as stores não mudaram; exportação/importação carregam a entrada junto do atlas, sem colocá-la nas chaves de andares de masmorra.
