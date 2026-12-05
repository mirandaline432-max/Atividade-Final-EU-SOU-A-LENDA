import { Actor, Canvas, CollisionType, Color, DefaultLoader, Engine, ExcaliburGraphicsContext, Font, Keys, Label, Scene, SceneActivationContext, Sprite, Vector, vec } from "excalibur";
import { Player } from "./player";
import { Horta } from "./horta";
import { Inimigo } from "./inimigo";
import { Resources, getSpritesAndAnimations } from "./resources";

const DURACAO_DIA = 30000;      // ms
const DURACAO_NOITE = 30000;    // ms
const INTERVALO_INIMIGO = 5000; // ms
const POS_PORTA = vec(478, 242);
const POS_GERADOR = vec(352, 200);

const POS_CASA = vec(574, 156);
const ESCALA_CASA = 0.43;
// ajuste fino da casa ABERTA para ficar igual à fechada
const AJUSTE_ABERTA = { escala: 1.011, dx: -2.8, dy: 0.2 };

// chão interno da casa (mesmos pontos da linha interna azul)
const CASA_INTERIOR: [number, number][] = [
    [405, 135], [543, 61], [733, 144], [563, 223], [485, 195], [433, 166],
];

export class MyLevel extends Scene {
    alhos = 0;
    dia = true;
    fim = false;
    portaAberta = false;
    geradorLigado = false;

    private tempoCiclo = 0;
    private tempoInimigo = 0;

    jogador = new Player();
    private casa!: Actor;
    private barreirasPorta: { ator: Actor; fim: Vector }[] = [];
    private gerador!: Actor;

    private casaAbertaSprite!: Sprite;
    private casaFechadaSprite!: Sprite;
    private geradorLigadoSprite!: Sprite;
    private geradorDesligadoSprite!: Sprite;

    placar = new Label({
        text: "0",
        pos: vec(65, 38),
        font: new Font({ size: 24, color: Color.White }),
    });

    relogio = new Label({
        text: "Dia",
        pos: vec(25, 80),
        font: new Font({ size: 24, color: Color.Yellow }),
    });

    dicaAcao = new Label({
        text: "",
        pos: vec(220, 555),
        font: new Font({ size: 18, color: Color.White }),
    });

    override onInitialize(engine: Engine): void {
        engine.backgroundColor = Color.fromHex("#1e2a1e");

        const { alhoSheet } = getSpritesAndAnimations();

        // 1. Cenário externo (800x600)
        const fundoSprite = Resources.Fundo.toSprite();
        fundoSprite.destSize = { width: 800, height: 600 };

        const chao = new Actor({
            pos: vec(400, 300),
            width: 800,
            height: 600,
            z: 0,
        });
        chao.graphics.use(fundoSprite);

        // 2. Casa (fechada e aberta, com ajuste próprio na aberta)
        this.casaAbertaSprite = Resources.CasaAberta.toSprite();
        this.casaFechadaSprite = Resources.CasaFechada.toSprite();

        this.casa = new Actor({
            pos: POS_CASA,
            scale: vec(ESCALA_CASA, ESCALA_CASA),
            z: 2,
        });
        this.casa.graphics.use(this.casaFechadaSprite);

        // 3. Gerador (começa DESCONECTADO)
        this.geradorLigadoSprite = Resources.GeradorConectado.toSprite();
        this.geradorDesligadoSprite = Resources.GeradorDesconectado.toSprite();

        this.gerador = new Actor({
            pos: POS_GERADOR,
            scale: vec(0.058, 0.058),
            width: 240,
            height: 220,
            collisionType: CollisionType.Fixed,
            z: 2,
        });
        this.gerador.graphics.use(this.geradorDesligadoSprite);

        // 4. Horta interativa
        const horta = new Horta(
            this.jogador,
            () => {
                this.alhos++;
                this.placar.text = String(this.alhos);
            },
            () => this.dia
        );

        // 5. Ícone do alho no placar
        const iconeAlho = new Actor({
            pos: vec(40, 48),
            scale: vec(0.12, 0.12),
            z: 20,
        });
        const alhoFresco = alhoSheet.getSprite(0, 0);
        if (alhoFresco) {
            iconeAlho.graphics.use(alhoFresco);
        }

        // 6. Escuridão noturna (gerador ligado ilumina a casa)
        const escuridao = new Actor({ pos: vec(400, 300), width: 800, height: 600, z: 10 });
        escuridao.graphics.use(new Canvas({
            width: 800,
            height: 600,
            cache: false,
            draw: (ctx) => {
                ctx.clearRect(0, 0, 800, 600);
                if (this.dia) return;

                ctx.fillStyle = "rgba(0, 0, 0, 0.92)";
                ctx.fillRect(0, 0, 800, 600);

                ctx.globalCompositeOperation = "destination-out";

                const p = this.jogador.pos;
                const luzPlayer = ctx.createRadialGradient(p.x, p.y, 35, p.x, p.y, 130);
                luzPlayer.addColorStop(0, "rgba(0, 0, 0, 1)");
                luzPlayer.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = luzPlayer;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 130, 0, Math.PI * 2);
                ctx.fill();

                if (this.geradorLigado) {
                    const luzCasa = ctx.createRadialGradient(574, 156, 50, 574, 156, 175);
                    luzCasa.addColorStop(0, "rgba(0, 0, 0, 1)");
                    luzCasa.addColorStop(1, "rgba(0, 0, 0, 0)");
                    ctx.fillStyle = luzCasa;
                    ctx.beginPath();
                    ctx.arc(574, 156, 175, 0, Math.PI * 2);
                    ctx.fill();
                }

                ctx.globalCompositeOperation = "source-over";
            },
        }));

