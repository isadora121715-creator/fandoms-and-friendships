import type { SeedTitle } from "./catalog-data";

// Well-known musicals, so the genre has a shelf in Filmes and Séries. Data from Wikidata and
// Wikipedia (pt). Only the server loads this file.
export const MUSICALS: (SeedTitle & { synopsis: string })[] = [
  {
    id: "la-la-land-cantando-estacoes",
    kind: "filme",
    name: "La La Land: Cantando Estações",
    year: 2016,
    genres: ["Musical", "Romance", "Comédia", "Drama"],
    info: "",
    synopsis:
      "La La Land (no Brasil, La La Land - Cantando Estações; em Portugal, La La Land: Melodia de Amor) é um filme romântico-musical estadunidense de 2016 escrito e dirigido por Damien Chazelle. Estrelado por Ryan Gosling e Emma Stone, segue a história de um pianista de jazz e uma aspirante a atriz que se conhecem e se apaixonam em Los Angeles. O título é uma referência à cidade na qual o filme é ambientado e ao termo Lalaland, que significa estar fora da realidade.",
  },
  {
    id: "o-rei-do-show",
    kind: "filme",
    name: "O Rei do Show",
    year: 2017,
    genres: ["Musical", "Biografia", "Romance", "Drama"],
    info: "",
    synopsis:
      "The Greatest Showman (bra: O Rei do Show; prt: O Grande Showman) é um filme norte-americano de 2017, do gênero drama musical e biográfico, dirigido por Michael Gracey e escrito por Jenny Bicks e Bill Condon. Estrelado por Hugh Jackman, Zac Efron, Michelle Williams, Rebecca Ferguson e Zendaya, o filme baseia-se na narrativa de P. T. Barnum sobre a criação do circo Barnum & Bailey Circus e as vidas de seus artistas. A filmagem principal teve início em Nova Iorque em novembro de 2016. O filme estreou em 8 de dezembro de 2017 numa cerimônia a bordo do RMS Queen Mary 2.",
  },
  {
    id: "mamma-mia-o-filme",
    kind: "filme",
    name: "Mamma Mia!: O Filme",
    year: 2008,
    genres: ["Musical", "Romance", "Comédia"],
    info: "",
    synopsis:
      'Mamma Mia! é um filme musical de 2008, uma adaptação ao cinema da peça musical homónima, realizado por Phyllida Lloyyd e escrito por Benny Andersson e Björn Ulvaeus. A peça foi criada uma década antes por Catherine Johnson. Tanto o filme como o musical foram baseados nas canções do grupo pop sueco ABBA que fez e faz sucesso no mundo todo. O filme, cujo título deriva da famosa canção de 1975 "Mamma Mia", foi produzido pelos Universal Studios em conjunto com a empresa de Tom Hanks Playtone e a Littlestar. Foi lançado em 3 de Julho na Grécia e em 18 de Julho nos Estados Unidos.',
  },
  {
    id: "mamma-mia-la-vamos-nos-de-novo",
    kind: "filme",
    name: "Mamma Mia! Lá Vamos Nós de Novo",
    year: 2018,
    genres: ["Musical", "Romance", "Comédia"],
    info: "",
    synopsis:
      "Mamma Mia! Here We Go Again (também conhecido como Mamma Mia! 2 ou Mamma Mia! 2: Here We Go Again; Brasil: Mamma Mia! Lá Vamos Nós de Novo / Portugal: Mamma Mia! Here We Go Again) é um filme musical de comédia romântica estadunidense, dirigido e escrito por Ol Parker, a partir de uma história de Parker, Catherine Johnson e Richard Curtis. É a continuação do filme Mamma Mia!, de 2008, baseado no musical de mesmo nome. O filme é estrelado por Meryl Streep, Lily James, Amanda Seyfried, Christine Baranski, Julie Walters, Pierce Brosnan, Colin Firth, Stellan Skarsgård, Dominic Cooper, e Cher.",
  },
  {
    id: "os-miseraveis",
    kind: "filme",
    name: "Os Miseráveis",
    year: 2012,
    genres: ["Musical", "Romance", "Drama"],
    info: "",
    synopsis:
      "Les Misérables (bra/prt: Os Miseráveis) é um filme britano-estadunidense de 2012, do gênero drama musical, dirigido por Tom Hooper para a Working Title Films, com roteiro de William Nicholson adaptado do musical Les Misérables (musical), de Alain Boublil, Claude-Michel Schönberg e Herbert Kretzmer, por sua vez baseado no romance Os Miseráveis, de Victor Hugo.",
  },
  {
    id: "chicago",
    kind: "filme",
    name: "Chicago",
    year: 2002,
    genres: ["Musical", "Comédia", "Drama"],
    info: "",
    synopsis:
      "Chicago é um filme musical comédia dramática norte-americano dirigido e coreografado por Rob Marshall, com roteiro de Bill Condon, baseado no musical de palco de 1975 com o mesmo nome, que por sua vez se originou na peça de mesmo nome de 1926. Foi lançado originalmente em 27 de dezembro de 2002 pela Miramax Films. Teve um orçamento de 40 milhões de dólares. O filme explora o tema do status de celebridade instantânea na cidade de Chicago da década de 1920.",
  },
  {
    id: "moulin-rouge-amor-em-vermelho",
    kind: "filme",
    name: "Moulin Rouge: Amor em Vermelho",
    year: 2001,
    genres: ["Musical", "Romance", "Drama"],
    info: "",
    synopsis:
      "Moulin Rouge! (bra: Moulin Rouge - Amor em Vermelho; prt: Moulin Rouge! ou Moulin Rouge) é um filme australo-estadunidense de 2001, do gênero drama musical-romântico, dirigido por Baz Luhrmann. O enredo do filme é essencialmente inspirado em três óperas/operetas: La bohème de Giacomo Puccini, La traviata de Giuseppe Verdi, e Orphée aux enfers de Jacques Offenbach (esta inspirada no mito grego antigo de Orfeu e Eurídice).",
  },
  {
    id: "grease-nos-tempos-da-brilhantina",
    kind: "filme",
    name: "Grease: Nos Tempos da Brilhantina",
    year: 1978,
    genres: ["Musical", "Juvenil", "Romance", "Comédia"],
    info: "",
    synopsis:
      "Grease (bra: Grease — Nos Tempos da Brilhantina) é um filme americano de 1978, dos gêneros comédia musical e comédia romântica baseado no musical de 1971 de mesmo nome de Jim Jacobs e Warren Casey. Escrito por Bronte Woodard e dirigido por Randal Kleiser em sua estreia no cinema, o filme retrata a vida do líder de uma gangue de greasers Danny Zuko e da australiana Sandy Olsson, que desenvolvem uma atração um pelo outro. O filme é estrelado por John Travolta como Danny, Olivia Newton-John como Sandy e Stockard Channing como Betty Rizzo, a líder das Pink Ladies.",
  },
  {
    id: "a-novica-rebelde",
    kind: "filme",
    name: "A Noviça Rebelde",
    year: 1965,
    genres: ["Musical", "Biografia", "Romance", "Comédia", "Drama"],
    info: "",
    synopsis:
      "The Sound of Music (bra: A Noviça Rebelde; prt: Música no Coração) é um filme norte-americano de 1965, dos gêneros drama, musical, romance e comédia, dirigido e produzido por Robert Wise, com roteiro de Ernest Lehman baseado no livro de memórias The Story of the Trapp Family Singers, de Maria von Trapp. É uma adaptação do musical homônimo de 1959, escrito por Howard Lindsay e Russel Crouse, com canções de Richard Rodgers e Oscar Hammerstein II, sendo que Irwin Kostal encarregou-se das passagens instrumentais.",
  },
  {
    id: "o-magico-de-oz",
    kind: "filme",
    name: "O Mágico de Oz",
    year: 1939,
    genres: ["Musical", "Fantasia", "Aventura", "Drama"],
    info: "",
    synopsis:
      "The Wizard of Oz (em Portugal, O Feiticeiro de Oz; no Brasil, O Mágico de Oz) é um filme americano do gênero fantasia e musical familiar, lançado em 1939 pela Metro-Goldwyn-Mayer, baseado no livro The Wonderful Wizard of Oz de L. Frank Baum. O filme foi parcialmente dirigido por Victor Fleming (que deixou a produção para dirigir Gone with the Wind), com a produção de Mervyn LeRoy e o roteiro escrito pelo trio Noel Langley, Florence Ryerson e Edgar Allan Woolf.",
  },
  {
    id: "mary-poppins",
    kind: "filme",
    name: "Mary Poppins",
    year: 1964,
    genres: ["Musical", "Fantasia", "Comédia"],
    info: "",
    synopsis:
      "Mary Poppins (bra/prt: Mary Poppins) é um filme estadunidense de 1964, do gênero comédia fantástico-musical, dirigido por Robert Stevenson para a Walt Disney Pictures, com roteiro de Bill Walsh e Don DaGradi baseado nos livros Mary Poppins, Mary Poppins Comes Back, Mary Poppins Opens the Door e Mary Poppins in the Park, de P. L. Travers. Dick Van Dyke, David Tomlinson e Glynis Johns são apresentados em papéis de apoio. O filme foi filmado inteiramente no Walt Disney Studios em Burbank na Califórnia, usando cenas de fundo pintadas de Londres.",
  },
  {
    id: "cantando-na-chuva",
    kind: "filme",
    name: "Cantando na Chuva",
    year: 1952,
    genres: ["Musical", "Romance", "Comédia"],
    info: "",
    synopsis:
      "Singin' in the Rain (no Brasil, Cantando na Chuva e em Portugal, Serenata à Chuva) é um filme estadunidense do gênero comédia musical, estreado em 1952, dirigido e coreografado por Gene Kelly e Stanley Donen e estrelada por Kelly, Donald O'Connor e Debbie Reynolds. A história do filme retrata o ambiente dos anos 1920s em Hollywood na transição do cinema mudo para o cinema falado. O filme ocupa a primeira colocação na Lista dos 25 Maiores Musicais Americanos de todos os tempos, idealizada pelo American Film Institute (AFI) e divulgada em 2006.",
  },
  {
    id: "hairspray-em-busca-da-fama",
    kind: "filme",
    name: "Hairspray: Em Busca da Fama",
    year: 2007,
    genres: ["Musical", "Juvenil", "Romance", "Comédia"],
    info: "",
    synopsis:
      "Hairspray é um filme norte-americano de 2007, dirigido por Adam Shankman baseado no musical da Broadway de mesmo nome de 2002, que por sua vez foi baseado no filme de 1988 do cineasta independente John Waters e de uma peça teatral de sucesso na Broadway, ambos com o mesmo nome.",
  },
  {
    id: "high-school-musical",
    kind: "filme",
    name: "High School Musical",
    year: 2006,
    genres: ["Musical", "Juvenil", "Romance", "Comédia", "Drama"],
    info: "",
    synopsis:
      "High School Musical é um telefilme musical estadunidense de 2006 produzido e exibido pelo Disney Channel como parte da programação de filmes originais do canal. O primeiro filme da série High School Musical, dirigido pelo coreógrafo e cineasta Kenny Ortega, com roteiro de Peter Barsocchini, é estrelado por Zac Efron, Vanessa Hudgens, Ashley Tisdale, Lucas Grabeel, Alyson Reed, Corbin Bleu e Monique Coleman.",
  },
  {
    id: "camp-rock",
    kind: "filme",
    name: "Camp Rock",
    year: 2008,
    genres: ["Musical", "Juvenil"],
    info: "",
    synopsis:
      "Camp Rock é um filme original do Disney Channel protagonizado por Demi Lovato, com participação dos Jonas Brothers. As músicas foram escritas por Julie Brown, Paul Brown, Regina Hicks e Karen Gist. O filme foi dirigido por Matthew Diamond e produzido por Alan Sacks. Estreou na Disney Channel americana em 20 de junho de 2008. Camp Rock foi o segundo filme original do Disney Channel (ou DCOM, Disney Channel Original Movie) a ser exibido pelo programa da ABC The Wonderful World of Disney depois da sua estreia no Disney Channel, e ficou no iTunes Store para compra digital após a sua premiere.",
  },
  {
    id: "frozen-uma-aventura-congelante",
    kind: "filme",
    name: "Frozen: Uma Aventura Congelante",
    year: 2013,
    genres: ["Musical", "Animação", "Fantasia", "Aventura", "Comédia"],
    info: "",
    synopsis:
      "Frozen (bra: Frozen - Uma Aventura Congelante ou Frozen: Uma Aventura Congelante; prt: Frozen - O Reino do Gelo ou Frozen: O Reino do Gelo) é um filme de animação musical estadunidense de 2013, o 53.º animado dos Clássicos Disney produzido pela Walt Disney Animation Studios e distribuído pela Walt Disney Pictures. Inspirado pelo conto de fadas A Rainha da Neve, de Hans Christian Andersen, narra as desventuras das irmãs reais de Arendelle.",
  },
  {
    id: "moana-um-mar-de-aventuras",
    kind: "filme",
    name: "Moana: Um Mar de Aventuras",
    year: 2016,
    genres: ["Musical", "Animação", "Ação", "Aventura", "Comédia"],
    info: "",
    synopsis:
      "Moana (prt: Vaiana; bra: Moana: Um Mar de Aventuras) é um filme de animação estadunidense de 2016, dos gêneros comédia e aventura, dirigido por John Musker e Ron Clements para a Walt Disney Animation Studios, com roteiro dos próprios diretores e ainda Jared Bush, Chris Williams, Don Hall, Pamela Ribbon, Aaron Kandell e Jordan Kandell. É o 56.º filme do estúdio e também o 3.º filme animado musical em CGI da Disney, e distribuído pela Walt Disney Pictures. O filme é estrelado pela novata Auli'i Cravalho como Moana e Dwayne Johnson como Maui.",
  },
  {
    id: "encanto",
    kind: "filme",
    name: "Encanto",
    year: 2021,
    genres: ["Musical", "Animação", "Fantasia"],
    info: "",
    synopsis:
      "Encanto é um filme estadunidense de animação digital dos gêneros fantasia e musical produzido pela Walt Disney Pictures e Walt Disney Animation Studios a ser distribuído pela Walt Disney Studios Motion Pictures. O 60.º filme produzido pelo estúdio, é dirigido por Byron Howard e Jared Bush, codirigido por Charise Castro Smith e escrito por Bush e Castro Smith com canções de Lin-Manuel Miranda.",
  },
  {
    id: "bohemian-rhapsody",
    kind: "filme",
    name: "Bohemian Rhapsody",
    year: 2018,
    genres: ["Musical", "Biografia", "Drama"],
    info: "",
    synopsis:
      "Bohemian Rhapsody é um filme de drama biográfico britânico-estadunidense de 2018 sobre Freddie Mercury, vocalista da banda de rock britânica Queen. Dirigido por Bryan Singer, escrito por Anthony McCarten e produzido por Graham King e Jim Beach, empresário da banda, o longa-metragem concentra-se em um período de quinze anos desde a formação original até sua apresentação no Live Aid, em 1985, seis anos antes da morte de Mercury. Brian May e Roger Taylor, membros originais da banda Queen, serviram como consultores.",
  },
  {
    id: "rocketman",
    kind: "filme",
    name: "Rocketman",
    year: 2019,
    genres: ["Musical", "Biografia", "Comédia", "Drama"],
    info: "",
    synopsis:
      'Rocketman é um filme musical biográfico de 2019 baseado na vida do músico Elton John. Dirigido por Dexter Fletcher e escrito por Lee Hall, é estrelado por Taron Egerton como John, com Jamie Bell, Richard Madden e Bryce Dallas Howard. O filme segue os primeiros dias de John como um prodígio na Royal Academy of Music para sua parceria musical com Bernie Taupin. O filme é intitulado após a música de 1972 de John "Rocket Man".',
  },
  {
    id: "nasce-uma-estrela",
    kind: "filme",
    name: "Nasce uma Estrela",
    year: 2018,
    genres: ["Musical", "Romance", "Drama"],
    info: "",
    synopsis:
      "A Star Is Born (bra: Nasce Uma Estrela ; prt: Assim Nasce Uma Estrela) é um filme musical de romance dramático estadunidense de 2018, dirigido e escrito por Bradley Cooper, Will Fetters e Eric Roth. É estrelado por Bradley Cooper, Lady Gaga, Sam Elliott, Andrew Dice Clay e Dave Chappelle. A Star Is Born narra a história de Jackson Maine (Cooper), um cantor de country em decadência devido ao alcoolismo, e seu envolvimento com uma jovem chamada Ally (Gaga), que ele ajuda a alcançar o estrelato na indústria musical.",
  },
  {
    id: "sweeney-todd-o-barbeiro-demoniaco-da-rua-fleet",
    kind: "filme",
    name: "Sweeney Todd: O Barbeiro Demoníaco da Rua Fleet",
    year: 2007,
    genres: ["Musical", "Terror", "Crime", "Suspense", "Romance"],
    info: "",
    synopsis:
      "Sweeney Todd: The Demon Barber of Fleet Street (br: Sweeney Todd: O Barbeiro Demoníaco da Rua Fleet / pt: Sweeney Todd, o Terrível Barbeiro de Fleet Street) é um filme britano-estadunidense de 2007, dos gêneros musical, suspense e terror, dirigido por Tim Burton, com roteiro adaptado de um musical da Broadway, cujas letras e música foram escritas por Stephen Sondheim e o libreto por Hugh Wheeler. O filme e musical foram inspirados pelo livro homônimo de Thomas Peckett Prest, publicado em 1846, Sweeney Todd ou The String of Pearls.",
  },
  {
    id: "o-fantasma-da-opera",
    kind: "filme",
    name: "O Fantasma da Ópera",
    year: 2004,
    genres: ["Musical", "Romance", "Histórico", "Drama"],
    info: "",
    synopsis:
      "The Phantom of the Opera (prt: O Fantasma da Ópera, ou O Fantasma da Ópera de Andrew Lloyd Webber; bra: O Fantasma da Ópera), ou ainda Andrew Lloyd Webber's Phantom of the Opera, é um filme britano-estadunidense de 2004, do gênero drama histórico-romântico-musical, dirigido por Joel Schumacher, com roteiro de Andrew Lloyd Webber baseado em seu musical The Phantom of the Opera, por sua vez uma adaptação do romance Le Fantôme de l'Opéra, de Gaston Leroux.",
  },
  {
    id: "amor-sublime-amor",
    kind: "filme",
    name: "Amor, Sublime Amor",
    year: 2021,
    genres: ["Musical", "Romance", "Drama"],
    info: "",
    synopsis:
      "West Side Story (mesmo título em Portugal; bra: Amor, Sublime Amor) é um filme musical de romance e drama estadunidense dirigido e coproduzido por Steven Spielberg, com roteiro de Tony Kushner e coreografia de Justin Peck. É uma adaptação do musical homônimo de 1957, de Arthur Laurents, Leonard Bernstein e Stephen Sondheim, que é vagamente baseado em Romeu e Julieta, de Shakespeare. Espera-se que o roteiro do filme se aproxime mais do roteiro da Broadway do que da adaptação de 1961 dirigida por Robert Wise e Jerome Robbins.",
  },
  {
    id: "wonka",
    kind: "filme",
    name: "Wonka",
    year: 2023,
    genres: ["Musical", "Fantasia", "Aventura", "Comédia"],
    info: "",
    synopsis:
      "Wonka (bra/prt: Wonka) é um filme de fantasia musical britano-americano dirigido por Paul King e escrito por Simon Farnaby e King. Ele serve como uma prequela do romance de 1964, Charlie and the Chocolate Factory de Roald Dahl. O filme foi lançado pela Warner Bros. em 15 de dezembro de 2023 nos Estados Unidos e é estrelado por Timothée Chalamet como Willy Wonka. O filme estreou como um sucesso de público e crítica.",
  },
  {
    id: "dreamgirls-em-busca-de-um-sonho",
    kind: "filme",
    name: "Dreamgirls: Em Busca de um Sonho",
    year: 2006,
    genres: ["Musical", "Romance", "Drama"],
    info: "",
    synopsis:
      "Dreamgirls é um drama musical norte-americano de 2006, dirigido por Bill Condon, e lançado pela DreamWorks Pictures e pela Paramount Pictures. Sendo basicamente a versão para cinema do musical homônimo de 1981 da Broadway. Venceu três prêmios Globos de Ouro em 15 de janeiro de 2007: Melhor filme - comédia ou musical, Melhor ator coadjuvante em um filme (Eddie Murphy) e Melhor atriz coadjuvante em um filme (Jennifer Hudson). Foi também o filme com mais indicações para os prêmios Oscars de 2007, com oito indicações em seis categorias, embora entre elas não estivesse a de Melhor Filme.",
  },
  {
    id: "tick-tick-boom",
    kind: "filme",
    name: "Tick, Tick... Boom!",
    year: 2021,
    genres: ["Musical", "Biografia", "Drama"],
    info: "",
    synopsis:
      'Tick, Tick... Boom! (estilizado como tick, tick... BOOM!) é um filme americano de drama musical dirigido por Lin-Manuel Miranda em sua estreia na direção de longas-metragens, baseado no musical semi-autobiográfico de mesmo nome de Jonathan Larson, autor, entre outras obras, de Rent. É estrelado por Andrew Garfield, Alexandra Shipp, Robin de Jesús, Vanessa Hudgens, Joshua Henry, MJ Rodriguez, Judith Light e Bradley Whitford. A recepção do filme no meio teatral novaiorquino foi tão significativa que o mesmo chegou a ser considerado o "Vingadores: Ultimato dos fãs da Broadway".',
  },
  {
    id: "wicked-parte-2",
    kind: "filme",
    name: "Wicked: Parte 2",
    year: 2025,
    genres: ["Musical", "Fantasia", "Comédia", "Drama"],
    info: "",
    synopsis:
      "Wicked: For Good (bra: Wicked: Parte 2; prt: Wicked: Pelo Bem) é um filme estadunidense dos gêneros fantasia, comédia dramática e musical, com direção de Jon M. Chu e roteiro de Winnie Holzman e Dana Fox. É a sequência de Wicked (2024), sendo a segunda de uma adaptação cinematográfica em duas partes do musical homônimo de Stephen Schwartz e Holzman, que por sua vez foi baseado no romance homônimo de 1995 de Gregory Maguire.",
  },
  {
    id: "guerreiras-do-k-pop",
    kind: "filme",
    name: "Guerreiras do K-Pop",
    year: 2025,
    genres: ["Musical", "Animação", "Fantasia", "Ação"],
    info: "",
    synopsis:
      "KPop Demon Hunters (bra: Guerreiras do K-Pop) é um filme de animação musical de fantasia americano de 2025 produzido pela Sony Pictures Animation e lançado pela Netflix. Foi dirigido por Maggie Kang e Chris Appelhans a partir de um roteiro que eles co-escreveram com a equipe de roteiristas Danya Jimenez e Hannah McMechan, baseado em uma história concebida por Maggie. O filme é estrelado pelas vozes de Arden Cho, Ahn Hyo-seop, May Hong, Ji-young Yoo, Yunjin Kim, Daniel Dae Kim, Ken Jeong e Lee Byung-hun.",
  },
  {
    id: "a-bela-e-a-fera",
    kind: "filme",
    name: "A Bela e a Fera",
    year: 2017,
    genres: ["Musical", "Fantasia", "Romance", "Drama"],
    info: "",
    synopsis:
      "Beauty and the Beast (bra: A Bela e a Fera; prt: A Bela e o Monstro) é um filme musical estadunidense do género fantasia romântica, dirigido por Bill Condon e escrito por Stephen Chbosky e Evan Spiliotopoulos. É uma produção da Walt Disney Pictures, baseado no conto de fadas homónimo de Jeanne-Marie Leprince de Beaumont e no filme de animação de 1991 da Disney. O elenco principal é formado por Emma Watson, Dan Stevens, Luke Evans, Kevin Kline, Josh Gad, Ewan McGregor, Stanley Tucci, Audra McDonald, Gugu Mbatha-Raw, Ian McKellen e Emma Thompson.",
  },
  {
    id: "smash",
    kind: "serie",
    name: "Smash",
    year: 2012,
    genres: ["Musical", "Drama"],
    info: "",
    synopsis:
      "Smash é uma série musical criada por Theresa Rebeck e produzida por Steven Spielberg. Estreou no dia 6 de fevereiro de 2012 na emissora americana NBC.",
  },
  {
    id: "crazy-ex-girlfriend",
    kind: "serie",
    name: "Crazy Ex-Girlfriend",
    year: 2015,
    genres: ["Musical", "Comédia", "Drama"],
    info: "",
    synopsis:
      "Crazy Ex-Girlfriend é uma série de televisão americana que estreou em 12 de outubro de 2015, pela The CW. A série foi criada por Rachel Bloom e Aline Brosh McKenna e é estrelada por Bloom no papel principal. Apesar da baixa audiência, a série acabou sendo renovada para uma segunda temporada, devido às críticas positivas e as indicações à premiações. Em 2 de abril de 2018, a emissora The CW renovou a série para uma quarta e última temporada, que consiste em 18 episódios. que estreou em 12 de outubro de 2018 e concluída em 5 de abril de 2019.",
  },
  {
    id: "zoey-e-a-sua-fantastica-playlist",
    kind: "serie",
    name: "Zoey e a sua Fantástica Playlist",
    year: 2020,
    genres: ["Musical", "Comédia", "Drama"],
    info: "",
    synopsis:
      "Zoey's Extraordinary Playlist é uma série de televisão de comédia dramática e musical norte-americana criada por Austin Winsberg que estreou em 7 de janeiro de 2020 na NBC. A série é estrelada por Jane Levy como Zoey Clarke, uma programadora de computador que descobre que tem a capacidade de ouvir os pensamentos mais íntimos das pessoas como canções. Cada episódio apresenta vários números musicais e dança que desenvolvem o enredo.",
  },
  {
    id: "schmigadoon",
    kind: "serie",
    name: "Schmigadoon!",
    year: 2021,
    genres: ["Musical", "Comédia"],
    info: "",
    synopsis:
      "Schmigadoon! é uma série de televisão via streaming de comédia musical americana criada por Cinco Paul e Ken Daurio, com todas as canções de autoria de Paul, que também atua como showrunner. A série foi ao ar na Apple TV+, estreando em 16 de julho de 2021 e sendo finalizada em 13 de agosto de 2021, contando com 6 episódios. É dirigida por Barry Sonnenfeld, com coreografia de Christopher Gattelli. A série é uma paródia e uma homenagem aos musicais da Idade de Ouro das décadas de 1940 e 1950. A série é estrelada por um elenco liderado por Cecily Strong e Keegan-Michael Key.",
  },
  {
    id: "galavant",
    kind: "serie",
    name: "Galavant",
    year: 2015,
    genres: ["Musical", "Fantasia", "Comédia"],
    info: "",
    synopsis:
      "Galavant é uma série de televisão estadunidense criada por Dan Fogelman, transmitida pela ABC desde 4 de janeiro de 2015. A segunda temporada foi confirmada em 7 de maio de 2016. Após 2 temporadas, a série foi cancelada pela ABC Studios, devido a baixa audiência.",
  },
  {
    id: "julie-and-the-phantoms",
    kind: "serie",
    name: "Julie and the Phantoms",
    year: 2020,
    genres: ["Musical", "Comédia", "Drama"],
    info: "",
    synopsis:
      'Julie and the Phantoms é uma série de televisão de comédia dramática e musical norte-americana criada por Dan Cross e David Hoge que estreou na Netflix em 10 de setembro de 2020. É uma série baseada na original brasileira Julie e os Fantasmas, produzida pela Rede Bandeirantes e a Nickelodeon Brasil em 2011. A trama gira em torno da adolescente Julie, que reencontra sua paixão pela música e pela vida enquanto ajuda os "Phantoms" — um trio de fantasmas adolescentes — a se tornarem a banda que eles nunca conseguiram ser em vida.',
  },
  {
    id: "rebelde",
    kind: "serie",
    name: "Rebelde",
    year: 2022,
    genres: ["Musical", "Juvenil", "Romance", "Drama"],
    info: "",
    synopsis:
      "Série mexicana da Netflix que retoma a novela de sucesso Rebelde. Uma nova geração de alunos chega ao colégio Elite Way School, forma uma banda e disputa a Batalha das Bandas em meio a amizades, romances e rivalidades.",
  },
  {
    id: "violetta",
    kind: "serie",
    name: "Violetta",
    year: 2012,
    genres: ["Musical", "Juvenil", "Romance"],
    info: "",
    synopsis:
      "Violetta é uma telenovela argentina coproduzida pelos grupos Disney Channel América Latina, Europa, Oriente Médio e África e pela Pol-ka Producciones, exibida entre 14 de Maio de 2012 a 6 de Fevereiro de 2015, sob três temporadas. Narra a história de Violetta (Martina Stoessel), uma adolescente musicalmente talentosa que retorna a Buenos Aires, sua cidade natal, onde descobre amizades e sua vocação pela música, após passar uma temporada na Europa. A novela obteve êxito na América Latina, Itália, Espanha, França e Israel, com recordes de audiência.",
  },
  {
    id: "sou-luna",
    kind: "serie",
    name: "Sou Luna",
    year: 2016,
    genres: ["Musical", "Juvenil", "Romance"],
    info: "",
    synopsis:
      "Soy Luna (Soy Luna (título em Portugal) ou Sou Luna (título no Brasil)) é uma telenovela argentina coproduzida pelo grupo Disney Channel América Latina e pela Pol-ka Producciones. Ao mesmo tempo que a novela foi produzida e gravada em Buenos Aires, o elenco reunia atores de parte da América Latina, além de Espanha e Itália. A sua estreia foi simultânea em toda a América Latina a 14 de março de 2016, e em Portugal a estreia ocorreu a 4 de abril de 2016. Renovada para uma segunda temporada, estreou a 17 de abril de 2017. A 14 de maio de 2017, a novela foi renovada para a sua terceira temporada.",
  },
  {
    id: "hannah-montana",
    kind: "serie",
    name: "Hannah Montana",
    year: 2006,
    genres: ["Musical", "Juvenil", "Comédia"],
    info: "",
    synopsis:
      "Hannah Montana é uma série de televisão de comédia adolescente estadunidense criada por Michael Poryes, Rich Correll e Barry O'Brien que foi ao ar no Disney Channel por quatro temporadas, entre março de 2006 e janeiro de 2011. A série gira em torno de Miley Stewart (interpretada por Miley Cyrus), uma adolescente que leva uma vida dupla como a famosa cantora pop Hannah Montana, um alter ego que ela adotou para manter o anonimato e viver uma vida normal como uma típica adolescente.",
  },
  {
    id: "brilhante-victoria",
    kind: "serie",
    name: "Brilhante Victória",
    year: 2010,
    genres: ["Musical", "Juvenil", "Comédia"],
    info: "",
    synopsis:
      "Victorious é uma série de televisão de comédia adolescente estadunidense criada por Dan Schneider que foi ao ar originalmente na Nickelodeon, estreando em 27 de março de 2010 e terminando em 2 de fevereiro de 2013, após quatro temporadas. A série gira em torno da aspirante a cantora Tori Vega (interpretada por Victoria Justice), uma adolescente que frequenta uma escola de artes cênicas chamada Hollywood Arts High School, depois de substituir sua irmã mais velha, Trina (Daniella Monet), em um espetáculo, enquanto se mete em situações hilárias diariamente.",
  },
  {
    id: "big-time-rush",
    kind: "serie",
    name: "Big Time Rush",
    year: 2009,
    genres: ["Musical", "Juvenil", "Comédia"],
    info: "",
    synopsis:
      "Big Time Rush é uma série de televisão criada por Scott Fellows e produzida pela Nickelodeon, em parceria com a Jack Mackie Pictures e a Sony Music Entertainment. A série mostra as aventuras e desventuras de Kendall Knight (Kendall Schmidt), James Diamond (James Maslow), Carlos Garcia (Carlos Pena Jr), e Logan Mitchell (Logan Henderson), quatro jogadores de hóquei de Minnesota, que são subitamente trazidos para Hollywood pelo produtor de discos Gustavo Glaucus para se tornarem a próxima boy band de sucesso mundial. A série era gravada na Paramount Studios, nos estúdios 27 e 28.",
  },
  {
    id: "nashville",
    kind: "serie",
    name: "Nashville",
    year: 2012,
    genres: ["Musical", "Comédia", "Drama"],
    info: "",
    synopsis:
      "Nashville é uma série de televisão americana que estreou nos Estados Unidos em 10 de outubro de 2012 na ABC. No Brasil é transmitida pelo Canal Sony. Em 12 de maio de 2015 a série foi renovada, para uma 4ª temporada de 21 episódios. No dia 12 de maio de 2016 a ABC cancelou oficialmente a série por conta da baixa audiência em sua última temporada. Após o cancelamento, os produtores da série começaram a procurar um novo canal tendo tentado a sua sorte com a Lionsgate (que produz a série), Hulu, Lifetime, Bravo e E!.",
  },
  {
    id: "empire-fama-e-poder",
    kind: "serie",
    name: "Empire: Fama e Poder",
    year: 2015,
    genres: ["Musical", "Drama"],
    info: "",
    synopsis:
      "Empire é uma série de televisão estadunidense, do gênero drama musical, criada por Lee Daniels e Danny Strong, e transmitida pela FOX de 7 de janeiro de 2015 a 21 de abril de 2020. Embora tenha sido filmada em Chicago, o show é ambientado em Nova Iorque. A série é centrada em uma empresa fictícia de hip hop e entretenimento, a Empire Entertainment, e o drama entre os membros da família que disputam pelo poder e controle da empresa. É estrelada por Terrence Howard, Taraji P. Henson, Bryshere Y.",
  },
  {
    id: "grease-rise-of-the-pink-ladies",
    kind: "serie",
    name: "Grease: Rise of the Pink Ladies",
    year: 2023,
    genres: ["Musical", "Juvenil", "Comédia", "Drama"],
    info: "",
    synopsis:
      "Série musical que se passa quatro anos antes do filme Grease. Quatro alunas deslocadas da Rydell High se juntam e dão origem às Pink Ladies, mudando a escola para sempre.",
  },
  {
    id: "hazbin-hotel",
    kind: "serie",
    name: "Hazbin Hotel",
    year: 2024,
    genres: ["Musical", "Animação", "Terror", "Fantasia", "Comédia"],
    info: "",
    synopsis:
      'Hazbin Hotel (bra: Hotel Hazbin; palop/prt/tls: Hazbin Hotel) é uma série de televisão israelense-americana de comédia musical animada para adultos criada por Vivienne "VivziePop" Medrano. A série gira em torno de Charlie Morningstar, princesa do Inferno, em sua busca para encontrar uma maneira de os pecadores serem "reabilitados" e permitidos entrar no Céu, através de seu "Hazbin Hotel", como uma alternativa ao "Extermínio" anual de almas pecadoras, promovido pelo Paraíso devido a superpopulação do Inferno.',
  },
  {
    id: "the-get-down",
    kind: "serie",
    name: "The Get Down",
    year: 2016,
    genres: ["Musical", "Drama"],
    info: "",
    synopsis:
      "The Get Down é uma série de televisão de drama musical americana. A história, criada por Baz Luhrmann e Stephen Adly Guirgis, se passa no South Bronx, localizado na cidade de Nova Iorque. Distribuída pela Netflix, a primeira parte da temporada lançada em 12 de agosto de 2016 e a sua segunda parte no dia 7 de abril de 2017 .",
  },
];

/** Titles that were already in the catalog and are musicals too. */
export const ALSO_MUSICAL = [
  "o-rei-leao",
  "viva-a-vida-e-uma-festa",
  "escola-de-rock",
  "a-escolha-perfeita",
  "rensga-hits",
];
