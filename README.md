# Crônicas de Umbra

**RPG de masmorra para navegador**, com combate em tempo real, masmorras procedurais, raças e classes, mapa que guarda tudo o que você descobre e um mercado que muda com o tempo. Roda direto no navegador, no computador ou no celular, sem instalação, sem cadastro e sem servidor.

![Masmorra](docs/screenshots/masmorra.jpg)

---

## Novidades da versão 1.6

- **45 habilidades novas:** cada combinação de raça e classe tem três habilidades só dela, com efeitos, sons e ícones próprios, liberadas nos níveis 1, 10 e 20.
- **15 Ultimates** para descobrir nas masmorras depois de vencer os cinco chefes, de cinco formas diferentes. A escolhida ocupa a tecla `4`.
- **Habilidade racial separada:** agora na tecla `V` (ou `X`) e em botão próprio no celular, com os mesmos efeitos de antes.
- **Tela Personagem → Habilidades** refeita: descrição, dano, mana, recarga, nível exigido, Ultimates descobertas e pistas das que faltam.
- Saves antigos continuam funcionando, sem perder nada.

## Novidades da versão 1.5

- **Arma equipada na mão:** o herói mostra a arma que você equipou (espada, montante, machado, maça, cajado, varinha, orbe, arco, arco longo ou besta), com metal, gema e brilho de acordo com a raridade.
- **Aparência:** pinte cabelo, pele e cada peça de roupa com a cor que quiser (Personagem → Aparência). É só visual.
- **NPCs com diálogo:** quatro moradores na Encruzilhada, um vigia em cada santuário e um explorador no primeiro andar de cada masmorra.
- **Runas no mapa aberto:** na Sobrevivência, os monstros deixam runas do próprio reino, vendidas no Mercado de Umbra (valor cheio) ou para a Lyra (80%). Nas masmorras, continua caindo ouro.
- **Crítico dos monstros:** todos os monstros podem acertar críticos (12% de base, até 38% em Campeões, chefes e regiões perigosas).
- **Poderes por reino:** Ignara conjura bolas de fogo, chamas que queimam e cortam a cura e investidas; Velhapedra salta com dano em área, arremessa pedras e os golems se partem em 5 pequenos; Maréluz dispara jatos, cria correntezas que deixam lento e redemoinhos que puxam; Altavento lança tornados, esferas de ar gigantes e salta com dano em área.
- **Um Guardião por reino:** Aeral, Náyade, Gor-Mol e Ssar, cada um com padrões próprios, fúria com metade da vida e arena selada em volta do santuário.

## Sumário

