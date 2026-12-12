// Configuração das dez fases e dos números do jogo.
// "implementada: true" = a fase existe e dá para jogar.
// "implementada: false" = fase planejada, ainda em construção.
// "referencia" = imagem de consulta em Jogos\cameraman-referencias (fora do jogo; ver docs/referencias-visuais.md).

export const VERSAO = '0.6.0';

export const BASE = {
  energiaJogador: 100,
  energiaPorMelhoria: 25,
  danoAK: 10,
  danoAKPorMelhoria: 2,          // +20% por melhoria
  resistenciaTanque: 200,
  resistenciaPorMelhoria: 50,
  vidasPorFase: 4,
  municaoInicialAK: 60,
  municaoMaximaAK: 240,
  municaoMinimaAoReaparecer: 40,
  balasCanhaoIniciais: 6,
  balasCanhaoMaximas: 20,
  balasMinimasAoReaparecer: 4,
  cadenciaAK: 0.11,              // segundos entre tiros
  danoGolpe: 30,
  alcanceGolpe: 2.8,
  intervaloGolpe: 0.45,
  danoCanhao: 70,
  raioExplosaoCanhao: 4.2,
  intervaloCanhao: 1.1,
  velocidadeJogador: 6,
  velocidadeTanque: 8.5,
  giroTanque: 2.1,
  danoAliado: 9,                 // por tiro de escopeta (somando os chumbos)
  intervaloAliado: 1.5,
  aliadoChefeMinimo: 0.3,        // o aliado não leva o chefe abaixo de 30%: o fim é do jogador
  protecaoAoReaparecer: 3,       // segundos sem levar dano depois de reaparecer
};

// Regra de reaparecer (igual em todas as fases):
// - energia do jogador volta cheia;
// - munição: fica a que tinha, com mínimo garantido (40 da AK e 4 do canhão); caixa já pega não volta;
// - tanque: volta consertado ao lado do checkpoint (desativado ou não);
// - chefe: mantém a energia que tinha (o dano feito fica);
// - perdeu as quatro vidas: a fase atual recomeça do zero, com quatro vidas.

export const FASES = [
  {
    numero: 1, referencia: 'fase-01-tv-man-roxo.jpg', implementada: true,
    chefe: 'TV Man Roxo Menor',
    resumo: 'Voa baixo, se aproxima e ataca com duas lâminas.',
    cenario: { ceu: 0x8fc4ee, nevoa: 0xa9c9a0, chao: 0x5d7a3a, caminho: 0x967854, ceuFoto: { horizonte: 0xc7cad4 } },
    inimigos: { energia: 30, velocidade: 4.2, dano: 8, maxSimultaneos: 4 },
    chefeDados: { energia: 420, dano: 15, velocidadeInvestida: 17 },
    tutorial: true,
  },
  {
    numero: 2, referencia: null, implementada: false,
    chefe: 'Cameraman na Privada',
    resumo: 'Cabeça de câmera numa privada voadora; rápido, lança dois desentupidores com espinhos.',
    cenario: { ceu: 0xa6c4de, nevoa: 0xa3bf9a, chao: 0x587436, caminho: 0x86694a },
    inimigos: { energia: 32, velocidade: 4.5, dano: 9, maxSimultaneos: 4 },
  },
  {
    numero: 3, referencia: 'fase-03-caixa-de-som-gigante.png', implementada: false,
    chefe: 'Caixa de Som Gigante',
    resumo: 'Ondas sonoras; na 2ª etapa um braço cai e vira linha elétrica (tira energia; desativa o tanque).',
    cenario: { ceu: 0x9cb8d0, nevoa: 0x9db594, chao: 0x546f33, caminho: 0x806446 },
    inimigos: { energia: 34, velocidade: 4.7, dano: 9, maxSimultaneos: 4 },
  },
  {
    numero: 4, referencia: null, implementada: false,
    chefe: 'TV Man de Cabeça Destacável',
    resumo: 'A cabeça voa sozinha, desvia de alguns tiros e tem duas torretas de laser.',
    cenario: { ceu: 0x93aec8, nevoa: 0x96ad8e, chao: 0x506a31, caminho: 0x7c6043 },
    inimigos: { energia: 36, velocidade: 4.9, dano: 10, maxSimultaneos: 5 },
  },
  {
    numero: 5, referencia: 'fase-05-tv-man-espadachim.webp', implementada: false,
    chefe: 'TV Man Espadachim',
    resumo: 'Dois emissores de laser, espada grande, ataque giratório e defesa que rebate tiros.',
    cenario: { ceu: 0xc9a98a, nevoa: 0xb3a68a, chao: 0x5a6a30, caminho: 0x86684a },
    inimigos: { energia: 38, velocidade: 5.1, dano: 10, maxSimultaneos: 5 },
  },
  {
    numero: 6, referencia: 'fase-06-gigante-das-lanternas.png', implementada: false,
    chefe: 'Gigante das Lanternas',
    resumo: 'Lanternas e quatro televisores; luz suave que atrapalha a visão e depois um soco.',
    cenario: { ceu: 0x6f7f9c, nevoa: 0x6f7d78, chao: 0x44582b, caminho: 0x6e5640 },
    inimigos: { energia: 40, velocidade: 5.3, dano: 11, maxSimultaneos: 5 },
  },
  {
    numero: 7, referencia: null, implementada: false,
    chefe: 'TV Man Transformador',
    resumo: 'Visual de caixa de som com duas espadas laser para ataques de perto.',
    cenario: { ceu: 0x8fa7bd, nevoa: 0x8ea486, chao: 0x4d652f, caminho: 0x795e43 },
    inimigos: { energia: 42, velocidade: 5.5, dano: 11, maxSimultaneos: 5 },
  },
  {
    numero: 8, referencia: null, implementada: false,
    chefe: 'Titã Cameraman',
    resumo: 'Cameraman gigante que voa, usa lança-chamas, golpe de braço e arma de disparos.',
    cenario: { ceu: 0xd4a27a, nevoa: 0xb59a7c, chao: 0x56622d, caminho: 0x83654a },
    inimigos: { energia: 44, velocidade: 5.7, dano: 12, maxSimultaneos: 5 },
  },
  {
    numero: 9, referencia: null, implementada: false,
    chefe: 'TV Man Comandante',
    resumo: 'Invoca robôs aéreos atiradores (limite de ajudantes); vencer o comandante desliga todos.',
    cenario: { ceu: 0x7d8fb0, nevoa: 0x7f9180, chao: 0x48602c, caminho: 0x735a41 },
    inimigos: { energia: 46, velocidade: 5.9, dano: 12, maxSimultaneos: 5 },
  },
  {
    numero: 10, referencia: 'fase-10-tita-speakerman.png', implementada: false,
    chefe: 'Titã Speakerman',
    resumo: 'Chefe final preto e vermelho, caixas de som e guitarra-machado que divide o campo com uma barreira.',
    cenario: { ceu: 0x5b4a5e, nevoa: 0x6b5a5a, chao: 0x403f28, caminho: 0x5e4a3a },
    inimigos: { energia: 50, velocidade: 6.1, dano: 13, maxSimultaneos: 5 },
    mensagemFinal: 'Parabéns, Theo! Você salvou a floresta!',
  },
];

export const MELHORIAS = [
  { id: 'energia', titulo: 'Mais energia', texto: '+25 de energia máxima', icone: '❤️' },
  { id: 'dano', titulo: 'AK-47 mais forte', texto: '+20% de dano por tiro', icone: '💥' },
  { id: 'tanque', titulo: 'Tanque mais resistente', texto: '+50 de resistência máxima', icone: '🛡️' },
];
