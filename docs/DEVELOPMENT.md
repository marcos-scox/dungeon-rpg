# Desenvolvimento — arquitetura e guia para evoluir o projeto

## Princípios

- **Sem etapa de compilação:** o navegador carrega os ES Modules como estão. Não há `npm install` para jogar nem para publicar.
- **Uma responsabilidade por módulo:** dados, regras, desenho e interface ficam separados.
- **Sem dependências circulares:** `tools/check-modules.mjs` confere isso.
- **Sem variáveis globais:** os módulos trocam informações por `import`/`export`. A única exceção é `window.game`, um gancho de depuração criado em `main.js` para inspecionar o jogo pelo console.
- **Caminhos relativos em tudo:** o projeto funciona na raiz de um domínio ou em uma subpasta, como no GitHub Pages.

## Mapa dos módulos

| Pasta | Conteúdo |
|---|---|
| `js/main.js` | Cria o `Game` |
| `js/core/` | `game.js` (classe Game, laço, estados, teclado), `session.js` (fluxo de jogo), `physics.js` (movimento e colisão), `input.js` (teclado, mouse e toque), `game-state.js` (estado inicial), `utils.js`, `encoding.js`, `mixin.js` |
| `js/audio/` | `sound.js`: Web Audio API |
| `js/character/` | `player.js` (classe Player), `races.js`, `classes.js`, `attributes.js` |
| `js/skills/` | habilidades: dados (`combo-skills.js`, `ultimates.js`), execução (`cast-*.js`), fortalecimentos, áreas e criações no mapa |
| `js/combat/` | `combat.js`, `damage.js`, `projectiles.js`, `enemies.js`, `bosses.js`, `realm-powers.js` (poderes dos reinos), `hazards.js` (perigos de chão) |
| `js/dungeon/` | `dungeon.js` (classe Dungeon), `map-generator.js`, `fog-of-war.js`, `exploration.js` (atlas), `dungeons.js` (dados), `tiles.js` |
| `js/inventory/` | `items.js`, `backpack.js`, `equipment.js`, `loot.js` |
| `js/economy/` | `economy.js` (configuração e preços), `shop-generator.js`, `market.js` |
| `js/progression/` | `achievements.js`: missões e conquistas |
| `js/persistence/` | `database.js`, `save-system.js`, `load-system.js`, `validation.js`, `migration.js`, `save-format.js`, `save-file.js`, `game-save.js` |
| `js/render/` | `renderer.js`, `effects.js`, `dungeon-render.js`, `hero-sprite.js`, `hero-weapon.js` (arma equipada na mão), `enemy-sprites.js`, `atlas-render.js`, `draw-utils.js` |
| `js/world/` | `world.js`, `world-data.js`, `world-generator.js`, `world-render.js`, `survival.js`, `realm-bosses.js` (Guardiões), `npcs.js` (NPCs e diálogos) |
| `js/ui/` | `ui.js` (classe UI), `menus.js`, `character-creation.js`, `settings-screen.js`, `hud.js`, `inventory-screen.js`, `character-screen.js` (inclui Aparência), `market-screen.js`, `map-screen.js`, `dialogue.js` (diálogo com NPCs), `icons.js`, `dom.js` |

### Classes divididas por sistema (mixins)

As classes `Game`, `UI`, `Player`, `Dungeon` e `SaveManager` concentram muitos sistemas. Por isso, cada uma tem um **núcleo** no próprio arquivo, e os outros módulos definem objetos de métodos que o núcleo instala com `mixin()`:

```js
// combat/damage.js
export const damageMethods = {
  damagePlayer(raw, src, o) { /* ... */ },
  playerDie(src) { /* ... */ },
};

// core/game.js
import { damageMethods } from '../combat/damage.js';
mixin(Game, gameSaveMethods, explorationMethods, /* ... */ damageMethods);
```

Dentro desses métodos, `this` é a instância da classe, como em qualquer método. Para encontrar onde um método está, procure por `nomeDoMetodo(` na pasta `js/`.

**Regra de dependência:** um módulo de métodos nunca importa o núcleo da própria classe (por exemplo, `combat/damage.js` não importa `core/game.js`). Quem precisa do jogo recebe a instância (`this`, `this.g`). Isso mantém o grafo de dependências sem ciclos.

### Estado compartilhado

- `render/draw-utils.js` guarda se o sprite atual está piscando (dano recebido). Só `setFlash()` altera esse valor.
- `ui/dom.js` guarda o som do clique dos botões, definido pela UI ao iniciar.
- `inventory/items.js` e `economy/economy.js` mantêm caches internos, que não são exportados para escrita.

