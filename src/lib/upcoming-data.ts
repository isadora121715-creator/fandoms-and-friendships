import type { SeedTitle } from "./catalog-data";

// Notable films, games and series announced for after 2026. Names, dates and genres from Wikidata,
// checked against Wikipedia and TVMaze; synopses from Wikipedia (pt) or written for the app.
// Only the server loads this file.
export const UPCOMING: (SeedTitle & { synopsis: string })[] = [
  {
    id: "the-legend-of-zelda",
    kind: "filme",
    name: "The Legend of Zelda",
    year: 2027,
    genres: ["Fantasia", "Aventura", "Ação"],
    info: "Lançamento de 2027",
    synopsis:
      "The Legend of Zelda é um filme de aventura e fantasia que será lançado em 2027, baseado na série de jogos eletrônicos da Nintendo. É dirigido por Wes Ball, escrito por T. S. Nowlin a partir de uma história de Derek Connolly, e produzido pela Columbia Pictures, A2 Productions, Nintendo e OddBall Entertainment.",
  },
  {
    id: "sonic-4-o-filme",
    kind: "filme",
    name: "Sonic 4: O Filme",
    year: 2027,
    genres: ["Comédia", "Ação", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Sonic the Hedgehog 4 é um futuro filme estadunidense-japonês com data de lançamento prevista para março de 2027, dos gêneros comédia, ação e aventura baseado no jogo eletrônico de 1993 Sonic the Hedgehog CD, é a sequência de Sonic the Hedgehog 3 (2024).",
  },
  {
    id: "vingadores-guerras-secretas",
    kind: "filme",
    name: "Vingadores: Guerras Secretas",
    year: 2027,
    genres: ["Super-heróis", "Ação", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Avengers: Secret Wars é um futuro filme de super-herói estadunidense baseado na equipe Vingadores, da Marvel Comics. Produzido pela Marvel Studios e pela AGBO, e distribuído pela Walt Disney Studios Motion Pictures, é a sequência direta de Avengers: Doomsday (2026) e está programado para ser o quadragésimo filme do Universo Cinematográfico Marvel (UCM).",
  },
  {
    id: "batman-parte-ii",
    kind: "filme",
    name: "Batman: Parte II",
    year: 2028,
    genres: ["Super-heróis", "Crime", "Drama"],
    info: "Lançamento de 2028",
    synopsis:
      "The Batman: Part II é um futuro filme de super-herói estadunidense baseado no personagem Batman da editora estadunidense DC Comics. Dirigido e produzido por Matt Reeves a partir de um roteiro escrito por ele próprio em colaboração com Mattson Tomlin, o filme é a sequência direta de The Batman (2022), sendo este um reebot da franquia.",
  },
  {
    id: "frozen-3",
    kind: "filme",
    name: "Frozen 3",
    year: 2027,
    genres: ["Animação", "Fantasia", "Musical", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Frozen 3 (estilizado como Frozen III), é um futuro filme de animação musical de fantasia estadunidense dirigido por Jennifer Lee e Trent Correy, com roteiro de Lee. Produzido pela Walt Disney Animation Studios, é o terceiro longa-metragem da franquia Frozen, sucedendo Frozen 2 (2019). Kristen Bell, Idina Menzel, Josh Gad e Jonathan Groff reprisam seus papéis dos filmes anteriores.",
  },
  {
    id: "shrek-5",
    kind: "filme",
    name: "Shrek 5",
    year: 2027,
    genres: ["Animação", "Comédia", "Fantasia"],
    info: "Lançamento de 2027",
    synopsis:
      "Shrek 5 é um futuro filme de animação estadunidense de comédia e fantasia vagamente baseado no livro ilustrado de 1990 Shrek! de William Steig, produzido pela DreamWorks Animation e distribuído pela Universal Pictures. A sequência de Shrek para Sempre (2010), serve como o quinto filme principal e o sétimo filme geral da série de filmes Shrek.",
  },
  {
    id: "man-of-tomorrow",
    kind: "filme",
    name: "Man of Tomorrow",
    year: 2027,
    genres: ["Super-heróis", "Ação"],
    info: "Lançamento de 2027",
    synopsis:
      "Man of Tomorrow é um filme americano de super-heróis que será lançado em 2027, baseado nos personagens da DC Comics Superman e Lex Luthor. Escrito e dirigido por James Gunn, será o quarto filme do Universo DC (DCU) e uma sequência de Superman (2025).",
  },
  {
    id: "um-filme-minecraft-ao-quadrado",
    kind: "filme",
    name: "Um Filme Minecraft ao Quadrado",
    year: 2027,
    genres: ["Aventura", "Comédia"],
    info: "Lançamento de 2027",
    synopsis:
      "Um Filme Minecraft ao Quadrado é um futuro filme de aventura e comédia baseado no jogo eletrônico Minecraft, de 2011. Sequência de Um Filme Minecraft (2025), o filme é dirigido por Jared Hess, a partir de um roteiro que ele coescreveu com Chris Galletta. Jason Momoa, Jack Black, Danielle Brooks, Matt Berry e Jennifer Coolidge retornam do primeiro filme, com Kirsten Dunst integrando o elenco.",
  },
  {
    id: "star-wars-starfighter",
    kind: "filme",
    name: "Star Wars: Starfighter",
    year: 2027,
    genres: ["Ficção científica", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Aventura espacial independente da franquia Star Wars, dirigida por Shawn Levy e ambientada cinco anos depois de A Ascensão Skywalker. Ryan Gosling interpreta o piloto Kade Auberon.",
  },
  {
    id: "homem-aranha-alem-do-aranhaverso",
    kind: "filme",
    name: "Homem-Aranha: Além do Aranhaverso",
    year: 2027,
    genres: ["Super-heróis", "Animação", "Ação", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Spider-Man: Beyond the Spider-Verse é um futuro filme de animação norte-americano de super-herói estrelado pelo personagem Miles Morales / Homem-Aranha da Marvel Comics. Ele será produzido pela Columbia Pictures e Sony Pictures Animation, em associação com a Marvel Entertainment, e distribuído pela Sony Pictures Releasing.",
  },
  {
    id: "a-era-do-gelo-mundo-de-lava",
    kind: "filme",
    name: "A Era do Gelo: Mundo de Lava",
    year: 2027,
    genres: ["Animação", "Comédia", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Ice Age: Boiling Point é um futuro filme norte-americano de aventura e comédia animada, produzido pela 20th Century Animation e animado pela Bardel Entertainment. O longa servirá como uma sequência direta de Ice Age: Collision Course (2016), sendo o sexto filme principal e o sétimo no geral na franquia Ice Age.",
  },
  {
    id: "bluey-o-filme",
    kind: "filme",
    name: "Bluey: O Filme",
    year: 2027,
    genres: ["Animação", "Comédia"],
    info: "Lançamento de 2027",
    synopsis:
      "The Bluey Movie é um futuro filme de animação do gênero comédia baseada na série de televisão infantil Bluey. É escrito e dirigido pelo criador da série, Joe Brumm, e coproduzido pela Ludo Studio e BBC Studios.",
  },
  {
    id: "como-treinar-o-seu-dragao-2",
    kind: "filme",
    name: "Como Treinar o Seu Dragão 2",
    year: 2027,
    genres: ["Fantasia", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "How to Train Your Dragon 2 é um futuro longa-metragem estadunidense de fantasia que será um remake em live-action do filme de animação de 2014 da DreamWorks Animation, por sua vez vagamente baseado na série de livros de Cressida Cowell. Será o segundo filme da série em live-action, após How to Train Your Dragon (2025), e o quinto filme da franquia no total.",
  },
  {
    id: "gatto",
    kind: "filme",
    name: "Gatto",
    year: 2027,
    genres: ["Animação", "Comédia"],
    info: "Lançamento de 2027",
    synopsis:
      "Gatto é um futuro filme de animação de comédia dirigido por Enrico Casarosa, escrito por Casarosa, Tripper Clancy e Andy Siara e produzido pela Pixar Animation Studios.",
  },
  {
    id: "elden-ring-filme",
    kind: "filme",
    name: "Elden Ring",
    year: 2028,
    genres: ["Fantasia", "Ação"],
    info: "Lançamento de 2028",
    synopsis:
      "Elden Ring é um futuro longa-metragem épico de dark fantasy e ação escrito e dirigido por Alex Garland baseado na franquia de jogos eletrônicos Elden Ring, desenvolvido pela FromSoftware, cuja mitologia foi concebida por Hidetaka Miyazaki e George R. R. Martin.",
  },
  {
    id: "o-senhor-dos-aneis-a-cacada-a-gollum",
    kind: "filme",
    name: "O Senhor dos Anéis: A Caçada a Gollum",
    year: 2027,
    genres: ["Fantasia"],
    info: "Lançamento de 2027",
    synopsis:
      "Filme de fantasia dirigido por Andy Serkis e baseado nos personagens de J. R. R. Tolkien. Acompanha Passolargo na busca por Gollum, entre os acontecimentos de O Hobbit e O Senhor dos Anéis.",
  },
  {
    id: "narnia-o-sobrinho-do-mago",
    kind: "filme",
    name: "Nárnia: O Sobrinho do Mago",
    year: 2027,
    genres: ["Fantasia", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Narnia: The Magician's Nephew é um futuro longa-metragem estadunidense e britânico de alta fantasia escrito e dirigido por Greta Gerwig, baseado no romance de 1955 The Magician's Nephew, o sexto livro publicado e o primeiro na ordem cronológica da série de livros infantis As Crônicas de Nárnia, de C. S. Lewis, o filme será a quarta adaptação cinematográfica da série, após uma trilogia produzida pela Walden Media.",
  },
  {
    id: "godzilla-e-kong-supernova",
    kind: "filme",
    name: "Godzilla e Kong: Supernova",
    year: 2027,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Continuação de Godzilla e Kong: O Novo Império, dirigida por Grant Sputore. É o sexto filme do Monsterverse, da Legendary, com Kaitlyn Dever no elenco.",
  },
  {
    id: "um-lugar-silencioso-parte-iii",
    kind: "filme",
    name: "Um Lugar Silencioso: Parte III",
    year: 2027,
    genres: ["Terror", "Pós-apocalíptico", "Suspense"],
    info: "Lançamento de 2027",
    synopsis:
      "A Quiet Place Part III é um futuro filme norte-americano de terror pós-apocalíptico, escrito e dirigido por John Krasinski. O longa será o quarto capítulo da franquia A Quiet Place e uma sequência direta de Um Lugar Silencioso (2018) e Um Lugar Silencioso: Parte II (2020).",
  },
  {
    id: "the-exorcist-martyrs",
    kind: "filme",
    name: "The Exorcist: Martyrs",
    year: 2027,
    genres: ["Terror", "Sobrenatural", "Drama"],
    info: "Lançamento de 2027",
    synopsis:
      "Filme de terror sobrenatural escrito e dirigido por Mike Flanagan, da franquia O Exorcista. O elenco tem Scarlett Johansson, Chiwetel Ejiofor e Diane Lane.",
  },
  {
    id: "gundam-filme",
    kind: "filme",
    name: "Gundam",
    year: 0,
    genres: ["Anime", "Ficção científica", "Ação", "Aventura"],
    info: "",
    synopsis:
      "Ficção científica militar escrita e dirigida por Jim Mickle, baseada no anime Mobile Suit Gundam. É estrelada por Sydney Sweeney e Noah Centineo.",
  },
  {
    id: "the-thomas-crown-affair",
    kind: "filme",
    name: "The Thomas Crown Affair",
    year: 2027,
    genres: ["Romance", "Crime", "Ação"],
    info: "Lançamento de 2027",
    synopsis:
      "Nova versão do filme de 1968, com assalto, romance e ação. Michael B. Jordan dirige e estrela, ao lado de Kenneth Branagh, Adria Arjona e Lily Gladstone.",
  },
  {
    id: "the-witcher-iv",
    kind: "jogo",
    name: "The Witcher IV",
    year: 2028,
    genres: ["RPG", "Ação"],
    info: "",
    synopsis:
      "The Witcher IV é um futuro jogo de RPG eletrônico de ação em desenvolvimento pela CD Projekt Red e publicado pela CD Projekt. É o primeiro título planejado de uma nova trilogia da série The Witcher, que é baseado na série de livros de mesmo nome de Andrzej Sapkowski. O jogo se passa após os eventos de The Witcher 3: Wild Hunt (2015).",
  },
  {
    id: "resident-evil-veronica",
    kind: "jogo",
    name: "Resident Evil Veronica",
    year: 2027,
    genres: ["Terror", "Sobrevivência"],
    info: "",
    synopsis:
      "Resident Evil Veronica é um futuro jogo eletrônico de survival horror desenvolvido e publicado pela Capcom. É uma recriação de Resident Evil – Code: Veronica (2000) e parte da franquia Resident Evil. O jogo está programado para ser lançado em 2027 para Nintendo Switch 2, PlayStation 5, Windows e Xbox Series X/S.",
  },
  {
    id: "fable-2027",
    kind: "jogo",
    name: "Fable",
    year: 2027,
    genres: ["Fantasia", "RPG", "Ação"],
    info: "Lançamento de 2027",
    synopsis:
      "Fable é um futuro jogo eletrônico de RPG de ação desenvolvido pela Playground Games e publicado pela Xbox Game Studios. É o quarto título principal da série Fable. O jogo está programado para ser lançado em 23 de fevereiro de 2027 para Microsoft Windows, Xbox Series X/S e PlayStation 5.",
  },
  {
    id: "kingdom-hearts-iv",
    kind: "jogo",
    name: "Kingdom Hearts IV",
    year: 2027,
    genres: ["RPG", "Ação"],
    info: "",
    synopsis:
      'Kingdom Hearts IV é um futuro jogo eletrônico de RPG de ação desenvolvido e publicado pela Square Enix. Será o décimo quinto título da série Kingdom Hearts, dando início ao arco narrativo "Lost Master". Ambientado após os eventos de Kingdom Hearts III (2019) e Kingdom Hearts: Melody of Memory (2020), o protagonista Sora retorna, preso no mundo realista de Quadratum.',
  },
  {
    id: "tomb-raider-legacy-of-atlantis",
    kind: "jogo",
    name: "Tomb Raider: Legacy of Atlantis",
    year: 2027,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Tomb Raider: Legacy of Atlantis é um futuro jogo eletrônico de ação-aventura em desenvolvido pela Crystal Dynamics e Flying Wild Hog e publicado pela Amazon Game Studios. O jogo é a segunda recriação de Tomb Raider (1996), apresentando uma mistura de exploração clássica, resolução de quebra-cabeças complexos e narrativa expandida.",
  },
  {
    id: "tomb-raider-catalyst",
    kind: "jogo",
    name: "Tomb Raider: Catalyst",
    year: 2028,
    genres: ["Ação", "Aventura"],
    info: "",
    synopsis:
      "Tomb Raider: Catalyst é um futuro jogo eletrônico de ação-aventura em desenvolvido pela Crystal Dynamics e publicado pela Amazon Game Studios. É o décimo quarto título principal da série Tomb Raider e a sequência de Tomb Raider: Underworld (2008). A história se passa no norte da Índia, anos após os eventos de Underworld, e acompanha Lara Croft enquanto ela tenta lidar com as consequências de um cataclismo mítico.",
  },
  {
    id: "metro-2039",
    kind: "jogo",
    name: "Metro 2039",
    year: 2027,
    genres: ["Tiro", "Sobrevivência", "Pós-apocalíptico"],
    info: "Lançamento de 2027",
    synopsis:
      "Metro 2039 é um futuro jogo de tiro em primeira pessoa desenvolvido pela 4A Games e publicado pela Deep Silver. Seu lançamento está previsto para fevereiro de 2027 para PlayStation 5, Windows e Xbox Series X/S. É uma sequência de Metro Exodus (2019).",
  },
  {
    id: "the-duskbloods",
    kind: "jogo",
    name: "The Duskbloods",
    year: 2027,
    genres: ["Ação", "RPG"],
    info: "Lançamento de 2027",
    synopsis:
      "Jogo de ação para vários jogadores da FromSoftware, dirigido por Hidetaka Miyazaki e feito para o Nintendo Switch 2. As partidas reúnem até oito pessoas, entre si e contra inimigos do jogo.",
  },
  {
    id: "god-of-war-laufey",
    kind: "jogo",
    name: "God of War Laufey",
    year: 2027,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "God of War Laufey é um futuro jogo eletrônico de ação-aventura em desenvolvimento pela Santa Monica Studio e publicado pela Sony Interactive Entertainment. O jogo tem lançamento previsto para 20 de maio de 2027 para PlayStation 5.",
  },
  {
    id: "final-fantasy-vii-revelation",
    kind: "jogo",
    name: "Final Fantasy VII Revelation",
    year: 2027,
    genres: ["Fantasia", "RPG", "Ação"],
    info: "Lançamento de 2027",
    synopsis:
      "Final Fantasy VII Revelation é um futuro jogo eletrônico de RPG de ação desenvolvido e publicado pela Square Enix. É a sequência de Final Fantasy VII Rebirth (2024) e o capítulo final da trilogia Final Fantasy VII Remake, uma série de jogos que recria o jogo Final Fantasy VII (1997), lançado originalmente para o PlayStation.",
  },
  {
    id: "spyro-a-realm-beyond",
    kind: "jogo",
    name: "Spyro: A Realm Beyond",
    year: 2027,
    genres: ["Plataforma", "Ação", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Spyro: A Realm Beyond é um futuro jogo de plataforma e ação e aventura, desenvolvido pela Toys for Bob e publicado pela Activision, foi anunciado para ser lançado em 2 de abril de 2027 e estará disponível em Microsoft Windows, Xbox Series X/S, Nintendo Switch 2 e PlayStation 5.",
  },
  {
    id: "stranger-than-heaven",
    kind: "jogo",
    name: "Stranger Than Heaven",
    year: 2027,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Stranger Than Heaven é um futuro jogo de ação e aventura em desenvolvimento pela Ryu Ga Gotoku Studio e publicado pela Sega. Uma prequela distante da franquia Like a Dragon, o jogo retrata a jornada de Makoto Daito, um nipo-americano marginalizado que encontra uma nova vida no Japão, ao longo de 50 anos. O jogo será lançado para PlayStation 5, Windows e Xbox Series X/S em 15 de janeiro de 2027.",
  },
  {
    id: "until-dawn-2",
    kind: "jogo",
    name: "Until Dawn 2",
    year: 2027,
    genres: ["Terror", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Until Dawn 2 é um futuro jogo de aventura e terror que será lançado em breve, desenvolvido pela Firesprite e publicado pela Sony Interactive Entertainment. É uma sequência independente de Until Dawn (2015) e está previsto para ser lançado para PlayStation 5 em 2027.",
  },
  {
    id: "metroid-ravenous",
    kind: "jogo",
    name: "Metroid Ravenous",
    year: 2027,
    genres: ["Metroidvania", "Ação", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Metroid Ravenous é um futuro jogo eletrônico de ação e aventura desenvolvido pela MercurySteam e pela Nintendo EPD e publicado pela Nintendo para o Nintendo Switch 2. É o sexto título principal da série Metroid e se passa após os eventos de Metroid Dread (2021). O lançamento de Metroid Ravenous está previsto para 28 de janeiro de 2027.",
  },
  {
    id: "kirby-and-the-world-beyond",
    kind: "jogo",
    name: "Kirby and the World Beyond",
    year: 2027,
    genres: ["Plataforma", "Aventura"],
    info: "Lançamento de 2027",
    synopsis:
      "Jogo de plataforma e aventura do Kirby para o Nintendo Switch 2, continuação de Kirby and the Forgotten Land.",
  },
  {
    id: "clockwork-revolution",
    kind: "jogo",
    name: "Clockwork Revolution",
    year: 2027,
    genres: ["RPG", "Tiro"],
    info: "",
    synopsis:
      "Clockwork Revolution é um futuro RPG de ação desenvolvido pela InXile Entertainment e publicado pela Xbox Game Studios. O jogo está programado para ser lançado exclusivamente para Microsoft Windows e Xbox Series X/S.",
  },
  {
    id: "state-of-decay-3",
    kind: "jogo",
    name: "State of Decay 3",
    year: 2027,
    genres: ["Sobrevivência", "Ação"],
    info: "",
    synopsis:
      "State of Decay 3 é um futuro jogo de sobrevivência em mundo aberto desenvolvido e publicado pela Undead Labs. O jogo é uma continuação direta de State of Decay 2 (2018), está programado para ser lançado em 2027 para Microsoft Windows, Xbox Series X/S e PlayStation 5.",
  },
  {
    id: "judas-2027",
    kind: "jogo",
    name: "Judas",
    year: 2027,
    genres: ["Tiro", "Ação"],
    info: "",
    synopsis:
      "Jogo de tiro em primeira pessoa da Ghost Story Games, o primeiro de Ken Levine desde BioShock Infinite: Burial at Sea.",
  },
  {
    id: "the-elder-scrolls-vi",
    kind: "jogo",
    name: "The Elder Scrolls VI",
    year: 0,
    genres: ["Fantasia", "RPG", "Ação"],
    info: "",
    synopsis:
      "The Elder Scrolls VI: Sentinel é um futuro jogo eletrônico de RPG de ação desenvolvido pela Bethesda Game Studios e publicado pela Bethesda Softworks. Foi anunciado na E3 2018 como sendo o próximo grande projeto a ser lançado pela Bethesda Game Studios, depois de Starfield. É o sexto título da série de jogos The Elder Scrolls seguido por Arena, Daggerfall, Morrowind, Oblivion e Skyrim",
  },
  {
    id: "marvel-1943-rise-of-hydra",
    kind: "jogo",
    name: "Marvel 1943: Rise of Hydra",
    year: 0,
    genres: ["Super-heróis", "Ação", "Aventura"],
    info: "",
    synopsis:
      "Marvel 1943: Rise of Hydra é um futuro jogo de ação e aventura desenvolvido pela Paramount Games Studio e publicado pela Plaion.",
  },
  {
    id: "beyond-good-evil-2",
    kind: "jogo",
    name: "Beyond Good & Evil 2",
    year: 0,
    genres: ["Ação", "Aventura"],
    info: "",
    synopsis:
      "Jogo de ação e aventura da Ubisoft, anunciado como história anterior ao Beyond Good & Evil de 2003. Está em desenvolvimento há muitos anos.",
  },
  {
    id: "marvel-s-iron-man",
    kind: "jogo",
    name: "Marvel's Iron Man",
    year: 2027,
    genres: ["Super-heróis", "Ação", "Aventura"],
    info: "",
    synopsis:
      "Marvel's Iron Man é um futuro jogo de ação e aventura em desenvolvimento pela Motive Studio e publicado pela Electronic Arts. Baseado no personagem Homem de Ferro da Marvel Comics, o filme apresentará uma narrativa original inspirada na longa mitologia dos quadrinhos, além de incorporar elementos de diversas adaptações em outras mídias.",
  },
  {
    id: "vought-a-origem",
    kind: "serie",
    name: "Vought: A Origem",
    year: 2027,
    genres: ["Super-heróis", "Sátira"],
    info: "Lançamento de 2027",
    synopsis:
      "Vought Rising é uma futura série de televisão norte-americana de super-heróis e sátira desenvolvida por Eric Kripke para o Amazon Prime Video, servindo como uma prequela de The Boys, que é baseada nas histórias em quadrinhos de mesmo nome de Garth Ennis e Darick Robertson. A série será estrelada por Jensen Ackles como Ben / Soldier Boy e Aya Cash como Stormfront / Tempesta.",
  },
  {
    id: "neuromancer",
    kind: "serie",
    name: "Neuromancer",
    year: 2027,
    genres: ["Ficção científica", "Romance"],
    info: "Lançamento de 2027",
    synopsis:
      "Adaptação do romance cyberpunk de William Gibson para a Apple TV, criada por Graham Roland e J. D. Dillard. Callum Turner e Briana Middleton lideram o elenco da ficção científica, que terá dez episódios.",
  },
  {
    id: "baywatch-serie",
    kind: "serie",
    name: "Baywatch",
    year: 2027,
    genres: ["Ação", "Drama"],
    info: "Lançamento de 2027",
    synopsis:
      "Continuação da série dos anos 1990 sobre os salva-vidas da praia, desenvolvida por Matt Nix para a Fox. É uma série de ação e drama.",
  },
  {
    id: "god-of-war-serie",
    kind: "serie",
    name: "God of War",
    year: 0,
    genres: ["Fantasia", "Drama", "Ação"],
    info: "",
    synopsis:
      "God of War é uma futura série de televisão estadunidense de drama e fantasia. Baseada na franquia de jogos eletrônicos desenvolvida pela Santa Monica Studio, a série está programada para ser exibida no Amazon Prime Video. Ronald D. Moore atua como showrunner, com Ryan Hurst estrelando como Kratos e Callum Vinson como Atreus.",
  },
  {
    id: "tomb-raider-serie",
    kind: "serie",
    name: "Tomb Raider",
    year: 0,
    genres: ["Aventura", "Ação"],
    info: "",
    synopsis:
      "Tomb Raider é uma futura série de televisão baseada na franquia de jogos eletrônicos Tomb Raider. É estrelada por Sophie Turner como Lara Croft, ao lado de Martin Bobb-Semple, Sigourney Weaver, Jason Isaacs e Bill Paterson. A série está prevista para ser lançada no Amazon Prime Video.",
  },
  {
    id: "life-is-strange-serie",
    kind: "serie",
    name: "Life Is Strange",
    year: 0,
    genres: ["Ficção científica", "Mistério", "Drama"],
    info: "",
    synopsis:
      "Série de ficção científica e mistério baseada no jogo de 2015. Max Caulfield, estudante de fotografia, descobre que pode voltar no tempo ao salvar a melhor amiga, Chloe Price.",
  },
  {
    id: "assassin-s-creed-serie",
    kind: "serie",
    name: "Assassin's Creed",
    year: 0,
    genres: ["Ação", "Aventura", "Histórico"],
    info: "",
    synopsis:
      "Série de ação e aventura histórica da Netflix baseada nos jogos da Ubisoft. Conta uma história original dentro do conflito entre as duas facções que atravessa os séculos.",
  },
];
