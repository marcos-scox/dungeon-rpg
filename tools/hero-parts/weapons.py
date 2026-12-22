"""Arma pintada na arte: onde apagar e onde fica a mao, por pose (0 frente, 2 costas, 3 perfil direito).

A pose 1 da folha nao e usada: o perfil esquerdo e o direito espelhado.
erase = regioes apagadas por inteiro; bow = regioes em que so a cor de madeira sai (preserva a mao); grip = centro da mao.
fill=False = nao preencher o buraco; shade = vira sombra."""
W = {
 ('dwarf', 'knight'): {0: dict(erase='4,56 20,57 22,63 16,68 9,79 2,79 2,62', grip=(15, 55)), 2: dict(grip=(59, 55)), 3: dict(grip=(36, 55))},
 ('elf', 'knight'): {0: dict(erase='14,55 23,56 21,64 10,80 3,80 4,70', grip=(19, 53)), 2: dict(grip=(57, 49)), 3: dict(grip=(37, 53))},
 ('ogre', 'knight'): {0: dict(erase='3,53 23,53 23,57 18,57 17,72 12,80 4,80 5,58', grip=(14, 52)), 2: dict(grip=(57, 53)), 3: dict(erase='38,51 42,51 61,63 60,68 52,67 40,58', grip=(36, 52))},
 ('troll', 'knight'): {0: dict(erase='4,57 24,57 24,62 17,62 14,78 5,80 5,62', grip=(16, 55)), 2: dict(grip=(56, 56)), 3: dict(erase='44,55 48,55 58,62 59,74 50,73 52,64 44,59', grip=(34, 54))},
 ('viking', 'knight'): {0: dict(erase='4,55 20,56 19,62 14,64 9,77 3,77 5,62', grip=(14, 53)), 2: dict(grip=(57, 55)), 3: dict(grip=(30, 54))},
 ('dwarf', 'mage'): {0: dict(fill=False, erase='55,5,75,41;56,55,68,81', grip=(60, 48)), 2: dict(grip=(56, 56)), 3: dict(fill=False, erase='46,5,75,41;46,56,62,81', grip=(53, 48))},
 ('elf', 'mage'): {0: dict(fill=False, erase='46,4,75,19;49,4,75,41;50,52,62,81', grip=(57, 47)), 2: dict(grip=(53, 56)), 3: dict(fill=False, erase='42,4,75,20;46,4,75,41;45,52,60,81', grip=(51, 47))},
 ('ogre', 'mage'): {0: dict(fill=False, erase='58,4,75,41;56,53,68,81', grip=(63, 47)), 2: dict(grip=(50, 51)), 3: dict(fill=False, erase='48,4,75,41;48,53,62,81', grip=(56, 47))},
 ('troll', 'mage'): {0: dict(fill=False, erase='53,4,75,43;51,55,64,81', grip=(58, 49)), 2: dict(grip=(56, 56)), 3: dict(fill=False, erase='48,4,75,42;47,54,62,81', grip=(53, 48))},
 ('viking', 'mage'): {0: dict(fill=False, erase='48,10,75,41;49,52,62,81', shade='12,55,19,74', grip=(55, 47)), 2: dict(grip=(53, 57)), 3: dict(fill=False, erase='44,10,75,40;45,51,60,81', grip=(50, 46))},
 ('dwarf', 'archer'): {0: dict(bow='50,66 54,60 62,56 64,42 75,40 75,50 66,66 58,70 52,70', grip=(61, 61)), 2: dict(grip=(57, 54)), 3: dict(erase='52,56 53,40 62,37 63,50 56,60', bow='48,62 49,52 54,40 62,38 62,50 56,62', grip=(50, 61))},
 ('elf', 'archer'): {0: dict(bow='46,66 52,58 60,56 62,38 73,36 73,46 66,62 58,66 46,68', grip=(59, 60)), 2: dict(grip=(56, 58)), 3: dict(erase='52,46 56,32 64,32 64,50 54,56', bow='20,64 30,60 46,54 54,46 56,34 63,34 62,44 56,58 48,62 30,67 20,69', grip=(48, 60))},
 ('ogre', 'archer'): {0: dict(bow='53,60 60,60 68,48 69,30 75,28 75,50 66,62 56,68 53,68', grip=(64, 58)), 2: dict(grip=(57, 54)), 3: dict(erase='50,34,64,55', bow='47,58 52,54 56,38 62,36 62,46 56,56 50,60;24,60 40,58 41,62 25,66', grip=(50, 60))},
 ('troll', 'archer'): {0: dict(bow='50,64 60,60 68,50 75,48 75,62 62,70 50,70', grip=(65, 60)), 2: dict(grip=(58, 55)), 3: dict(erase='51,36,64,54;55,28,64,40', bow='20,63 30,60 46,56 54,46 56,32 63,31 62,42 56,56 48,62 30,67 20,69', grip=(49, 59))},
 ('viking', 'archer'): {0: dict(bow='52,62 60,58 68,52 69,36 75,36 75,52 66,62 54,68', grip=(64, 60)), 2: dict(grip=(56, 58)), 3: dict(erase='52,53 57,40 64,37 64,52 54,58', bow='47,60 54,54 57,42 62,39 62,48 56,60 48,63;22,61 40,59 41,64 23,68', grip=(49, 61))},
}
