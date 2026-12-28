import type { SeedTitle } from "./catalog-data";

// Notable films, games and series first released in 2026. Names, dates and genres from Wikidata,
// synopses from Wikipedia (pt). Only the server loads this file.
export const RELEASES: (SeedTitle & { synopsis: string })[] = [
  {
    id: "a-odisseia",
    kind: "filme",
    name: "A Odisseia",
    year: 2026,
    genres: ["Fantasia", "Ação", "Aventura", "Histórico"],
    info: "Lançamento de 2026",
    synopsis:
      "The Odyssey (bra/prt: A Odisseia) é um filme de 2026, dos gêneros épico de ação e fantasia, escrito e dirigido por Christopher Nolan. Uma adaptação do antigo poema grego Odisseia, de Homero, o filme é estrelado por Matt Damon como Odisseu, o rei grego de Ítaca, e narra sua longa e perigosa jornada de volta para casa após a Guerra de Troia, enquanto tenta se reunir com sua esposa, Penélope, interpretada por Anne Hathaway. O elenco também conta com Tom Holland, Zendaya, Lupita Nyong'o, Robert Pattinson, Charlize Theron e Jon Bernthal, entre outros.",
  },
  {
    id: "homem-aranha-um-novo-dia",
    kind: "filme",
    name: "Homem-Aranha: Um Novo Dia",
    year: 2026,
    genres: ["Super-heróis", "Ficção científica", "Fantasia", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Spider-Man: Brand New Day (bra/prt: Homem-Aranha: Um Novo Dia) é um filme de super-herói estadunidense de 2026 baseado no personagem Homem-Aranha, da Marvel Comics. Produzido pela Columbia Pictures, Marvel Studios e Pascal Pictures, e distribuído pela Sony Pictures Releasing, é o trigésimo oitavo filme do Universo Cinematográfico Marvel e o quarto filme da série de filmes do Homem-Aranha do MCU depois de Spider-Man: No Way Home (2021).",
  },
  {
    id: "vingadores-doutor-destino",
    kind: "filme",
    name: "Vingadores: Doutor Destino",
    year: 2026,
    genres: ["Super-heróis", "Ficção científica", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Avengers: Doomsday (bra: Vingadores: Doutor Destino; prt: Vingadores: Doomsday) é um filme de super-herói estadunidense baseado na equipe Vingadores, da Marvel Comics. Produzido pela Marvel Studios e pela AGBO, e distribuído pela Walt Disney Studios Motion Pictures, é a sequência de Avengers: Endgame (2019) e o trigésimo nono filme do Universo Cinematográfico Marvel (UCM). Dirigido pelos Irmãos Russo e escrito por Stephen McFeely e Michael Waldron, o filme apresenta um ensemble cast liderado por Robert Downey Jr. como Victor von Doom / Doutor Destino.",
  },
  {
    id: "toy-story-5",
    kind: "filme",
    name: "Toy Story 5",
    year: 2026,
    genres: ["Animação", "Aventura", "Comédia", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Toy Story 5 é um filme de animação americano de comédia dramática de 2026, dirigido por Andrew Stanton, escrito por Stanton e Kenna Harris, e produzido pela Pixar Animation Studios para a Walt Disney Pictures. Tom Hanks, Tim Allen e Joan Cusack reprisam seus papéis de voz, juntamente com Greta Lee, Conan O'Brien, Craig Robinson, Shelby Rabara, Scarlett Spears e Mykal-Michelle Harris.",
  },
  {
    id: "super-mario-galaxy-o-filme",
    kind: "filme",
    name: "Super Mario Galaxy: O Filme",
    year: 2026,
    genres: ["Animação", "Aventura", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "The Super Mario Galaxy Movie (bra/prt: Super Mario Galaxy: O Filme) é um filme de animação americano dos gêneros comédia e aventura, baseado no jogo eletrônico Super Mario Galaxy (2007) e na franquia de jogos Mario, da Nintendo. Produzido pela Illumination e Nintendo, e distribuído pela Universal Pictures, é uma sequência direta de Super Mario Bros. O Filme (2023). O filme é dirigido por Aaron Horvath e Michael Jelenic e escrito por Matthew Fogel.",
  },
  {
    id: "devoradores-de-estrelas",
    kind: "filme",
    name: "Devoradores de Estrelas",
    year: 2026,
    genres: ["Ficção científica", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Project Hail Mary (bra: Devoradores de Estrelas; palop/prt/tls: Projeto Hail Mary) é um filme estadunidense de ficção científica e aventura, produzido e dirigido por Phil Lord e Christopher Miller, com roteiro de Drew Goddard, baseado no romance homônimo de 2021 de Andy Weir. O elenco conta com Ryan Gosling (que também é produtor), Sandra Hüller, Lionel Boyce, Ken Leung e Milana Vayntrub. A trama acompanha Ryland Grace, um homem que acorda em uma nave espacial interestelar sem memórias. O filme Project Hail Mary foi lançado nos Estados Unidos pela Amazon MGM Studios em 20 de março de 2026.",
  },
  {
    id: "michael",
    kind: "filme",
    name: "Michael",
    year: 2026,
    genres: ["Musical", "Biografia", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Michael é uma cinebiografia musical estadunidense de 2026 dirigida por Antoine Fuqua e escrita por John Logan. O filme acompanha a vida do cantor estadunidense Michael Jackson, desde sua participação no The Jackson 5 na década de 1960 até a turnê Bad Tour no final da década de 1980. Jackson é interpretado por seu sobrinho Jaafar Jackson e, quando criança, por Juliano Krue Valdi, ambos em suas estreias no cinema. O elenco de apoio inclui Nia Long, KeiLyn Durrell Jones, Laura Harrier, Jessica Sula, Mike Myers, Miles Teller e Colman Domingo.",
  },
  {
    id: "backrooms-um-nao-lugar",
    kind: "filme",
    name: "Backrooms: Um Não-Lugar",
    year: 2026,
    genres: ["Terror", "Ficção científica", "Mistério", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Backrooms (bra: Backrooms: Um Não-Lugar; prt: Backrooms: O Labirinto) é um filme norte-americano de ficção científica e terror psicológico de 2026, dirigido e co-composto por Kane Parsons e escrito por Will Soodik. O filme é baseado na websérie de Parsons e inspirado na creepypasta homônima. Na trama, Clark (Chiwetel Ejiofor), proprietário de uma loja de móveis, e Mary (Renate Reinsve), sua terapeuta, descobrem uma dimensão de espaços liminares aparentemente infinitos, acessada através do porão do estabelecimento. O elenco também conta com Mark Duplass, Finn Bennett e Lukita Maxwell.",
  },
  {
    id: "minions-monstros",
    kind: "filme",
    name: "Minions & Monstros",
    year: 2026,
    genres: ["Animação", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Minions & Monsters (bra: Minions & Monstros; prt: Minimos & Monstros) é um filme norte-americano de comédia de animação de 2026, dirigido por Pierre Coffin e escrito por Coffin e Brian Lynch. Produzido pela Illumination, é o terceiro longa-metragem da série de pré-sequências Minions e o sétimo título global da franquia Meu Malvado Favorito. O filme é estrelado por Coffin, que dá voz aos Minions, ao lado de Trey Parker, Allison Janney, Christoph Waltz, Jesse Eisenberg, Jeff Bridges, Zoey Deutch, Bobby Moynihan e Phil LaMarr.",
  },
  {
    id: "duna-parte-3",
    kind: "filme",
    name: "Duna: Parte 3",
    year: 2026,
    genres: ["Ficção científica", "Aventura", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Dune: Part Three (bra: Duna: Parte Três; prt: Dune – Duna: Parte Três) é um filme épico de ficção científica espacial coproduzido e dirigido por Denis Villeneuve, que coescreveu o roteiro com Brian K. Vaughan. É baseado no romance O Messias de Duna (1969) de Frank Herbert, sendo a sequência de Duna: Parte Dois (2024) e o terceiro e último filme da série Duna da Legendary Pictures. O elenco conta com Timothée Chalamet, Zendaya, Jason Momoa, Florence Pugh, Rebecca Ferguson, Isaach de Bankolé, Charlotte Rampling, Anya Taylor-Joy, Robert Pattinson e Javier Bardem.",
  },
  {
    id: "dia-d",
    kind: "filme",
    name: "Dia D",
    year: 2026,
    genres: ["Ficção científica", "Suspense", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Disclosure Day (bra: Dia D; prt: O Dia da Revelação) é um filme norte-americano de ficção científica e suspense de 2026, dirigido e produzido por Steven Spielberg, a partir de um roteiro de David Koepp baseado em uma história do próprio Spielberg. O longa apresenta um elenco que inclui Emily Blunt, Josh O'Connor, Colin Firth, Eve Hewson e Colman Domingo. Em abril de 2024, foi divulgado que o próximo projeto de Spielberg seria um filme sobre OVNIs, com Koepp responsável pelo roteiro.",
  },
  {
    id: "supergirl-2026",
    kind: "filme",
    name: "Supergirl",
    year: 2026,
    genres: ["Super-heróis", "Ação"],
    info: "Lançamento de 2026",
    synopsis:
      "Supergirl é um filme de super-herói sobre a personagem Supergirl da DC Comics, lançado em 26 de junho de 2026. Com roteiro de Ana Nogueira, direção de Craig Gillespie e produzido por James Gunn e Peter Safran, o filme é estrelado por Milly Alcock, produzido pela DC Studios e distribuído pela Warner Bros. O filme é o segundo do Universo DC (DCU). Um filme da Supergirl entrou em desenvolvimento como parte do universo cinematográfico DC Extended Universe (DCEU) em agosto de 2018, e a personagem foi introduzida no filme The Flash (2023), interpretada por Sasha Calle.",
  },
  {
    id: "o-diabo-veste-prada-2",
    kind: "filme",
    name: "O Diabo Veste Prada 2",
    year: 2026,
    genres: ["Comédia", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "The Devil Wears Prada 2 (bra/prt: O Diabo Veste Prada 2) é um filme norte-americano de comédia dramática dirigido por David Frankel e com roteiro de Aline Brosh McKenna. É uma sequência do filme O Diabo Veste Prada, lançado em 2006 como uma adaptação do romance de mesmo nome de Lauren Weisberger. O filme contém no elenco Meryl Streep, Anne Hathaway, Emily Blunt, Stanley Tucci, Tracie Thoms e Tibor Feldman que reprisam seus papéis do filme anterior. Apesar do sucesso de O Diabo Veste Prada, as protagonistas Streep e Hathaway inicialmente hesitaram quanto à possibilidade de uma sequência.",
  },
  {
    id: "cara-de-um-focinho-de-outro",
    kind: "filme",
    name: "Cara de Um, Focinho de Outro",
    year: 2026,
    genres: ["Animação", "Ficção científica", "Ação", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Hoppers (bra: Cara de Um, Focinho de Outro; prt: Saltitões) é um filme de animação americano de ficção científica e comédia produzido pela Pixar para a Walt Disney Pictures. Dirigido por Daniel Chong, o filme é estrelado pelas vozes de Piper Curda, Bobby Moynihan, Jon Hamm, Kathy Najimy e Dave Franco. A história acompanha uma menina chamada Mabel Tanaka, cuja mente é transferida em um castor robótico para comunicar com animais e impedir a destruição do seu habitat. Chong iniciou o trabalho em um filme original na Pixar em dezembro de 2020, ao voltar ao estúdio.",
  },
  {
    id: "o-morro-dos-ventos-uivantes-2026",
    kind: "filme",
    name: "O Morro dos Ventos Uivantes (2026)",
    year: 2026,
    genres: ["Romance", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Wuthering Heights (bra: O Morro dos Ventos Uivantes; prt: O Monte dos Vendavais) é um filme de drama de 2026, dirigido e produzido por Emerald Fennell e livremente inspirado pelo romance homônimo de Emily Brontë. Estreou em Portugal e no Brasil no dia 12 de fevereiro de 2026, e nos Estados Unidos em 13 de fevereiro de 2026.",
  },
  {
    id: "mortal-kombat-ii",
    kind: "filme",
    name: "Mortal Kombat II",
    year: 2026,
    genres: ["Fantasia", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Mortal Kombat II é um filme norte-americano de artes marciais e fantasia sombria de 2026 baseado na série de videogames criada por Ed Boon e John Tobias. É a sequência de Mortal Kombat (2021) e o quarto filme da franquia Mortal Kombat. Dirigido por Simon McQuoid e escrito por Jeremy Slater, o filme é estrelado com o retorno de Jessica McNamee, Josh Lawson, Ludi Lin, Mehcad Brooks, Lewis Tan, Max Huang, Damon Herriman (em um papel diferente), Chin Han, Tadanobu Asano, Joe Taslim e Hiroyuki Sanada, com Karl Urban, Adeline Rudolph, Martyn Ford e Tati Gabrielle se juntando ao elenco.",
  },
  {
    id: "angry-birds-3-o-filme",
    kind: "filme",
    name: "Angry Birds 3: O Filme",
    year: 2026,
    genres: ["Animação", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Angry Birds 3: O Filme (título original: The Angry Birds Movie 3) é um futuro filme de animação digital do gênero comédia americano baseado na série de videogames Angry Birds, produzido pela Rovio Entertainment, Sega Sammy Group, Prime Focus Studios, One Cool Films, Flywheel Media, e Dentsu, e distribuído pela Paramount Pictures. Servindo como uma sequência de The Angry Birds Movie 2 (2019), o filme foi dirigido por John Rice a partir de um roteiro de Thurop Van Orman.",
  },
  {
    id: "digger",
    kind: "filme",
    name: "Digger",
    year: 2026,
    genres: ["Comédia", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Digger é um longa-metragem satírico e de humor ácido dirigido por Alejandro G. Iñárritu, que o coescreveu com Sabina Berman, Alexander Dinelaris Jr. e Nicolás Giacobone, a partir de uma história de Iñárritu e Berman. Coproduzido entre Estados Unidos, Reino Unido e México, é estrelado por Tom Cruise, como um bilionário que comanda a empresa responsável por desencadear um desastre ecológico. O elenco conta também com Riz Ahmed, John Goodman, Sandra Hüller, Michael Stuhlbarg e Jesse Plemons. Digger estreou em 1 de outubro de 2026 no Brasil e 2 de outubro nos Estados Unidos pela Warner Bros.",
  },
  {
    id: "star-wars-o-mandaloriano-e-grogu",
    kind: "filme",
    name: "Star Wars: O Mandaloriano e Grogu",
    year: 2026,
    genres: ["Ficção científica", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Star Wars: The Mandalorian and Grogu (mesmo título em Portugal e nos PALOP; bra: Star Wars: O Mandaloriano e Grogu) é um filme americano dirigido por Jon Favreau e coestrito por Favreau e Dave Filoni. Produzido pela Lucasfilm e distribuído pela Walt Disney Studios Motion Pictures, ele faz parte da franquia Star Wars e é uma continuação da série de televisão The Mandalorian, do Disney+. O filme é estrelado por Pedro Pascal como Din Djarin / O Mandaloriano, ao lado de Sigourney Weaver, Jeremy Allen White e Jonny Coyne.",
  },
  {
    id: "panico-7",
    kind: "filme",
    name: "Pânico 7",
    year: 2026,
    genres: ["Terror", "Suspense", "Mistério"],
    info: "Lançamento de 2026",
    synopsis:
      "Scream 7 (bra: Pânico 7; prt: Gritos 7) é um filme americano de 2026, do subgênero slasher, dirigido e co-escrito por Kevin Williamson. É uma sequência de Scream VI (2023) e o sétimo filme da franquia Scream, da qual Williamson tinha escrito o primeiro, segundo, e o quarto filme. O filme é estrelado por Neve Campbell, Courteney Cox, Roger L.",
  },
  {
    id: "jogos-vorazes-amanhecer-na-colheita",
    kind: "filme",
    name: "Jogos Vorazes: Amanhecer na Colheita",
    year: 2026,
    genres: ["Ficção científica", "Distopia", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "The Hunger Games: Sunrise on the Reaping (bra: Jogos Vorazes: Amanhecer na Colheita; prt: The Hunger Games: Amanhecer na Ceifa) é um filme distópico norte-americano de 2026, dirigido por Francis Lawrence com roteiro de Billy Ray e Michael Lesslie. Baseado no livro Sunrise on the Reaping (2025), de Suzanne Collins, a obra serve simultaneamente como sequência de The Hunger Games: The Ballad of Songbirds and Snakes (2023) e prequela de The Hunger Games (2012), sendo o sexto longa-metragem da franquia The Hunger Games.",
  },
  {
    id: "moana-2026",
    kind: "filme",
    name: "Moana (2026)",
    year: 2026,
    genres: ["Fantasia", "Musical", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Moana (bra: Moana; prt: Vaiana) é um filme de 2026, dos gêneros aventura e musical, dirigido por Thomas Kail, com roteiro de Jared Bush e Dana Ledoux Miller, e produzido por Dwayne Johnson, Hiram, Dany Garcia e Beau Flynn, O filme é uma adaptação em live-action da animação homônima de Walt Disney. É estrelado por Catherine Laga'aia no papel titular e Johnson reprisando seu papel como Maui, dos filmes de animação. O desenvolvimento de um filme live-action de Moana foi anunciado por Johnson em Abril de 2023.",
  },
  {
    id: "o-gatola-da-cartola-2026",
    kind: "filme",
    name: "O Gatola da Cartola (2026)",
    year: 2026,
    genres: ["Animação", "Fantasia", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "The Cat in the Hat (bra: O Gatola da Cartola; prt: O Gato do Chapéu) é filme de animação digital dos gêneros fantasia e comédia produzido pela Warner Bros. Pictures Animation e Dr Seuss. Enterprises, e distribuído pela Warner Bros. Pictures. Baseado no livro infantil de mesmo nome de Dr. Seuss, o filme é dirigido e escrito por Alessandro Carloni e Erica Rivinoja, estrelando Bill Hader, Quinta Brunson, Bowen Yang, Xochitl Gomez, Matt Berry e Paula Pell nas vozes originais.",
  },
  {
    id: "mestres-do-universo-2026",
    kind: "filme",
    name: "Mestres do Universo (2026)",
    year: 2026,
    genres: ["Fantasia", "Ficção científica", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Masters of the Universe (bra: Mestres do Universo; prt: Masters of the Universe) é um filme estadunidense dos gêneros super herói, ação, ficção científica, fantasia, aventura, espada e feitiçaria de 2026 dirigido por Travis Knight a partir de um roteiro de Chris Butler, Aaron e Adam Nee, e Dave Callaham. Baseado na franquia Masters of the Universe, da Mattel, é a segunda adaptação cinematográfica em live-action depois do filme de 1987.",
  },
  {
    id: "cara-de-barro",
    kind: "filme",
    name: "Cara de Barro",
    year: 2026,
    genres: ["Terror", "Super-heróis"],
    info: "Lançamento de 2026",
    synopsis:
      "Clayface (prt: Clayface; bra: Cara-de-Barro ou Cara de Barro) é um filme de terror norte-americano baseado no personagem homônimo da DC Comics. Dirigido por James Watkins e com roteiro de Mike Flanagan e Hossein Amini, é o terceiro filme do Universo DC (DCU). Tom Rhys Harries estrela como Clayface, ao lado de Naomi Ackie e Max Minghella. Na trama, um ator cujo rosto está desfigurado recorre a uma cientista que transforma seu corpo em argila. O filme é produzido por James Gunn e Peter Safran da DC Studios, assim como Matt Reeves e Lynn Harris.",
  },
  {
    id: "a-noiva",
    kind: "filme",
    name: "A Noiva!",
    year: 2026,
    genres: ["Terror", "Ficção científica", "Romance", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "The Bride! (bra/prt: A Noiva!) é um filme gótico romântico de 2026, escrito e dirigido por Maggie Gyllenhaal e estrelando Jessie Buckley (em papel duplo), Christian Bale, Peter Sarsgaard, Annette Bening, Jake Gyllenhaal, e Penélope Cruz. É inspirado no filme de 1935 Bride of Frankenstein, que foi baseado no romance de Mary Shelley Frankenstein.",
  },
  {
    id: "socorro",
    kind: "filme",
    name: "Socorro!",
    year: 2026,
    genres: ["Terror", "Suspense"],
    info: "Lançamento de 2026",
    synopsis:
      "Socorro! (título original: Send Help) é um filme americano de terror e suspense dirigido e co-produzido por Sam Raimi e escrito por Damian Shannon e Mark Swift. O filme é estrelado por Rachel McAdams e Dylan O'Brien como uma funcionária e seu chefe, respectivamente, que ficam presos em uma ilha após um acidente de avião e tentam sobreviver enquanto a tensão entre eles aumenta. Socorro! foi lançado no Brasil e em Portugal em 29 de janeiro de 2026. O filme recebeu críticas positivas e arrecadou US$ 94 milhões, com um orçamento de produção de US$ 40 milhões.",
  },
  {
    id: "o-drama",
    kind: "filme",
    name: "O Drama",
    year: 2026,
    genres: ["Romance", "Comédia", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "O Drama (título original: The Drama) é um filme americano de romance escrito e dirigido por Kristoffer Borgli e estrelado por Zendaya, Robert Pattinson, Mamoudou Athie e Alana Haim.",
  },
  {
    id: "coyote-vs-acme",
    kind: "filme",
    name: "Coyote vs. Acme",
    year: 2026,
    genres: ["Animação", "Fantasia", "Ação", "Aventura", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      'Coyote vs. Acme é um filme norte-americano de comédia jurídica de 2026, dirigido por Dave Green com roteiro de Samy Burch, baseado em uma história de Burch, James Gunn e Jeremy Slater. O filme é inspirado no artigo de 1990 da revista The New Yorker, "Coyote v. Acme", de Ian Frazier, que por sua vez é baseado no personagem de desenho animado Coiote (Wile E. Coyote) e na Acme Corporation das séries de desenhos Looney Tunes e Merrie Melodies. O elenco do filme inclui John Cena, Will Forte, Lana Condor, P. J. Byrne, Tone Bell, Martha Kelly e a voz de Eric Bauza.',
  },
  {
    id: "resident-evil-2026",
    kind: "filme",
    name: "Resident Evil (2026)",
    year: 2026,
    genres: ["Terror", "Ficção científica"],
    info: "Lançamento de 2026",
    synopsis:
      "Resident Evil é um filme de terror estadunidense de 2026 dirigido por Zach Cregger, que coescreveu o roteiro com Shay Hatten. É o segundo reboot da série de filmes Resident Evil, baseada na franquia de jogos eletrônicos homônima da Capcom. A história, ambientada durante os eventos de Resident Evil 2 (1998), acompanha Bryan (Austin Abrams), um mensageiro médico que se vê envolvido em um surto viral de monstros infectados e precisa lutar para sobreviver. Zach Cherry, Kali Reis e Paul Walter Hauser completam o elenco em papéis coadjuvantes.",
  },
  {
    id: "as-ovelhas-detetives",
    kind: "filme",
    name: "As Ovelhas Detetives",
    year: 2026,
    genres: ["Mistério", "Aventura", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Three Bags Full: A Sheep Detective Movie é um filme de comédia de mistério americano-britânico dirigido por Kyle Balda a partir de um roteiro escrito por Craig Mazin. Baseado no romance Three Bags Full, de Leonie Swann, o filme é estrelado por Hugh Jackman, Emma Thompson, Nicholas Braun, Nicholas Galitzine, Molly Gordon, Hong Chau, Tosin Cole e Kobna Holdbrook-Smith.",
  },
  {
    id: "todo-mundo-em-panico-2026",
    kind: "filme",
    name: "Todo Mundo em Pânico (2026)",
    year: 2026,
    genres: ["Terror", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Scary Movie (bra: Todo Mundo em Pânico; prt: Scary Movie: What's Up?) é um filme de paródia e comédia de terror norte-americano de 2026 dirigido por Michael Tiddes e escrito por Marlon Wayans, Shawn Wayans, Keenen Ivory Wayans, Craig Wayans e Rick Alvarez. É o sexto filme da série Scary Movie, após Scary Movie 5 (2013), e tem sido considerado uma sequência espiritual dos dois primeiros filmes. É estrelado por Marlon, Shawn, Anna Faris e Regina Hall.",
  },
  {
    id: "um-cabra-bom-de-bola",
    kind: "filme",
    name: "Um Cabra Bom de Bola",
    year: 2026,
    genres: ["Animação", "Esportes", "Aventura", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Goat (bra: Um Cabra Bom de Bola; prt: Goat: O Maior de Todos) é um filme de animação digital do gênero comédia americano produzido pela Sony Pictures Animation e Columbia Pictures em associação com Unanimous Media e Modern Magic, e distribuído pela Sony Pictures Releasing. Dirigido por Tyree Dillihay (em sua estreia na direção de longas-metragens) e codirigido por Adam Rosette, a partir de um roteiro escrito por Aaron Buchsbaum e Teddy Riley.",
  },
  {
    id: "enfeiticadas-bem-vindos-a-hexe",
    kind: "filme",
    name: "Enfeitiçadas: Bem-vindos a Hexe",
    year: 2026,
    genres: ["Animação", "Fantasia", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Hexed (bra: Enfeitiçadas: Bem-vindos a Hexe; prt: Hexe: O Reino da Magia) é um filme de animação digital dos gêneros amadurecimento e fantasia dirigido por Fawn Veerasunthorn e Jason Hand, produzido pela Walt Disney Animation Studios e distribuído pela Walt Disney Pictures. A animação lançou em 25 de novembro de 2026.",
  },
  {
    id: "da-magia-a-seducao-feitico-de-amor",
    kind: "filme",
    name: "Da Magia à Sedução: Feitiço de Amor",
    year: 2026,
    genres: ["Fantasia", "Romance"],
    info: "Lançamento de 2026",
    synopsis:
      "Practical Magic 2 (bra: Da Magia à Sedução: Feitiço de Amor; prt: Magia e Sedução: Segredos de Família) é um filme estadunidense de fantasia romântica estrelado por Sandra Bullock e Nicole Kidman, dirigido por Susanne Bier, com roteiro de Akiva Goldsman e Georgia Pritchett. É a sequência de Practical Magic (1998). Foi baseado no romance The Book of Magic, de Alice Hoffman, publicado em 2021. Além de Bullock e Kidman, Stockard Channing e Dianne Wiest, também reprisam seus papéis do primeiro filme, além de novos membros no elenco: Joey King, Maisie Williams, Lee Pace e Xolo Maridueña.",
  },
  {
    id: "maldicao-da-mumia",
    kind: "filme",
    name: "Maldição da Múmia",
    year: 2026,
    genres: ["Terror", "Sobrenatural", "Suspense"],
    info: "Lançamento de 2026",
    synopsis:
      "Lee Cronin's The Mummy (prt: A Múmia de Lee Cronin; bra: Maldição da Múmia) é um filme de terror sobrenatural de 2026 escrito e dirigido por Lee Cronin. Uma reimaginação da franquia The Mummy m centrada no Nasmaranian, um antigo demônio egípcio que possui vítimas com temas de exorcismo, o filme estrela Jack Reynor, Laia Costa, May Calamawy, Natalie Grace, Verónica Falcón e Lily Sullivan. A história segue uma família que se reúne com a filha desaparecida, reencontrada mumificada e com comportamento perturbador.",
  },
  {
    id: "a-ilha-esquecida",
    kind: "filme",
    name: "A Ilha Esquecida",
    year: 2026,
    genres: ["Animação", "Fantasia", "Aventura", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Forgotten Island (bra: A Ilha Esquecida) é um longa-metragem de animação estadunidense dos gêneros comédia fantástica e aventura, lançado em 2026, escrito e dirigido por Joel Crawford e Januel Mercado. Produzido pela DreamWorks Animation, conta com as vozes de H.E.R., Liza Soberano, Dave Franco, Jenny Slate, Manny Jacinto, Dolly de Leon, Jo Koy, Ronny Chieng, Kevin McCann e Lea Salonga. Ambientada na década de 1990, nas Filipinas, a história acompanha duas melhores amigas, Jo e Raissa, que ficam presas no mundo místico de Nakali, sobre o qual cresceram ouvindo histórias.",
  },
  {
    id: "o-bosque-selvagem",
    kind: "filme",
    name: "O Bosque Selvagem",
    year: 2026,
    genres: ["Animação", "Fantasia", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Wildwood (bra: O Bosque Selvagem; prt: Floresta Mágica) é um filme estadunidense de animação stop motion de 2026, dos gêneros épico e fantasia, dirigido por Travis Knight e escrito por Chris Butler baseado no livro de mesmo nome de 2011. Produzido pela Laika, o filme conta com o elenco de voz original de Carey Mulligan, Mahershala Ali, Peyton Elizabeth Lee, Jacob Tremblay, Awkwafina, Angela Bassett, Jake Johnson, Charlie Day, Amandla Stenberg, Jemaine Clement, Maya Erskine, Tantoo Cardinal, Tom Waits, Richard E. Grant, entre outros.",
  },
  {
    id: "outra-mamae",
    kind: "filme",
    name: "Outra Mamãe",
    year: 2026,
    genres: ["Terror", "Sobrenatural"],
    info: "Lançamento de 2026",
    synopsis:
      'Other Mommy (bra: Outra Mamãe) é um longa-metragem estadunidense de terror sobrenatural e psicológico, dirigido por Rob Savage e escrito por Nathan Elston. Baseado no romance de 2024 "Incidents Around the House", de Josh Malerman, é estrelado por Jessica Chastain como uma mãe que precisa fazer de tudo para proteger sua filha de uma entidade sobrenatural que se parece com ela. Jay Duplass, Arabella Olivia Clark, Dichen Lachman, Arian Moayed e Karen Allen também fazem parte do elenco.',
  },
  {
    id: "justica-artificial",
    kind: "filme",
    name: "Justiça Artificial",
    year: 2026,
    genres: ["Ficção científica", "Suspense"],
    info: "Lançamento de 2026",
    synopsis:
      "Mercy (no Brasil, Justiça Artificial; em Portugal, Mercy: Prova de Culpa) é um filme norte-americano de suspense e sci-fi, dirigido por Timur Bekmambetov e estreado em 2026. O longa conta com a participação de Chris Pratt, Rebecca Ferguson e Kali Reis.",
  },
  {
    id: "entrando-numa-grande-fria",
    kind: "filme",
    name: "Entrando Numa Grande Fria",
    year: 2026,
    genres: ["Comédia"],
    info: "Lançamento de 2026",
    synopsis: "",
  },
  {
    id: "street-fighter-2026",
    kind: "filme",
    name: "Street Fighter (2026)",
    year: 2026,
    genres: ["Ficção científica", "Ação", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Street Fighter é um filme estadunidense de artes marciais e comédia dirigido por Kitao Sakurai, a partir de um roteiro que ele escreveu com T. J. Fixman, baseado em uma história de Dalan Musson e Gary Dauberman. É a terceira adaptação em longa-metragem em live-action da franquia de jogos Street Fighter e um reboot da série de filmes. O filme conta com um elenco estelar, incluindo Noah Centineo, Andrew Koji, Callina Liang, Joe \"Roman Reigns\" Anoa'i, David Dastmalchian, Cody Rhodes, Andrew Schulz, Vidyut Jammwal, Eric André, Curtis '50 Cent' Jackson e Jason Momoa.",
  },
  {
    id: "hytale",
    kind: "jogo",
    name: "Hytale",
    year: 2026,
    genres: ["Fantasia", "RPG", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Hytale é um jogo de ação e aventura e criação em mundo aberto desenvolvido pela Hypixel Studios. O jogo combina elementos de sandbox com mecânicas de RPG, apresentando um mundo de fantasia gerado proceduralmente com blocos tridimensionais, diversas zonas, criaturas e masmorras. Iniciado em 2015 pela Hypixel Studios e posteriormente adquirido pela Riot Games em 2020, o projeto foi cancelado em junho de 2025, mas ressurgiu em novembro do mesmo ano após ser readquirido por Simon Collins-Laflamme, cofundador da Hypixel.",
  },
  {
    id: "resident-evil-requiem",
    kind: "jogo",
    name: "Resident Evil Requiem",
    year: 2026,
    genres: ["Terror", "Sobrevivência"],
    info: "Lançamento de 2026",
    synopsis:
      "Resident Evil Requiem é um jogo eletrônico de survival horror de 2026 desenvolvido e publicado pela Capcom. É o décimo primeiro título principal da série Resident Evil, sendo a sequência de Resident Evil Village (2021). O jogo apresenta uma nova protagonista, a analista do FBI Grace Ashcroft, que investiga uma série de mortes misteriosas envolvendo os sobreviventes do incidente de Raccoon City com a ajuda do agente federal Leon S. Kennedy. A jogabilidade alterna entre Grace e Leon, que possuem mecânicas de jogo diferentes.",
  },
  {
    id: "pragmata",
    kind: "jogo",
    name: "Pragmata",
    year: 2026,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Pragmata é um jogo de ação e aventura publicado pela Capcom. Ambientado em uma estação de pesquisa lunar, o jogo acompanha o explorador espacial Hugh e a androide Diana enquanto trabalham juntos para combater a IA hostil que controla a estação e retornar à Terra. O jogo foi lançado em 17 de abril de 2026 para PlayStation 5, Windows, Nintendo Switch 2 e Xbox Series X/S.",
  },
  {
    id: "007-first-light",
    kind: "jogo",
    name: "007 First Light",
    year: 2026,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "007 First Light é um jogo de ação e aventura, desenvolvido e publicado pela IO Interactive. O jogo faz parte da franquia James Bond e foi lançado em 27 de maio de 2026 para Microsoft Windows, Xbox Series X/S e PlayStation 5, a versão do Nintendo Switch 2 lançada mais tarde no ano. 007 First Light apresenta uma narrativa original inspirada nos romances e contos de Ian Fleming, bem como na duradoura franquia cinematográfica estrelada pelo personagem.",
  },
  {
    id: "call-of-duty-modern-warfare-4",
    kind: "jogo",
    name: "Call of Duty: Modern Warfare 4",
    year: 2026,
    genres: ["Tiro"],
    info: "Lançamento de 2026",
    synopsis:
      "Call of Duty: Modern Warfare 4 (estilizado como Call of Duty: Modern Warfare 사) é um jogo de tiro em primeira pessoa, foi desenvovido pela Infinity Ward e publicado pela Activision e distribuído pela Microsoft. Foi lançado em 23 de outubro de 2026 para Microsoft Windows, Xbox Series X/S, Nintendo Switch 2 e PlayStation 5.",
  },
  {
    id: "crimson-desert",
    kind: "jogo",
    name: "Crimson Desert",
    year: 2026,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Crimson Desert (em coreano: 붉은사막; RR: bulg eun sa mak) é um jogo de ação e aventura desenvolvido pela Pearl Abyss. Originalmente planejado como uma prequela de Black Desert Online, o jogo evoluiu para um título independente durante o desenvolvimento. O jogo foi lançado para MacOS, PlayStation 5, Windows e Xbox Series X/S em 19 de março de 2026. O jogo recebeu críticas geralmente positivas, embora tenha sido alvo de críticas em relação à sua narrativa e aos seus quebra-cabeças.",
  },
  {
    id: "forza-horizon-6",
    kind: "jogo",
    name: "Forza Horizon 6",
    year: 2026,
    genres: ["Corrida"],
    info: "Lançamento de 2026",
    synopsis:
      "Forza Horizon 6 é um jogo de corrida desenvolvido pela Playground Games e publicado pela Xbox Game Studios, foi lançado em 19 de maio de 2026 para Microsoft Windows, Xbox Series X/S, a versão do PlayStation 5 vai ser anunciada posteriormente. Após Forza Horizon 5, é a sexta parcela da franquia de corrida Forza Horizon e será ambientado no Japão.",
  },
  {
    id: "marvel-s-wolverine",
    kind: "jogo",
    name: "Marvel's Wolverine",
    year: 2026,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Marvel's Wolverine é um jogo eletrônico de ação-aventura de 2026 desenvolvido pela Insomniac Games e publicado pela Sony Interactive Entertainment. Baseado no personagem Wolverine, da Marvel Comics, o jogo inspira-se na mitologia dos quadrinhos, ao mesmo tempo em que incorpora elementos de diversas adaptações em outras mídias. Marvel's Wolverine é um título independente dentro da série Marvel's Spider-Man, apresentando uma história original e autossustentável que compartilha a mesma continuidade dos outros jogos da Marvel desenvolvidos pela Insomniac.",
  },
  {
    id: "tomodachi-life-living-the-dream",
    kind: "jogo",
    name: "Tomodachi Life: Living the Dream",
    year: 2026,
    genres: ["Simulação"],
    info: "Lançamento de 2026",
    synopsis:
      "Tomodachi Life: Living the Dream, conhecido no Japão como Tomodachi Collection: Exciting Life, é um jogo de simulação social de 2026 desenvolvido e publicado pela Nintendo para o Nintendo Switch. É o terceiro título da série Tomodachi Life, sucedendo Tomodachi Life (2013), publicado para Nintendo 3DS. O jogo centra-se no cotidiano dos Miis, avatares personalizáveis ​​que vivem numa ilha e desenvolvem autonomamente relações e resolvem problemas, tudo sob a supervisão do jogador.",
  },
  {
    id: "assassin-s-creed-black-flag-resynced",
    kind: "jogo",
    name: "Assassin's Creed Black Flag Resynced",
    year: 2026,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Assassin's Creed Black Flag Resynced é um jogo de ação e aventura desenvolvido principalmente pela Ubisoft Singapore e publicado pela Ubisoft. É uma recriação de Assassin's Creed IV: Black Flag (2013), o jogo foi lançado para Microsoft Windows, Xbox Series X/S e PlayStation 5 em 9 de julho de 2026.",
  },
  {
    id: "the-legend-of-zelda-ocarina-of-time-2026",
    kind: "jogo",
    name: "The Legend of Zelda: Ocarina of Time (2026)",
    year: 2026,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "The Legend of Zelda: Ocarina of Time é um jogo de ação e aventura de 2026, desenvolvido pela Nintendo EPD e publicado pela Nintendo para o Nintendo Switch 2. Trata-se de uma recriação do jogo lançado em 1998 para o Nintendo 64. Assim como no original, o jogador controla Link enquanto ele explora o reino de Hyrule em uma missão para deter o maligno gerudo, Ganondorf. O remake apresenta visuais atualizados, controles revisados ​​e uma história expandida.",
  },
  {
    id: "pokemon-pokopia",
    kind: "jogo",
    name: "Pokémon Pokopia",
    year: 2026,
    genres: ["Simulação"],
    info: "Lançamento de 2026",
    synopsis:
      "Pokémon Pokopia é um jogo eletrônico de simulação de vida co-desenvolvido pela Game Freak e pela Omega Force (estúdio da Koei Tecmo), com publicação a cargo da Nintendo e da The Pokémon Company para o Nintendo Switch 2. O jogo é um título derivado (spin-off) da série principal Pokémon.",
  },
  {
    id: "reanimal",
    kind: "jogo",
    name: "Reanimal",
    year: 2026,
    genres: ["Terror", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Reanimal é um jogo eletrônico de aventura e terror lançado em 2026, desenvolvido pela Tarsier Studios e publicado pela THQ Nordic. A trama acompanha dois irmãos que lutam para sobreviver em uma versão apocalíptica e submersa de sua ilha natal, agora dominada por criaturas hostis, enquanto enfrentam o desafio de resgatar três amigos desaparecidos.",
  },
  {
    id: "ace-combat-8-wings-of-theve",
    kind: "jogo",
    name: "Ace Combat 8: Wings of Theve",
    year: 2026,
    genres: ["Simulação"],
    info: "Lançamento de 2026",
    synopsis:
      "Ace Combat 8: Wings of Theve (エースコンバット8 ウイングス・オブ・シーヴ) é um jogo eletrônico de simulação de combate aéreo desenvolvido pela Bandai Namco Aces e publicado pela Bandai Namco Entertainment. É o nono título principal da série Ace Combat e foi lançado mundialmente para Microsoft Windows, PlayStation 5 e Xbox Series X/S em 2 de outubro de 2026. A história se passa no mundo ficcional de Strangereal dez anos após Ace Combat 7: Skies Unknown e segue Rex, um aviador naval que lidera um esquadrão da Federação da Usea Central em sua resistência contra uma invasão da República de Sotoa.",
  },
  {
    id: "the-blood-of-dawnwalker",
    kind: "jogo",
    name: "The Blood of Dawnwalker",
    year: 2026,
    genres: ["Fantasia", "RPG", "Ação"],
    info: "Lançamento de 2026",
    synopsis:
      "The Blood of Dawnwalker é um RPG de ação e fantasia sombria com tema de vampiros desenvolvido pela Rebel Wolves e publicado pela Bandai Namco Entertainment. A história se passa na Europa medieval do século XIV. O jogo foi anunciado em janeiro de 2025 e lançado para PlayStation 5, Windows e Xbox Series X/S em setembro de 2026.",
  },
  {
    id: "onimusha-way-of-the-sword",
    kind: "jogo",
    name: "Onimusha: Way of the Sword",
    year: 2026,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Onimusha: Way of the Sword (鬼武者 Way of the Sword) é um jogo eletrônico de ação e aventura single-player desenvolvido e publicado pela Capcom. É o primeiro jogo na linha principal da série Onimusha desde Onimusha: Dawn of Dreams (2006) e foi lançado em 4 de setembro de 2026 para Nintendo Switch 2, PlayStation 5, Windows e Xbox Series X/S.",
  },
  {
    id: "nioh-3",
    kind: "jogo",
    name: "Nioh 3",
    year: 2026,
    genres: ["RPG", "Ação"],
    info: "Lançamento de 2026",
    synopsis:
      "Nioh 3 é um jogo eletrônico de RPG de ação desenvolvido pela Team Ninja e publicado pela Koei Tecmo. O terceiro título da série Nioh será lançado para PlayStation 5 e Windows em 6 de fevereiro de 2026. Embora seu antecessor, Nioh 2 (2020), tenha servido como prelúdio para o jogo original, o terceiro título se passa após todos os eventos dos jogos anteriores.",
  },
  {
    id: "subnautica-2",
    kind: "jogo",
    name: "Subnautica 2",
    year: 2026,
    genres: ["Sobrevivência", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Subnautica 2 é um jogo de ação e aventura e sobrevivência em desenvolvimento pela Unknown Worlds Entertainment. É a sequência de Subnautica (2018) e o terceiro jogo da série, após Subnautica: Below Zero (2021). O jogo foi lançado em acesso antecipado em 14 de maio em 2026.",
  },
  {
    id: "lego-batman-legacy-of-the-dark-knight",
    kind: "jogo",
    name: "Lego Batman: Legacy of the Dark Knight",
    year: 2026,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Lego Batman: O Legado do Cavaleiro das Trevas (em inglês: Lego Batman: Legacy of the Dark Knight) é um jogo de ação e aventura, desenvolvido pela Traveller's Tales e publicado pela Warner Bros. Games. Trata-se do quarto título da série de jogos eletrônicos Lego Batman e apresenta uma história original inspirada em histórias em quadrinhos, filmes e outras mídias da franquia Batman. Legacy of the Dark Knight utiliza a Unreal Engine 5 — em vez do motor proprietario da TT Games — e inspira-se fortemente em Batman: Arkham, outra série de jogos eletrônicos do Batman.",
  },
  {
    id: "ea-sports-fc-27",
    kind: "jogo",
    name: "EA Sports FC 27",
    year: 2026,
    genres: ["Esportes"],
    info: "Lançamento de 2026",
    synopsis:
      "EA Sports FC 27 é um jogo de futebol desenvolvido pela EA Vancouver e pela EA Romania e publicado pela Electronic Arts. O lançamento foi dia 25 de setembro de 2026 para Microsoft Windows, Xbox One, Xbox Series X/S, Nintendo Switch, Nintendo Switch 2, PlayStation 4, PlayStation 5. É o quarto título da série EA Sports FC, sucedendo o EA Sports FC 26. A capa da Edição Ultimate traz Kylian Mbappé, enquanto a capa da Edição Ultimate Plus apresenta tanto Mbappé quanto Jude Bellingham.",
  },
  {
    id: "silent-hill-townfall",
    kind: "jogo",
    name: "Silent Hill: Townfall",
    year: 2026,
    genres: ["Terror", "Sobrevivência"],
    info: "Lançamento de 2026",
    synopsis:
      "Silent Hill: Townfall é um jogo eletrônico de survival horror de 2026 desenvolvido pela Screen Burn Interactive e co-publicado pela Konami Digital Entertainment e Annapurna Interactive. O jogo é um spin-off independente da franquia Silent Hill. Ambientado em 1996 na cidade fictícia escocesa de St. Amelia, ele acompanha Simon Ordell após ele acordar em um lugar com o qual aparentemente não tem nenhuma ligação. Townfall foi lançado para PlayStation 5 e Windows em 24 de setembro de 2026. O jogo recebeu críticas geralmente favoráveis.",
  },
  {
    id: "control-resonant",
    kind: "jogo",
    name: "Control Resonant",
    year: 2026,
    genres: ["RPG", "Ação"],
    info: "Lançamento de 2026",
    synopsis:
      'Control Resonant é um jogo de RPG de ação em desenvolvimento e publicado pela Remedy Entertainment. É uma sequência do jogo Control, lançado em 2019, e foi lançado para macOS, PlayStation 5, Windows e Xbox Series X/S em 24 de setembro de 2026. A história acompanha Dylan Faden, um "parautilitário" com habilidades sobrenaturais que apareceu pela primeira vez como personagem secundário em Control, enquanto ele luta contra uma invasão de entidades hostis e procura por sua irmã distante, Jesse.',
  },
  {
    id: "marathon-2026",
    kind: "jogo",
    name: "Marathon (2026)",
    year: 2026,
    genres: ["Ficção científica", "Tiro"],
    info: "Lançamento de 2026",
    synopsis:
      "Marathon é um jogo de tiro em primeira pessoa desenvolvido e publicado pela Bungie. Anunciado em maio de 2023, o jogo é uma nova entrada na série original Marathon da Bungie, que começou em 1994. O novo Marathon está sendo desenvolvido como um jogo de tiro de extração multijogador com foco na jogabilidade jogador contra jogador (PvP) e na mecânica de extração de itens. Foi lançado em 5 de março de 2026 para PlayStation 5, Windows e Xbox Series X/S.",
  },
  {
    id: "gears-of-war-e-day",
    kind: "jogo",
    name: "Gears of War: E-Day",
    year: 2026,
    genres: ["Tiro"],
    info: "Lançamento de 2026",
    synopsis:
      "Gears of War: E-Day é um jogo de tiro em terceira pessoa desenvolvido pela The Coalition e publicado pela Xbox Game Studios. Como a sexta parcela principal da franquia Gears of War e ambientado 14 anos antes dos eventos do jogo original, E-Day foi lançado para Microsoft Windows e Xbox Series X/S.",
  },
  {
    id: "god-of-war-sons-of-sparta",
    kind: "jogo",
    name: "God of War Sons of Sparta",
    year: 2026,
    genres: ["Metroidvania", "Plataforma", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "God of War Sons of Sparta é um jogo eletrônico 2D dos gêneros plataforma, hack and slash e metroidvania, desenvolvido pela Santa Monica Studio e Mega Cat Studios e publicado pela Sony Interactive Entertainment. Foi lançado mundialmente em 12 de fevereiro de 2026 para PlayStation 5.",
  },
  {
    id: "harry-potter",
    kind: "serie",
    name: "Harry Potter",
    year: 2026,
    genres: ["Fantasia", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Harry Potter é uma série de televisão de fantasia desenvolvida por Francesca Gardiner para a HBO, sendo baseada na série de livros de mesmo nome de J. K. Rowling. É a segunda adaptação audiovisual dos livros, seguindo a série de filmes distribuída pela Warner Bros. Pictures, fazendo parte da franquia Wizarding World. Produzida pela HBO Entertainment, Warner Bros. Television, Brontë Film & TV e Heyday Films, é estrelada por Dominic McLaughlin como o personagem principal, com Alastair Stout como Ron Weasley e Arabella Stanton como Hermione Granger.",
  },
  {
    id: "o-cavaleiro-dos-sete-reinos",
    kind: "serie",
    name: "O Cavaleiro dos Sete Reinos",
    year: 2026,
    genres: ["Fantasia", "Aventura", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      'A Knight of the Seven Kingdoms (bra: O Cavaleiro dos Sete Reinos) é uma série de televisão norte-americana de drama e fantasia criada por Ira Parker e George R. R. Martin. É uma prequela de Game of Thrones (2011–2019), sendo a terceira série de televisão da franquia A Song of Ice and Fire de Martin. A série é baseada nas novelas de Tales of Dunk and Egg e é estrelada por Peter Claffey como Sor Duncan, o Alto, o cavaleiro andante titular, e Dexter Sol Ansell como o príncipe Aegon Targaryen ("Egg").',
  },
  {
    id: "blade-runner-2099",
    kind: "serie",
    name: "Blade Runner 2099",
    year: 2026,
    genres: ["Ficção científica"],
    info: "Lançamento de 2026",
    synopsis:
      'Blade Runner 2099 é uma minissérie de ficção científica norte-americana criada por Silka Luisa para o Amazon Prime Video. É um série da franquia Blade Runner, sendo sequência dos filmes Blade Runner (1982) e Blade Runner 2049 (2017). A franquia é baseada no romance de Philip K. Dick de 1968 "Do Androids Dream of Electric Sheep?".',
  },
  {
    id: "magnum",
    kind: "serie",
    name: "Magnum",
    year: 2026,
    genres: ["Super-heróis", "Comédia", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Wonder Man (bra: Magnum; prt: Wonder Man) é uma minissérie estadunidense criada para o Disney+ por Destin Daniel Cretton e Andrew Guest, baseada no personagem de mesmo nome da Marvel Comics. Será uma das séries de televisão do Universo Cinematográfico Marvel (UCM) produzida pela Marvel Studios, compartilhando continuidade com os filmes da franquia. Guest é o showrunner. A série também é produzida pela Family Owned e Onyx Collective. A série acompanha Simon Williams, que está tentando conseguir o papel principal em um remake do filme Wonder Man, ao lado de Trevor Slattery.",
  },
  {
    id: "visionquest",
    kind: "serie",
    name: "VisionQuest",
    year: 2026,
    genres: ["Super-heróis", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "VisionQuest é uma série de televisão estadunidense criada por Terry Matalas para o Disney+, baseada no personagem Visão, da Marvel Comics. É um spin-off da série WandaVision (2021) e será a décima oitava série de televisão do Universo Cinematográfico Marvel (MCU) produzida pela Marvel Studios, por meio de seu selo Marvel Television. A série compartilha continuidade com os filmes da franquia.",
  },
  {
    id: "lanterns",
    kind: "serie",
    name: "Lanterns",
    year: 2026,
    genres: ["Super-heróis", "Ficção científica", "Mistério", "Ação", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Lanterns é uma série de televisão estadunidense baseada nas produções de quadrinhos da DC Comics, apresentando os Lanternas Verdes Hal Jordan e John Stewart. Produzida pela DC Studios e pela Warner Bros. Television, será a terceira série de televisão do Universo DC (DCU). Ela apresenta Jordan e Stewart investigando juntos um mistério na Terra. Chris Mundy atua como showrunner. Kyle Chandler e Aaron Pierre, respectivamente, estrelam como Hal Jordan e John Stewart, ao lado de Kelly Macdonald.",
  },
  {
    id: "spider-noir",
    kind: "serie",
    name: "Spider-Noir",
    year: 2026,
    genres: ["Super-heróis", "Crime", "Mistério", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Spider-Noir é uma série de televisão live-action transmitida pelo canal MGM+, produzida pela Sony Pictures Television, Lord Miller Productions e Pascal Pictures, lançado 27 em maio de 2026. Dirigido por Oren Uziel e Steve Lightfoot, baseado no personagem Homem-Aranha Noir, da Marvel Comics. É a quinta série de televisão live-action do Homem-Aranha. Nicolas Cage interpreta o personagem homônimo, Cage já havia dublado o mesmo personagem nos filmes animados do Homem-Aranha Spider-Man: Into the Spider-Verse (2018) e Spider-Man: Across the Spider-Verse (2023), da Sony Pictures Animation.",
  },
  {
    id: "avatar-os-sete-refugios",
    kind: "serie",
    name: "Avatar: Os Sete Refúgios",
    year: 2026,
    genres: ["Animação", "Pós-apocalíptico", "Fantasia", "Ação", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Avatar: Seven Havens (conhecido no Brasil e Portugal como Avatar: Os Sete Refúgios) é uma série de televisão animada estadunidense de fantasia e ação criada por Michael Dante DiMartino e Bryan Konietzko para o Paramount+. É uma sequência de The Last Airbender (2005–2008) e The Legend of Korra (2012–2014). A série acompanha a Avatar Pavi e sua irmã gêmea, a Avatar Nisha, reencarnações de Korra, enquanto elas descobrem suas origens misteriosas e protegem os Sete Refúgios — cidades que se erguem como os últimos bastiões da civilização após um cataclismo global.",
  },
  {
    id: "o-segredo-de-widow-s-bay",
    kind: "serie",
    name: "O Segredo de Widow's Bay",
    year: 2026,
    genres: ["Terror", "Comédia", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Widow's Bay é uma série de televisão estadunidense de comédia de terror, criada por Katie Dippold para a Apple TV, e estrelada por Matthew Rhys, Kate O'Flynn, Kevin Carroll, Dale Dickey, Kingston Rumi Southwick e Stephen Root. A série de ficção sobrenatural se passa na fictícia cidade insular de Widow's Bay, localizada na região da Nova Inglaterra, que sofre com uma maldição secular responsável por trazer diversos males sobrenaturais à ilha. Dippold atua como showrunner e produtora executiva, enquanto Hiro Murai atua como diretor e produtor executivo.",
  },
  {
    id: "off-campus-amores-improvaveis",
    kind: "serie",
    name: "Off Campus: Amores Improváveis",
    year: 2026,
    genres: ["Romance", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Off Campus (Brasil e Portugal: Off Campus: Amores Improváveis) é uma série de televisão norte-americana de romance e drama criada por Louisa Levy para a plataforma Amazon Prime Video baseada na série de livros Off-Campus da autora canadense Elle Kennedy. A série estreou em 13 de maio de 2026.",
  },
  {
    id: "a-leste-do-eden",
    kind: "serie",
    name: "A Leste do Éden",
    year: 2026,
    genres: ["Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "East of Eden é uma futura minissérie de televisão Zoe Kazan, entrelando Florence Pugh. É uma adaptação do romance de mesmo nome de John Steinbeck de 1952.",
  },
  {
    id: "stranger-things-historias-de-85",
    kind: "serie",
    name: "Stranger Things: Histórias de 85",
    year: 2026,
    genres: ["Animação", "Terror", "Ficção científica", "Mistério", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Stranger Things: Tales from '85 (bra: Stranger Things: Histórias de 85; prt: Stranger Things: Contos de 85) é uma série de televisão animada americana de ficção científica e um spin-off de Stranger Things. Anunciada pela Netflix em abril de 2025, a produção teve produção executiva dos criadores Matt e Ross Duffer, além de Shawn Levy e Dan Cohen, da 21 Laps, Hilary Leavitt, da Upside Down Pictures, e Eric Robles com a Flying Bark Productions.",
  },
  {
    id: "stuart-nao-consegue-salvar-o-universo",
    kind: "serie",
    name: "Stuart Não Consegue Salvar o Universo",
    year: 2026,
    genres: ["Ficção científica", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Stuart Fails to Save the Universe (bra: Stuart Não Consegue Salvar o Universo) é uma série de televisão norte-americana de comédia e ficção científica criada e escrita por Chuck Lorre, Zak Penn e Bill Prady. A produção é o segundo spin-off direto da sitcom The Big Bang Theory e a quarta série de televisão da franquia, sendo estrelada por Kevin Sussman, Lauren Lapkus, Brian Posehn e John Ross Bowie.",
  },
  {
    id: "crystal-lake",
    kind: "serie",
    name: "Crystal Lake",
    year: 2026,
    genres: ["Terror", "Suspense"],
    info: "Lançamento de 2026",
    synopsis:
      "Crystal Lake é uma série de televisão americana de terror criada por Brad Caleb Kane, baseada na franquia de filmes Friday the 13th. É uma prequela do filme de 1980 e estrela Linda Cardellini no papel principal de Pamela Voorhees, com Callum Vinson como um jovem Jason Voorhees, William Catlett, Devin Kessler, Cameron Scoggins e Gwendolyn Sundstrom. Produzida pela A24, a série estreou no Peacock em 15 de outubro de 2026.",
  },
  {
    id: "jovem-sherlock",
    kind: "serie",
    name: "Jovem Sherlock",
    year: 2026,
    genres: ["Mistério", "Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Young Sherlock (no Brasil, Jovem Sherlock) é uma série de televisão britano-estadunidense de aventura e mistério de 2026, criada por Matthew Parkhill e baseada nos livros de Andy Lane, inspirados nas obras de Arthur Conan Doyle. Produzida pela Amazon MGM Studios, acompanha Sherlock Holmes em uma investigação de assassinato em Oxford. Estrelada por Hero Fiennes Tiffin, Dónal Finn e Zine Tseng, estreou no Prime Video em 4 de março de 2026 e foi renovada para uma segunda temporada.",
  },
  {
    id: "os-testamentos",
    kind: "serie",
    name: "Os Testamentos",
    year: 2026,
    genres: ["Drama", "Distopia"],
    info: "Lançamento de 2026",
    synopsis:
      "The Testaments ou Os Testamentos é uma série de televisão americana de drama distópico produzida para o Hulu, baseada no romance de 2019 The Testaments, de Margaret Atwood . Serve como continuação narrativa de The Handmaid's Tale ou O Conto da Aia (PT) (2017–2025), criada por Bruce Miller . A série estreou em 8 de abril de 2026.",
  },
  {
    id: "the-beauty",
    kind: "serie",
    name: "The Beauty",
    year: 2026,
    genres: ["Terror", "Ficção científica", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "The Beauty é uma série de televisão estadunidense de body horror e ficção científica, criada por Ryan Murphy e Matthew Hodgson. A série é baseada na história em quadrinho The Beauty de Jeremy Haun e Jason A. Hurley e estreou no FX e no FX on Hulu em 21 de janeiro de 2026. Os membros do elenco incluem Evan Peters, Anthony Ramos, Jeremy Pope, Rebecca Hall e Ashton Kutcher. Em 24 de dezembro de 2026, a FX anunciou o cancelamento da série, após sua única temporada.",
  },
  {
    id: "star-wars-maul-lorde-das-sombras",
    kind: "serie",
    name: "Star Wars: Maul – Lorde das Sombras",
    year: 2026,
    genres: ["Animação", "Ficção científica"],
    info: "Lançamento de 2026",
    synopsis:
      "Star Wars: Maul – Shadow Lord (prt: Star Wars: Maul – Senhor da Sombra; bra: Star Wars: Maul – Lorde das Sombras) é uma série televisiva animada estadunidense criada por Dave Filoni para o serviço de streaming Disney+ e exibida desde 2026.",
  },
  {
    id: "margo-esta-em-apuros",
    kind: "serie",
    name: "Margô Está em Apuros",
    year: 2026,
    genres: ["Comédia", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Margo's Got Money Troubles (br: Margô Está em Apuros) é uma série de televisão norte-americana de comédia dramática criada por David E. Kelley e baseada no romance homônimo de Rufi Thorpe. É estrelada por Elle Fanning, Nick Offerman, Michelle Pfeiffer, Greg Kinnear, Thaddea Graham, Michael Angarano e Nicole Kidman. A série estreou na Apple TV em 15 de abril de 2026, e recebeu críticas positivas. Em maio de 2026, a Apple TV+ renovou a série para uma segunda temporada.",
  },
  {
    id: "cabo-do-medo",
    kind: "serie",
    name: "Cabo do Medo",
    year: 2026,
    genres: ["Crime", "Suspense", "Romance", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Cape Fear (bra: Cabo do Medo; prt: O Cabo do Medo) é uma minissérie de televisão americana de suspense psicológico criada por Nick Antosca, baseada no romance The Executioners de John D. MacDonald e suas adaptações cinematográficas de 1962 e 1991. É produzida pela Eat the Cat, Universal Content Productions e Amblin Television. Estreou na Apple TV em 5 de junho de 2026.",
  },
  {
    id: "a-imperatriz-se-casou-novamente",
    kind: "serie",
    name: "A Imperatriz se Casou Novamente",
    year: 2026,
    genres: ["Fantasia", "Romance"],
    info: "Lançamento de 2026",
    synopsis:
      "A Imperatriz Recasada (coreano: 재혼 황후 ) é uma série de televisão sul-coreana de fantasia romântica em exibição, escrita por Yeoh Geena e Hyun Choong-yeol e dirigida por ko e Kim Chang-ju, e estrelado por Shin Min-a, Ju Ji-hoon, Lee Jong-suk e Lee Se-young.",
  },
  {
    id: "scarpetta-medica-legista",
    kind: "serie",
    name: "Scarpetta: Médica Legista",
    year: 2026,
    genres: ["Crime", "Mistério", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Scarpetta (bra: Scarpetta: Médica Legista) é uma série de televisão norte-americana de drama policial desenvolvida por Liz Sarnoff e baseada na série de livros com o mesmo nome de Patricia Cornwell. A série tem Nicole Kidman no papel principal, ainda Jamie Lee Curtis, Bobby Cannavale, Simon Baker e Ariana DeBose em papéis secundários. Kidman e Curtis são também produtoras executivas ao lado de Cornwell e Sarnoff. A série estreou no Amazon Prime Video a 11 de março de 2026.",
  },
  {
    id: "apenas-um-show-as-fitas-perdidas",
    kind: "serie",
    name: "Apenas um Show: As Fitas Perdidas",
    year: 2026,
    genres: ["Animação", "Fantasia", "Ação", "Aventura", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Regular Show: The Lost Tapes (bra: Apenas um Show: As Fitas Perdidas; prt: Regular Show: As Cassetes Perdidas) é uma série de desenho animado estadunidense criada por J. G. Quintel para o Cartoon Network. É um revival de Regular Show, dando sequência às aventuras de Mordecai e Rigby. Estreou no dia 11 de maio de 2026.",
  },
  {
    id: "sterling-point",
    kind: "serie",
    name: "Sterling Point",
    year: 2026,
    genres: ["Romance", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Sterling Point é uma série de televisão dramática criada por Megan Park, com Ella Rubin, Amélie Hoeferle e Jacob Whiteduck-Lavoie, e com um elenco de apoio composto por Daniel Quinn-Toye, Bo Bragason, Keen Ruffalo, Mabel Strachan, Missi Pyle, Jay Duplass e Jeffrey Dean Morgan. A série estreou no Amazon Prime Video a 5 de agosto de 2026, com 8 episódios. No mesmo mês, a série foi renovada para uma segunda temporada.",
  },
  {
    id: "love-story",
    kind: "serie",
    name: "Love Story",
    year: 2026,
    genres: ["Romance", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Love Story é uma série de televisão estadunidense de drama antológica criada por Connor Hines para o FX e FX on Hulu. Hines atua como produtor executivo ao lado de Ryan Murphy, Nina Jacobson, Brad Simpson, D.V. DeVincentis e Kim Rosenstock. Esta é a quinta série da franquia American Story, e estreou em 12 de fevereiro de 2026. Sua primeira temporada, intitulada Love Story: John F. Kennedy Jr.",
  },
  {
    id: "algo-horrivel-vai-acontecer",
    kind: "serie",
    name: "Algo Horrível Vai Acontecer",
    year: 2026,
    genres: ["Terror"],
    info: "Lançamento de 2026",
    synopsis:
      "Something Very Bad Is Going to Happen (bra: Algo Horrível Vai Acontecer; prt: Algo Terrível Está Prestes a Acontecer) é uma minissérie de terror norte-americana criada por Haley Z. Boston para a Netflix. Boston é showrunner e produtora executiva da série, juntamente com os irmãos Duffer. A série tem como protagonistas Camila Morrone e Adam DiMarco, como um casal de noivos cujo casamento é interrompido. Foi lançada na Netflix a 26 de março de 2026.",
  },
  {
    id: "star-detective-pretty-cure",
    kind: "serie",
    name: "Star Detective Pretty Cure!",
    year: 2026,
    genres: ["Anime"],
    info: "Lançamento de 2026",
    synopsis:
      "Meitantei Pretty Cure! (japonês: 名探偵プリキュア！, Hepburn: Meitantei Purikyua!; lit. Grande Detetive Cura Bonita), internacionalmente Star Detective Pretty Cure!, é vigésima terceira série criada pela Izumi Todo e Toei Animation pertencente à franquia japonesa Pretty Cure. A animação envolve o universo dos detetives com elementos de viagem no tempo. O título retoma o uso de ideogramas em kanji, anteriormente usado em Mahou Tsukai Pretty Cure!.",
  },
  {
    id: "rooster",
    kind: "serie",
    name: "Rooster",
    year: 2026,
    genres: ["Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Rooster é uma série de comédia americana criada por Bill Lawrence e Matt Tarses, e estrelada por Steve Carell. Estreou em 8 de março de 2026 na HBO.",
  },
  {
    id: "among-us",
    kind: "serie",
    name: "Among Us",
    year: 2026,
    genres: ["Animação", "Ficção científica", "Mistério", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Among Us é uma série de animação estadunidense de sci-fi e comédia sombria de 2026, criada por Owen Dennis e baseada no jogo homônimo da InnerSloth. Produzida pela CBS Studios e Titmouse, a trama acompanha uma tripulação que busca um impostor alienígena na nave. Estrelando Randall Park, Ashley Johnson e Elijah Wood, a animação foi anunciada em junho de 2023 e disponibilizada no Paramount+ em 5 de junho de 2026.",
  },
  {
    id: "o-roubo",
    kind: "serie",
    name: "O Roubo",
    year: 2026,
    genres: ["Crime", "Suspense"],
    info: "Lançamento de 2026",
    synopsis:
      "Steal (bra: O Roubo; prt: Steal) é uma série de televisão britânica da Amazon Prime Video estrelada por Sophie Turner, Archie Madekwe e Jacob Fortune-Lloyd. Estreou em 21 de janeiro de 2026.",
  },
  {
    id: "emergencia-radioativa",
    kind: "serie",
    name: "Emergência Radioativa",
    year: 2026,
    genres: ["Histórico", "Drama"],
    info: "Lançamento de 2026",
    synopsis:
      "Emergência Radioativa é uma minissérie brasileira de drama histórico, criada por Gustavo Lipsztein e produzida pela Gullane Entretenimento para a Netflix. Ambientada em Goiânia, seu enredo é inspirado no acidente real com o Césio-137, ocorrido na cidade em 1987. É estrelada por Johnny Massaro, Paulo Gorgulho, Bukassa Kabengele e Ana Costa, com as atuações de Tuca Andrada, Leandra Leal, Antonio Saboia, Clarissa Kiste, Emílio de Mello, Alan Rocha, Marina Merlino, Victor Salomão, William Costa nos demais personagens centrais.",
  },
  {
    id: "dragon-ball-super-beerus",
    kind: "serie",
    name: "Dragon Ball Super: Beerus",
    year: 2026,
    genres: ["Anime"],
    info: "Lançamento de 2026",
    synopsis:
      "Dragon Ball Super: Beerus (ドラゴンボール超（スーパー） ビルス, Doragon Bōru Sūpā: Birusu) é uma série de anime para televisão japonês produzido pela Toei Animation, feito em comemoração ao 70º aniversário do estúdio. Serve como remake e reboot da série de anime Dragon Ball Super, conta com uma narrativa reconstruída e animação atualizada. Estreou em 11 de outubro de 2026 na Fuji Television e em suas afiliadas da FNS.",
  },
  {
    id: "o-submarino-do-jim",
    kind: "serie",
    name: "O Submarino do Jim",
    year: 2026,
    genres: ["Animação", "Aventura", "Comédia"],
    info: "Lançamento de 2026",
    synopsis:
      "Submarine Jim (em francês: Capitaine Jim) é uma série animada de televisão francesa criado pela Frédéric Martin. A série a ser produzido pela Xilam Animation. Feita em parcerias com a France Télévisions e Super RTL. Na Suíça, a série estreou no canal RTS 1 em 11 de janeiro de 2026, e na França, a série começou a ser exibida pelo canal France 4 em 24 de agosto de 2026. No Brasil, a série estreou na Cartoon Network Brasil em 13 de abril de 2026.",
  },
  {
    id: "treasure-island",
    kind: "serie",
    name: "Treasure Island",
    year: 2026,
    genres: ["Ação", "Aventura"],
    info: "Lançamento de 2026",
    synopsis:
      "Treasure Island é uma série de televisão de ação e aventura, adaptação do romance homônimo de Robert Louis Stevenson. A série é estrelada por David Oyelowo, Tom Sweet, Jack Huston e Hayley Atwell. Produzida pela Playground Entertainment em associação com a Paramount+, a série é uma coprodução americano-britânica. A série Treasure Island é composta por seis episódios e estreou no MGM+ nos Estados Unidos em 11 de outubro de 2026 e no Paramount+ no Reino Unido e na Irlanda no dia seguinte.",
  },
];
