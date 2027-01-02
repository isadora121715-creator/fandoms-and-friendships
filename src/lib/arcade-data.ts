import type { ScreenKind as Kind } from "./db";

/**
 * Handwritten content of the Arcade, keyed by catalog title id. Only the server reads it
 * (arcade-build.ts), so answers don't travel to the browser before the person plays.
 */

/** "Adivinhe pela sinopse": what the story is about, without naming the title. */
export const SYNOPSES: Record<string, string> = {
  // Jogos
  "detroit-become-human":
    "Três androides precisam lidar com questões sobre liberdade, humanidade e identidade em uma cidade futurista. Suas escolhas determinam o destino dos protagonistas.",
  "elden-ring":
    "Um exilado sem a graça da luz volta para juntar os fragmentos de uma relíquia quebrada e tomar o trono de uma terra governada por semideuses.",
  hades:
    "O filho do senhor do submundo tenta fugir de casa. A cada morte ele volta ao ponto de partida, com novos presentes dos deuses do Olimpo.",
  "baldurs-gate-3":
    "Um grupo de desconhecidos escapa de uma nave com um parasita na cabeça e corre contra o tempo antes de virar monstro.",
  "hollow-knight":
    "Um pequeno guerreiro silencioso desce às ruínas de um reino de insetos tomado por uma infecção.",
  stardew:
    "Cansado do trabalho no escritório, você herda a fazenda do avô e recomeça a vida em uma cidadezinha do interior.",
  "until-dawn":
    "Oito amigos voltam a uma cabana na montanha um ano depois de uma tragédia. Qualquer um deles pode morrer antes de o sol nascer.",
  "marvel-s-spider-man":
    "Um jovem herói equilibra o emprego em um laboratório, as contas atrasadas e uma nova gangue mascarada que ameaça Nova York.",
  "alan-wake-2":
    "Preso há treze anos em um lugar sombrio, um escritor tenta escapar reescrevendo a realidade, enquanto uma agente do FBI investiga mortes rituais.",
  "alien-isolation":
    "A filha de uma tripulante desaparecida procura respostas em uma estação espacial onde uma única criatura caça todos.",
  "animal-crossing-new-horizons":
    "Você se muda para uma ilha deserta, faz amizade com vizinhos bichinhos e passa os dias pescando, decorando e pagando a dívida da casa.",
  celeste:
    "Uma jovem decide escalar uma montanha misteriosa e precisa enfrentar a parte de si mesma que quer desistir.",
  control:
    "Uma mulher entra na sede de uma agência secreta em busca do irmão e vira a diretora do lugar, tomado por uma força que domina os funcionários.",
  "cyberpunk-2077":
    "Depois de um roubo dar errado, um mercenário fica com um chip experimental na cabeça, onde vive o fantasma digital de um roqueiro rebelde.",
  deathloop:
    "Um assassino acorda em uma ilha onde o mesmo dia se repete para sempre. Para sair, ele precisa eliminar oito alvos antes da meia-noite.",
  "disco-elysium":
    "Um detetive acorda de ressaca sem lembrar quem é e precisa resolver um enforcamento enquanto discute com as vozes da própria cabeça.",
  "ghost-of-tsushima":
    "Um dos últimos samurais de uma ilha invadida pelos mongóis abandona o código de honra para salvar o seu povo.",
  "god-of-war-2018":
    "Um ex-deus da guerra e o filho atravessam terras nórdicas para espalhar as cinzas da mãe do menino no pico mais alto.",
  "grand-theft-auto-v":
    "Um ladrão aposentado, um jovem das ruas e um psicopata do deserto se unem para fazer grandes assaltos em uma cidade ensolarada.",
  "horizon-zero-dawn":
    "Séculos depois do fim da civilização, uma caçadora criada fora da tribo descobre por que as máquinas parecem animais e atacam as pessoas.",
  "it-takes-two":
    "Um casal à beira do divórcio é transformado em bonecos pela tristeza da filha e precisa cooperar para voltar ao normal.",
  "red-dead-redemption-2":
    "No fim do Velho Oeste, o braço direito de um bando de foras da lei começa a duvidar do líder que o criou.",
  "resident-evil-4-2023":
    "Um agente vai a uma aldeia isolada na Espanha resgatar a filha do presidente e encontra moradores controlados por parasitas.",
  "resident-evil-village":
    "Um pai procura a filha sequestrada em um vilarejo gelado, dominado por quatro lordes monstruosos, entre eles uma condessa enorme.",
  "silent-hill-2-2024":
    "Um viúvo recebe uma carta da esposa morta e vai procurá-la em uma cidade coberta de neblina.",
  subnautica:
    "Depois da queda da nave, você precisa sobreviver em um planeta coberto por um oceano cheio de criaturas alienígenas.",
  "super-mario-odyssey":
    "Um herói bigodudo viaja pelo mundo em um navio-chapéu para impedir um casamento forçado.",
  "the-elder-scrolls-v-skyrim":
    "Um prisioneiro escapa da execução quando um dragão ataca e descobre que nasceu com o poder de absorver a alma dessas criaturas.",
  "the-last-of-us-part-i":
    "Vinte anos depois de um fungo acabar com a sociedade, um contrabandista precisa atravessar o país com uma adolescente que pode ser a cura.",
  "the-witcher-3-wild-hunt":
    "Um caçador de monstros de cabelos brancos procura a filha adotiva, perseguida por cavaleiros espectrais.",
  "uncharted-4-a-thief-s-end":
    "Aposentado e casado, um caçador de tesouros volta à ativa quando o irmão dado como morto aparece com a pista de uma colônia pirata.",
  "a-short-hike":
    "Um passarinho sobe até o topo de uma montanha só para conseguir sinal no celular.",
  spiritfarer:
    "Uma jovem barqueira e o seu gato cuidam de espíritos e se despedem deles com um abraço na hora de partir.",
  unpacking:
    "Você acompanha a vida de uma pessoa ao longo dos anos só abrindo as caixas das mudanças dela.",
  // Séries
  arcane:
    "Duas irmãs acabam em lados opostos do conflito entre uma cidade rica e brilhante e o submundo que existe embaixo dela.",
  dark: "O sumiço de crianças em uma cidadezinha alemã revela segredos de quatro famílias e uma caverna que liga épocas diferentes.",
  severance:
    "Funcionários de uma empresa misteriosa fazem uma cirurgia que separa as memórias do trabalho das memórias de casa.",
  "the-last-of-us":
    "Um homem endurecido pela perda da filha leva uma garota imune através de um país destruído por um fungo.",
  chernobyl:
    "Um cientista e um político tentam conter o maior acidente nuclear da história enquanto o governo esconde a verdade.",
  "game-of-thrones":
    "Famílias nobres disputam um trono feito de espadas, enquanto uma ameaça gelada desperta além de uma muralha.",
  "stranger-things":
    "Um menino some em uma cidade pequena nos anos 1980. Os amigos dele encontram uma garota de cabeça raspada com poderes.",
  "the-boys":
    "Super-heróis são celebridades corruptas de uma grande empresa, e um grupo de pessoas comuns resolve enfrentá-los.",
  "the-handmaid-s-tale":
    "Em um regime religioso onde quase não nascem crianças, uma mulher é obrigada a servir a um comandante e luta para rever a filha.",
  "the-mandalorian":
    "Um caçador de recompensas que nunca tira o capacete passa a proteger um bebê verde de orelhas enormes.",
  wandinha:
    "Expulsa de mais uma escola, uma adolescente sombria e de tranças vai para um internato de excluídos e investiga uma série de mortes.",
  wandavision:
    "Um casal com superpoderes vive uma vida perfeita que parece saída de séries antigas da TV, até algo começar a falhar.",
  loki: "O deus da trapaça é preso por uma agência que cuida da linha do tempo e precisa ajudar a caçar uma versão dele mesmo.",
  "la-casa-de-papel":
    "Um homem misterioso reúne ladrões com nomes de cidades para um assalto à Casa da Moeda.",
  "round-6":
    "Pessoas endividadas aceitam participar de brincadeiras infantis por um prêmio milionário. Quem perde, morre.",
  succession:
    "Os filhos de um magnata da mídia brigam entre si para decidir quem vai assumir o império do pai.",
  "the-bear":
    "Um chef de alta gastronomia volta para casa e tenta salvar a lanchonete caótica deixada pelo irmão.",
  "the-crown":
    "Os bastidores do longo reinado de uma rainha britânica, entre crises políticas e dramas de família.",
  "o-gambito-da-rainha":
    "Órfã e viciada em calmantes, uma jovem prodígio enfrenta os maiores enxadristas do mundo nos anos 1960.",
  "ted-lasso":
    "Um treinador de futebol americano otimista é contratado para comandar um time inglês de um esporte que ele não conhece.",
  "sex-education":
    "O filho tímido de uma terapeuta abre uma clínica clandestina de conselhos íntimos na escola.",
  "attack-on-titan":
    "A humanidade vive atrás de muralhas gigantes para não ser devorada. Um garoto jura vingança quando a primeira delas cai.",
  "demon-slayer-kimetsu-no-yaiba":
    "Depois de perder a família, um vendedor de carvão vira espadachim para fazer a irmã, transformada em demônio, voltar a ser humana.",
  "jujutsu-kaisen":
    "Um estudante engole um dedo amaldiçoado e passa a dividir o corpo com o rei das maldições.",
  "spy-family":
    "Um espião monta uma família falsa sem saber que a esposa é assassina e que a filha adotada lê mentes.",
  "my-hero-academia":
    "Em um mundo onde quase todos têm poderes, um garoto que nasceu sem nenhum herda a força do maior herói de todos.",
  "blue-lock":
    "Trezentos atacantes são trancados em um centro de treinamento que quer criar o goleador mais egoísta do mundo.",
  "a-casa-do-dragao":
    "Quase duzentos anos antes de uma guerra famosa, uma princesa e a melhor amiga de infância dividem um reino pela sucessão do trono.",
  yellowjackets:
    "O avião de um time feminino de futebol cai na floresta. Vinte e cinco anos depois, as sobreviventes ainda escondem o que fizeram lá.",
  "only-murders-in-the-building":
    "Três vizinhos fãs de crimes reais começam um podcast para investigar uma morte no prédio onde moram.",
  glee: "Um professor reúne alunos deslocados de uma escola de Ohio em um coral que sonha com os campeonatos.",
  "the-flash":
    "Atingido por um raio, um perito da polícia acorda do coma como o homem mais rápido do mundo.",
  "pretty-little-liars":
    "Um ano depois do sumiço da líder do grupo, quatro amigas passam a receber ameaças de alguém que assina com uma única letra.",
  "gossip-girl":
    "A vida de jovens ricos de Manhattan é exposta por uma blogueira anônima que sabe de tudo.",
  "teen-wolf":
    "Mordido na floresta, um adolescente ganha força, sentidos aguçados e um problema sério nas noites de lua cheia.",
  "cidade-invisivel":
    "Um policial ambiental descobre que personagens do folclore brasileiro vivem escondidos no Rio de Janeiro.",
  // Filmes
  "a-origem":
    "Um ladrão que rouba segredos entrando nos sonhos das pessoas recebe a missão contrária: plantar uma ideia.",
  interestelar:
    "Com a Terra ficando inabitável, um ex-piloto deixa os filhos para procurar um novo lar do outro lado de um buraco de minhoca.",
  matrix:
    "Um hacker descobre que o mundo que conhece é uma simulação criada por máquinas e precisa escolher entre duas pílulas.",
  parasita:
    "Uma família pobre se infiltra, um por um, como funcionários na casa de uma família rica.",
  corra:
    "Um fotógrafo vai conhecer os pais da namorada e percebe que há algo muito errado com os funcionários da casa.",
  titanic:
    "Um artista sem dinheiro e uma jovem da alta sociedade se apaixonam em uma viagem de navio que terminou em tragédia.",
  "o-poderoso-chefao":
    "O filho que não queria saber dos negócios da família assume o comando dela depois de um atentado contra o pai.",
  "cidade-de-deus":
    "Um garoto que sonha em ser fotógrafo cresce em meio à guerra do tráfico em um bairro do Rio de Janeiro.",
  "o-auto-da-compadecida":
    "Dois sertanejos espertos e sem dinheiro enganam padeiro, padre e cangaceiro, até prestarem contas no céu.",
  "central-do-brasil":
    "Uma mulher que escreve cartas para analfabetos viaja pelo sertão com um menino em busca do pai dele.",
  "ainda-estou-aqui":
    "Nos anos 1970, uma mãe de cinco filhos precisa se reinventar depois que o marido é levado por militares.",
  "clube-da-luta":
    "Um funcionário com insônia e um vendedor de sabonetes criam um grupo secreto em que homens trocam socos.",
  "o-sexto-sentido": "Um psicólogo infantil tenta ajudar um menino que diz ver pessoas mortas.",
  "o-show-de-truman":
    "Um vendedor de seguros começa a desconfiar que a sua vida inteira é um programa de televisão.",
  "de-volta-para-o-futuro":
    "Um adolescente vai parar em 1955 a bordo de um carro e atrapalha o primeiro encontro dos próprios pais.",
  "jurassic-park":
    "Um milionário convida cientistas para conhecer um parque com criaturas extintas há milhões de anos. Então a energia cai.",
  "forrest-gump-o-contador-de-historias":
    "Sentado em um banco, um homem simples conta como passou, sem querer, por alguns dos maiores momentos da história americana.",
  "o-iluminado":
    "Um escritor aceita cuidar de um hotel vazio durante o inverno, e o lugar começa a mexer com a cabeça dele.",
  "a-chegada":
    "Doze naves pousam pelo mundo, e uma linguista precisa aprender a conversar com os visitantes.",
  "mad-max-estrada-da-furia":
    "Em um deserto sem lei, uma motorista de caminhão foge com as esposas de um tirano e ganha a ajuda de um prisioneiro.",
  "o-diabo-veste-prada":
    "Recém-formada, uma jornalista vira assistente da editora mais temida do mundo da moda.",
  "meninas-malvadas":
    "Criada na África, uma garota entra pela primeira vez em uma escola e se infiltra no grupo das mais populares.",
  "legalmente-loira":
    "Largada pelo namorado, uma estudante de moda entra em Direito em Harvard para provar que ele estava errado.",
  "de-repente-30":
    "No aniversário de treze anos, uma menina deseja ser adulta e acorda com um apartamento, um emprego e outra vida.",
  "brilho-eterno-de-uma-mente-sem-lembrancas":
    "Depois do término, um homem descobre que a ex apagou todas as lembranças dele e decide fazer o mesmo.",
  "la-la-land-cantando-estacoes":
    "Uma atriz que serve café e um pianista de jazz se apaixonam enquanto perseguem os seus sonhos em Los Angeles.",
  "whiplash-em-busca-da-perfeicao":
    "Um jovem baterista é levado ao limite por um professor que não aceita nada menos do que genial.",
  spirited:
    "Depois que os pais viram porcos, uma menina precisa trabalhar em uma casa de banhos para espíritos.",
  "procurando-nemo":
    "Um pai superprotetor atravessa o oceano ao lado de uma amiga esquecida para resgatar o filho.",
  ratatouille:
    "Um rato com talento para a cozinha comanda, escondido, um ajudante desajeitado em um restaurante de Paris.",
  "wall-e":
    "Um robozinho compactador de lixo, sozinho na Terra, se apaixona e vai parar em uma nave com o que restou da humanidade.",
  "toy-story":
    "O brinquedo favorito de um menino perde o posto para um patrulheiro espacial que não sabe que é brinquedo.",
  shrek:
    "Um ogro só quer recuperar o seu pântano e, para isso, aceita resgatar uma princesa guardada por um dragão.",
  "viva-a-vida-e-uma-festa":
    "Um menino proibido de tocar violão vai parar na Terra dos Mortos e procura o trisavô músico.",
  encanto:
    "Em uma casa mágica na Colômbia, todos da família têm um dom especial, menos uma garota.",
  "frozen-uma-aventura-congelante":
    "Uma jovem rainha foge depois de cobrir o reino de gelo, e a irmã sai atrás dela.",
  "um-lugar-silencioso":
    "Uma família vive descalça e fala por sinais porque criaturas cegas atacam qualquer barulho.",
  "ilha-do-medo":
    "Um detetive federal investiga o sumiço de uma paciente em um hospital psiquiátrico cercado pelo mar.",
  "entre-facas-e-segredos":
    "Um escritor de mistérios morre depois da própria festa, e um detetive de sotaque curioso suspeita de toda a família.",
  "se-beber-nao-case":
    "Depois de uma despedida de solteiro em Las Vegas, três amigos acordam sem memória, sem o noivo e com um tigre no banheiro.",
  "perdido-em-marte":
    "Dado como morto pela equipe, um astronauta precisa plantar batatas para sobreviver sozinho em outro planeta.",
  gladiador:
    "Um general traído pelo novo imperador vira escravo e volta a Roma para se vingar na arena.",
};

