# Habilidades e Ultimates

Referência completa do sistema de habilidades. Os números vêm de `js/skills/combo-skills.js` e `js/skills/ultimates.js`; o dano é uma porcentagem do dano base do herói (o mesmo valor do ataque básico) e a recarga mostrada ainda diminui com a Redução de recarga do personagem.

## Regras

- **Espaços 1, 2 e 3:** exclusivos da combinação de raça e classe, liberados nos níveis 1, 10 e 20.
- **Espaço 4 (Ultimate):** depende só da classe e precisa ser descoberto. Apenas uma Ultimate fica equipada por vez, e trocar não zera a recarga.
- **Habilidade racial:** controle próprio (`V` ou `X`; botão verde no celular), sem mana e com recarga separada.
- **Limites:** golpes em área atingem até 12 inimigos (24 nas Ultimates); os bônus de dano temporários somam no máximo +90%; o dano recebido nunca cai abaixo de 20% do normal; chefes sofrem 25% da duração dos atordoamentos e não podem ser puxados; curas obedecem ao corta-cura das chamas de Ignara.

## Descoberta das Ultimates

O sistema é exclusivo do modo Masmorras: a busca e o uso. Ela começa quando os cinco chefes das masmorras principais foram derrotados. Cada Ultimate da classe tem a sua forma de descoberta, com a pista em Personagem → Habilidades:

| Forma | O que fazer |
|---|---|
| Relíquia perdida | Encontrar a relíquia em uma sala da masmorra indicada na pista. O lugar é fixo para cada personagem |
| Sala secreta | Ler o pergaminho guardado em qualquer sala secreta |
| Fragmentos | Derrotar Campeões das masmorras até juntar 8 fragmentos (30% de chance cada, garantido no 5º sem sorte) |
| Provação | Romper o selo no covil vazio de um chefe e vencer 3 ondas |
| Recompensa do Abismo | Derrotar um chefe do Abismo Eterno |

## Habilidades por combinação

### Troll

| Classe | Nível | Habilidade | Dano | Mana | Recarga | Efeito |
|---|---|---|---|---|---|---|
| Cavaleiro | 1 | **Punho Sísmico** | 260% em área à frente | 14 | 4,5 s | Soco brutal que racha o chão à frente e empurra quem estiver na área. |
| Cavaleiro | 10 | **Cicatriz de Guerra** | — | 20 | 16 s | As cicatrizes endurecem por 6 s: −30% de dano recebido e +25% de dano causado. |
| Cavaleiro | 20 | **Impacto Regenerativo** | 320% em arco | 22 | 10 s | Pancada que devolve em vida 30% do dano causado (até 25% da vida máxima). |
| Mago | 1 | **Totem de Sangue** | 35% a cada 0,5 s | 28 | 15 s | Finca um totem por 8 s que drena os inimigos por perto e devolve parte do dano em vida. |
| Mago | 10 | **Onda Trovejante** | 200% ao redor | 26 | 9 s | Onda de trovão que se espalha, arremessa os inimigos para longe e atordoa por 0,4 s. |
| Mago | 20 | **Transfusão Vital** | 240% ao redor | 10 + 20% | 14 s | Sacrifica 20% da mana máxima (além do custo) para recuperar 18% da vida e ferir os inimigos próximos. |
| Arqueiro | 1 | **Flecha Brutal** | 290% em linha | 16 | 5 s | Flecha do tamanho de uma lança: atravessa os inimigos e os empurra com força. |
| Arqueiro | 10 | **Chuva de Espinhos** | 60% por impacto | 26 | 11 s | Espinhos caem na área do alvo por 2 s e deixam os inimigos lentos. |
| Arqueiro | 20 | **Caçada Selvagem** | — | 24 | 18 s | Instinto de caça por 7 s: +40% de velocidade dos disparos e +25% de dano. |

### Ogro

| Classe | Nível | Habilidade | Dano | Mana | Recarga | Efeito |
|---|---|---|---|---|---|---|
| Cavaleiro | 1 | **Martelo Devastador** | 280% em área à frente | 16 | 6 s | Um martelo gigante desaba à frente e atordoa por 1,2 s. |
| Cavaleiro | 10 | **Muralha de Carne** | — | 24 | 18 s | Trava o corpo por 5 s: −60% de dano recebido e nenhum empurrão. |
| Cavaleiro | 20 | **Terremoto do Ogro** | 240% ao redor | 28 | 12 s | Pisa no chão e faz a terra tremer: dano em volta e lentidão por 3 s. |
| Mago | 1 | **Pele de Rocha** | — | 24 | 18 s | Placas de rocha mágica por 10 s: absorvem dano igual a 30% da vida máxima e reduzem o restante em 15%. |
| Mago | 10 | **Orbe Gravitacional** | 35% a cada 0,4 s (+130% no colapso) | 30 | 12 s | Esfera que avança devagar, puxa os inimigos por 3 s e implode no fim. |
| Mago | 20 | **Prisão de Pedra** | 160% na área do alvo | 30 | 13 s | Rochas brotam do chão e aprisionam os inimigos por 2,5 s. |
| Arqueiro | 1 | **Projétil Esmagador** | 300% no impacto | 18 | 6 s | Pedregulho disparado com o arco: acerta como um aríete, empurra longe e atordoa por 0,6 s. |
| Arqueiro | 10 | **Armadilha Colossal** | 180% ao fechar | 22 | 12 s | Mandíbulas de ferro no chão: prendem por 2,5 s quem pisar e quem estiver em volta. Até 2 armadas. |
| Arqueiro | 20 | **Disparo Demolidor** | 290% em área | 28 | 10 s | Projétil recheado de pólvora que explode em uma área grande. |