## Salvamento: cuidados obrigatórios

- **Não mude** o nome do banco (`DB_NAME`), a versão (`DB_VERSION`) nem os stores sem uma migração. Isso apagaria ou esconderia o progresso dos jogadores.
- Para um **campo novo**:
  1. inclua o campo em `buildSection` (`persistence/game-save.js`);
  2. leia o campo em `applySnapshot`;
  3. valide o campo em `persistence/validation.js`, com um valor padrão para saves antigos.
- Se o arquivo exportado mudar de formato, aumente `SAVE_FORMAT_VERSION` em `persistence/save-format.js` e mantenha a leitura dos formatos anteriores em `persistence/save-file.js`.
- Migrações de dados antigos ficam em `persistence/migration.js` e precisam ser idempotentes: rodar duas vezes não pode duplicar nem apagar nada.
- O atlas guarda o **layout** de cada andar visitado. Mudar o gerador (`map-generator.js`) só afeta andares nunca visitados, mas mantenha a mesma ordem de sorteios sempre que possível.

## Como adicionar conteúdo

- **Raça:**
  1. em `character/races.js`, adicione a raça em `RACES` (com `mods`, `racial`, `skin`, `scale`, textos) e em `RACE_ORDER`;
  2. crie a habilidade em `RACIALS`;
  3. implemente o efeito em `castRacial` (`skills/cast-racial.js`) e, se for um efeito contínuo, em `Player.update`, `damagePlayer` ou `rollDmg`;
  4. desenhe os traços em `drawRaceFeatures` (`render/hero-sprite.js`).
- **Habilidade:** dados em `COMBO_SKILLS` e id em `COMBOS` (`skills/combo-skills.js`), método `sk_<id>` em `skills/cast-<classe>.js` e ícone `sk_<id>` em `ui/skill-icons.js`. Raça ou classe nova precisa de uma entrada em `COMBOS`.
- **Ultimate:** dados em `ULTIMATES` (com `cls` e `source`), método `sk_<id>` em `skills/cast-ultimates.js` e ícone `ul_<id>`. Uma forma de descoberta nova entra em `ULTIMATE_SOURCES` e em `progression/ultimate-discovery.js`.
- **Criação no mapa** (totem, armadilha...): comportamento em `FIELD_UPDATE` (`skills/fields.js`) e desenho em `FIELDS` (`render/skill-render.js`).
- **Classe:**
  1. adicione a classe em `CLASSES` e `CLASS_ORDER`;
  2. crie as armas em `WEAPON_BASES` e os lendários em `LEGENDARY` (`inventory/items.js`);
  3. desenhe o sprite em `drawHero`/`drawHeroWeapon`;
  4. trate o ataque básico em `Player.attack`.
- **Item ou consumível:** em `inventory/items.js`. Ícones novos precisam entrar em `ITEM_ICONS` (`persistence/save-format.js`), porque a validação recusa ícones desconhecidos.
- **Inimigo:** dados em `ENEMIES` e comportamento `ai_<tipo>` em `combat/enemies.js`, sprite em `SPR` (`render/enemy-sprites.js`) e inclusão na lista `enemies` da masmorra (`dungeon/dungeons.js`).
- **Chefe:** dados em `BOSSES` e padrões em `Boss.pattern` (`combat/bosses.js`).
- **Poder de reino:** acrescente `[id, min, max, los]` em `REALM_KITS` e o método `pw_<id>` em `combat/realm-powers.js`. Para um perigo novo de chão, crie o tipo em `updateHazards` e `drawHazard` (`combat/hazards.js`).
- **Guardião de reino:** dados em `REALM_BOSSES` e padrões em `RealmBoss.pattern` (`world/realm-bosses.js`).
- **NPC:** acrescente a definição (raça, classe, `look`, `weapon`, `dialog`) em `world/npcs.js` e a posição em `setupSurvivalNpcs` ou `setupDungeonNpc`. Ações de diálogo ficam em `npcAction`.
- **Runa:** consumível com `rune: true` em `CONSUMABLE` e ícone em `drawIcon` (`ui/icons.js`); o reino de origem fica em `RUNE_BY_REALM`.
- **Pose da arma na mão:** ajuste `WEAPON_POSES` (`render/hero-weapon.js`). Coordenadas relativas à caixa visível do quadro: `hx`/`hy` de 0 a 1, `ang` em radianos.
- **Economia:** todos os números do mercado ficam em `MARKET_CONFIG` (`economy/economy.js`).

## Verificações antes de publicar

