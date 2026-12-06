import { Actor, Animation, Color, CollisionType, Engine, Font, Label, Vector, vec } from "excalibur";
import { Player } from "./player";
import { getSpritesAndAnimations } from "./resources";
import { Barreira, FRENTE_DA_PORTA, JANELA_FRENTE, JANELA_FUNDOS, RONDA, proximoPasso, temParede } from "./casa";
import { FRASES_POR_NIVEL, chanceDeFala, intervaloPancada, intervaloPedra } from "./dificuldade";

const DISTANCIA_TOQUE = 32;
const TEMPO_ARROMBAR = 2500; // ms batendo na porta
const TEMPO_BATER_JANELA = 2200; // ms entre batidas na janela
const TEMPO_NA_JANELA = 6000; // ms numa janela antes de ir para a outra (nível 2)
const TEMPO_QUEIMAR = 800; // ms sumindo

const CENTRO_DA_CASA = vec(560, 200);

export type Situacao = "rondar" | "arrombar" | "perseguir";

export interface OpcoesInimigo {
    x: number;
    y: number;
    jogador: Player;
    nivel: number; // inteligência, de 1 a 4 (dificuldade.ts)
    velocidade: number;
    barreiraAlvo: Barreira; // a cerca (ou o portão) que ele vai quebrar para entrar
    situacao: () => Situacao;
    portaAberta: () => boolean;
    ehDia: () => boolean;
    aoTocarPlayer: (inimigo: Inimigo) => void;
    aoJogarPedra: () => void;
    aoArrombar: () => void;
    aoBaterBarreira: (barreira: Barreira) => void;
    aoBaterJanela: () => void;
}

export class Inimigo extends Actor {
    private walkAnim!: Animation;
    private attackAnim!: Animation;
    private tempoPedra = Math.random() * 3000;
    private tempoGolpe = 0;
    private tempoBarreira = 0;
    private tempoJanela = 0;
    private tempoBatida = 0;
    private delta = 0; // ms do quadro atual
    private tempoQueima = 0;
    private queimando = false;
    private ponto = -1; // próximo ponto da ronda
    private sentido = Math.random() < 0.5 ? 1 : -1;
    private janela: Vector = Math.random() < 0.5 ? JANELA_FRENTE : JANELA_FUNDOS;

    // adaptado ao sol: não queima ao amanhecer e continua rondando de dia
    sobreviveuAoSol = false;

    constructor(private o: OpcoesInimigo) {
        super({ name: "Inimigo", pos: vec(o.x, o.y), width: 120, height: 140, collisionType: CollisionType.Passive, z: 5 });
    }

    override onInitialize(): void {
        const { vampiroWalkAnim, vampiroAtaqueAnim } = getSpritesAndAnimations();
        // cópias: cada vampiro vira para o seu próprio lado
        this.walkAnim = vampiroWalkAnim.clone();
        this.attackAnim = vampiroAtaqueAnim.clone();
        this.scale = vec(0.11, 0.11);
        this.graphics.use(this.walkAnim);

        if (Math.random() < chanceDeFala(this.o.nivel)) {
            const frases = FRASES_POR_NIVEL[Math.min(Math.max(this.o.nivel, 1), 4) - 1];
            this.addChild(
                new Label({
                    text: frases[Math.floor(Math.random() * frases.length)],
                    pos: vec(-250, -330),
                    font: new Font({ size: 85, color: Color.fromHex("#fca5a5") }),
                    z: 15,
                }),
            );
        }
    }

    // sol, alho ou estaca: para, some aos poucos e morre
    queimarAoAmanhecer(): void {
        if (this.queimando) return;
        this.queimando = true;
        this.vel = Vector.Zero;
    }

    // sobreviveu ao amanhecer (adaptação ao sol)
    adaptarAoSol(): void {
        this.sobreviveuAoSol = true;
    }

    override onPreUpdate(_engine: Engine, elapsedMs: number): void {
        if (this.queimando) {
            this.tempoQueima += elapsedMs;
            this.graphics.opacity = Math.max(0, 1 - this.tempoQueima / TEMPO_QUEIMAR);
            if (this.tempoQueima >= TEMPO_QUEIMAR) this.kill();
            return;
        }

        this.delta = elapsedMs;
        const situacao = this.o.situacao();
        if (situacao === "rondar") this.rondar(elapsedMs);
        else if (situacao === "arrombar") this.arrombar(elapsedMs);
        else this.perseguir();
    }

    // de dia os sobreviventes andam mais devagar
    private velocidadeAtual(): number {
        return this.o.velocidade * (this.o.ehDia() ? 0.7 : 1);
    }

    private rondar(elapsedMs: number): void {
        if (this.o.nivel >= 3) this.rondarPelaCasa();
        else this.rondarJanelas(elapsedMs);

        // pedras só a partir do nível 2
        const intervalo = intervaloPedra(this.o.nivel);
        if (intervalo !== null) {
            this.tempoPedra += elapsedMs;
            if (this.tempoPedra >= intervalo && this.pos.distance(CENTRO_DA_CASA) < 300) {
                this.tempoPedra = 0;
                this.jogarPedra();
            }
        }
    }

