/** Community questions: one a day, the same for everybody, to start a conversation. */
export const COMMUNITY_QUESTIONS = [
  "Qual jogo, série ou filme você queria poder conhecer de novo pela primeira vez?",
  "Qual final te deixou sem reação?",
  "O que todo mundo ama e você não conseguiu gostar?",
  "Qual trilha sonora você ouve fora da tela?",
  "Que personagem você levaria para um jantar?",
  "Qual título merecia ser muito mais conhecido?",
  "O que você largou no meio e ainda pensa em retomar?",
  "Qual vilão você entende perfeitamente?",
  "Qual foi a última coisa que te fez virar a noite?",
  "Que adaptação ficou melhor que o original?",
  "Qual mundo fictício você visitaria nas férias?",
  "Qual episódio você mostraria para convencer alguém a ver a série?",
  "Que jogo te ensinou alguma coisa de verdade?",
  "Qual cena você sabe de cor?",
  "O que você está mais ansioso para ver ou jogar neste ano?",
  "Qual dupla de personagens tem a melhor amizade?",
  "Que título você indica para quem está começando?",
  "Qual chefe de jogo te fez quase desistir?",
  "Que série acabou cedo demais?",
  "Qual filme você já perdeu a conta de quantas vezes viu?",
  "Que história te fez chorar sem aviso?",
  "Qual é o seu título de conforto para dias ruins?",
  "Que reviravolta você não viu chegando?",
  "Qual universo merecia um jogo próprio?",
  "Que personagem secundário roubou a cena?",
  "O que você terminou recentemente e ainda está digerindo?",
  "Qual sequência superou o primeiro?",
  "Qual abertura você nunca pula?",
] as const;

export const questionOf = (day = Math.floor(Date.now() / 86_400_000)): string =>
  COMMUNITY_QUESTIONS[day % COMMUNITY_QUESTIONS.length]!;

/** An answer is a post that opens with the question, so it makes sense to whoever reads it later. */
export const answerTo = (question: string, text: string) => `${question}\n${text.trim()}`;