```bash
# 1. imports, exportações e dependências circulares (Node.js 18+)
node tools/check-modules.mjs

# 1b. habilidades: 15 combinações, Ultimates, limites e migração de saves
node tools/check-skills.mjs

# 2. (opcional) nomes não definidos e importações inválidas com ESLint
npx eslint@8 --no-eslintrc --env browser,es2022 --parser-options=ecmaVersion:2022 --parser-options=sourceType:module \
  --rule "no-undef: error" --rule "no-import-assign: error" --rule "no-unused-vars: warn" "js/**/*.js"

# 3. servidor local e teste no navegador
python -m http.server 8000
```

### Roteiro de testes manuais

1. Criar um personagem de cada classe com raças diferentes. A prévia de atributos deve mudar ao trocar a raça.
2. Entrar na primeira masmorra: mover, atacar, usar as habilidades `1` a `3`, a Ultimate `4` (depois de descoberta) e a racial `V`, esquivar e usar poções.
3. Abrir baús, pegar itens, equipar e vender (no acampamento).
4. Explorar parte de um andar, voltar ao acampamento e entrar de novo. O atlas (`M`) deve mostrar o que já foi descoberto.
5. Comprar no mercado; testar a falta de ouro e a mochila cheia.
6. Recarregar a página. "Continuar" deve voltar ao mesmo lugar, com o mesmo estoque no mercado.
7. Criar um segundo personagem e alternar entre os dois em **Personagens**. Os dados não podem se misturar.
8. Exportar um personagem e importar em uma janela anônima.
9. Testar no celular, ou no modo de dispositivo do navegador, nas orientações retrato e paisagem.

### Verificações específicas da Fase 2 — Sobrevivência

- Confirmar que a partida começa explorando, que os covis despertam por proximidade e que a pontuação/tela de resultado registram covis encontrados; cada covil deve gerar de 2 a 5 monstros e nunca exceder 30 inimigos vivos (`SURVIVAL_CONFIG`).
- Parado junto a uma margem de rio sem ponte, aproximar-se de um covil do outro lado: ele não deve despertar; em pontes e caminhos conectados, a ativação deve respeitar o fluxo em janela.
- Com cerca de 30 inimigos e CPU throttling 4×, medir FPS no Chromium e inspecionar que o cap global é mantido.
- Matar os monstros de um covil e confirmar o retorno em 30 s; afastar-se mais de 30 tiles e confirmar o desaparecimento sem kill ou saque.
- Morrer na Sobrevivência com uma expedição suspensa: não deve chamar a tela de morte das masmorras, remover ouro, limpar `run` ou alterar `floorState`.
- Exportar/importar um save da Fase 1 sem `progress.survival`: deve carregar com recordes zerados; um save novo deve persistir e restaurar `progress.survival`.
- Testar HUD da partida e tela de resultado em celular, retrato e paisagem, sem conteúdo fora da viewport.

### Verificações específicas da versão 1.5

- Equipar armas de tipos diferentes (espada, montante, machado, maça, cajado, varinha, orbe, arcos e besta) e conferir a arma na mão andando nas quatro direções e atacando.
- Personagem → Aparência: pintar cada peça, girar a prévia, tocar no herói para escolher a peça, recarregar a página e conferir que o visual voltou igual.
- Sobrevivência: conversar com os quatro NPCs da Encruzilhada e com um vigia; vender runas para a Lyra (80%) e no Mercado (100%).
- Em cada reino, observar os três poderes das criaturas e os avisos vermelhos; em Velhapedra, matar um golem e contar 5 golems pequenos.
- Desafiar cada Guardião: a arena deve impedir a saída, a fúria começa com metade da vida e, ao vencer, a arena some e o santuário pode ser ativado.
- Masmorras: monstros ainda deixam ouro; o Explorador Ferido aparece no primeiro andar.

## Pendências conhecidas

- Algumas funções ainda são longas e podem ser divididas com cuidado no futuro:
  - `generate` (`dungeon/map-generator.js`), em que a ordem dos sorteios precisa ser preservada;
  - `Boss.pattern` (`combat/bosses.js`);
  - `validateSnapshot` (`persistence/validation.js`);
  - `drawIcon` (`ui/icons.js`);
  - a tabela de sprites `SPR`.
- Abrir o `index.html` direto do disco (`file://`) não funciona, porque os navegadores bloqueiam ES Modules nesse modo. Use um servidor local (veja o README).
- As folhas de personagem têm a arma original pintada na arte. A arma equipada é desenhada por cima, na mesma pose; quando o item é menor que a arma original (varinha no lugar do cajado, por exemplo), um pedaço da arma pintada ainda aparece. A solução definitiva é ter folhas sem arma.
