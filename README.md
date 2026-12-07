# Eu Sou a Lenda

Jogo de sobrevivência em visão isométrica, inspirado em *Eu Sou a Lenda*. Você é Neville, o último
humano de um mundo tomado por vampiros. De dia você cuida da casa e da horta; à noite você se
protege e tenta sobreviver até o amanhecer.

Feito com [Excalibur](https://excaliburjs.com), TypeScript e Vite, a partir do template
[template-ts-vite](https://github.com/excaliburjs/template-ts-vite).

**Jogue online:** https://mirandaline432-max.github.io/Atividade-Final-EU-SOU-A-LENDA/

## Como jogar

O jogo alterna **dia** e **noite**. O dia dura 30 segundos. A noite começa com 20 segundos e cresce
5 a cada dia, até 35.

**De dia**
- Cumpra as 3 tarefas sorteadas (painel no canto da tela). Cada tarefa mostra o prêmio que vale.
  Ao concluir, um **baú** aparece perto de você: abra, pegue o prêmio e o baú some.
- Plante alho na horta, espere crescer e colha. Cada canteiro cresce em um tempo diferente.
- Troque os colares de alho velhos da porta por alhos frescos.
- Ligue o gerador para ter luz dentro da casa à noite.
- Construa cercas e o portão, e conserte o que os vampiros quebraram.
- Entre em casa e tranque a porta.

**À noite**
- Os vampiros chegam de todos os lados, quebram cercas e portão e rondam a casa. A partir do 2º
  nível eles jogam pedras.
- O alho na porta os espanta. Quando apodrece, eles arrombam a porta.
- Fique abrigado dentro de casa, com a porta trancada. Se um vampiro tocar em você, ele gasta um
  alho do seu inventário. Sem alho, é game over.

**Ao amanhecer**
- O sol queima os vampiros (a partir da 4ª noite, alguns se adaptam e continuam por aí).
- O gerador desliga, os alhos da porta envelhecem e você ganha um prêmio por ter sobrevivido.

Você começa só com a casa: sem cerca e sem portão. Conclua tarefas para ganhar trechos de cerca e
construir a sua fortaleza.

## Controles

| Tecla | O que faz |
|---|---|
| W A S D ou setas | Andar |
| **E** | Interagir. Aperte uma vez: abrir baú, abrir a porta, plantar, colher, ligar ou desligar o gerador 1. Segure: trancar a porta, trocar os alhos, ligar o gerador, abastecer, consertar cerca e portão, alimentar o cachorro, analisar sangue, ouvir música |
| **B** | Construir cerca ou portão no lugar onde você está |
| **Q** | Atirar (se tiver pistola e bala) ou usar a estaca num vampiro perto |
| **G** | Granada de luz: ofusca os vampiros num raio de 180 px por 4,5 s |
| **R** | Espelho: afasta os vampiros num raio de 150 px por 4 s |
| **T** | Mostrar ou esconder a lista de tarefas |
| **Enter** | Começar ou jogar novamente |

## Mecânicas

Base do jogo:
- Menu inicial e tela de game over com "Jogar novamente" (cada uma é uma `Scene`).
- Ciclo de dia e noite com escuridão e círculo de luz do jogador.
- Painel de tarefas do dia e barra de progresso ao segurar E.

### Casa, alho e energia
- **Hortas:** duas hortas com crescimento em etapas e tempos sorteados. A colheita pode devolver uma
  semente.
- **Alho:** dois colares de alho na porta espantam os vampiros; eles envelhecem a cada amanhecer e a
  cada 8 pedradas. Com alho podre, os vampiros arrombam a porta. Troque os colares por alho fresco.
- **Porta:** abre e fecha, com colisão própria.
- **Gerador 1 (antigo):** liga com E, desliga ao amanhecer e, às vezes, a tomada solta.
- **Gerador 2 (novo):** vem como prêmio e gasta combustível. Com qualquer gerador ligado, a casa fica
  iluminada à noite.

### Cerca e portão
- Cada trecho de cerca ganho é colocado onde você escolher, com **B**.
- Os vampiros batem na cerca e no portão até quebrar. Conserte de dia com **E**, usando tábuas ou
  pregos (o prego é gasto primeiro). O portão ainda pode ser reforçado.

### Baú
O prêmio de cada tarefa e de cada noite sobrevivida vem num baú. Abra com **E**; o baú some depois
que você pega o prêmio.

### Cachorro
Dorme até ser alimentado (precisa de ração). Alimentado, fica de guarda e **late quando um vampiro
chega perto**. Ele volta a dormir a cada amanhecer.

### Sangue e laboratório
Vampiro que morre à noite deixa uma mancha de sangue. Passe por cima para coletar a amostra e
analise no laboratório (precisa de energia). A análise mostra quantos vampiros vêm e quantos
resistem ao sol, e a cada 3 análises você ganha uma granada de luz.

### Estresse e sala de música
A barra de estresse sobe à noite com vampiros por perto, fora de casa e com sustos (pedras, batidas
nas janelas). Acima de 50 a lanterna encolhe; no máximo você entra em pânico. Na **sala de música**
(precisa de energia) a música acalma, mas à noite o barulho atrai vampiros.

### Armas e itens
Estaca, pistola com munição, pregos, granada de luz, espelho e o livro didático (que dá uma dica no
começo de cada noite sobre quantos vampiros vêm e como eles agem).

### Vampiros
Eles desviam de cercas, carro e paredes da casa.

| Dias | Nível | Comportamento |
|---|---|---|
| 1 a 2 | 1 | Bobos: só batem nas janelas |
| 3 a 4 | 2 | Procuram o ponto mais fraco da cerca e jogam pedras |
| 5 a 7 | 3 | Rodeiam a casa procurando uma entrada |
| 8 em diante | 4 | Cerco coordenado: um vampiro grita e **chama reforços** |

A partir da 4ª noite, alguns vampiros **se adaptam ao sol** e continuam por aí de dia.

## Como rodar no seu computador

Requisitos: Node.js 18 ou mais novo.

```bash
cd eu-sou-a-lenda
npm install
npm run dev      # abre em http://localhost:5173
```

Para gerar a versão final e publicar no GitHub Pages:

```bash
npm run build
npm run deploy
```

## Estrutura de `src/`

| Arquivo | Para que serve |
|---|---|
| `main.ts`, `inicio.ts`, `gameover.ts` | Entrada do jogo, tela inicial e fim de jogo |
| `level.ts` | A cena do jogo: junta tudo, a tela (HUD), o ciclo dia e noite e as interações |
| `player.ts` | O jogador |
| `inimigo.ts` | Os vampiros (rondar, arrombar, perseguir, efeitos de luz e espelho, chamar reforços) |
| `casa.ts` | Paredes e colisores da casa, cercas, portão, caminhos dos vampiros |
| `dificuldade.ts` | Números que mudam com os dias (noite, velocidade, nível, livro) |
| `tarefas.ts` | A lista de tarefas e o sorteio diário |
| `recompensas.ts` | Os prêmios e as chances de cada um |
| `itens.ts` | Pistola, pregos, granada, espelho, ração e livro |
| `bau.ts` | Baús dos prêmios |
| `cachorro.ts` | Cachorro de guarda |
| `laboratorio.ts` | Sangue dos vampiros e laboratório (sprite `laboratorio.png`, com colisor) |
| `salaMusica.ts` | Sala de música (sprite `sala_musica.png`, com colisor) |
| `estresse.ts` | Barra de estresse e seus efeitos |
| `horta.ts` | Plantação de alho |
| `resources.ts`, `sprites.ts` | Imagens e recortes de sprites (as imagens ficam em `images/`) |

## Ajustes rápidos

Os números do jogo ficam no começo de cada arquivo, com comentários:

- Posições dentro da casa (coordenadas do jogo, mapa de 800 x 600; aumentar `x` move para a direita
  e aumentar `y` move para baixo):

  | O que | Constante | Arquivo | Posição atual |
  |---|---|---|---|
  | Cachorro | `POS_CACHORRO` | `cachorro.ts` | (605, 178) |
  | Laboratório (base) | `POS_LAB` | `laboratorio.ts` | (546, 134) |
  | Sala de música (base) | `POS_MUSICA` | `salaMusica.ts` | (655, 180) |
  | Onde o jogador nasce | `this.jogador.pos` em `onActivate` | `level.ts` | (540, 172) |

  O tamanho dos sprites do laboratório e da sala de música: `LARGURA_LAB` e `LARGURA_MUSICA`.
- Tamanho dos textos da tela: `ESCALA_TEXTO` em `level.ts`.
- Duração do dia e da noite, velocidade e nível dos vampiros: `dificuldade.ts`.
- Chance de cada prêmio: `recompensas.ts`.
- Alcance e tempo da pistola, da granada e do espelho: topo de `itens.ts`.

## Interações: quem responde primeiro

Quando o jogador está perto de mais de uma coisa, a dica de baixo da tela mostra só uma. A ordem é:
baú, cachorro, porta, gerador 1, gerador 2, laboratório, sala de música, portão, cerca danificada e
horta. O cachorro fica colado na sala de música, então ele só responde quando o jogador está mais
perto dele do que da sala. O laboratório responde numa faixa na frente dele.

## Depuração

- Para ver os colisores das paredes (linhas verdes e pontos vermelhos), ligue o debug do Excalibur
  com `game.showDebug(true)` em `main.ts`. Lembre de comentar de volta antes de entregar.
- O contorno da casa (paredes, batentes e porta) está em `casa.ts`, em `PAREDES_FIXAS` e
  `PAREDES_PORTA`, e o chão de dentro (para saber se o jogador está abrigado) está em
  `CASA_INTERIOR` no `level.ts`.
- Para testar o nível 4 dos vampiros sem jogar 8 dias, troque temporariamente `this.diaAtual = 1;`
  por `this.diaAtual = 8;` em `onActivate`.

## Testes

O template traz uma suíte de testes visuais (Playwright) que abre o jogo **já compilado**
(`vite preview`) e compara com imagens de referência guardadas no repositório.

```sh
npm test                         # compila e roda a suíte de imagens
npm run test:integration-update  # grava de novo as imagens de referência
```

O relógio do Excalibur fica congelado (veja `tests/determinism.ts`), então cada imagem depende só
do tempo *simulado* do jogo, e não da velocidade da máquina. As imagens de referência são só para
chromium/linux, que é o que a integração contínua roda.

Como o visual do jogo mudou (laboratório, sala de música, cachorro, textos), rode
`npm run test:integration-update` para gravar as novas imagens antes de usar `npm test`.

Para trocar a porta do servidor de teste, use `EX_E2E_PORT`:

```sh
EX_E2E_PORT=4300 npm test
```

## Créditos e uso de IA

- **Engine:** [Excalibur.js](https://excaliburjs.com/) (licença BSD-2).
- **Ferramentas:** TypeScript, Vite e GitHub Pages.
- **Imagens:** os sprites e o cenário (jogador, vampiro, horta, casa, gerador, alho e fundo) foram **gerados com ferramentas de inteligência artificial** e ajustados para o jogo.
- **Código:** a ideia, as regras e o design do jogo são da autora. Foi usado o assistente de IA **Claude (Anthropic)** como apoio técnico para escrever e corrigir partes do código, com a autorização do professor.
- **Sons:** o jogo ainda não tem som.

## Limitações conhecidas

- Sem som.
- O mapa não tem limite de câmera além das cercas.
- Os móveis da casa ainda não foram feitos, e a casa não muda de visual com o progresso.

## Autoria

Projeto da atividade final da disciplina de Fundamentos de Sistemas de Informação.
Autora: **Aline Miranda** ([mirandaline432-max](https://github.com/mirandaline432-max)).

## Licença

Veja o arquivo `LICENSE`.