export type Character = {
  name: string;
  kind: Kind;
  title: string;
  clues: [string, string, string];
};

/** "Quem é o personagem?": clues go from the hardest to the easiest. */
export const CHARACTERS: Character[] = [
  {
    name: "Arthur Morgan",
    kind: "jogo",
    title: "red-dead-redemption-2",
    clues: [
      "Anota e desenha tudo em um diário.",
      "Descobre que está com tuberculose.",
      "É o braço direito do bando de Dutch van der Linde.",
    ],
  },
  {
    name: "Ellie",
    kind: "jogo",
    title: "the-last-of-us-part-i",
    clues: [
      "Coleciona gibis e adora trocadilhos ruins.",
      "Tem uma mordida no braço que nunca a transformou.",
      "Atravessa os Estados Unidos com Joel.",
    ],
  },
  {
    name: "Geralt de Rívia",
    kind: "jogo",
    title: "the-witcher-3-wild-hunt",
    clues: [
      "Quase todos os cavalos dele têm o mesmo nome.",
      "Usa uma espada de aço e outra de prata.",
      "É um bruxo de cabelos brancos que caça monstros.",
    ],
  },
  {
    name: "Kratos",
    kind: "jogo",
    title: "god-of-war-2018",
    clues: [
      "Carrega cinzas grudadas na pele.",
      "Nasceu em Esparta e foi morar entre os nórdicos.",
      "Chama o filho de “garoto”.",
    ],
  },
  {
    name: "Aloy",
    kind: "jogo",
    title: "horizon-zero-dawn",
    clues: [
      "Cresceu como exilada, criada por Rost.",
      "Usa um aparelho antigo na orelha, chamado Foco.",
      "Caça máquinas com arco e flecha e tem cabelos ruivos.",
    ],
  },
  {
    name: "Nathan Drake",
    kind: "jogo",
    title: "uncharted-4-a-thief-s-end",
    clues: [
      "Leva um anel antigo pendurado no pescoço.",
      "O melhor amigo dele é Victor Sullivan, o Sully.",
      "É um caçador de tesouros que vive se pendurando em penhascos.",
    ],
  },
  {
    name: "Lara Croft",
    kind: "jogo",
    title: "rise-of-the-tomb-raider",
    clues: [
      "Herdou uma mansão enorme na Inglaterra.",
      "Sobreviveu a um naufrágio na ilha de Yamatai.",
      "É a arqueóloga mais famosa dos videogames.",
    ],
  },
  {
    name: "Leon S. Kennedy",
    kind: "jogo",
    title: "resident-evil-4-2023",
    clues: [
      "O primeiro dia dele no emprego foi um desastre.",
      "Era policial novato em Raccoon City.",
      "Vai à Espanha resgatar Ashley Graham.",
    ],
  },
  {
    name: "Zagreus",
    kind: "jogo",
    title: "hades",
    clues: [
      "Faz carinho em um cachorro de três cabeças.",
      "Volta para casa toda vez que morre.",
      "É o filho de Hades e quer sair do submundo.",
    ],
  },
  {
    name: "Link",
    kind: "jogo",
    title: "the-legend-of-zelda-ocarina-of-time-2026",
    clues: [
      "Quase nunca fala, mas grita bastante.",
      "Usa roupa verde e toca uma ocarina.",
      "Muita gente troca o nome dele pelo da princesa.",
    ],
  },
  {
    name: "Donkey Kong",
    kind: "jogo",
    title: "donkey-kong-country-tropical-freeze",
    clues: [
      "Usa só uma peça de roupa: uma gravata.",
      "Mora em uma ilha com o próprio nome.",
      "É um gorila que faz de tudo por bananas.",
    ],
  },
  {
    name: "Kirby",
    kind: "jogo",
    title: "kirby-and-the-forgotten-land",
    clues: [
      "Mora em um planeta chamado Pop Star.",
      "Copia os poderes de quem engole.",
      "É redondo, rosa e muito fofo.",
    ],
  },
  {
    name: "Samus Aran",
    kind: "jogo",
    title: "metroid-dread",
    clues: [
      "Foi criada por uma raça de alienígenas com jeito de pássaro.",
      "Muita gente achou que ela era um robô.",
      "É a caçadora de recompensas que enfrenta os Metroids.",
    ],
  },
  {
    name: "Cloud Strife",
    kind: "jogo",
    title: "final-fantasy-vii-remake-intergrade",
    clues: [
      "As lembranças dele não são tão confiáveis assim.",
      "É um ex-soldado que virou mercenário em Midgar.",
      "Tem cabelo espetado e uma espada gigante.",
    ],
  },
  {
    name: "Master Chief",
    kind: "jogo",
    title: "halo-infinite",
    clues: [
      "O nome verdadeiro dele é John.",
      "É um Spartan, de número 117.",
      "Luta de armadura verde ao lado da IA Cortana.",
    ],
  },
  {
    name: "Connor",
    kind: "jogo",
    title: "detroit-become-human",
    clues: [
      "Gosta de jogar uma moeda entre os dedos.",
      "Faz dupla com o tenente Hank Anderson.",
      "É o androide detetive da CyberLife.",
    ],
  },

  {
    name: "Onze (Eleven)",
    kind: "serie",
    title: "stranger-things",
    clues: [
      "Adora waffles congelados.",
      "O nariz dela sangra quando faz força demais.",
      "Fugiu do laboratório de Hawkins de cabeça raspada.",
    ],
  },
  {
    name: "Tyrion Lannister",
    kind: "serie",
    title: "game-of-thrones",
    clues: [
      "Diz que bebe e sabe das coisas.",
      "Foi julgado pela morte do próprio sobrinho.",
      "É o irmão mais novo de Cersei e Jaime.",
    ],
  },
  {
    name: "Arya Stark",
    kind: "serie",
    title: "game-of-thrones",
    clues: [
      "Repete uma lista de nomes antes de dormir.",
      "Treinou em Braavos para ser ninguém.",
      "A espada dela se chama Agulha.",
    ],
  },
  {
    name: "Jinx",
    kind: "serie",
    title: "arcane",
    clues: [
      "Fala com amigos que já morreram.",
      "Foi criada por Silco.",
      "Tem tranças azuis enormes e adora explosões.",
    ],
  },
  {
    name: "Capitão Pátria (Homelander)",
    kind: "serie",
    title: "the-boys",
    clues: [
      "Tem uma relação muito estranha com leite.",
      "Foi criado em laboratório pela Vought.",
      "É o líder dos Sete e usa a bandeira americana como capa.",
    ],
  },
  {
    name: "Din Djarin",
    kind: "serie",
    title: "the-mandalorian",
    clues: [
      "Quase ninguém viu o rosto dele.",
      "Pilota uma nave chamada Razor Crest.",
      "Cuida do pequeno Grogu.",
    ],
  },
  {
    name: "Wandinha Addams",
    kind: "serie",
    title: "wandinha",
    clues: [
      "Diz ter alergia a cores.",
      "Toca violoncelo e quer ser escritora.",
      "Tem uma mão chamada Mãozinha como ajudante.",
    ],
  },
  {
    name: "Barry Allen",
    kind: "serie",
    title: "the-flash",
    clues: [
      "Quando criança, viu um borrão amarelo matar a mãe.",
      "Trabalha como perito da polícia de Central City.",
      "Ficou super-rápido depois de um raio.",
    ],
  },
  {
    name: "Oliver Queen",
    kind: "serie",
    title: "arrow",
    clues: [
      "Passou anos dado como morto em uma ilha.",
      "Era um playboy milionário de Starling City.",
      "Combate o crime de capuz verde, arco e flecha.",
    ],
  },
  {
    name: "Tanjiro Kamado",
    kind: "serie",
    title: "demon-slayer-kimetsu-no-yaiba",
    clues: [
      "Tem um olfato fora do comum.",
      "Carrega a irmã em uma caixa de madeira.",
      "Usa um haori xadrez verde e preto e caça demônios.",
    ],
  },
  {
    name: "Naruto Uzumaki",
    kind: "serie",
    title: "naruto-shippuden",
    clues: [
      "O prato favorito dele é lámen.",
      "Tem uma raposa de nove caudas selada no corpo.",
      "Sonha em ser Hokage da Vila da Folha.",
    ],
  },
  {
    name: "Monkey D. Luffy",
    kind: "serie",
    title: "one-piece",
    clues: [
      "Tem uma cicatriz embaixo do olho e come sem parar.",
      "O corpo dele estica como borracha.",
      "Usa chapéu de palha e quer ser o Rei dos Piratas.",
    ],
  },
  {
    name: "Eren Yeager",
    kind: "serie",
    title: "attack-on-titan",
    clues: [
      "Ganhou uma chave do pai.",
      "Tem uma irmã de criação chamada Mikasa.",
      "Jurou acabar com todos os Titãs.",
    ],
  },
  {
    name: "Satoru Gojo",
    kind: "serie",
    title: "jujutsu-kaisen",
    clues: [
      "Adora doces e irritar os superiores.",
      "Costuma andar com os olhos cobertos.",
      "É o feiticeiro mais forte e professor de Yuji Itadori.",
    ],
  },
  {
    name: "Anya Forger",
    kind: "serie",
    title: "spy-family",
    clues: [
      "Vai muito mal nas provas.",
      "É louca por amendoim e por desenhos de espião.",
      "Lê a mente do pai espião e da mãe assassina.",
    ],
  },
  {
    name: "Professor",
    kind: "serie",
    title: "la-casa-de-papel",
    clues: [
      "Vive ajeitando os óculos.",
      "Planejou tudo por anos, em homenagem ao pai.",
      "Comanda ladrões com nomes de cidades.",
    ],
  },
  {
    name: "Joel Miller",
    kind: "serie",
    title: "the-last-of-us",
    clues: [
      "Usa um relógio quebrado.",
      "Tem um irmão chamado Tommy.",
      "Perdeu a filha Sarah e passou a proteger Ellie.",
    ],
  },
  {
    name: "Blair Waldorf",
    kind: "serie",
    title: "gossip-girl",
    clues: [
      "Sonha em ser como Audrey Hepburn.",
      "Adora macarons e tiaras.",
      "É a rainha da escola e melhor amiga de Serena.",
    ],
  },
  {
    name: "Rachel Berry",
    kind: "serie",
    title: "glee",
    clues: [
      "Coloca uma estrela dourada ao lado do próprio nome.",
      "É filha de dois pais e fã de Barbra Streisand.",
      "É a grande voz do coral New Directions.",
    ],
  },

  {
    name: "Hermione Granger",
    kind: "filme",
    title: "harry-potter-e-o-prisioneiro-de-azkaban",
    clues: [
      "Os pais dela são dentistas.",
      "Usou um Vira-Tempo para assistir a mais aulas.",
      "É a melhor aluna da Grifinória e amiga de Harry e Rony.",
    ],
  },
  {
    name: "Gandalf",
    kind: "filme",
    title: "o-senhor-dos-aneis-a-sociedade-do-anel",
    clues: [
      "Diz que nunca chega atrasado.",
      "Caiu lutando contra um Balrog.",
      "É o mago cinzento que depois volta de branco.",
    ],
  },
  {
    name: "Gollum",
    kind: "filme",
    title: "o-senhor-dos-aneis-as-duas-torres",
    clues: [
      "Come peixe cru e detesta ser enganado por hobbits.",
      "Já se chamou Sméagol.",
      "Chama o anel de “meu precioso”.",
    ],
  },
  {
    name: "Coringa",
    kind: "filme",
    title: "batman-o-cavaleiro-das-trevas",
    clues: [
      "Conta uma história diferente sobre as suas cicatrizes a cada vez.",
      "Queima uma montanha de dinheiro.",
      "É o palhaço criminoso que quer provar que Gotham é tão ruim quanto ele.",
    ],
  },
  {
    name: "Tony Stark",
    kind: "filme",
    title: "homem-de-ferro",
    clues: [
      "Tem um assistente virtual chamado J.A.R.V.I.S.",
      "Construiu a primeira armadura preso em uma caverna.",
      "É o gênio bilionário que vira o Homem de Ferro.",
    ],
  },
  {
    name: "Thanos",
    kind: "filme",
    title: "vingadores-guerra-infinita",
    clues: [
      "Adotou filhas em planetas que atacou.",
      "Acha que o universo tem gente demais.",
      "Junta seis joias e estala os dedos.",
    ],
  },
  {
    name: "Groot",
    kind: "filme",
    title: "guardioes-da-galaxia",
    clues: [
      "O vocabulário dele tem três palavras.",
      "Consegue crescer de novo a partir de um graveto.",
      "É a árvore ambulante amiga de Rocket.",
    ],
  },
  {
    name: "Miles Morales",
    kind: "filme",
    title: "homem-aranha-no-aranhaverso",
    clues: [
      "Desenha grafites com o tio.",
      "Mora no Brooklyn e muda de escola a contragosto.",
      "Conhece versões aranha de outras dimensões.",
    ],
  },
  {
    name: "Neo",
    kind: "filme",
    title: "matrix",
    clues: [
      "De dia, trabalha em uma empresa de software.",
      "No documento, o nome é Thomas Anderson.",
      "Tomou a pílula vermelha e desvia de balas.",
    ],
  },
  {
    name: "Hannibal Lecter",
    kind: "filme",
    title: "o-silencio-dos-inocentes",
    clues: [
      "É psiquiatra e muito educado.",
      "Troca informações por lembranças da agente Clarice.",
      "Ficou famoso pelo hábito de comer as vítimas.",
    ],
  },
  {
    name: "Jack Sparrow",
    kind: "filme",
    title: "piratas-do-caribe-a-maldicao-do-perola-negra",
    clues: [
      "Tem uma bússola que não aponta para o norte.",
      "Faz questão que o chamem de capitão.",
      "Quer recuperar o navio Pérola Negra.",
    ],
  },
  {
    name: "Shrek",
    kind: "filme",
    title: "shrek",
    clues: [
      "Compara a si mesmo com uma cebola.",
      "Detesta visitas no pântano.",
      "É um ogro verde casado com Fiona.",
    ],
  },
  {
    name: "Dory",
    kind: "filme",
    title: "procurando-nemo",
    clues: [
      "Diz que sabe falar baleiês.",
      "Esquece as coisas em segundos.",
      "É a peixinha azul que ajuda Marlin.",
    ],
  },
  {
    name: "Elsa",
    kind: "filme",
    title: "frozen-uma-aventura-congelante",
    clues: [
      "Passou anos trancada no quarto, de luvas.",
      "Construiu um castelo sozinha em uma montanha.",
      "É a rainha de Arendelle que controla o gelo.",
    ],
  },
  {
    name: "Miranda Priestly",
    kind: "filme",
    title: "o-diabo-veste-prada",
    clues: [
      "Nunca levanta a voz.",
      "Explica por que um suéter azul não é só um suéter azul.",
      "Comanda a revista de moda Runway.",
    ],
  },
  {
    name: "Regina George",
    kind: "filme",
    title: "meninas-malvadas",
    clues: [
      "Escreve maldades em um caderno cor-de-rosa.",
      "Come barras que engordam achando que emagrecem.",
      "Lidera as Poderosas, que usam rosa às quartas.",
    ],
  },
  {
    name: "Elle Woods",
    kind: "filme",
    title: "legalmente-loira",
    clues: [
      "Tem uma chihuahua chamada Bruiser.",
      "Ganhou um caso por saber tudo sobre permanente no cabelo.",
      "Entrou em Harvard vestida de rosa.",
    ],
  },
  {
    name: "Elphaba",
    kind: "filme",
    title: "wicked",
    clues: [
      "Tem uma irmã chamada Nessarose.",
      "Divide o quarto com Glinda na Universidade Shiz.",
      "Nasceu com a pele verde e voa de vassoura.",
    ],
  },
  {
    name: "João Grilo",
    kind: "filme",
    title: "o-auto-da-compadecida",
    clues: [
      "Inventou o enterro de um cachorro em latim.",
      "Vive de mentiras bem contadas no sertão da Paraíba.",
      "É o melhor amigo de Chicó.",
    ],
  },
  {
    name: "Capitão Nascimento",
    kind: "filme",
    title: "tropa-de-elite",
    clues: [
      "Procura um substituto porque vai ser pai.",
      "Manda os alunos pedirem para sair.",
      "Comanda uma equipe do BOPE.",
    ],
  },
  {
    name: "Ghostface",
    kind: "filme",
    title: "panico",
    clues: [
      "A pessoa por trás dele muda a cada história.",
      "Gosta de telefonar antes de aparecer.",
      "Pergunta qual é o seu filme de terror favorito.",
    ],
  },
];