1. [Apresentação](#1-apresentação)
2. [Proposta](#2-proposta)
3. [Características principais](#3-características-principais)
4. [Raças](#4-raças)
5. [Classes](#5-classes)
6. [Combate e exploração](#6-combate-e-exploração)
7. [Inventário e equipamentos](#7-inventário-e-equipamentos)
8. [Mercado](#8-mercado)
9. [Salvamento](#9-salvamento)
10. [Tecnologias](#10-tecnologias)
11. [Estrutura de pastas](#11-estrutura-de-pastas)
12. [Como executar localmente](#12-como-executar-localmente)
13. [Como publicar no GitHub Pages](#13-como-publicar-no-github-pages)
14. [Controles](#14-controles)
15. [Desenvolvimento](#15-desenvolvimento)
16. [Créditos e licenças](#16-créditos-e-licenças)

---

## 1. Apresentação

*Crônicas de Umbra* é um RPG de ação em visão de cima. Você cria um herói escolhendo **raça** e **classe**, parte do Acampamento dos Exilados e desce em masmorras cheias de inimigos, baús, passagens secretas e chefes. Entre uma expedição e outra, compra equipamentos no mercado, distribui pontos de atributo e organiza a mochila.

| Criação de personagem | Acampamento |
|---|---|
| ![Criação de personagem](docs/screenshots/criacao-de-personagem.jpg) | ![Acampamento](docs/screenshots/acampamento.jpg) |

## 2. Proposta

- Partidas curtas ou longas: cada andar dá para jogar em poucos minutos, e o progresso é salvo sozinho.
- Decisões que importam: raça e classe ficam fixas para o personagem, e cada combinação tem vantagens e desvantagens.
- A exploração é o caminho principal para ficar mais forte. O mercado ajuda, mas os melhores itens custam caro.
- Tudo funciona offline depois de carregado, e nada sai do seu navegador.

## 3. Características principais

- **15 combinações** de raça e classe, cada uma com **três habilidades exclusivas** (45 no total) e a habilidade racial.
- **15 Ultimates** (cinco por classe) para descobrir explorando as masmorras depois de derrotar os cinco chefes.
- **15 skins de personagem** mapeadas por raça e classe, com quatro poses direcionais usadas na gameplay.
- **Combate em tempo real** com esquiva, recargas, mana, críticos, efeitos de status e inimigos com comportamentos diferentes.
- **6 masmorras**: cinco com três andares e um chefe no último, e o **Abismo Eterno**, com andares sem fim e um chefe a cada 5 andares.
- **Masmorras procedurais** com salas, corredores, portas, baús, tochas e salas secretas atrás de paredes rachadas.
- **Mapa persistente (Atlas)**: cada andar visitado é guardado para sempre, com o mesmo desenho e tudo o que já foi explorado.
- **Saque com 5 raridades**, de Comum a Lendário, e equipamentos com atributos aleatórios.
- **Mochila com capacidade por nível**.
- **Mercado rotativo**, com estoque próprio de cada personagem que renova a cada 30 minutos de tempo real.
- **Vários personagens** no mesmo navegador, cada um com o seu salvamento.
- **Missões e conquistas**.
- **Salvamento automático no IndexedDB**, com exportação e importação de arquivos.
- **Controles de toque** para celular e tablet.
- **Arma equipada visível na mão** e **aparência personalizável** (cor do cabelo, da pele e de cada peça de roupa).
- **NPCs com diálogo** no mapa aberto e nas masmorras.
- **Sobrevivência em mundo aberto** com quatro reinos, poderes próprios das criaturas de cada reino, **runas** para vender e **quatro Guardiões**.

## 4. Raças

A raça altera os atributos naturais do personagem. Os bônus entram no cálculo dos atributos efetivos e não alteram os valores-base salvos. A habilidade racial usa a tecla **V** ou **X** (ou o botão de borda verde no celular), tem recarga própria e não gasta mana.

| Raça | Atributos | Habilidade racial (recarga) | Desvantagem |
|---|---|---|---|
| **Troll** | +30% de vida máxima, +10% de defesa | **Regeneração** (24 s): recupera 35% da vida máxima ao longo de 5 s, mesmo em combate | Nenhum bônus ofensivo |
| **Ogro** | +25% de força, +20% de vida máxima, −10% de agilidade | **Golpe Devastador** (14 s): pancada à frente com 380% de dano, atordoa por 1,2 s e arremessa os inimigos | Menos crítico e velocidade |
| **Elfo** | +20% de agilidade, +15% de inteligência, −10% de vida máxima | **Passo Élfico** (20 s): por 6 s, +35% de velocidade e 35% de chance de esquivar de qualquer ataque | Menos vida |
| **Anão** | +25% de defesa, +15% de vida máxima, −10% de agilidade | **Pele de Pedra** (22 s): por 6 s, reduz em 50% o dano recebido e impede empurrões | Menos crítico e velocidade |
| **Viking** | +20% de força, +15% de vida máxima, +10% de resistência | **Fúria Nórdica** (25 s): por 6 s, +25% de dano e +10% de velocidade de ataque | Nenhum bônus de agilidade ou inteligência |

A **resistência** reduz o dano de projéteis e magias inimigas e encurta veneno e lentidão.

## 5. Classes

| Classe | Estilo | Ataque básico | Atributo principal |
|---|---|---|---|
| **Cavaleiro** | Corpo a corpo, tanque. Muita vida e defesa | Golpe de Espada | Força |
| **Mago** | Distância, magia em área. Muita mana e inteligência | Projétil Arcano | Inteligência |
| **Arqueiro** | Distância, críticos. Agilidade e velocidade | Disparo | Agilidade |

### Habilidades (teclas 1, 2 e 3)

Cada combinação de raça e classe tem três habilidades só dela, liberadas nos níveis **1, 10 e 20**:

| Raça | Cavaleiro | Mago | Arqueiro |
|---|---|---|---|
| **Troll** | Punho Sísmico · Cicatriz de Guerra · Impacto Regenerativo | Totem de Sangue · Onda Trovejante · Transfusão Vital | Flecha Brutal · Chuva de Espinhos · Caçada Selvagem |
| **Ogro** | Martelo Devastador · Muralha de Carne · Terremoto do Ogro | Pele de Rocha · Orbe Gravitacional · Prisão de Pedra | Projétil Esmagador · Armadilha Colossal · Disparo Demolidor |
| **Elfo** | Lâmina Espectral · Guardião das Almas · Ceifador | Invocação Sombria · Corrente das Almas · Explosão Necromântica | Flecha da Alma · Passo Fantasma · Chuva dos Espíritos |
| **Anão** | Martelo Rúnico · Escudo de Forja · Contra-ataque de Aço | Runa Explosiva · Golem de Pedra · Forja Arcana | Besta Perfurante · Mina Rúnica · Torreta de Engenharia |
| **Viking** | Corte Berserker · Grito de Valhalla · Execução Nórdica | Raio Ancestral · Tempestade Rúnica · Fúria dos Antigos | Flecha do Caçador · Arpão Nórdico · Chuva de Corvos |

### Ultimates (tecla 4)

As Ultimates são **exclusivas do modo Masmorras**. A busca começa depois que você derrota os cinco chefes principais; a partir daí, a exploração esconde as cinco Ultimates da sua classe, cada uma com uma forma própria de descoberta: relíquia perdida, sala secreta, fragmentos de Campeões, provação no covil de um chefe e recompensa do Abismo Eterno. As pistas aparecem em **Personagem → Habilidades**, onde você também escolhe qual fica equipada (uma por vez).

- **Cavaleiro:** Modo Implacável, Último Bastião, Julgamento da Lâmina, Investida Colossal, Ira do Guardião.
- **Mago:** Círculo de Drenagem, Chuva de Meteoros, Colapso Arcano, Abismo Dimensional, Avatar Elemental.
- **Arqueiro:** Tempestade de Flechas, Chuva do Extermínio, Disparo do Horizonte, Caçador Fantasma, Execução Perfeita.

![Habilidades](docs/screenshots/habilidades.jpg)

Dano, mana, recarga e efeito de cada uma estão em [docs/SKILLS.md](docs/SKILLS.md), na tela do personagem (tecla **C**) e, ao passar o mouse, na barra do jogo.

## 6. Combate e exploração

- **Inimigos:** Goblin, Esqueleto Arqueiro, Aranha Gigante, Orc Brutamontes, Demônio e Cavaleiro Amaldiçoado. Cada um tem o seu comportamento: corpo a corpo, à distância, salto, investida e conjuração. Há versões **Campeãs**, mais fortes e com saque melhor.
- **Crítico dos monstros:** todo monstro pode acertar um crítico (12% de base, mais para Campeões, chefes e regiões perigosas, até 38%), que multiplica o dano por 1,6.
- **Chefes:** Malakar, o Rei Esqueleto; Vex'ara, a Rainha Aranha; Gorbag, Senhor da Guerra; Baal'zur, o Arquidemônio; e O Cavaleiro Sem Nome. Cada chefe tem vários padrões de ataque, com avisos visuais antes do golpe, e entra em fúria com pouca vida. Derrotar o chefe libera a próxima masmorra.
- **Masmorras:** Catacumbas Esquecidas, Ninho da Viúva, Fortaleza Sangrenta, Abismo Infernal, Cripta dos Condenados e Abismo Eterno.
- **Neblina de guerra:** o que você nunca viu fica escuro, o que já foi descoberto continua revelado e o que está à vista agora aparece destacado.
- **Atlas (tecla M):** guarda o desenho original de cada andar visitado, as salas exploradas, as portas abertas, os baús abertos, as passagens secretas e os chefes derrotados. Voltar a um andar mostra tudo o que já foi descoberto, e o mapa nunca é gerado de novo.
- **Morte:** você perde 20% do ouro e a masmorra recomeça do primeiro andar. Nível, itens e equipamentos são mantidos.

![Atlas](docs/screenshots/atlas.jpg)

## 7. Inventário e equipamentos

- **Espaços de equipamento:** arma (exclusiva da classe), capacete, armadura, botas e anel.
- **Raridades:** Comum, Incomum (1 atributo extra), Raro (2), Épico (3) e Lendário (4).
- **Consumíveis:** Poção de Vida, Poção de Mana, Elixir da Fúria, Pergaminho de Revelação, Pergaminho de Retorno e Tomo do Conhecimento (+1 ponto de atributo).
- **Mochila:** `capacidade = 30 + floor((nível − 1) / 10) × 10`, ou seja, 30 espaços até o nível 10, 40 do 11 ao 20, e assim por diante. Itens empilháveis ocupam um único espaço. Com a mochila cheia, novas coletas ficam bloqueadas e nenhum item é perdido.
- **Atributos:** cada nível dá 3 pontos para distribuir entre Força, Defesa, Inteligência e Agilidade. A tela do personagem mostra de onde vem cada valor: base, equipamentos e raça.

| Inventário | Personagem |
|---|---|
| ![Inventário](docs/screenshots/inventario.jpg) | ![Personagem](docs/screenshots/personagem.jpg) |

## 8. Mercado

![Mercado](docs/screenshots/mercado.jpg)

- **Estoque limitado:** 8 equipamentos (armas, armadura, capacete, botas e anel) e de 2 a 6 lotes de poções e itens especiais, com quantidade limitada.
- **Renovação:** a cada **30 minutos de tempo real**. O estoque fica salvo, então atualizar a página não gera estoque novo. Com o jogo aberto, o tempo é medido por um relógio que não muda quando o relógio do sistema é alterado.
- **Raridade:** a distribuição de partida é 55% / 25% / 13% / 5% / 2%. Épicos só aparecem a partir do nível 5 e lendários a partir do nível 10, e cada estoque tem no máximo 3 raros, 2 épicos e 1 lendário.
- **Preço:** considera a raridade, o nível do item, a força real dos atributos (comparada à média de itens do mesmo tipo), a utilidade para a sua classe e a qualidade especial *Obra-prima*.
- **Nível necessário:** às vezes aparecem itens acima do seu nível. Dá para comprar e guardar na mochila, mas só equipa ao alcançar o nível exigido.
- **Revenda:** o comerciante paga no máximo 25% do preço de compra.
- **Runas:** o quadro *Comprador de runas* compra todas as runas da mochila pelo valor cheio (Fragmento ◆ 8, Vento ◆ 12, Maré ◆ 18, Pedra ◆ 26, Fogo ◆ 36, Ancestral ◆ 250).

Todos os números ficam em `js/economy/economy.js` (`MARKET_CONFIG`).

## 9. Salvamento

- **Automático:** o jogo salva ao entrar e sair de andares, abrir baús, pegar itens, subir de nível, comprar, fechar a aba e em intervalos regulares. A gravação é incremental: só grava o que mudou.
- **IndexedDB:** banco `cronicas-de-umbra`. Cada personagem tem o seu próprio identificador, e os dados nunca se misturam. Se o navegador bloquear o IndexedDB, o jogo usa o LocalStorage em modo de compatibilidade.
- **Vários personagens:** escolha em **Menu → Personagens**. "Continuar" abre o último personagem jogado.
- **Exportar e importar:** em **Configurações → Exportar personagem** você baixa um arquivo `.json` com verificação de integridade. Arquivos alterados ou corrompidos são recusados sem apagar nada.
- **Migrações automáticas:** saves das versões anteriores são convertidos ao abrir o jogo, inclusive os do LocalStorage, o personagem único sem raça e o mercador antigo.
- **Importante:** o navegador guarda os dados por **endereço de origem** (domínio). Se você mudar o jogo de domínio, use Exportar e Importar para levar os personagens.

## 10. Tecnologias

- **HTML5** e **CSS3**, sem frameworks.
- **JavaScript** em **ES Modules**, sem bibliotecas externas e sem etapa de compilação.
- **Canvas 2D:** cenários, inimigos e efeitos são renderizados por código; as skins do jogador são sprites PNG direcionais.
- **Web Audio API:** efeitos sonoros e música ambiente gerados em tempo real.
- **IndexedDB** e **LocalStorage**, para o salvamento.
- **BroadcastChannel:** avisa quando o mesmo personagem está aberto em duas abas.

## 11. Estrutura de pastas

```text
dungeon-rpg/
├── index.html              marcação das telas; carrega os CSS e js/main.js
├── README.md
├── LICENSE                 licença ainda a definir (ver arquivo)
├── .gitignore
├── .nojekyll               publica os arquivos como estão no GitHub Pages
├── assets/
│   ├── characters/         sprites direcionais das 15 combinações raça/classe
│   └── icons/favicon.svg
├── css/
│   ├── main.css            variáveis, reset, botões, painéis e telas
│   ├── interface.css       criação, personagens, acampamento, modais e configurações
│   ├── market.css          mercado
│   ├── combat.css          HUD, barra de habilidades e controles de toque
│   ├── inventory.css       inventário e mochila
│   └── responsive.css      ajustes para telas menores (carregado por último)
├── js/
│   ├── main.js             ponto de entrada
│   ├── core/               jogo, sessão, entrada, física, estado inicial, utilidades
│   ├── audio/              som (Web Audio API)
│   ├── character/          jogador, raças, classes e atributos
│   ├── skills/             habilidades: dados, execução, fortalecimentos, criações no mapa e Ultimates
│   ├── combat/             inimigos, chefes, projéteis, dano e combate
│   ├── dungeon/            masmorra, geração, neblina de guerra e exploração (atlas)
│   ├── inventory/          itens, mochila, equipamentos e saque
│   ├── economy/            economia, gerador de estoque e mercado
│   ├── progression/        missões e conquistas
│   ├── persistence/        banco de dados, salvar, carregar, validar, migrar, arquivos
│   ├── render/             renderização, sprites, arma na mão, efeitos e atlas
│   ├── world/              mundo aberto, Sobrevivência, Guardiões dos reinos e NPCs
│   └── ui/                 menus, criação, HUD, inventário, personagem (aparência), mercado, mapa, diálogos
├── tools/
│   ├── check-modules.mjs   confere imports, exportações e dependências circulares
│   └── check-skills.mjs    confere as habilidades, as Ultimates e a migração de saves
└── docs/
    ├── GAMEPLAY.md         guia do jogador
    ├── SYSTEMS.md          como cada sistema funciona
    ├── DEVELOPMENT.md      arquitetura e guia para evoluir o projeto
    └── screenshots/
```

As sprites direcionais das 15 combinações de raça e classe ficam em `assets/characters/`. Os demais gráficos e efeitos sonoros são renderizados ou gerados por código; as fontes são as do sistema.

## 12. Como executar localmente

O jogo usa **ES Modules**, que os navegadores só carregam por HTTP. Por isso, abrir o `index.html` com dois cliques (`file://`) **não funciona**. Use qualquer servidor estático na pasta do projeto:

```bash
# Python 3
python -m http.server 8000

# ou Node.js
npx serve .
```

Depois acesse `http://localhost:8000`. No VS Code, a extensão *Live Server* também funciona.

O servidor local é necessário só no seu computador. Em produção, o próprio GitHub Pages serve os arquivos.

## 13. Como publicar no GitHub Pages

1. Crie um repositório (por exemplo, `dungeon-rpg`) e envie todos os arquivos desta pasta para a raiz dele:
   ```bash
   git init
   git add .
   git commit -m "Crônicas de Umbra"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/dungeon-rpg.git
   git push -u origin main
   ```
2. No GitHub, abra **Settings → Pages**.
3. Em **Build and deployment**, escolha **Deploy from a branch**, a branch **main** e a pasta **/ (root)**. Salve.
4. Em alguns minutos o jogo fica disponível em `https://SEU-USUARIO.github.io/dungeon-rpg/`.

Todos os caminhos do projeto são relativos, então ele funciona tanto nesse endereço quanto na raiz de um domínio próprio. O arquivo `.nojekyll` faz o GitHub Pages publicar os arquivos exatamente como estão.

**Progresso dos jogadores:** se uma versão anterior do jogo já estava publicada no mesmo endereço `SEU-USUARIO.github.io`, os personagens salvos continuam lá. O banco de dados não mudou, e a migração é automática.

## 14. Controles

### Teclado e mouse

| Ação | Tecla |
|---|---|
| Mover | `W A S D` ou setas |
| Mirar | Mouse |
| Atacar (segure para repetir) | Clique esquerdo, `Espaço` ou `J` |
| Habilidades da raça e classe | `1` `2` `3` |
| Ultimate equipada (masmorras) | `4` |
| Habilidade racial | `V` ou `X` |
| Esquiva | `Shift` ou `K` |
| Poção de vida / mana | `Q` / `R` |
| Interagir (baús, escadas, portais, santuários, conversar com NPCs) | `E`, `F` ou `Enter` |
| Diálogo: escolher opção · avançar · fechar | `1`–`5` · `Enter`/`Espaço` · `Esc` |
| Inventário · Personagem · Atlas | `I` · `C` · `M` (ou `Tab`) |
| Mercado (no acampamento) | `B` |
| Pausa / fechar painel | `Esc` ou `P` |

### Celular e tablet

- **Joystick:** arraste no lado esquerdo da tela.
- **Botão grande:** ataca (segure para repetir). A mira é automática no inimigo mais próximo.
- **Botões menores:** habilidades, esquiva e poções. O botão **dourado** é a Ultimate e o de **borda verde** é a habilidade racial. Espaços bloqueados mostram o nível exigido.
- **Botão "USAR":** aparece perto de baús, escadas e portais.
- **Botões no canto superior:** inventário, personagem, atlas e pausa.

![Celular](docs/screenshots/celular.jpg)

## 15. Desenvolvimento

O código é dividido em módulos por sistema. As classes maiores (`Game`, `UI`, `Player`, `Dungeon` e `SaveManager`) têm o núcleo em um arquivo, e cada sistema acrescenta seus métodos a partir do próprio módulo com `mixin()`. Não há dependências circulares entre os módulos.

- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md): arquitetura, regras de dependência, como adicionar raças, classes, itens e inimigos, cuidados com o salvamento e roteiro de testes.
- [docs/SYSTEMS.md](docs/SYSTEMS.md): como cada sistema funciona por dentro.
- [docs/GAMEPLAY.md](docs/GAMEPLAY.md): guia completo para jogadores.

Para inspecionar o jogo, abra o console do navegador e use o objeto `game` (por exemplo, `game.player`).

## 16. Créditos e licenças

- **Código, gráficos e sons:** criação original deste projeto. Todos os gráficos são desenhados por código em Canvas e todos os sons são sintetizados com a Web Audio API. O projeto não inclui imagens, músicas, efeitos sonoros ou fontes de terceiros.
- **Fontes:** o jogo usa fontes já instaladas no sistema (Palatino Linotype, Book Antiqua, Palatino, Iowan Old Style, Times New Roman ou Georgia). Nenhum arquivo de fonte é distribuído.
- **Bibliotecas:** nenhuma.
- **Licença do projeto:** **ainda não definida**. Enquanto o proprietário não escolher uma, todos os direitos ficam reservados. Veja o arquivo [LICENSE](LICENSE), que explica as opções e o que cada uma permite.

| Personagens salvos |
|---|
| ![Personagens](docs/screenshots/personagens.jpg) |
