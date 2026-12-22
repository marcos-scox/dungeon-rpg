# Guia do jogador — Crônicas de Umbra

## Primeiros passos

1. Na primeira visita, a tela **Criar personagem** abre sozinha. Escolha uma **raça** e uma **classe**, dê um nome e clique em **Começar jornada**.
2. Você chega ao **Acampamento dos Exilados**. Ali a vida e a mana são restauradas, e você pode:
   - entrar em uma masmorra desbloqueada;
   - abrir o **Mercado** (tecla `B`);
   - organizar o **Inventário** (`I`), ver o **Personagem** (`C`) e o **Atlas** (`M`);
   - salvar manualmente, abrir as Configurações ou voltar ao menu.
3. Dentro da masmorra, encontre as escadas para descer. No último andar está o chefe; derrotá-lo abre um portal de volta e libera a próxima masmorra.

## Raças e classes

Qualquer raça combina com qualquer classe, e a escolha é permanente para o personagem. Para experimentar outra combinação, crie outro personagem: cada um tem o seu próprio salvamento.

- A **raça** muda os atributos naturais (vida, força, defesa, agilidade, inteligência, resistência) e dá uma **habilidade racial** nas teclas `V` ou `X`, sem custo de mana.
- A **classe** define o ataque básico, as Ultimates que você pode descobrir (tecla `4`) e o atributo principal, que é o que mais aumenta o dano:
  - **Cavaleiro**: Força;
  - **Mago**: Inteligência;
  - **Arqueiro**: Agilidade.

- A **combinação** das duas define as três habilidades das teclas `1` a `3`, liberadas nos níveis 1, 10 e 20. A lista completa está em [SKILLS.md](SKILLS.md).

Algumas combinações naturais: Troll ou Anão Cavaleiro (muito resistentes), Elfo Mago ou Elfo Arqueiro (mais dano e mobilidade, menos vida), Ogro ou Viking Cavaleiro (dano corpo a corpo alto). Todas as 15 combinações conseguem terminar todas as masmorras.

## Atributos

| Atributo | Efeito |
|---|---|
| Força | Dano do Cavaleiro e vida |
| Defesa | Armadura, vida e regeneração de vida |
| Inteligência | Dano do Mago, mana, regeneração de mana e redução de recarga |
| Agilidade | Dano do Arqueiro, chance de crítico, velocidade de ataque e de movimento |

Cada nível dá 3 pontos de atributo, distribuídos na tela do personagem. O nível máximo é 60.

## Masmorras

| Masmorra | Perigo | Chefe |
|---|---|---|
| Catacumbas Esquecidas | 1–3 | Malakar, o Rei Esqueleto |
| Ninho da Viúva | 4–6 | Vex'ara, a Rainha Aranha |
| Fortaleza Sangrenta | 7–9 | Gorbag, Senhor da Guerra |
| Abismo Infernal | 10–12 | Baal'zur, o Arquidemônio |
| Cripta dos Condenados | 13–15 | O Cavaleiro Sem Nome |
| Abismo Eterno | 16+ | Um chefe a cada 5 andares (andares infinitos) |

- **Portas** se abrem ao encostar nelas. Algumas ficam seladas durante a luta contra o chefe.
- **Paredes rachadas** escondem salas secretas com um baú especial. Encoste nelas para revelar a passagem.
- O **Pergaminho de Retorno** leva você ao acampamento sem perder o andar, e dá para retomar depois.
- Ao **morrer**, você perde 20% do ouro e a masmorra recomeça do primeiro andar. Nível e itens são mantidos.
- No primeiro andar de cada masmorra, o **Explorador Ferido** dá dicas sobre o chefe. Aproxime-se e aperte **E** para conversar.
- Nas masmorras, os monstros continuam deixando **ouro**.
- **Crítico dos monstros:** todo monstro pode acertar um golpe crítico (o texto aparece em vermelho, "CRÍTICO"). A chance é de 12% para monstros comuns e sobe para Campeões (+8%), Campeões de onda (+7%), chefes (+6%) e com o perigo da região, até 38%. O crítico multiplica o dano por 1,6 (1,5 nos chefes). Armadura, resistência, Defesa Absoluta e Pele de Pedra reduzem o dano depois do crítico.