### Elfo

| Classe | Nível | Habilidade | Dano | Mana | Recarga | Efeito |
|---|---|---|---|---|---|---|
| Cavaleiro | 1 | **Lâmina Espectral** | 180% físico +80% necromântico | 15 | 4,5 s | Corte em arco que fere o corpo e a alma. A parte necromântica ignora a armadura. |
| Cavaleiro | 10 | **Guardião das Almas** | — | 24 | 18 s | Um espírito protege você por 8 s: absorve 40% de cada golpe, até somar 35% da vida máxima. |
| Cavaleiro | 20 | **Ceifador** | 240% em meia-lua | 24 | 9 s | A foice da morte varre em volta: +80% de dano em inimigos com menos de 35% da vida (+35% em chefes). |
| Mago | 1 | **Invocação Sombria** | 80% por ataque | 28 | 16 s | Invoca por 12 s um espírito das trevas que persegue e ataca os inimigos. |
| Mago | 10 | **Corrente das Almas** | 120% ao conectar | 28 | 13 s | Liga até 5 inimigos por 6 s: 35% do dano que um sofre é repassado aos outros. |
| Mago | 20 | **Explosão Necromântica** | 180% ao redor (+35% por alma) | 32 | 10 s | Consome as almas dos inimigos derrotados (até 5, uma por morte) para explodir em energia da morte. |
| Arqueiro | 1 | **Flecha da Alma** | 210% em linha +70% necromântico | 16 | 5 s | Atravessa os inimigos como um fantasma. A parte necromântica ignora a armadura. |
| Arqueiro | 10 | **Passo Fantasma** | 130% na explosão da imagem | 18 | 9 s | Teleporte curto (não atravessa paredes). A imagem espectral que fica para trás explode logo depois. |
| Arqueiro | 20 | **Chuva dos Espíritos** | 60% por impacto | 30 | 12 s | Flechas espirituais caem sobre a área do alvo por 2,5 s. |

### Anão

| Classe | Nível | Habilidade | Dano | Mana | Recarga | Efeito |
|---|---|---|---|---|---|---|
| Cavaleiro | 1 | **Martelo Rúnico** | 190% +130% na runa | 15 | 5 s | Martelada que grava uma runa no chão; logo depois, a runa libera sua energia em área. |
| Cavaleiro | 10 | **Escudo de Forja** | — | 22 | 17 s | Placas incandescentes giram ao redor por 7 s: −45% de dano recebido e nenhum empurrão. |
| Cavaleiro | 20 | **Contra-ataque de Aço** | 180% por golpe bloqueado | 20 | 12 s | Guarda por 3 s: bloqueia 60% dos próximos 3 golpes e devolve cada um em área. |
| Mago | 1 | **Runa Explosiva** | 280% em área | 22 | 6 s | Inscreve uma runa no chão que explode quando um inimigo pisa ou depois de 6 s. Até 3 ativas. |
| Mago | 10 | **Golem de Pedra** | 120% por soco | 34 | 22 s | Um pequeno guardião luta ao seu lado por 15 s e reduz em 20% o dano que você recebe perto dele. |
| Mago | 20 | **Forja Arcana** | — | 30 | 18 s | Círculo rúnico por 8 s: dentro dele você ganha +25% de dano e −15% de dano recebido; os inimigos ficam lentos e 25% mais fracos. |
| Arqueiro | 1 | **Besta Perfurante** | 280% em linha | 16 | 4,5 s | Virote de aço em altíssima velocidade: atravessa vários inimigos. |
| Arqueiro | 10 | **Mina Rúnica** | 270% em área | 22 | 7 s | Planta uma mina aos seus pés que explode quando um inimigo chega perto. Até 3 ativas por 20 s. |
| Arqueiro | 20 | **Torreta de Engenharia** | 50% por disparo | 30 | 20 s | Monta por 10 s uma torreta que atira sozinha no inimigo mais próximo. |

### Viking

