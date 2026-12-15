# Capturas aleatórias do mapa de Sobrevivência

As cinco imagens foram capturadas no Chrome com o jogo local (`127.0.0.1:8000`) em execução, já dentro da Sobrevivência. O mundo foi gerado com a seed padrão `202006253`; resolução da janela: `1279 × 941` px. Para evitar escolha manual, foi sorteado um tile caminhável por reino, uniformemente entre os candidatos internos do mapa, com `RNG((WORLD_SEED ^ 0x51A7E123) >>> 0)`, na ordem de `REALM_ORDER`. Coordenadas são tiles `(x, y)`.

| Reino | Tile sorteado | Captura |
|---|---:|---|
| Encruzilhada | `(213, 181)` | [sobrevivencia-crossroads.png](sobrevivencia-crossroads.png) |
| Altavento | `(40, 13)` | [sobrevivencia-air.png](sobrevivencia-air.png) |
| Maréluz | `(23, 102)` | [sobrevivencia-water.png](sobrevivencia-water.png) |
| Velhapedra | `(348, 25)` | [sobrevivencia-earth.png](sobrevivencia-earth.png) |
| Ignara | `(136, 308)` | [sobrevivencia-fire.png](sobrevivencia-fire.png) |

A seleção confere `realmAt(x, y)` e `walkable(x, y)` no mundo gerado, e as capturas mantêm a interface do jogo para mostrar o mapa no contexto real de execução.