## Sobrevivência

Na Sobrevivência, você começa explorando imediatamente: não há ondas, preparação ou intervalo. O mundo possui covis fixos; os monstros só despertam quando o herói se aproxima por um caminho alcançável, nunca do outro lado de um rio sem ponte. Cada covil abriga de 2 a 5 criaturas e há no máximo 30 inimigos vivos. Ao morrer, um monstro retorna ao covil após 30 segundos; se o herói se afastar mais de 30 tiles, ele desaparece sem contar como eliminação nem gerar saque. A HUD mostra os covis despertos, tempo, eliminações e pontos; a morte não retira ouro nem altera uma expedição de masmorra suspensa.

### Runas

No mapa aberto, os monstros deixam **runas** no lugar de ouro (o herói puxa as runas ao passar perto, como o ouro). Cada reino tem a sua runa:

| Runa | Origem | Valor no mercado |
|---|---|---|
| Fragmento de Runa | Encruzilhada | ◆ 8 |
| Runa do Vento | Altavento | ◆ 12 |
| Runa da Maré | Maréluz | ◆ 18 |
| Runa da Pedra | Velhapedra | ◆ 26 |
| Runa do Fogo | Ignara | ◆ 36 |
| Runa Ancestral | Guardiões dos reinos | ◆ 250 |

Monstros comuns deixam 1 runa (80% de chance), Campeões deixam 2 ou 3 (mais 2 nos Campeões de onda) e cada Guardião deixa de 8 a 12 runas do reino e 1 ou 2 Runas Ancestrais. As runas empilham até 99 por espaço da mochila e não podem ser usadas: venda no **Mercado de Umbra** (acampamento), que paga o valor cheio no quadro "Comprador de runas", ou para **Lyra**, na Encruzilhada, que paga 80% na hora.

### Poderes dos monstros de cada reino

Todo poder tem um aviso (área ou linha vermelha) antes de acontecer, e a esquiva atravessa os golpes.

| Reino | Poderes |
|---|---|
| **Ignara (fogo)** | Bola de fogo que explode e deixa chamas · chamas no chão que queimam e **cortam a cura** (cura, regeneração e roubo de vida rendem só 30% enquanto durar) · investida que causa dano, queima e deixa um rastro de fogo |
| **Velhapedra (pedra)** | Salto que cai sobre você com dano em área · arremesso de pedras em arco · **todo golem que morre se parte em 5 golems pequenos**, rápidos e frágeis |
| **Maréluz (água)** | Jato de água que empurra · correnteza que deixa lento e arrasta · redemoinho em área que puxa você para perto do monstro |
| **Altavento (vento)** | Tornado que persegue você e arremessa longe · esfera de ar gigante com empurrão forte · salto com dano em área |

Os ataques à distância comuns também usam o elemento do reino (água em Maréluz, lâminas de vento em Altavento, pedras em Velhapedra). Atordoar ou congelar um monstro interrompe o poder que ele está preparando.

### Guardiões dos reinos

Cada reino tem um chefe no seu santuário. Toque no santuário para desafiá-lo: um **selo de runas fecha uma arena** em volta do santuário e só se abre quando o Guardião cair. Com metade da vida, ele entra em fúria e ataca mais rápido. Derrotado, o santuário pode ser ativado para restaurar 45% da vida e da mana.

| Guardião | Reino | Ataques principais |
|---|---|---|
| Aeral, a Harpia do Vendaval | Altavento | Leque de tornados, esferas de ar gigantes, salto com anel de lâminas de vento, espiral de lâminas, chama harpias |
| Náyade, Espírito da Maré | Maréluz | Jatos de água giratórios, redemoinho gigante com bolhas, marés que arrastam, anel de bolhas, chama espíritos |
| Gor-Mol, o Golem de Pedra | Velhapedra | Salto com onda de choque, chuva de pedras, chama golems pequenos; ao morrer, se parte em 5 golems pequenos |
| Ssar, a Salamandra de Magma | Ignara | Rajada de bolas de fogo, campo de magma, investidas em sequência com rastro de fogo, chama salamandras |

