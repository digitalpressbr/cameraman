# Cameraman: Batalha na Floresta (versão 0.6.2, 12/12/2026)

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
| 2 | Cameraman na Privada | Planejada (em construção) |
| 3 | Caixa de Som Gigante | Planejada |
| 4 | TV Man de Cabeça Destacável | Planejada |
| 5 | TV Man Espadachim | Planejada |
| 6 | Gigante das Lanternas | Planejada |
| 7 | TV Man Transformador | Planejada |
| 8 | Titã Cameraman | Planejada |
| 9 | TV Man Comandante | Planejada |
| 10 | Titã Speakerman | Planejada (mensagem final já configurada) |

A configuração das dez fases está em `js/config.js` (campo `implementada`).
Ao vencer a fase 1 e escolher a melhoria, o jogo avisa que a fase 2 está em construção.

## Como abrir

O jogo precisa ser aberto por um endereço `http://` ou `https://` (não abre com dois cliques no arquivo,
porque o navegador bloqueia módulos em `file://`).

**No computador (teste):** na pasta do jogo, rode `python -m http.server 8731` e abra `http://127.0.0.1:8731/`.

**No celular ou tablet:** o jogo precisa estar publicado num endereço `https://`
(por exemplo, dentro do site dos Jogos da Varanda no GitHub Pages). Depois:
1. abrir o endereço no Chrome (Android) ou Safari (iPhone/iPad);
2. menu do navegador › "Adicionar à tela inicial" (abre em tela cheia e funciona sem internet depois da primeira vez);
3. deitar o aparelho e tocar em Jogar.

## Controles

No tanque: o canhão segue a mira; o tanque vira e anda para o lado em que o joystick aponta (para trás, dá ré).

Toque: lado esquerdo = joystick (aparece onde o dedo encostar); lado direito = arrastar para olhar e mirar;
ATIRAR (segurar = rajada; arrastar o dedo em cima dele também mira); GOLPE (bate de perto, não gasta munição);
ENTRAR/SAIR aparece perto do tanque; II = pausa.

Computador: W A S D anda, clique na tela e mouse mira, botão esquerdo ou Espaço atira,
F ou botão direito = golpe, E = tanque, P ou Esc = pausa.

## Regras escolhidas (detalhes que a especificação deixou em aberto)

- **Reaparecer (perdeu uma vida):** energia cheia; munição fica a que tinha, com mínimo de 40 da AK e 4 do canhão;
  o tanque volta consertado ao lado do checkpoint; o chefe mantém a energia que já perdeu; inimigos pequenos em volta somem;
  3 segundos sem levar dano.
- **Perdeu as quatro vidas:** só a fase atual recomeça do zero, com quatro vidas.
- **Checkpoints:** postes com luz no caminho (ficam verdes); na luta do chefe, o checkpoint passa a ser a entrada da arena.
- **Munição:** caixa amarela = +30 da AK; caixa laranja = +4 balas do canhão. Basta passar por cima. Caixa pega não volta mais
  naquela tentativa da fase (só quando a fase recomeça).
  Robô pequeno derrotado às vezes deixa uma caixinha de +15. Sem munição, o GOLPE sempre funciona.
- **Aliado:** anda pelo mesmo caminho que o jogador fez (nunca atravessa árvore caída), não colide com ninguém,
  não morre. No chefe, os tiros dele param de tirar energia quando o chefe chega a 30%: o final é sempre do jogador.
- **Árvore da bifurcação:** a cada tentativa, o jogo sorteia UM dos dois caminhos para a árvore cair; o outro fica sempre livre
  (inclusive para o tanque).
- **Melhorias:** uma por fase vencida. Jogar a mesma fase de novo deixa trocar a escolha daquela fase (não acumula duas vezes).
- **Tanque:** a pé, os robôs tiram energia do jogador; dentro do tanque, tiram resistência do tanque. Tanque com resistência
  zerada desliga, o jogador desce e continua a pé.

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

## Instalar e atualizar (versão 0.3.0)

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
- `js/realista.js`: tanque e AK-47
- `js/texturas.js`: texturas feitas na hora (capim, terra, casca, folhas, camuflagem, aço, madeira)
- `js/controles.js`: toque, teclado e mouse
- `js/som.js`: sons gerados na hora (Web Audio)
- `js/salvar.js`: progresso guardado no aparelho
- `js/instalar.js`: tela de instalar e atualização automática
- `sw.js` (gerado por `montar_sw.py`), `manifest.webmanifest`: instalação como aplicativo e uso sem internet
