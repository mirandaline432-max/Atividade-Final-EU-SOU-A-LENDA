# Eu Sou a Lenda

Jogo de sobrevivência 2D em vista isométrica, feito do zero com **Excalibur.js + TypeScript + Vite**.
Durante o dia você cuida da horta e prepara a casa. À noite, os vampiros chegam.

**Jogue online:** https://mirandaline432-max.github.io/Atividade-Final-EU-SOU-A-LENDA/

## Como jogar

Você é o último sobrevivente de um bairro tomado por vampiros. O dia dura 30 segundos e a noite também.

**De dia**
- Plante alho na horta, espere crescer e colha. Cada canteiro cresce em um tempo diferente.
- Troque os colares de alho velhos da porta por alhos frescos.
- Ligue o gerador para ter luz dentro da casa à noite.
- Entre em casa e tranque a porta.

**À noite**
- Os vampiros vêm da rua da frente e rondam a casa, jogando pedras.
- O alho na porta os espanta. Quando apodrece, eles arrombam a porta.
- Se um vampiro tocar em você, ele gasta um alho do seu inventário. Sem alho, é game over.
- Ao amanhecer, os vampiros queimam no sol.

### Controles

| Tecla | Ação |
|---|---|
| W A S D ou setas | Andar |
| E | Plantar, colher, abrir a porta |
| Segurar E | Trancar a porta, conectar o gerador, trocar os alhos da porta |
| Enter | Começar ou jogar novamente |

## Mecânicas implementadas

- Menu inicial e tela de game over com "Jogar novamente" (cada uma é uma `Scene`).
- Ciclo de dia e noite com escuridão e círculo de luz do jogador.
- Duas hortas com crescimento em etapas e tempos sorteados.
- Colares de alho na porta que envelhecem a cada noite e a cada pedrada.
- Porta que abre e fecha, com colisão própria.
- Gerador que ilumina a casa à noite.
- Vampiros que desviam de cercas, carro e paredes da casa e só entram pela porta aberta.
- Painel de tarefas do dia e barra de progresso ao segurar E.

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

## Estrutura do projeto

```
eu-sou-a-lenda/src/
  main.ts        cria o jogo e registra as cenas
  inicio.ts      cena do menu
  level.ts       cena principal: ciclo, tarefas, porta, gerador
  gameover.ts    cena de game over
  player.ts      jogador
  inimigo.ts     vampiros: ronda, arrombamento e perseguição
  horta.ts       canteiro e crescimento do alho
  casa.ts        paredes e caminhos usados por jogador e vampiros
  resources.ts   carrega imagens e animações
  images/        sprites e cenário
```

## Créditos e uso de IA

- **Engine:** [Excalibur.js](https://excaliburjs.com/) (licença BSD-2).
- **Ferramentas:** TypeScript, Vite e GitHub Pages.
- **Imagens:** os sprites e o cenário (jogador, vampiro, horta, casa, gerador, alho e fundo) foram **gerados com ferramentas de inteligência artificial** e ajustados para o jogo.
- **Código:** a ideia, as regras e o design do jogo são da autora. Foi usado o assistente de IA **Claude (Anthropic)** como apoio técnico para escrever e corrigir partes do código.
- **Sons:** o jogo ainda não tem som.

## Limitações conhecidas

- Sem som.
- O mapa não tem limite de câmera além das cercas.
- Caixas e móveis dentro da casa não têm colisão.

## Autoria

Projeto da atividade final da disciplina de Fundamentos de Sistemas de Informação.
Autora: **Aline Miranda** ([mirandaline432-max](https://github.com/mirandaline432-max)).