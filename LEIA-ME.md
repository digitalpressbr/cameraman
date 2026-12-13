# Batalha na Floresta (versão 0.14.1, 12/12/2026)

O jogo se chamava "Cameraman: Batalha na Floresta" até a versão 0.6.2. A pasta, o repositório e o endereço continuam `cameraman`,
para não quebrar o aplicativo já instalado nos aparelhos.

Jogo de ação em primeira pessoa para navegador de celular e tablet, deitado.
Feito com Three.js (cópia local na pasta `vendor`, nada vem da internet durante a partida).
Texturas, céu e parte dos sons são de uso livre (CC0); a lista está em `CREDITOS.md`.
Desenvolvido por Digital Press BR.

## Documentos e referências

- `docs/comando-do-jogo.md`: a especificação completa recebida em 12/12/2026.
- `docs/referencias-visuais.md`: o complemento com as referências, o resultado dos downloads e o que cada imagem mudou.
- Imagens de consulta: `C:\Users\ro_ag\Jogos\cameraman-referencias\` (fora da pasta do jogo, nunca publicadas).

## Situação das fases

| Fase | Chefe | Situação |
|---|---|---|
| 1 | TV Man Roxo Menor | **Pronta e jogável** |
| 2 | Cameraman na Privada | **Pronta e jogável** (trilho abandonado, robôs-serra) |
| 3 | Caixa de Som Gigante | **Pronta e jogável** (mata das árvores velhas, soldados-robô a pé, atiradores atrás das árvores) |
| 4 | TV Man de Cabeça Destacável | **Pronta e jogável** (ponte do riacho, tempestade que vira sol, raio na árvore, jipes capotados) |
| 5 | TV Man Espadachim | **Pronta e jogável** (floresta nevada, lago congelado que escorrega, robôs de escudo, raio que derruba a árvore sem fogo) |
| 6 | Gigante das Lanternas | Pronta (v0.21.0): vale de neve, caverna de gelo, Pé-Grande |
| 7 | TV Man Transformador | Planejada |
| 8 | Titã Cameraman | Planejada |
| 9 | TV Man Comandante | Planejada |
| 10 | Titã Speakerman | Planejada (mensagem final já configurada) |

A configuração das dez fases está em `js/config.js` (campo `implementada`).
Ao vencer a fase 6 e escolher a melhoria, o jogo avisa que a fase 7 está em construção e oferece repetir a fase.
Cada jogador tem a sua sequência: só entra numa fase quem venceu a anterior com o próprio nome.
Cada fase tem o seu desenho de caminhos em `js/mundo.js` (`DESENHOS`), a sua luz, o seu robô pequeno e o seu chefe.

## Como abrir

O jogo precisa ser aberto por um endereço `http://` ou `https://` (não abre com dois cliques no arquivo,
porque o navegador bloqueia módulos em `file://`).

**No computador (teste):** na pasta do jogo, rode `python -m http.server 8731` e abra `http://127.0.0.1:8731/`.