    // nível 1 e 2: vai até uma janela e bate nela (o alho espanta da porta). Nível 2 troca de janela.
    private rondarJanelas(elapsedMs: number): void {
        this.ponto = -1;
        if (this.pos.distance(this.janela) > 10) {
            this.andarAte(this.janela);
            return;
        }
        this.vel = Vector.Zero;
        const paraEsquerda = CENTRO_DA_CASA.x < this.pos.x;
        this.walkAnim.flipHorizontal = paraEsquerda;
        this.attackAnim.flipHorizontal = paraEsquerda;
        this.graphics.use(this.attackAnim);

        this.tempoBatida += elapsedMs;
        if (this.tempoBatida >= TEMPO_BATER_JANELA) {
            this.tempoBatida = 0;
            this.o.aoBaterJanela();
        }
        if (this.o.nivel >= 2) {
            this.tempoJanela += elapsedMs;
            if (this.tempoJanela >= TEMPO_NA_JANELA) {
                this.tempoJanela = 0;
                this.janela = this.janela === JANELA_FRENTE ? JANELA_FUNDOS : JANELA_FRENTE;
            }
        }
    }

    // nível 3 e 4: rodeia a casa inteira procurando uma entrada
    private rondarPelaCasa(): void {
        if (this.ponto < 0) this.ponto = this.pontoMaisPerto();
        if (this.pos.distance(RONDA[this.ponto]) < 8) {
            this.ponto = (this.ponto + this.sentido + RONDA.length) % RONDA.length;
        }
        this.andarAte(RONDA[this.ponto]);
    }

    private arrombar(elapsedMs: number): void {
        this.ponto = -1;
        if (this.pos.distance(FRENTE_DA_PORTA) > 12) {
            this.andarAte(FRENTE_DA_PORTA);
            return;
        }
        this.vel = Vector.Zero;
        this.graphics.use(this.attackAnim);
        this.tempoGolpe += elapsedMs;
        if (this.tempoGolpe >= TEMPO_ARROMBAR) {
            this.tempoGolpe = 0;
            this.o.aoArrombar();
        }
    }

    private perseguir(): void {
        this.ponto = -1;
        const alvo = this.o.jogador.pos;
        // só alcança o jogador se não houver parede no meio
        if (this.pos.distance(alvo) < DISTANCIA_TOQUE && !temParede(this.pos, alvo, this.o.portaAberta())) {
            this.vel = Vector.Zero;
            this.graphics.use(this.attackAnim);
            this.o.aoTocarPlayer(this);
        } else {
            this.andarAte(alvo);
        }
    }

    // anda até o alvo contornando as paredes; se uma cerca de pé fecha o caminho, vai bater nela
    private andarAte(alvo: Vector): void {
        let passo = proximoPasso(this.pos, alvo, this.o.portaAberta());

        if (!passo && this.o.barreiraAlvo.inteira) {
            if (this.pos.distance(this.o.barreiraAlvo.fora) > 14) {
                passo = proximoPasso(this.pos, this.o.barreiraAlvo.fora, this.o.portaAberta());
            } else {
                this.baterNaBarreira();
                return;
            }
        }

        if (!passo) {
            this.vel = Vector.Zero;
            return;
        }
        const direcao = passo.sub(this.pos);
        this.vel = direcao.normalize().scale(this.velocidadeAtual());
        this.walkAnim.flipHorizontal = direcao.x < 0;
        this.attackAnim.flipHorizontal = direcao.x < 0;
        this.graphics.use(this.walkAnim);
    }

    private baterNaBarreira(): void {
        this.vel = Vector.Zero;
        // vira o rosto para a cerca
        const paraEsquerda = this.o.barreiraAlvo.centro.x < this.pos.x;
        this.walkAnim.flipHorizontal = paraEsquerda;
        this.attackAnim.flipHorizontal = paraEsquerda;
        this.graphics.use(this.attackAnim);
        this.tempoBarreira += this.delta;
        if (this.tempoBarreira >= intervaloPancada(this.o.nivel)) {
            this.tempoBarreira = 0;
            this.o.aoBaterBarreira(this.o.barreiraAlvo);
        }
    }

    private pontoMaisPerto(): number {
        let melhor = 0;
        RONDA.forEach((p, i) => {
            if (this.pos.distance(p) < this.pos.distance(RONDA[melhor])) melhor = i;
        });
        return melhor;
    }

    private jogarPedra(): void {
        const caminho = CENTRO_DA_CASA.sub(this.pos);
        const pedra = new Actor({ pos: this.pos.clone(), radius: 3, color: Color.LightGray, z: 11 });
        pedra.vel = caminho.normalize().scale(260);
        const voo = (caminho.distance() * 0.7 * 1000) / 260;
        this.scene?.add(pedra);
        pedra.actions.delay(voo).callMethod(() => {
            this.o.aoJogarPedra();
            pedra.kill();
        });
    }
}