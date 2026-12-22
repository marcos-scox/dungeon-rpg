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

## Habilidades — `skills/`

- `combo-skills.js`: dados das 45 habilidades e `COMBOS` (combinação → três ids). `ultimates.js`: dados das 15 Ultimates e das formas de descoberta.
- `cast.js`: nível, mana, recarga e despacho para `sk_<id>`. As recargas ficam em `player.cds`: 0–2 habilidades, 3 Ultimate, 4 racial.
- `cast-warrior.js`, `cast-mage.js`, `cast-archer.js`, `cast-ultimates.js`, `cast-racial.js`: execução de cada habilidade.
- `boons.js`: fortalecimentos temporários (`addBoon`), escudos e bloqueios. Entram em `rollDmg`, na velocidade de ataque e em `damagePlayer`, com os tetos de `BOON_LIMITS`.
- `area.js`: `areaHit` (dano em área pelo sistema normal de combate, com limite de alvos), atração, almas ligadas e escolha de alvo.
- `fields.js`: criações que ficam no mapa (`game.fields`) e ações com atraso (`game.later`). Tudo some ao trocar de mapa.
- O desenho fica em `render/skill-render.js` e `render/boon-render.js`; os ícones, em `ui/skill-icons.js`; a tela, em `ui/skills-panel.js`.
- `progression/ultimate-discovery.js`: relíquias, pergaminhos, fragmentos, provações e recompensas. Os objetos são colocados a cada visita (`placeRelics`) e não alteram o mapa salvo.

## Combate — `combat/`

- `combat.js`: uso de habilidades, mira automática, dano em inimigos, efeitos (atordoar, congelar, queimar, expor), mortes e derrota de chefes.
- `damage.js`: dano recebido pelo herói. Calcula `100/(100+armadura)`, resistência contra projéteis e magia, Pele de Pedra (−50%), fortalecimentos e escudos das habilidades e a esquiva do Passo Élfico.
- `enemies.js`: inteligência artificial por tipo (`ai_melee`, `ai_ranged`, `ai_pounce`, `ai_brute`, `ai_knight`, `ai_caster`), com perseguição por mapa de fluxo, alerta e versões Campeãs.
- `bosses.js`: padrões de ataque sorteados (anéis de projéteis, invocações, investidas, ondas de choque, meteoros), avisos visuais e segunda fase.
- `projectiles.js`: projéteis de ambos os lados, perfuração, explosões em área e queimadura.

### Crítico dos monstros — `combat/enemies.js`, `combat/damage.js`

- `ENEMY_CRIT` guarda os números: chance-base 12%, +8% Campeão, +7% Campeão de onda, +6% chefe, +0,8% por ponto de perigo acima de 1, teto de 38%; multiplicador 1,6 (1,5 nos chefes).
- `Enemy.critChance` calcula a chance. Em `damagePlayer`, o atacante é o próprio monstro ou o `src` do projétil (`enemyShot(..., { src })`). Perigos de chão (`o.noCrit`) não critam.

### Poderes dos reinos — `combat/realm-powers.js` e `combat/hazards.js`

- `REALM_KITS` define, por reino, a recarga e a lista de poderes `[id, distância mínima, distância máxima, precisa de linha de visão]`. `applyRealmKit` (em `world/survival.js`) liga o kit às criaturas do mapa aberto e troca o projétil comum pelo do elemento (`shotKind`).
- `Enemy.kitUpdate` roda antes do comportamento normal: com a recarga pronta, sorteia um poder possível e o executa como um `cast` (`{ t, fn, end }`). Atordoar ou congelar cancela o `cast`.
- `hazards.js` mantém `game.hazards`: `flames` (dano contínuo, queimadura e corta-cura), `current` (retângulo que arrasta e deixa lento), `vortex` (puxa para o centro), `tornado` (persegue o herói), `lob` (pedra em arco que cai num alvo marcado) e `arena` (selo do Guardião, que mantém o herói dentro do círculo).
- Estados novos do herói: `st.ignite`/`st.igniteDps` (queimadura) e `st.scorch` (corta-cura: `Player.healMult` = 0,3 em cura, regeneração e roubo de vida).
- Golems: `splitGolem` cria 5 `Golem Pequeno` (`spawnMiniGolem`) ao morrer (Golem de Pedra e Gor-Mol).
- No máximo dois monstros comuns preparam poderes ao mesmo tempo. A queimadura dos monstros usa `st.ignite`; `st.burn` é só da lava.
- Os sprites das 16 criaturas ficam em `render/realm-sprites.js`. Toda criatura nova em `survival.js` precisa de um desenho ali: rode `node tools/check-survival-sprites.mjs`.
- `Game.loop` agenda o próximo quadro antes de atualizar e isola cada etapa (`guard`): um erro vai para o console, mas não congela o jogo.