        this.placar.z = 20;
        this.relogio.z = 20;
        this.dicaAcao.z = 20;

        this.add(chao);
        this.add(this.casa);
        this.add(this.gerador);
        this.add(horta);
        this.add(this.jogador);
        this.add(escuridao);
        this.add(iconeAlho);
        this.add(this.placar);
        this.add(this.relogio);
        this.add(this.dicaAcao);

        this.criarColisoesCenario();
    }

    private criarColisoesCenario(): void {
        const criarLinhaSolida = (x1: number, y1: number, x2: number, y2: number) => {
            const p1 = vec(x1, y1);
            const p2 = vec(x2, y2);
            const barreira = new Actor({
                pos: p1,
                collisionType: CollisionType.Fixed,
            });
            barreira.collider.useEdgeCollider(vec(0, 0), p2.sub(p1));
            this.add(barreira);
            return barreira;
        };

        // === 1. CASA (contorno azul do seu desenho) ===
        const sequencia = (pontos: [number, number][]) => {
            for (let i = 0; i < pontos.length - 1; i++) {
                criarLinhaSolida(pontos[i][0], pontos[i][1], pontos[i + 1][0], pontos[i + 1][1]);
            }
        };

        // contorno externo
        sequencia([[433, 233], [351, 185], [361, 114], [540, 21], [773, 124], [773, 197], [568, 294], [485, 261]]);

        // linha interna: onde as paredes encontram o chão
        sequencia([[433, 166], [405, 135], [543, 61], [733, 144], [563, 223], [485, 195]]);

        // batentes da porta (sempre sólidos)
        criarLinhaSolida(433, 166, 433, 233);
        criarLinhaSolida(485, 195, 485, 261);

        // barreiras da porta (só bloqueiam quando fechada)
        for (const [x1, y1, x2, y2] of [[433, 233, 485, 261], [433, 166, 485, 195]]) {
            const ator = criarLinhaSolida(x1, y1, x2, y2);
            this.barreirasPorta.push({ ator, fim: vec(x2 - x1, y2 - y1) });
        }

        // === 2. CERCAS DO QUINTAL ===
        criarLinhaSolida(12, 222, 435, 0);
        criarLinhaSolida(675, 0, 800, 62);
        criarLinhaSolida(800, 62, 800, 385);
        criarLinhaSolida(800, 385, 558, 526);
        criarLinhaSolida(12, 222, 12, 250);
        criarLinhaSolida(12, 222, 236, 352);
        criarLinhaSolida(236, 352, 236, 378);
        criarLinhaSolida(12, 250, 236, 378);
        criarLinhaSolida(315, 412, 545, 535);

        // === 3. CASAS VIZINHAS E CARRO NA RUA ===
        criarLinhaSolida(10, 68, 86, 114);
        criarLinhaSolida(86, 114, 225, 36);
        criarLinhaSolida(225, 36, 225, 0);

        // Carro enferrujado na rua
        criarLinhaSolida(62, 344, 184, 412);
        criarLinhaSolida(184, 412, 156, 442);
        criarLinhaSolida(156, 442, 36, 372);
        criarLinhaSolida(36, 372, 62, 344);

        // Casa em ruínas inferior esquerda
        criarLinhaSolida(0, 445, 42, 472);
        criarLinhaSolida(42, 472, 42, 600);
        criarLinhaSolida(82, 578, 152, 536);
        criarLinhaSolida(152, 536, 215, 578);
        criarLinhaSolida(215, 578, 215, 600);

        // Casa em ruínas inferior direita
        criarLinhaSolida(648, 492, 792, 416);
        criarLinhaSolida(648, 492, 795, 565);
        criarLinhaSolida(648, 492, 632, 600);
    }

    private alternarPorta(abrir: boolean): void {
        this.portaAberta = abrir;
        this.casa.graphics.use(abrir ? this.casaAbertaSprite : this.casaFechadaSprite);

        // a casa aberta usa escala e posição ajustadas
        const e = abrir ? ESCALA_CASA * AJUSTE_ABERTA.escala : ESCALA_CASA;
        this.casa.scale = vec(e, e);
        this.casa.pos = abrir
            ? vec(POS_CASA.x + AJUSTE_ABERTA.dx, POS_CASA.y + AJUSTE_ABERTA.dy)
            : POS_CASA;

        for (const b of this.barreirasPorta) {
            if (abrir) b.ator.collider.clear();
            else b.ator.collider.useEdgeCollider(vec(0, 0), b.fim);
        }
    }

    // ponto dentro do polígono do chão da casa
    private jogadorDentroDeCasa(): boolean {
        const { x, y } = this.jogador.pos;
        let dentro = false;
        for (let i = 0, j = CASA_INTERIOR.length - 1; i < CASA_INTERIOR.length; j = i++) {
            const [xi, yi] = CASA_INTERIOR[i];
            const [xj, yj] = CASA_INTERIOR[j];
            if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
        }
        return dentro;
    }

    private criarInimigo(): void {
        const lado = Math.floor(Math.random() * 4);
        let x = 0;
        let y = 0;
        if (lado === 0) { x = Math.random() * 800; y = 0; }
        if (lado === 1) { x = Math.random() * 800; y = 600; }
        if (lado === 2) { x = 0; y = Math.random() * 600; }
        if (lado === 3) { x = 800; y = Math.random() * 600; }

        this.add(
            new Inimigo(
                x,
                y,
                this.jogador,
                () => !this.portaAberta && this.jogadorDentroDeCasa(),
                (inimigo) => this.inimigoTocou(inimigo),
                (inimigo) => this.inimigoBateuNaPorta(inimigo)
            )
        );
    }

    private inimigoBateuNaPorta(inimigo: Inimigo): void {
        if (this.fim) return;
        this.camera.shake(3, 3, 200);
        if (this.alhos > 0) {
            this.alhos--;
            this.placar.text = String(this.alhos);
            inimigo.kill();
        } else {
            this.alternarPorta(true);
        }
    }

    private inimigoTocou(inimigo: Inimigo): void {
        if (this.fim) return;
        if (this.alhos > 0) {
            this.alhos--;
            this.placar.text = String(this.alhos);
            inimigo.kill();
        } else {
            this.fim = true;
            this.limparInimigos();
            this.engine.goToScene("gameover");
        }
    }

    private limparInimigos(): void {
        for (const ator of this.actors) {
            if (ator instanceof Inimigo) ator.kill();
        }
    }

    override onPreUpdate(engine: Engine, elapsedMs: number): void {
        if (this.fim) return;

        const pertoPorta = this.jogador.pos.distance(POS_PORTA) < 85;
        const pertoGerador = this.jogador.pos.distance(POS_GERADOR) < 85;

        if (pertoPorta) {
            this.dicaAcao.text = this.portaAberta ? "[E] Fechar e trancar porta" : "[E] Abrir porta";
            if (engine.input.keyboard.wasPressed(Keys.E)) {
                this.alternarPorta(!this.portaAberta);
            }
        } else if (pertoGerador && !this.geradorLigado) {
            this.dicaAcao.text = "[E] Conectar cabos do gerador";
            if (engine.input.keyboard.wasPressed(Keys.E)) {
                this.geradorLigado = true;
                this.gerador.graphics.use(this.geradorLigadoSprite);
            }
        } else {
            this.dicaAcao.text = "";
        }

        // Ciclo Dia / Noite
        this.tempoCiclo += elapsedMs;
        const duracao = this.dia ? DURACAO_DIA : DURACAO_NOITE;
        if (this.tempoCiclo >= duracao) {
            this.tempoCiclo = 0;
            this.tempoInimigo = 0;
            this.dia = !this.dia;
            this.relogio.text = this.dia ? "Dia" : "Noite";
            this.relogio.font.color = this.dia ? Color.Yellow : Color.Cyan;
            if (this.dia) {
                this.limparInimigos();
                this.geradorLigado = false;
                this.gerador.graphics.use(this.geradorDesligadoSprite);
            }
        }

        if (!this.dia) {
            this.tempoInimigo += elapsedMs;
            if (this.tempoInimigo >= INTERVALO_INIMIGO) {
                this.tempoInimigo = 0;
                this.criarInimigo();
            }
        }
    }

    override onPreLoad(loader: DefaultLoader): void {}

    override onActivate(context: SceneActivationContext): void {
        this.alhos = 0;
        this.dia = true;
        this.fim = false;
        this.geradorLigado = false;
        this.tempoCiclo = 0;
        this.tempoInimigo = 0;
        this.placar.text = "0";
        this.relogio.text = "Dia";
        this.relogio.font.color = Color.Yellow;
        this.dicaAcao.text = "";
        this.jogador.pos = vec(574, 156);
        this.jogador.folego = 100;

        if (this.casa && this.barreirasPorta.length) {
            this.alternarPorta(false);
        }
        if (this.gerador && this.geradorDesligadoSprite) {
            this.gerador.graphics.use(this.geradorDesligadoSprite);
        }
        this.limparInimigos();
    }

    override onDeactivate(context: SceneActivationContext): void {}
    override onPostUpdate(engine: Engine, elapsedMs: number): void {}
    override onPreDraw(ctx: ExcaliburGraphicsContext, elapsedMs: number): void {}
    override onPostDraw(ctx: ExcaliburGraphicsContext, elapsedMs: number): void {}
}