export type QuizTheme =
  | "harry-potter"
  | "star-wars"
  | "marvel"
  | "dc"
  | "terra-media"
  | "westeros"
  | "stranger-things"
  | "animes"
  | "nintendo"
  | "zumbis"
  | "animacoes"
  | "musicais";
/** Question, right answer, three wrong ones. */
export type QuizQuestion = [string, string, string, string, string];

export const QUIZ: Record<QuizTheme, QuizQuestion[]> = {
  "harry-potter": [
    ["Qual é a casa de Harry em Hogwarts?", "Grifinória", "Sonserina", "Corvinal", "Lufa-Lufa"],
    [
      "Que animal é Edwiges, companheira de Harry?",
      "Uma coruja",
      "Uma gata",
      "Um sapo",
      "Uma fênix",
    ],
    [
      "De qual plataforma sai o Expresso de Hogwarts?",
      "Nove e meia",
      "Sete e meia",
      "Dez e um quarto",
      "Treze",
    ],
    [
      "Quem é o prisioneiro de Azkaban do terceiro livro?",
      "Sirius Black",
      "Remo Lupin",
      "Pedro Pettigrew",
      "Severo Snape",
    ],
    [
      "Como se chama o elfo doméstico que Harry ajuda a libertar?",
      "Dobby",
      "Monstro",
      "Winky",
      "Grampo",
    ],
    [
      "Qual feitiço cria um Patrono?",
      "Expecto Patronum",
      "Expelliarmus",
      "Wingardium Leviosa",
      "Lumos",
    ],
    ["Quantos jogadores tem um time de quadribol?", "Sete", "Cinco", "Nove", "Onze"],
    [
      "Que matéria Snape ensina quando Harry chega à escola?",
      "Poções",
      "Herbologia",
      "Transfiguração",
      "Feitiços",
    ],
    [
      "Qual é a profissão dos pais de Hermione?",
      "Dentistas",
      "Professores",
      "Médicos",
      "Advogados",
    ],
    [
      "Que criatura guarda a Pedra Filosofal e se chama Fofo?",
      "Um cão de três cabeças",
      "Um dragão",
      "Um basilisco",
      "Um trasgo",
    ],
  ],
  "star-wars": [
    [
      "Quem é o pai de Luke Skywalker?",
      "Darth Vader",
      "Obi-Wan Kenobi",
      "Imperador Palpatine",
      "Conde Dookan",
    ],
    [
      "Qual é o nome da nave de Han Solo?",
      "Millennium Falcon",
      "X-Wing",
      "Razor Crest",
      "Executor",
    ],
    ["De que espécie é Chewbacca?", "Wookiee", "Ewok", "Hutt", "Gungan"],
    ["Em que planeta Luke cresceu?", "Tatooine", "Hoth", "Naboo", "Endor"],
    ["Qual é a cor do sabre de luz de Mace Windu?", "Roxo", "Verde", "Amarelo", "Laranja"],
    [
      "Que planeta a primeira Estrela da Morte destrói?",
      "Alderaan",
      "Coruscant",
      "Kamino",
      "Mustafar",
    ],
    ["Qual é o nome verdadeiro da criança de “The Mandalorian”?", "Grogu", "Yoda", "Yaddle", "Din"],
    [
      "Quem treinou Anakin Skywalker como seu aprendiz?",
      "Obi-Wan Kenobi",
      "Yoda",
      "Qui-Gon Jinn",
      "Mace Windu",
    ],
    [
      "Quem é a aprendiz de Anakin em “The Clone Wars”?",
      "Ahsoka Tano",
      "Padmé Amidala",
      "Jyn Erso",
      "Rey",
    ],
    ["Em que lua vivem os Ewoks?", "Endor", "Yavin 4", "Jedha", "Scarif"],
  ],
  marvel: [
    [
      "De que metal fictício é feito o escudo do Capitão América?",
      "Vibranium",
      "Adamantium",
      "Uru",
      "Titânio",
    ],
    ["Quantas Joias do Infinito existem nos filmes?", "Seis", "Cinco", "Sete", "Nove"],
    ["Qual é o nome do martelo de Thor?", "Mjölnir", "Gungnir", "Rompe-Tormentas", "Excalibur"],
    ["De que país T’Challa é rei?", "Wakanda", "Sokovia", "Latvéria", "Genosha"],
    [
      "Quem cria o vilão Ultron em “Vingadores: Era de Ultron”?",
      "Tony Stark e Bruce Banner",
      "Hank Pym",
      "Nick Fury",
      "Howard Stark",
    ],
    [
      "Qual é a profissão de Matt Murdock, o Demolidor?",
      "Advogado",
      "Jornalista",
      "Médico",
      "Professor",
    ],
    ["Como se chama a tia de Peter Parker?", "May", "Jane", "Gwen", "Mary"],
    [
      "O que Groot sempre responde?",
      "Eu sou Groot",
      "Nós somos Groot",
      "Groot é forte",
      "Olá, Rocket",
    ],
    [
      "Qual é o nome verdadeiro da Viúva Negra?",
      "Natasha Romanoff",
      "Wanda Maximoff",
      "Carol Danvers",
      "Maria Hill",
    ],
    [
      "Qual filme abriu o Universo Cinematográfico da Marvel?",
      "Homem de Ferro",
      "Thor",
      "Os Vingadores",
      "Hulk",
    ],
  ],
  dc: [
    [
      "Em que cidade o Batman combate o crime?",
      "Gotham",
      "Metrópolis",
      "Central City",
      "Star City",
    ],
    ["Qual é o planeta natal do Superman?", "Krypton", "Oa", "Thanagar", "Apokolips"],
    ["Como se chama o mordomo de Bruce Wayne?", "Alfred", "Lucius", "James", "Edwin"],
    [
      "Qual é o nome do protagonista da série “The Flash”, de 2014?",
      "Barry Allen",
      "Wally West",
      "Jay Garrick",
      "Hal Jordan",
    ],
    ["Onde nasceu a Mulher-Maravilha?", "Temiscira", "Atlântida", "Nova Gênese", "Smallville"],
    ["O que dá poder aos Lanternas Verdes?", "Um anel", "Uma capa", "Um cinto", "Um capacete"],
    [
      "Qual era a profissão da Arlequina antes do crime?",
      "Psiquiatra",
      "Atriz",
      "Policial",
      "Dentista",
    ],
    ["Que pedra enfraquece o Superman?", "Kryptonita verde", "Rubi", "Esmeralda", "Obsidiana"],
    [
      "Quem interpreta o Coringa em “O Cavaleiro das Trevas”?",
      "Heath Ledger",
      "Joaquin Phoenix",
      "Jack Nicholson",
      "Jared Leto",
    ],
    [
      "Qual é o parentesco entre Supergirl e Superman?",
      "São primos",
      "São irmãos",
      "Ela é filha dele",
      "Ela é tia dele",
    ],
  ],
  "terra-media": [
    ["Quem destrói o Um Anel ao cair no fogo com ele?", "Gollum", "Frodo", "Sam", "Boromir"],
    [
      "Em que montanha o Um Anel foi forjado?",
      "Montanha da Perdição",
      "Montanha Solitária",
      "Caradhras",
      "Topo do Vento",
    ],
    ["Quantos membros tem a Sociedade do Anel?", "Nove", "Sete", "Oito", "Doze"],
    ["Qual é a arma preferida de Legolas?", "Arco e flecha", "Machado", "Lança", "Martelo"],
    ["Quem é o anão da Sociedade?", "Gimli", "Thorin", "Balin", "Dwalin"],
    ["Como se chama a terra dos hobbits?", "Condado", "Valfenda", "Rohan", "Gondor"],
    [
      "Que criatura Gandalf enfrenta em Moria?",
      "Um Balrog",
      "Um dragão",
      "Um Nazgûl",
      "Uma aranha gigante",
    ],
    ["De que reino Aragorn é herdeiro?", "Gondor", "Rohan", "Mordor", "Erebor"],
    [
      "Quem dirigiu a trilogia “O Senhor dos Anéis”?",
      "Peter Jackson",
      "Guillermo del Toro",
      "Ridley Scott",
      "Chris Columbus",
    ],
    [
      "Como se chama a aranha gigante que ataca Frodo?",
      "Laracna",
      "Ungoliant",
      "Aragogue",
      "Smaug",
    ],
  ],
  westeros: [
    [
      "Qual é o lema da Casa Stark?",
      "O inverno está chegando",
      "Ouça-me rugir",
      "Fogo e sangue",
      "Nossa é a fúria",
    ],
    ["Qual é o animal da Casa Lannister?", "Leão", "Lobo", "Veado", "Dragão"],
    ["Quem mata o Rei da Noite?", "Arya Stark", "Jon Snow", "Daenerys Targaryen", "Bran Stark"],
    ["Como se chama o lobo gigante de Jon Snow?", "Fantasma", "Verão", "Nymeria", "Ventania"],
    ["Quantos dragões Daenerys faz nascer?", "Três", "Dois", "Quatro", "Cinco"],
    [
      "Que material mata Caminhantes Brancos, além do aço valiriano?",
      "Vidro de dragão",
      "Prata",
      "Ouro",
      "Ferro",
    ],
    ["Qual é o verdadeiro nome de Hodor?", "Wylis", "Podrick", "Osha", "Jojen"],
    [
      "Quem é conhecido como Regicida?",
      "Jaime Lannister",
      "Sandor Clegane",
      "Theon Greyjoy",
      "Petyr Baelish",
    ],
    [
      "Quem escreveu os livros que deram origem à série?",
      "George R. R. Martin",
      "J. R. R. Tolkien",
      "Andrzej Sapkowski",
      "Brandon Sanderson",
    ],
    ["De que família é “A Casa do Dragão”?", "Targaryen", "Baratheon", "Tyrell", "Martell"],
  ],
  "stranger-things": [
    ["Em que cidade a história acontece?", "Hawkins", "Derry", "Riverdale", "Twin Peaks"],
    [
      "Que jogo os meninos jogam no porão?",
      "Dungeons & Dragons",
      "Banco Imobiliário",
      "Magic",
      "Detetive",
    ],
    [
      "Quem desaparece no primeiro episódio?",
      "Will Byers",
      "Mike Wheeler",
      "Dustin Henderson",
      "Lucas Sinclair",
    ],
    [
      "O que Joyce usa para falar com o filho desaparecido?",
      "Luzes de Natal",
      "Um rádio",
      "Um espelho",
      "Uma vitrola",
    ],
    ["Qual é a comida favorita de Onze?", "Waffles", "Pizza", "Sorvete", "Panquecas"],
    [
      "Onde Steve e Robin trabalham na terceira temporada?",
      "Em uma sorveteria",
      "Em um cinema",
      "Em uma pizzaria",
      "Em um fliperama",
    ],
    [
      "Que música salva Max na quarta temporada?",
      "Running Up That Hill",
      "Thriller",
      "Africa",
      "Take On Me",
    ],
    [
      "Quem é o vilão que persegue adolescentes na quarta temporada?",
      "Vecna",
      "Demogorgon",
      "Billy",
      "Dr. Owens",
    ],
    [
      "Como os meninos chamam a dimensão sombria?",
      "Mundo Invertido",
      "Mundo das Sombras",
      "Outro Lado",
      "Além",
    ],
    ["Que instrumento Eddie Munson toca?", "Guitarra", "Bateria", "Teclado", "Violino"],
  ],
  animes: [
    [
      "Que animal está selado dentro de Naruto?",
      "Uma raposa de nove caudas",
      "Um lobo",
      "Um dragão",
      "Um tigre",
    ],
    [
      "Como se chama o bando de Luffy em “One Piece”?",
      "Piratas do Chapéu de Palha",
      "Piratas do Barba Branca",
      "Piratas do Ruivo",
      "Piratas do Coração",
    ],
    [
      "Quantas Esferas do Dragão são necessárias para chamar Shenlong?",
      "Sete",
      "Cinco",
      "Seis",
      "Nove",
    ],
    [
      "Quem é o espadachim de três espadas em “One Piece”?",
      "Roronoa Zoro",
      "Sanji",
      "Usopp",
      "Brook",
    ],
    ["Qual é o nome da irmã de Tanjiro?", "Nezuko", "Mitsuri", "Shinobu", "Kanao"],
    [
      "Em “Attack on Titan”, como se chama a muralha mais externa?",
      "Maria",
      "Rose",
      "Sina",
      "Ymir",
    ],
    [
      "Qual é o nome do herói que passa o poder a Izuku Midoriya?",
      "All Might",
      "Endeavor",
      "Hawks",
      "Eraser Head",
    ],
    ["Que esporte é o tema de “Haikyu!!”?", "Vôlei", "Basquete", "Beisebol", "Tênis"],
    [
      "Em “Jujutsu Kaisen”, de quem são os dedos que Yuji engole?",
      "Ryomen Sukuna",
      "Mahito",
      "Suguru Geto",
      "Jogo",
    ],
    [
      "Frieren vive muito mais que os amigos porque é de qual raça?",
      "Elfa",
      "Anã",
      "Demônia",
      "Humana",
    ],
  ],
  nintendo: [
    ["Como se chama o irmão do Mario?", "Luigi", "Wario", "Toad", "Yoshi"],
    ["Quem vive sequestrando a princesa Peach?", "Bowser", "Ganondorf", "Rei Dedede", "Ridley"],
    [
      "Em que reino se passa a maioria dos jogos de Zelda?",
      "Hyrule",
      "Reino do Cogumelo",
      "Kanto",
      "Inkópolis",
    ],
    ["Qual é o tipo do Pikachu?", "Elétrico", "Fogo", "Normal", "Fada"],
    [
      "Em “Mario Kart”, qual casco persegue quem está em primeiro lugar?",
      "O azul",
      "O verde",
      "O amarelo",
      "O preto",
    ],
    [
      "Qual é o nome da espada lendária de Link?",
      "Master Sword",
      "Buster Sword",
      "Excalibur",
      "Lâmina do Caos",
    ],
    [
      "Quem é o guaxinim que cobra as dívidas em “Animal Crossing”?",
      "Tom Nook",
      "K.K. Slider",
      "Isabelle",
      "Blathers",
    ],
    ["O que Mario vira ao comer um cogumelo vermelho?", "Maior", "Invisível", "Voador", "De metal"],
    [
      "Que criador da Nintendo inventou Mario e Zelda?",
      "Shigeru Miyamoto",
      "Hideo Kojima",
      "Satoru Iwata",
      "Masahiro Sakurai",
    ],
    [
      "Qual é o nome do chapéu que acompanha Mario em “Odyssey”?",
      "Cappy",
      "Fludd",
      "Toadette",
      "Navi",
    ],
  ],
  zumbis: [
    [
      "Qual empresa criou o T-vírus em “Resident Evil”?",
      "Umbrella",
      "Shinra",
      "Aperture",
      "Vault-Tec",
    ],
    [
      "Que tipo de organismo causa a pandemia de “The Last of Us”?",
      "Um fungo",
      "Um vírus",
      "Uma bactéria",
      "Um parasita alienígena",
    ],
    [
      "Como são chamados os infectados cegos que se guiam pelo som em “The Last of Us”?",
      "Estaladores",
      "Corredores",
      "Caminhantes",
      "Gritadores",
    ],
    [
      "Em que cidade fictícia começa a história de “Resident Evil 2”?",
      "Raccoon City",
      "Silent Hill",
      "Hawkins",
      "Bright Falls",
    ],
    [
      "Quem procura o irmão Chris em “Resident Evil 2”?",
      "Claire Redfield",
      "Jill Valentine",
      "Ada Wong",
      "Rebecca Chambers",
    ],
    [
      "Que gigante de sobretudo persegue Leon na delegacia?",
      "Mr. X",
      "Nemesis",
      "Jack Baker",
      "Pyramid Head",
    ],
    [
      "Que grupo de “The Last of Us” quer criar uma vacina?",
      "Vaga-lumes",
      "Lobos",
      "Serafitas",
      "Caçadores",
    ],
    ["Que família recebe Ethan em “Resident Evil 7”?", "Baker", "Dimitrescu", "Spencer", "Ashford"],
    [
      "Qual é o nome da filha de Joel, que morre no começo da história?",
      "Sarah",
      "Tess",
      "Riley",
      "Marlene",
    ],
    [
      "Que monstro persegue Jill Valentine em “Resident Evil 3”?",
      "Nemesis",
      "Mr. X",
      "Lady Dimitrescu",
      "Pyramid Head",
    ],
  ],
  animacoes: [
    [
      "Como se chama o dono de Woody e Buzz no primeiro “Toy Story”?",
      "Andy",
      "Sid",
      "Bonnie",
      "Al",
    ],
    [
      "Que tipo de peixe é Nemo?",
      "Peixe-palhaço",
      "Baiacu",
      "Cirurgião-patela",
      "Peixinho dourado",
    ],
    ["Quem é o irmão de Mufasa em “O Rei Leão”?", "Scar", "Zazu", "Rafiki", "Timão"],
    ["Que boneco de neve sonha com o verão?", "Olaf", "Sven", "Kristoff", "Marshmallow"],
    ["Qual é o nome do dragão de Soluço?", "Banguela", "Tempestade", "Fagulha", "Batatão"],
    [
      "Que planta “WALL·E” encontra dentro de um sapato?",
      "Uma mudinha verde",
      "Um cacto",
      "Uma rosa",
      "Um girassol",
    ],
    ["Qual é o nome do rato cozinheiro de “Ratatouille”?", "Remy", "Emile", "Linguini", "Gusteau"],
    ["De quem não se fala em “Encanto”?", "Bruno", "Camilo", "Félix", "Antonio"],
    [
      "Que estúdio fez “A Viagem de Chihiro”?",
      "Studio Ghibli",
      "Toei Animation",
      "Madhouse",
      "Pixar",
    ],
    ["Quem acompanha Moana na viagem pelo mar?", "Maui", "Tamatoa", "Te Fiti", "Tui"],
  ],
  musicais: [
    ["Que grupo é a trilha sonora de “Mamma Mia!”?", "ABBA", "Bee Gees", "Queen", "Roxette"],
    ["Quem é o par de Sandy em “Grease”?", "Danny Zuko", "Kenickie", "Troy Bolton", "Tony Manero"],
    [
      "Em “High School Musical”, qual é o esporte de Troy?",
      "Basquete",
      "Futebol americano",
      "Natação",
      "Beisebol",
    ],
    [
      "Que cor de sapatos Dorothy usa no filme “O Mágico de Oz”?",
      "Vermelhos",
      "Prateados",
      "Azuis",
      "Verdes",
    ],
    ["Em “Wicked”, qual é o nome da Bruxa Boa?", "Glinda", "Elphaba", "Nessarose", "Dorothy"],
    [
      "Quem é o personagem de Hugh Jackman em “O Rei do Show”?",
      "P. T. Barnum",
      "Jean Valjean",
      "Phillip Carlyle",
      "Willy Wonka",
    ],
    [
      "“Bohemian Rhapsody” conta a história de qual vocalista?",
      "Freddie Mercury",
      "Elton John",
      "David Bowie",
      "Mick Jagger",
    ],
    [
      "O que Jean Valjean roubou antes de ser preso em “Os Miseráveis”?",
      "Um pão",
      "Um cavalo",
      "Um relógio",
      "Um castiçal",
    ],
    ["Qual é a profissão de Sweeney Todd?", "Barbeiro", "Padeiro", "Alfaiate", "Açougueiro"],
    [
      "Que dupla estrela “La La Land”?",
      "Emma Stone e Ryan Gosling",
      "Anne Hathaway e Hugh Jackman",
      "Lady Gaga e Bradley Cooper",
      "Amanda Seyfried e Dominic Cooper",
    ],
  ],
};