**No celular ou tablet:** o jogo fica dentro do aplicativo Jogos da Varanda (https://digitalpressbr.github.io/varanda/),
como o 5º jogo da lista. Quem já tem o aplicativo toca em "Atualizar" e o cartão "Batalha na Floresta" aparece.
Deitar o aparelho para jogar.

## Controles

No tanque: o canhão segue a mira; o tanque vira e anda para o lado em que o joystick aponta (para trás, dá ré).

Toque: lado esquerdo = joystick (aparece onde o dedo encostar); lado direito = arrastar para olhar e mirar;
ATIRAR (segurar = rajada; arrastar o dedo em cima dele também mira); GOLPE (bate de perto, não gasta munição);
ENTRAR/SAIR aparece perto do tanque; II = pausa.

Computador: W A S D anda, clique na tela e mouse mira, botão esquerdo ou Espaço atira,
F ou botão direito = golpe, E = tanque, P ou Esc = pausa.

## Regras escolhidas (detalhes que a especificação deixou em aberto)

- **Reaparecer (perdeu uma vida):** energia cheia; munição fica a que tinha, com um mínimo que depende da fase
  (fase 1: 40 da AK e 4 do canhão; fase 2: 36 e 3; vai caindo até 24 e 2 na fase 10);
  o tanque volta consertado ao lado do checkpoint; o chefe mantém o dano que levou, mas recupera 10% da energia total a cada vida perdida na arena; inimigos pequenos em volta somem;
  3 segundos sem levar dano.
- **Perdeu as quatro vidas:** só a fase atual recomeça do zero, com quatro vidas.
- **Checkpoints:** postes com luz no caminho (ficam verdes); na luta do chefe, o checkpoint passa a ser a entrada da arena.
- **Munição:** fica mais escassa a cada fase (tabela `municaoDaFase` em `js/config.js`). Fase 1: começa com 60 da AK e 6 do canhão,
  caixa amarela +30, caixa laranja +3, robô derrubado deixa +15 em 55% das vezes. Fase 2: 55 e 6, caixa +26 e +3, +13 em 48%.
  Fase 10: 35 e 4, caixa +15 e +2, +8 em 24%. Basta passar por cima. Caixa pega some e não volta naquela tentativa.
  A caixa só aparece quando dá para pegar: com aquela munição no máximo (240 da AK, 20 do canhão), ela fica escondida.
  O painel no alto, à direita, mostra sempre a munição da AK-47 e do canhão; a arma em uso fica destacada e pisca vermelho quando zera.
  Sem munição, o GOLPE sempre funciona. No chefe da fase 2, se a AK estiver com menos de 20 tiros quando ele desce para esfriar,
  cai um caixotinho ao lado dele.
- **Pontos:** robô derrubado a tiro = 100; com o golpe = 150; derrubado pelo aliado = 40. No fim da fase somam: chefe (1.000 + 250 por
  fase), 300 por vida que sobrou, pontaria (até 1.000, conforme a porcentagem de tiros que acertaram) e tempo (até 3.000; zera quando
  passa do tempo-alvo da fase, 7 min na fase 1 e 8 min na fase 2). O relógio só anda com o jogo rodando e para quando o chefe cai.
  Cada fase guarda o recorde do jogador (pontos e estrelas, de 1 a 3). Repetir a fase só troca o recorde se a pontuação for maior.
  O total de pontos do jogador é a soma dos recordes. "Nova partida" apaga também os recordes.
- **Aliado:** anda pelo mesmo caminho que o jogador fez (nunca atravessa árvore caída), não colide com ninguém,
  não morre. No chefe, os tiros dele param de tirar energia quando o chefe chega a 30%: o final é sempre do jogador.
- **Árvore da bifurcação:** a cada tentativa, o jogo sorteia UM dos dois caminhos para a árvore cair; o outro fica sempre livre
  (inclusive para o tanque).
- **Melhorias:** uma por fase vencida: +50 de energia máxima, +5 de dano por tiro da AK (com uma, o robô pequeno cai com 2 tiros
  em vez de 3) ou +100 de resistência do tanque. A carta mostra o antes e o depois, e o painel da fase mostra as que estão valendo.
  Jogar a mesma fase de novo deixa trocar a escolha daquela fase (não acumula duas vezes).
- **Tanque:** a pé, os robôs tiram energia do jogador; dentro do tanque, tiram resistência do tanque. Tanque com resistência
  zerada desliga, o jogador desce e continua a pé.

## O que mudou na versão 0.15.0 (fase 5)

- Fase 5 pronta: "Floresta nevada". Chão e árvores com neve, flocos caindo, três clareiras, bifurcação e arena. As fases 1 a 4 não mudaram, então o ranking não foi zerado.
- Lago congelado no caminho: em cima do gelo o jogador demora para pegar velocidade e para parar.
- Raio na bifurcação: derruba a árvore sem fogo (na neve nada queima). Um lado fecha e o outro fica livre a pé e de tanque.
- Robô de escudo (novo): soldado branco com escudo de energia azul. Com o escudo levantado o tiro da AK e o do aliado não passam, e o tiro automático não gasta bala nele. Ele baixa o escudo para mirar e atirar, e é aí que leva o tiro. O golpe de perto e o canhão valem sempre. Vale 200 pontos.
- Chefe TV Man Espadachim (2.300 de energia): anda atrás do jogador e alterna dois ataques.
  - Lasers dos ombros: duas linhas vermelhas avisam antes do tiro. Quem corre de lado escapa.
  - Giro da espada: ele levanta a espada, um círculo vermelho no chão mostra o alcance e ele vem girando, mais devagar do que o jogador corre. Só leva dano quem fica dentro do círculo.
  - Depois do giro a espada fica presa no chão: é a hora de atirar (o tiro vale 150%). Fora dessa hora o tiro vale 42%.
  - Defesa: a espada e o escudo ficam azuis e aparece "DEFESA! Pare de atirar!". O tiro da AK não tira energia e volta para o jogador (7 de dano, dá para desviar). Canhão, golpe e aliado também não tiram energia nessa hora.
  - Segunda etapa (metade da energia): anda mais rápido, dá duas salvas de laser e gira duas vezes antes de a espada prender.
- Regra de reaparecer: igual às outras fases. Na arena o jogador volta na entrada, o chefe volta a andar e recupera 10% da energia.
- Medição com jogador automático (sem tanque, com quatro melhorias): em três tentativas perdeu 2 a 3 vidas até o chefe (na fase 4 perde 3) e venceu as três; numa delas perdeu as quatro vidas no chefe e recomeçou a fase.

## O que mudou na versão 0.14.1 (reinício geral nº 3)

- Pedido do Rodrigo: com a dificuldade nova, todos recomeçam como jogador novo. `REINICIO = 3` apaga os jogadores guardados em cada aparelho (nomes, fases liberadas, melhorias, recordes; som e ajustes ficam) e a tabela `bf_ranking` foi esvaziada.
- Escada de dificuldade conferida fase a fase: energia, velocidade e dano dos robôs e energia do chefe sobem sempre da fase 1 à 10 (dano dos robôs 8, 11, 12, 13...; chefes 800, 1.200, 1.800, 2.000).

## O que mudou na versão 0.14.0 (dificuldade maior; ranking zerado, temporada 3)

- Robôs voadores mais rápidos que o jogador (antes eram mais lentos e quem andava nunca era acertado), com mais energia e mais dano; mais robôs por fase (fase 1: 20; fase 2: 30; fases 3 e 4: mais reforço pelos lados e por trás).
- O robô de lâmina continua seguindo o alvo enquanto prepara o golpe; o robô-serra volta a atacar mais depressa.
- Os robôs do caminho não somem mais quando o jogador entra na arena: quem passa correndo leva todos para a luta com o chefe.
- Robô voador que fica mais de 42 m para trás reaparece na frente do jogador.
- Chefes: mais energia e mais dano. Fora da hora certa (tonto, esfriando, cansado) o tiro vale 60%; na hora certa continua valendo 150%. O jogo avisa isso uma vez.
- Da fase 2 em diante o chefe recebe ajudantes voadores de tempos em tempos (não valem ponto) e recupera 10% da energia a cada vida que o jogador perde na arena.
- Munição mais curta: os robôs deixam cair menos. Quando o chefe para e o jogador tem menos de 40 tiros, caem dois caixotinhos perto do jogador (vale para todos os chefes).
- Os chefes das fases 3 (Caixa de Som Gigante) e 4 (TV Man de Cabeça Destacável) são modelos e lutas diferentes; conferido rodando as duas fases.
- Medição com jogador automático (sem tanque, com as melhorias que um jogador teria): na versão 0.13.0 ele perdia 0, 0, 1 e 2 a 3 vidas nas fases 1 a 4; na 0.14.0 perde 0, 0 a 1, 2 a 3 e 2 a 8. O resultado varia bastante de uma tentativa para outra, principalmente na luta com o chefe.

## O que mudou na versão 0.13.0

- O jogo passou para dentro dos Jogos da Varanda (pasta `batalha/` do site da Varanda) e deixou de ter endereço e
  aplicativo próprios. O endereço antigo (digitalpressbr.github.io/cameraman) só redireciona para a Varanda.
- "Sair do jogo" (menu e pausa) e "Voltar para os jogos" (tela de escolher o jogador) voltam para a lista de jogos.
- Jogadores, fases, melhorias, ajustes e ranking continuam os mesmos: ficam guardados no mesmo lugar do aparelho.
- Instalação e cópia para jogar sem internet agora são da Varanda; a tela INSTALAR AGORA do jogo saiu.
- **Para publicar:** subir `VERSAO` em `js/config.js`; na pasta `Jogos\aviaozinho` rodar `python montar.py` e
  `python montar_site.py` (copia este jogo para `varanda-site\batalha` e refaz o `sw.js` da Varanda); depois
  `git add -A`, `git commit` e `git push` na pasta `Jogos\varanda-site`. O `git push` desta pasta (`cameraman`) só
  guarda o código-fonte no GitHub (branch `main`); o endereço antigo é servido pela branch `redirecionar`.

## O que mudou na versão 0.12.0

- O jogo abre sempre na tela "Quem vai jogar?": cada jogador do aparelho tem um cartão com o nome, a fase, os pontos e a posição no ranking, e embaixo fica o campo do jogador novo. Quem jogou por último vem primeiro.
- A escolha vale enquanto o jogo estiver aberto. Se o jogo recarregar sozinho para se atualizar, não pergunta de novo. "Sair do jogo" encerra a escolha: ao voltar, pergunta o jogador.
- O ranking fica sempre à vista: painel com os 5 primeiros na escolha do jogador e no menu, faixa no canto de baixo nas outras telas (fases, pausa, ajustes, pontos, melhoria) e uma linha debaixo dos pontos durante a partida.
- Com o aparelho em pé o painel some, para sobrar espaço para escrever o nome.

## O que mudou na versão 0.11.0

- Fase 4, "Ponte do riacho", com 44 robôs e o chefe TV Man de Cabeça Destacável.
- Clima (`js/clima.js`): a fase começa com chuva, a tempestade fecha o céu com relâmpagos ao longe e, depois da ponte, a chuva para e o sol aparece na arena. O relâmpago é um clarão único que apaga devagar, sem pisca-pisca. O chão fica mais escuro enquanto chove.
- Raio: na fase 4, um raio cai na árvore da bifurcação no lugar da bola de fogo. Com a chuva, o fogo dura pouco. A árvore fecha um dos dois lados (sorteado) e o outro fica livre a pé e de tanque.
- Ponte: o riacho corta o caminho e só dá para atravessar pela ponte de madeira, a pé ou de tanque.
- Jipe capotado (`js/modelos4.js`), com os pneus para cima: é barreira para o jogador, o tanque, os soldados e os lasers inimigos. O jogador atira por cima dele; bala que bate na lataria solta faísca.
- Chefe da fase 4: anda com a cabeça no corpo e dispara as duas torretas; depois a cabeça se solta, voa, desvia de um tiro de vez em quando e mira com duas linhas vermelhas antes de cada disparo. Depois de três rajadas ela cansa, desce e fica parada: é a hora de atirar. Na metade da energia fica mais rápida e dá duas salvas. Ao perder uma vida, o chefe continua com a energia que tinha e a cabeça volta para o corpo.
- Neve (preparada para a fase 5): chão e árvores com neve, flocos caindo, capim ralo. Na neve nada pega fogo: o raio só derruba a árvore. As árvores continuam verdes por baixo da neve.
- As fases 1, 2 e 3 não mudaram de dificuldade.

## O que mudou na versão 0.10.0

- Fase 3 pronta: "Mata das árvores velhas", manhã nublada, três clareiras com árvores grossas, bifurcação e arena.
- Inimigos de corpo inteiro (`js/modelos3.js`), além dos voadores das fases 1 e 2, que agora se alternam:
  - soldado-robô: vem andando pelo caminho, para, mira (uma linha vermelha avisa) e dispara 2 lasers lentos;
  - atirador: fica atrás de uma árvore grossa, sempre do lado oposto ao do jogador. O tronco segura os tiros da AK e do canhão.
    Para acertar, o jogador dá a volta na árvore (o robô gira mais devagar) ou espera ele sair para atirar.
- Pontos: soldado 150, atirador 200 (voador continua 100).
- Chefe Caixa de Som Gigante (1.400 de energia):
  - solta ondas de som pelo chão, um anel com duas aberturas. Quem está na abertura ou atrás de uma pedra não leva dano.
    Antes de cada onda, uma prévia parada em volta dele mostra de que lado ficam as aberturas;
  - depois de duas rajadas os falantes esquentam e ele para (dano x1,5);
  - com 50% de energia começa a segunda etapa: o braço cai e o cabo vira um fio elétrico no meio da arena, com passagem pelos dois lados.
    Pisar no fio tira 8 de energia. Se o tanque encostar, ele desliga e o jogador desce para seguir com a AK-47;
  - regra ao reaparecer: o braço e o fio continuam no chão, o chefe fica com a energia que já perdeu e o tanque volta ligado na entrada da arena.
- Sequência de fases por jogador: `comecarFase` não deixa entrar em fase que aquele jogador ainda não liberou.

## O que mudou na versão 0.9.0

- Textos revisados (dicas curtas, em português do dia a dia). O aviso de que a árvore caiu saiu; ficou só o da bola de fogo no céu. Não se usa "picada": é estrada.
- Dificuldade crescente por fase (`dificuldadeDaFase` em `js/config.js`): ondas maiores, vindas da frente, dos lados e, mais adiante, das costas, com reforço alguns segundos depois. A fase 1 não mudou; a fase 2 passou de 13 para 18 robôs, mais fortes e rápidos, até 5 ao mesmo tempo.
- Reinício geral (`REINICIO` em `js/config.js` e `conferirReinicio` em `js/salvar.js`): os jogadores guardados em cada aparelho são apagados uma vez e cada um escolhe o nome de novo. A tabela do ranking foi esvaziada e a temporada passou para 2.

## O que mudou na versão 0.8.1

- Aliado refeito: corpo em proporção de gente, terno grafite risca de giz, camisa, gravata e sapato; cabeça de câmera de segurança com quebra-sol, lente de vidro e cabo; pernas com joelho que dobra ao andar; escopeta de bomba com madeira. Modelo próprio, nada copiado de imagem da internet.

## O que mudou na versão 0.8.0

- **Ranking entre os jogadores (online).** O menu mostra sempre os 5 primeiros, com o 1º em destaque, e a posição de quem está jogando. "ver todos" abre a lista inteira (100 melhores). Vale a soma da melhor pontuação de cada fase.
- **Nome único.** O nome do jogador é conferido no servidor: se já existe outro jogador com aquele nome (sem diferenciar maiúscula nem acento), o jogo pede outro. O nome fica preso ao aparelho que cadastrou (código sorteado guardado no aparelho). Quem apagar os dados do aplicativo perde o direito ao nome: para liberar, apagar a linha na tabela `bf_ranking`.
- **Sem internet o jogo continua igual.** O nome e os pontos sobem para o ranking quando a internet voltar. Se o nome criado sem internet já era de outro jogador, o jogo pede a troca e mantém o progresso.
- **Onde fica o ranking:** Supabase (o mesmo projeto dos Jogos da Varanda), tabelas `bf_ranking` e `bf_config`, funções `bf_cadastrar`, `bf_enviar`, `bf_ver` e `bf_temporada`. O jogo usa só a chave pública. O SQL está em `docs/ranking_floresta.sql`.
- **Mudou a dificuldade, zera o ranking:** subir `TEMPORADA` em `js/config.js` e rodar no banco `update bf_config set temporada = temporada + 1, zerado_em = now() where id = 1; update bf_ranking set pontos = 0, fases = 0, atualizado_em = now();`. Os aparelhos zeram os recordes guardados ao abrir a versão nova.
- **Braço de soldado.** Manga de farda camuflada dobrada, antebraço e dedos de gente, relógio no pulso e luva tática de meio dedo. A arma aparece maior e mais ao centro-direita.
- **AK-47.** Aço cinza-escuro fosco no lugar do preto, para os detalhes aparecerem.
- **Tiro da AK-47 gravado de um AK-47 de verdade** (biblioteca livre, CC0), com o estalo realçado.
- **Ícone novo do aplicativo**, tirado de dentro do jogo (floresta, robô e a AK na mão).

## O que mudou na versão 0.7.0

- Nome do jogo: só "Batalha na Floresta".
- Pontuação, relógio, estrelas e recorde por fase; tela de resultado antes da melhoria; botão para repetir a fase.
- Painel de munição sempre à vista; munição mais escassa a cada fase; caixa só aparece quando dá para pegar.
- Melhorias mais fortes e com o efeito escrito na carta.
- Fase 2 pronta: fim de tarde, estrada estreita, pátio com o tanque, trilho de trem abandonado com vagão, estação, bifurcação
  (estrada à esquerda ou trilho à direita; a árvore cai num dos dois), riacho com pontilhão de madeira e arena com pedras de abrigo.
  Robô pequeno novo, o robô-serra: rodeia de longe, o olho pisca e ele passa voando reto. Chefe: Cameraman na Privada, que voa
  rápido, avisa com a lente piscando, lança dois desentupidores com espinhos (param nas pedras) e, depois de duas rajadas, desce
  para esfriar os jatos e leva dano maior. Com metade da energia fica mais rápido e passa a três rajadas.

## O que mudou na versão 0.6.2

- Barulho do tanque andando: ronco das lagartas no chão, batida das sapatas de aço e rangido, mais forte e mais rápido conforme a
  velocidade (também quando o tanque gira no lugar); o motor acelera junto. Parado fica só a marcha lenta. Som gerado pelo jogo
  (não achei gravação de esteira em domínio público).

## O que mudou na versão 0.6.0

- Tiro automático: vale só para a AK-47 (também no computador). Na versão 0.6.0 valia para o canhão; saiu na 0.6.1, a pedido,
  porque gastava as poucas balas do canhão. O canhão dispara só no botão.
- Canhão mais explosivo: vários estrondos somados, estalo, sopro, eco comprido e tremor mais forte.
- Tanque refeito com mais detalhe: esteira oca com as rodas por dentro, roletes, saias em chapas, poeira na parte de baixo, faróis
  com proteção, escotilha e periscópios, elos de reserva, pá, cabo de aço, galões, número e estrela na torre, mira, metralhadoras.
- AK-47 com rebites, rasgos do guarda-mão, braçadeiras, nervuras do carregador e passadores; aparece maior na tela.
- Mãos novas: luva tática cor de areia com dedos em falanges, reforço de borracha, tira no pulso, punho branco e manga.
- Aliado com paletó de tecido e luvas iguais; lâminas dos robôs em aço; caixotinho de munição no lugar do cubo amarelo.

## O que mudou na versão 0.5.0

- Texturas de foto e céu de 360 graus de uso livre (Poly Haven, CC0): chão de mata, terra, casca, pedra com relevo, madeira da AK,
  camuflagem do tanque sobre chapa pintada de verdade e céu com nuvens. O reflexo dos metais vem desse céu.
- Sons gravados de uso livre (OpenGameArt, CC0): tiros, escopeta, canhão, explosões e motor do tanque. Passos, fogo e robôs continuam
  gerados pelo jogo. Se um arquivo faltar, o jogo usa o som gerado no lugar.
- Fontes e licenças em `CREDITOS.md`. Os originais ficam em `Jogos\cameraman-fontes\` (fora do jogo), com os roteiros que
  preparam as imagens (`scripts/preparar_texturas.py`) e os sons (`scripts/preparar_sons.py`).

## O que mudou na versão 0.4.0

- **Mirar e atirar ao mesmo tempo:** segurar ATIRAR e arrastar o mesmo dedo move a mira; botão TIRO na esquerda (atira com um polegar
  e mira com o outro); opção "Tiro automático" em Som e ajustes (atira sozinho quando a mira está em cima do robô).
- **Sair do jogo:** no menu e na pausa. Salva a partida e tenta fechar a janela (o aparelho nem sempre deixa; aí aparece "Pode fechar o jogo").
- **Jogadores:** o jogo pergunta o nome. Cada nome tem as suas fases, melhorias e a partida em andamento, salva a cada checkpoint,
  ao pausar e ao sair. "Continuar" volta no último checkpoint, com vidas, munição, caixas já pegas e árvore caída como estavam.
- **Visual menos "bloquinho":** chão com capim e terra de verdade, árvores com folhas e agulhas, capim, pedras irregulares, caixotes de
  madeira, tanque novo (casco inclinado, esteiras que rolam, rodas que giram, torre com canhão que sobe e desce, visão do comandante),
  AK-47 com o formato real, aço e madeira com reflexo. Tudo desenhado pelo próprio jogo: nenhuma imagem ou modelo baixado.
- No celular a sombra é refeita a cada 3 quadros, e o ajuste automático de gráficos fica guardado para a próxima vez.

## Instalar e atualizar (versão 0.3.0; substituído na 0.13.0, ver acima)

- Quem abre o link no navegador do celular ou do tablet cai na tela INSTALAR AGORA. O jogo vira aplicativo, com ícone próprio
  (sem a marca do Chrome), abre em tela cheia e deitado, e funciona sem internet.
- Atualização automática: ao abrir o jogo com internet (ou voltar para ele), o aparelho confere se saiu versão nova, baixa tudo,
  troca de uma vez e recarrega. No meio de uma partida, espera a volta ao menu. O botão "Atualizar" do menu força a conferência.
- **Para publicar:** subir `VERSAO` em `js/config.js`, rodar `python montar_sw.py` (gera o `sw.js` com o código da versão) e só
  então `git add -A`, `git commit` e `git push`. Sem o `montar_sw.py`, os aparelhos não percebem a versão nova.

## O que mudou na versão 0.2.0

- Sons refeitos para alto-falante de celular e tablet (o canhão antigo era grave demais e não saía): AK, escopeta, canhão com eco e
  recarga, explosão, passos, motor e esteira do tanque, bola de fogo descendo, fogo crepitando, árvore rangendo e caindo.
- Caixa de munição pega não reaparece.
- Bola de fogo vem do céu pela frente, bem à vista; a árvore fica logo na entrada do caminho, pega fogo, range, cai e continua queimando.
- Gráficos: céu com sol e nuvens, sombras, grama, moitas, flores, chão com textura, reflexo do céu nos metais, clarão de tiro,
  cápsulas da AK, poeira e fumaça. Ajuste em Som e ajustes › Gráficos (automático, alto, médio, leve).
- Andar com aceleração e freio, passo com balanço de câmera, mira suavizada e com ajuda no toque, velocidade da mira ajustável.

## Arquivos

- `index.html`, `css/jogo.css`: telas e controles
- `js/config.js`: números do jogo e as dez fases
- `js/jogo.js`: laço do jogo, jogador, tanque, aliado, inimigos, chefe, HUD e telas
- `js/mundo.js`: floresta, caminhos, colisão, árvores que pegam fogo, caixas
- `js/modelos.js`: robôs, aliado e mãos (formas geométricas próprias)
- `js/modelos2.js`: robô-serra, Cameraman na Privada e desentupidor (fase 2)
- `js/modelos3.js`: soldado-robô, atirador, laser, Caixa de Som Gigante, onda de som e fio elétrico (fase 3)
- `js/modelos4.js`: jipe capotado, raio, TV Man de Cabeça Destacável e linha de mira das torretas (fase 4)
- `js/modelos5.js`: escudo de energia do robô de escudo e TV Man Espadachim (fase 5)
- `js/clima.js`: chuva, tempestade, relâmpago, sol saindo e neve
- `js/realista.js`: tanque e AK-47
- `js/texturas.js`: texturas feitas na hora (capim, terra, casca, folhas, camuflagem, aço, madeira)
- `js/controles.js`: toque, teclado e mouse
- `js/som.js`: sons gerados na hora (Web Audio)
- `js/salvar.js`: progresso guardado no aparelho
- `js/ranking.js`: conversa com o ranking online (nome único, envio dos pontos, lista)
- `js/instalar.js`: tela de instalar e atualização automática
- instalação como aplicativo e uso sem internet: feitos pela Varanda (`aviaozinho\montar_site.py`); `js/instalar.js` só cuida da atualização

## O que mudou na versão 0.16.0 (entrar com o mesmo nome em outro aparelho)

- Na tela "Quem vai jogar?", quem digita um nome que já existe no ranking vê o botão "Sou eu, entrar como ...". Ele entra com o mesmo nome neste aparelho.
- As fases liberadas, as melhorias e os recordes agora sobem junto do nome (coluna `progresso` de `bf_ranking`, funções `bf_entrar` e `bf_guardar`, arquivo `Jogos\aviaozinho\ranking_entrar.sql`). A partida em andamento (checkpoint) continua só no aparelho.
- Não tem senha: quem digitar o nome e tocar em "Sou eu" entra como aquele jogador.
- Conserto: jogador novo nascia marcado na temporada 1 e perdia os recordes guardados no aparelho ao abrir o jogo de novo. Agora nasce na temporada em vigor.

## O que mudou na versão 0.17.0 (escolha do jogador igual aos outros Jogos da Varanda)

- A tela de escolher o jogador passou a ter "JÁ JOGUEI" (lista "Toque no seu nome", com os jogadores do aparelho e os nomes do ranking) e "SOU NOVO" (cadastrar um nome que ainda não existe). O botão "Sou eu" da 0.16.0 saiu.
- Quem já tem jogador no aparelho cai direto na lista. Com 9 nomes ou mais aparece o campo "Procurar nome".
- Tocar num nome que veio do ranking traz as fases, as melhorias e os recordes daquele jogador para o aparelho (precisa de internet).
- Lista de nomes: função `bf_nomes` (arquivo `Jogos\aviaozinho\ranking_entrar.sql`).
- Em teste automático, o aparelho novo precisa de um toque em `#btSouNovo` antes de `#campoNome` e `#btEntrarNome`.

## O que mudou na versão 0.18.0 (bichos-robô no caminho e túnel de pedra)

- Lobo-robô e urso-robô (modelos próprios, arquivo `js/modelos6.js`) aparecem no caminho das fases 2 a 5. A fase 1 não mudou.
  - Lobo: corre em ziguezague, abaixa e pisca os olhos (aviso), dá o bote em linha reta e foge para voltar. Metade vem pela frente e metade pelas costas, pelo caminho por onde o jogador passou. Vale 120 pontos e sempre deixa um caixotinho de munição.
  - Urso: anda devagar e aguenta muito tiro. De longe levanta e ruge (aviso) e investe em linha reta; depois fica parado, cansado, que é a hora de atirar. De perto dá patada. Vale 400 pontos e deixa dois caixotinhos.
  - Os dois atacam o tanque também. O golpe de perto empurra o lobo; o urso quase não sai do lugar.
- Quantidade por fase: fase 2 = 3 lobos; fases 3, 4 e 5 = 3 lobos e 1 urso (nas fases 3 a 5 eles entraram no lugar de parte dos robôs voadores). Nas ondas do desenho da fase: `lobos: n` e `ursos: n`.
- Túnel de pedra na chegada da arena das fases 3 e 5 (campo `tuneis` do desenho da fase, em `js/mundo.js`): abóbada de pedra, arcos de aço e lâmpadas. Dentro dele a tela escurece e não chove nem neva. O tanque passa.
- Como a dificuldade mudou, o ranking foi para a temporada 4 (pontos zerados; nomes, fases liberadas e melhorias continuam).
- Medição com o jogador automático (uma tentativa por fase, venceu em todas): fase 2 perdeu 1 vida até o chefe, fase 3 perdeu 3, fase 4 perdeu 2 e fase 5 perdeu 3.

## O que mudou na versão 0.18.1 (lobo e urso com corpo de bicho de verdade)

- O lobo e o urso foram refeitos em `js/modelos6.js`. Saíram as placas de aço e os blocos: agora o corpo é uma pele contínua, do quadril ao focinho, com a anatomia do animal (peito fundo, cintura, juba do pescoço, testa, focinho, orelhas, jarrete, patas com garras).
- Pelagem em camadas (três cascas com recorte de fios), que deixa a beirada do bicho felpuda.
- Cores naturais: lobo-cinzento (dorso escuro, lados pardos, barriga e focinho creme) e urso-pardo (corcova com pontas claras, pernas escuras, focinho claro).
- De máquina ficaram só os olhos vermelhos acesos e a coleira de aço com uma luz. Eles continuam piscando no aviso do ataque.
- Ataque, energia, pontos e quantidade por fase não mudaram, então o ranking não foi zerado.

## O que mudou na versão 0.19.0 (bichos da neve, fase 5 mais difícil e tela de fases)

- Na floresta nevada (fase 5) o lobo é o lobo-ártico (branco) e o urso é o urso-polar. Nas outras fases continuam o lobo-cinzento e o urso-pardo. A variante sai de `fase.cenario.neve` (`criarLoboRobo(neve)`, `criarUrsoRobo(neve)` em `js/modelos6.js`).
- Fase 5 com mais inimigos no caminho: 5 lobos e 2 ursos (eram 3 e 1), 9 voadores, 5 soldados e 4 robôs de escudo.
- Menu: botão "Escolher fase" sempre à vista. A tela de fases mostra as vencidas (com estrelas, recorde e tempo, e "Jogar de novo"), a próxima a jogar em destaque, as bloqueadas e o total de pontos.
- O total do jogador é a soma do recorde de cada fase, e é esse total que vai para o ranking.
- A dificuldade da fase 5 mudou: ranking na temporada 5.

## O que mudou na versão 0.20.0 (lobo e urso mais resistentes, mais rápidos e mais difíceis de acertar)

- Lobo: energia 3,2 vezes a do robô da fase (era 0,6), corre a 1,55 vez a velocidade do robô (quase o dobro do jogador), faz ziguezague mais largo e, quando leva tiro correndo, salta de lado (no máximo uma vez a cada 0,8 s). O bote passou de 11,5 para 13 m/s. Deixa 2 caixotinhos de munição.
- Urso: energia 15 vezes a do robô da fase (era 3,5), anda a 4,4 m/s (era 3,2), investe a 13 m/s e descansa 1,9 s (era 2,5). Deixa 4 caixotinhos.
- Pontos: lobo 200 (era 120) e urso 700 (era 400).
- A dificuldade das fases 2 a 5 mudou: ranking na temporada 6.

## O que mudou na versão 0.21.0 (fase 6: Vale do Pé-Grande)

- Fase 6 pronta. Cenário de neve no fim da tarde, com caverna de gelo comprida (três trechos emendados, com curva), lago congelado e bifurcação com raio.
- Pé-Grande (`criarYeti` em `js/modelos6.js`, lógica `atualizarPeGrande` em `js/jogo.js`): gigante de pelo branco, 1.500 de energia, com barra em cima da cabeça. Joga bolas de neve em arco (o círculo azul no chão mostra onde cai; quem é acertado anda mais devagar por 2 s) e, de perto, dá um pisão. A cada quarto de energia perdida caem dois caixotinhos de munição; ao cair, mais quatro. Vale 1.200 pontos. Se o jogador perde a vida, ele volta inteiro para o lugar dele. São dois na fase: no vale depois da caverna e no lago congelado.
- Pontas de gelo (`D.estalactites`): dez no teto da caverna. Tremem quando alguém vem chegando, mostram o círculo azul e caem. Tiram 12 de energia (no tanque, bem menos). Ficam espalhadas, sempre sobra lado para passar.
- Chefe Gigante das Lanternas (`js/modelos7.js`, lógica `logicaLanternas`): 3.300 de energia. As lanternas acendem devagar, a tela ganha uma claridade suave (sobe e desce em meio segundo, no máximo 70% de opacidade no centro, sem piscar e sem tela branca; de lado ou atrás de uma pedra quase não atrapalha) e só depois ele levanta o punho. O círculo vermelho segue o jogador por 0,6 s e fica parado mais de 1 s antes do soco. Depois o punho fica preso no chão por 3,5 s (hora de atirar). Na segunda etapa, dois socos seguidos.
- Ondas com `semExtra` não ganham os voadores a mais da fase (usado na caverna e nas lutas com o Pé-Grande).
- As fases 1 a 5 não mudaram: o ranking continua na temporada 6.

## O que mudou na versão 0.22.0 (ranking sempre preenchido e pontos só do que o jogador derrubou)

- Causa do "ninguém pontuou ainda": o ranking foi zerado três vezes em 13/12 (temporadas 4, 5 e 6, uma a cada aumento de dificuldade) e a zeragem apagava os recordes de todas as fases, inclusive os da fase 1, que não tinha mudado.
- Temporada por fase: `MUDOU` em `js/config.js` diz quais fases ficaram mais difíceis em cada temporada. Ao subir a temporada, o aparelho só apaga os recordes dessas fases (`salvar.conferirTemporada`). Temporada fora da lista apaga todas. No banco, a receita está no fim de `docs/ranking_floresta.sql`.
- `bf_ver` passou a listar todos os jogadores cadastrados, mesmo com 0 ponto (a coroa só aparece para quem tem ponto).
- Fora da partida, a lista do ranking é buscada de novo a cada minuto e quando o jogo volta para a frente. Se o servidor não responde, só tenta de novo em 5 minutos.
- Pontos: o que o aliado derruba não vale ponto nem entra na contagem (antes valia 40). Se o jogador tirou mais energia do robô que o aliado e o aliado só deu o último tiro, o robô é do jogador. A linha "Pontaria" virou "Munição bem usada" e mostra quantos tiros foram dados.
- Recorde da fase 1 do Theo (7.200, feito na temporada 3) devolvido no banco.