| Classe | Nível | Habilidade | Dano | Mana | Recarga | Efeito |
|---|---|---|---|---|---|---|
| Cavaleiro | 1 | **Corte Berserker** | 160% × 2 cortes | 16 | 4 s | Dois cortes cruzados em sequência, com toda a força. |
| Cavaleiro | 10 | **Grito de Valhalla** | — | 22 | 18 s | Brado de guerra por 7 s: +30% de dano e +25% de velocidade de ataque. |
| Cavaleiro | 20 | **Execução Nórdica** | 270% à frente | 24 | 9 s | Machado pesado que cai sobre o alvo: +90% de dano em inimigos com menos de 40% da vida (+40% em chefes). |
| Mago | 1 | **Raio Ancestral** | 210% (menos a cada salto) | 20 | 4 s | Os antigos respondem com um raio que cai do céu e salta entre até 4 inimigos. |
| Mago | 10 | **Tempestade Rúnica** | 55% a cada 0,4 s | 32 | 13 s | Nuvem de tempestade que castiga a área do alvo com raios por 4 s. |
| Mago | 20 | **Fúria dos Antigos** | 200% ao redor | 30 | 17 s | Libera energia ancestral em volta e fortalece suas magias em 30% por 8 s. |
| Arqueiro | 1 | **Flecha do Caçador** | 210% no alvo | 14 | 6 s | Marca a presa por 6 s: ela recebe +20% de dano de todas as fontes. |
| Arqueiro | 10 | **Arpão Nórdico** | 220% no alvo | 18 | 8 s | Arpão com corda que arrasta o inimigo até você e o deixa lento. Chefes não são puxados. |
| Arqueiro | 20 | **Chuva de Corvos** | 75% por corvo (8) | 28 | 11 s | Oito corvos espirituais perseguem os inimigos próximos. |

## Ultimates

### Cavaleiro

| Ultimate | Como descobrir | Dano | Mana | Recarga | Efeito |
|---|---|---|---|---|---|
| **Modo Implacável** | Fragmentos | — | 45 | 90 s | Fúria por 10 s: +50% de dano, −35% de dano recebido e 2,5% da vida máxima por segundo. |
| **Último Bastião** | Sala secreta | — | 45 | 90 s | Muralha de luz por 6 s: −70% de dano recebido, nenhum empurrão e recupera 35% da vida. |
| **Julgamento da Lâmina** | Provação | 800% em grande área | 45 | 75 s | Uma espada colossal cai do céu sobre os inimigos à frente. |
| **Investida Colossal** | Relíquia perdida | 600% em quem estiver no caminho | 40 | 60 s | Avança como um aríete, invulnerável durante a corrida, atravessando e atordoando os inimigos. |
| **Ira do Guardião** | Recompensa do Abismo | 350% ao redor | 45 | 75 s | Onda de energia que atordoa por 2,5 s e reduz em 40% o dano recebido por 6 s. |

### Mago

| Ultimate | Como descobrir | Dano | Mana | Recarga | Efeito |
|---|---|---|---|---|---|
| **Círculo de Drenagem** | Fragmentos | 80% a cada 0,5 s | 85 | 80 s | Círculo no chão por 7 s que suga a vida dos inimigos e passa parte dela para você. |
| **Chuva de Meteoros** | Relíquia perdida | 200% por meteoro (12) | 95 | 85 s | Doze meteoros caem em uma grande área e deixam os inimigos em chamas. |
| **Colapso Arcano** | Provação | 850% ao redor | 95 | 80 s | A magia em volta se comprime e explode, atordoando por 1 s. |
| **Abismo Dimensional** | Recompensa do Abismo | 75% a cada 0,4 s | 90 | 85 s | Rasga uma fenda por 5 s que puxa os inimigos e os fere sem parar. |
| **Avatar Elemental** | Sala secreta | — | 85 | 100 s | Transforma você por 12 s: +35% de dano e as magias alternam entre fogo (queima), gelo (lentidão) e raio (atordoa). |

### Arqueiro

| Ultimate | Como descobrir | Dano | Mana | Recarga | Efeito |
|---|---|---|---|---|---|
| **Tempestade de Flechas** | Fragmentos | 90% por flecha | 50 | 70 s | Gira por 2 s disparando 140 flechas em todas as direções. |
| **Chuva do Extermínio** | Relíquia perdida | 55% por impacto | 55 | 85 s | O céu escurece: uma quantidade enorme de flechas cai sobre a área escolhida por 4 s. |
| **Disparo do Horizonte** | Provação | 900% em linha | 50 | 70 s | Uma única flecha de luz que atravessa todos os inimigos em linha reta. |
| **Caçador Fantasma** | Recompensa do Abismo | — | 50 | 90 s | Duas cópias espectrais repetem por 10 s todos os seus disparos com 45% do dano. |
| **Execução Perfeita** | Sala secreta | 400% por flecha (8) | 55 | 80 s | Marca até 8 inimigos e dispara uma flecha certeira para cada marca. |