/** "Linha do tempo": release years the catalog doesn't have (first release; series, the premiere). */
export const YEARS: Record<string, number> = {
  "age-of-empires-iv": 2021,
  "alan-wake-2": 2023,
  "alien-isolation": 2014,
  "amnesia-the-dark-descent": 2010,
  "animal-crossing-new-horizons": 2020,
  "borderlands-3": 2019,
  celeste: 2018,
  "cities-skylines": 2015,
  control: 2019,
  "crusader-kings-iii": 2020,
  "cyberpunk-2077": 2020,
  deathloop: 2021,
  "destiny-2": 2017,
  "diablo-iv": 2023,
  "disco-elysium": 2019,
  "divinity-original-sin-2": 2017,
  "doom-eternal": 2020,
  "dragon-age-inquisition": 2014,
  "dragon-s-dogma-2": 2024,
  "fallout-4": 2015,
  "far-cry-6": 2021,
  "final-fantasy-xvi": 2023,
  "final-fantasy-vii-rebirth": 2024,
  "forza-horizon-5": 2021,
  "gears-5": 2019,
  "ghost-of-tsushima": 2020,
  "god-of-war-ragnarok": 2022,
  "grand-theft-auto-v": 2013,
  "halo-infinite": 2021,
  "horizon-forbidden-west": 2022,
  "horizon-zero-dawn": 2017,
  "infamous-second-son": 2014,
  "it-takes-two": 2021,
  "kingdom-come-deliverance": 2018,
  "mario-kart-8-deluxe": 2017,
  "marvel-s-spider-man-miles-morales": 2020,
  "metro-exodus": 2019,
  "metroid-dread": 2021,
  "middle-earth-shadow-of-mordor": 2014,
  "ori-and-the-will-of-the-wisps": 2020,
  outlast: 2013,
  "outlast-2": 2017,
  "overcooked-2": 2018,
  "planet-zoo": 2019,
  "red-dead-redemption-2": 2018,
  "resident-evil-7-biohazard": 2017,
  "resident-evil-village": 2021,
  "rise-of-the-tomb-raider": 2015,
  "shadow-of-the-tomb-raider": 2018,
  "sid-meier-s-civilization-vi": 2016,
  soma: 2015,
  spiritfarer: 2020,
  "star-wars-jedi-fallen-order": 2019,
  "star-wars-jedi-survivor": 2023,
  stellaris: 2016,
  "super-mario-bros-wonder": 2023,
  "super-mario-odyssey": 2017,
  "super-smash-bros-ultimate": 2018,
  "the-callisto-protocol": 2022,
  "the-elder-scrolls-v-skyrim": 2011,
  "the-witcher-3-wild-hunt": 2015,
  "uncharted-4-a-thief-s-end": 2016,
  "uncharted-the-lost-legacy": 2017,
  unpacking: 2021,
  "xcom-2": 2016,
  "a-casa-do-dragao": 2022,
  "a-maravilhosa-sra-maisel": 2017,
  ahsoka: 2023,
  andor: 2022,
  atlanta: 2016,
  "attack-on-titan": 2013,
  barry: 2018,
  bridgerton: 2020,
  "cavaleiro-da-lua": 2022,
  chernobyl: 2019,
  "demon-slayer-kimetsu-no-yaiba": 2019,
  euphoria: 2019,
  fallout: 2024,
  "familia-soprano": 1999,
  fargo: 2014,
  fleabag: 2016,
  "game-of-thrones": 2011,
  "gen-v": 2023,
  haikyu: 2014,
  heartstopper: 2022,
  invencivel: 2021,
  "jujutsu-kaisen": 2020,
  "la-casa-de-papel": 2017,
  loki: 2021,
  mindhunter: 2017,
  "my-hero-academia": 2016,
  "naruto-shippuden": 2007,
  "o-gambito-da-rainha": 2020,
  "only-murders-in-the-building": 2021,
  ozark: 2017,
  "pretty-little-liars": 2010,
  reacher: 2022,
  "round-6": 2021,
  "sex-education": 2019,
  shogun: 2024,
  silo: 2023,
  "spy-family": 2022,
  "stranger-things": 2016,
  succession: 2018,
  "ted-lasso": 2020,
  "the-boys": 2019,
  "the-crown": 2016,
  "the-expanse": 2015,
  "the-handmaid-s-tale": 2017,
  "the-mandalorian": 2019,
  "the-white-lotus": 2021,
  "the-wire": 2002,
  "true-detective": 2014,
  "the-vampire-diaries": 2009,
  wandavision: 2021,
  wandinha: 2022,
  yellowjackets: 2021,
};