### Guardiões dos reinos — `world/realm-bosses.js`

- `RealmBoss` estende `Boss` (que agora aceita uma definição própria no 7º parâmetro) e troca a sala por uma arena circular (`clampRoom`/`inRoom`). Os padrões próprios de cada Guardião ficam em `RealmBoss.pattern`; os comuns (`ring`, `aimed`, `slam`, `shockwave`...) vêm de `Boss.pattern`.
- `spawnSurvivalGuardian` cria o chefe e o perigo `arena`; `defeatSurvivalGuardian` remove a arena, elimina os lacaios e libera o santuário. O saque é o tipo `realmBoss` em `loot.js`.

### Runas — `inventory/items.js`, `inventory/loot.js`, `economy/market.js`

- As runas são consumíveis com `rune: true` (`RUNE_IDS`, `RUNE_BY_REALM`, `isRune`). Não têm uso; empilham até 99 (Runa Ancestral: 20).
- No mapa aberto, `dropLoot` troca o ouro dos inimigos por runas do reino onde o monstro nasceu. Nas masmorras nada muda.
- `runeSummary(rate)` e `sellRunes(rate, id, quem)` fazem a venda: 100% no Mercado de Umbra, 80% com a Lyra (`NPC_RUNE_RATE`).

### NPCs — `world/npcs.js` e `ui/dialogue.js`

- `NPC_DEFS` (Encruzilhada), os vigias de santuário e o Explorador Ferido das masmorras. Cada diálogo tem nós `{ text, options }`; uma opção pode ter `go` (outro nó), `action` (ex.: `sellRunesNpc`) ou `end`.
- `setupSurvivalNpcs` e `setupDungeonNpc` posicionam os NPCs em pontos livres. `findInteract` oferece "Conversar com…"; `talkTo` abre a caixa de diálogo (`game.modal = 'npc'` pausa o jogo).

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
- **Arma na mão** (`hero-weapon.js`): as folhas de personagem já trazem uma arma pintada. A arma do item equipado é desenhada por cima, na mão e na pose da arma original (`WEAPON_POSES`, por classe e quadro, relativa à caixa visível do quadro). Cada ícone de arma tem o seu desenho, e a raridade muda metal, gema e brilho. No ataque do Cavaleiro a arma gira; no Arqueiro, a corda recua.
- **Aparência** (`player.look = { parts }`): uma cor por peça (`hair`, `skin`, `hat`, `cape`, `chest`, `legs`, `boots`). `render/hero-parts.js` guarda a peça de cada pixel das 15 folhas e é gerado por `python3 tools/hero-parts/build.py` a partir das regiões em `regions.py` (rode de novo se trocar um PNG). `hero-colors.js` recolore mantendo o sombreado, com cache.
- **Arma na mão:** as folhas em `assets/characters` não têm arma pintada. `tools/hero-parts/build.py` lê as folhas de `originals/`, apaga a arma e o fundo (`weapons.py`) e grava `HERO_GRIPS`, o centro da mão em cada pose. `hero-weapon.js` desenha ali o item equipado, em pixel, com os dedos por cima. O perfil esquerdo é o direito espelhado.

## Interface — `ui/`

- `ui.js` liga os botões e controla telas, painéis e diálogos. Cada tela tem o seu módulo: menus, criação de personagem, configurações, HUD, inventário, personagem, mercado e mapa.
- `icons.js` desenha os ícones de itens e habilidades em canvas e guarda o resultado em cache como imagem.