### Moradores da Encruzilhada

Os NPCs têm um balão "…" até a primeira conversa. Chegue perto e aperte **E** (ou o botão **USAR** no celular). No diálogo, **1–5** escolhem uma opção, **Enter** avança e **Esc** fecha.

- **Lyra, a Mercadora de Runas:** compra suas runas por 80% do valor e explica cada uma.
- **Mestre Orin, o Cronista:** descreve os poderes das criaturas e o Guardião de cada reino.
- **Bram, o Ferreiro:** comenta a arma equipada e ensina a mudar a aparência.
- **Sentinela Kael:** explica as arenas dos Guardiões e dá dicas de sobrevivência.
- **Vigias dos santuários** (um em cada reino): avisam como luta o Guardião daquele santuário.

## Atlas e neblina de guerra

Tudo o que você vê fica registrado no Atlas: salas, corredores, portas, baús, passagens secretas, pontos de interesse e chefes derrotados. O desenho de cada andar é guardado na primeira visita e nunca muda, mesmo depois de morrer ou de começar uma nova expedição. O Atlas também abre no acampamento e lista todas as regiões descobertas.

## Itens

- **Raridades:** Comum, Incomum, Raro, Épico e Lendário. Quanto maior a raridade, mais atributos extras.
- **Armas** são exclusivas da classe. As outras peças servem para qualquer personagem.
- Clique duas vezes em um item para equipar ou usar.
- No acampamento, selecione um item no inventário para **vender**.
- A **mochila** tem 30 espaços e ganha +10 a cada 10 níveis (nos níveis 11, 21, 31...). Cheia, ela não coleta novos itens até você liberar espaço.
- A **arma equipada aparece na mão** do herói, com o formato do item (espada, montante, machado, maça, cajado, varinha, orbe, arco, arco longo ou besta). A raridade muda o metal e a gema, e armas épicas e lendárias brilham. Sem arma equipada, o herói fica de mãos vazias.
- No acampamento, itens empilhados (poções, runas) têm o botão **Vender tudo**.

## Aparência

Na tela **Personagem (C) → Aparência**:

- **Escolha a peça** tocando no herói ou nos botões: cabelo (e barba), pele, elmo ou capuz, capa e ombros, peitoral ou túnica, calças e botas. Só aparecem as peças que o seu herói tem. As setas giram a prévia.
- **Escolha a cor** pronta ou use o **+** para qualquer outra. Sombras e brilhos da arte são mantidos, e a arma não muda.
- **Cor original** desfaz só a peça escolhida; **Restaurar tudo** desfaz todas; **Sortear cores** monta uma combinação.

A aparência é salva com o personagem e aparece no jogo, nos retratos, no acampamento e no arquivo exportado.

## Mercado

- O estoque é de cada personagem e renova a cada **30 minutos de tempo real**, mesmo com o jogo fechado. O temporizador aparece no acampamento e na tela do mercado.
- A quantidade é limitada: comprou, saiu do estoque.
- O preço sobe com a raridade, o nível e a qualidade dos atributos. A tela de detalhes explica como o preço foi calculado.
- Itens acima do seu nível podem ser comprados e guardados, mas só podem ser equipados ao atingir o nível necessário.
- Vender ao comerciante rende no máximo 25% do preço de compra. As masmorras continuam sendo o melhor caminho para ficar rico.
- O quadro **Comprador de runas** mostra as runas da mochila e compra todas de uma vez pelo valor cheio.

## Missões e conquistas

A tela do personagem mostra as missões (purificar cada masmorra e chegar ao andar 10 do Abismo Eterno), as conquistas desbloqueadas e as estatísticas do herói. As conquistas não dão recompensas: são registro do seu progresso.

## Salvamento

- O progresso é salvo automaticamente neste navegador e o indicador "Progresso salvo" aparece no canto da tela.
- Em **Configurações → Exportar personagem**, baixe um arquivo de segurança ou leve o personagem para outro aparelho com **Importar**.
- Limpar os dados do navegador apaga os personagens. Exporte antes.
