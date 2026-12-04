import { Actor, Canvas, Color, DefaultLoader, Engine, ExcaliburGraphicsContext, Font, Label, Scene, SceneActivationContext, Sprite, vec } from "excalibur";
import { Player } from "./player";
import { Horta } from "./horta";
import { Inimigo } from "./inimigo";
import { Resources, getSpritesAndAnimations } from "./resources";

const DURACAO_DIA = 30000;      // ms
const DURACAO_NOITE = 30000;    // ms
const INTERVALO_INIMIGO = 5000; // ms

export class MyLevel extends Scene {
    alhos = 0;
    dia = true;
    fim = false;
    private tempoCiclo = 0;
    private tempoInimigo = 0;

    jogador = new Player();
    private casa!: Actor;
    private casaAbertaSprite!: Sprite;
    private casaFechadaSprite!: Sprite;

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

        // 2. Casa (alterna entre aberta de dia e fechada à noite)
        this.casaAbertaSprite = Resources.CasaAberta.toSprite();
        this.casaFechadaSprite = Resources.CasaFechada.toSprite();

        this.casa = new Actor({
            pos: vec(555, 210),
            scale: vec(0.38, 0.38),
            z: 2,
        });
        this.casa.graphics.use(this.casaAbertaSprite);

        // 3. Gerador conectado na parede esquerda da casa
        const gerador = new Actor({
            pos: vec(375, 265),
            scale: vec(0.14, 0.14),
            z: 2,
        });
        gerador.graphics.use(Resources.GeradorConectado.toSprite());

        // 4. Horta interativa
        const horta = new Horta(
            this.jogador,
            () => {
                this.alhos++;
                this.placar.text = String(this.alhos);
            },
            () => this.dia
        );

        // 5. Ícone do alho colhido no placar (HUD, z = 20)
        const iconeAlho = new Actor({
            pos: vec(40, 48),
            scale: vec(0.12, 0.12),
            z: 20,
        });
        const alhoFresco = alhoSheet.getSprite(0, 0);
        if (alhoFresco) {
            iconeAlho.graphics.use(alhoFresco);
        }

        // 6. Escuridão noturna com círculo de luz ao redor do player (z = 10)
        const escuridao = new Actor({ pos: vec(400, 300), width: 800, height: 600, z: 10 });
        escuridao.graphics.use(new Canvas({
            width: 800,
            height: 600,
            cache: false,
            draw: (ctx) => {
                ctx.clearRect(0, 0, 800, 600);
                if (this.dia) return;
                const p = this.jogador.pos;
                const luz = ctx.createRadialGradient(p.x, p.y, 40, p.x, p.y, 200);
                luz.addColorStop(0, "rgba(0,0,0,0)");
                luz.addColorStop(1, "rgba(0,0,0,0.92)");
                ctx.fillStyle = luz;
                ctx.fillRect(0, 0, 800, 600);
            },
        }));

        this.placar.z = 20;
        this.relogio.z = 20;

        this.add(chao);
        this.add(this.casa);
        this.add(gerador);
        this.add(horta);
        this.add(this.jogador);
        this.add(escuridao);
        this.add(iconeAlho);
        this.add(this.placar);
        this.add(this.relogio);
    }

    // sorteia uma das 4 bordas e cria um inimigo ali
    private criarInimigo(): void {
        const lado = Math.floor(Math.random() * 4);
        let x = 0;
        let y = 0;
        if (lado === 0) { x = Math.random() * 800; y = 0; }
        if (lado === 1) { x = Math.random() * 800; y = 600; }
        if (lado === 2) { x = 0; y = Math.random() * 600; }
        if (lado === 3) { x = 800; y = Math.random() * 600; }

        this.add(new Inimigo(x, y, this.jogador, (inimigo) => this.inimigoTocou(inimigo)));
    }

    // o alho é o escudo: gasta um e o inimigo some; sem alho, acabou
    private inimigoTocou(inimigo: Inimigo): void {
        if (this.fim) return;
        if (this.alhos > 0) {
            this.alhos--;
            this.placar.text = String(this.alhos);
            inimigo.kill();
        } else {
            this.fim = true;
            this.limparInimigos();
            this.engine.goToScene("gameover"); // troca para o palco da derrota
        }
    }

    private limparInimigos(): void {
        for (const ator of this.actors) {
            if (ator instanceof Inimigo) ator.kill();
        }
    }

    override onPreUpdate(engine: Engine, elapsedMs: number): void {
        if (this.fim) return;

        this.tempoCiclo += elapsedMs;
        const duracao = this.dia ? DURACAO_DIA : DURACAO_NOITE;
        if (this.tempoCiclo >= duracao) {
            this.tempoCiclo = 0;
            this.tempoInimigo = 0;
            this.dia = !this.dia;
            this.relogio.text = this.dia ? "Dia" : "Noite";
            this.relogio.font.color = this.dia ? Color.Yellow : Color.Cyan;

            if (this.dia) {
                this.casa.graphics.use(this.casaAbertaSprite);
                this.limparInimigos(); // amanheceu: eles somem
            } else {
                this.casa.graphics.use(this.casaFechadaSprite);
            }
        }

        // só de noite: a cada 5 s, um inimigo novo
        if (!this.dia) {
            this.tempoInimigo += elapsedMs;
            if (this.tempoInimigo >= INTERVALO_INIMIGO) {
                this.tempoInimigo = 0;
                this.criarInimigo();
            }
        }
    }

    override onPreLoad(loader: DefaultLoader): void {
    }

    override onActivate(context: SceneActivationContext<unknown>): void {
        // Garante que ao reiniciar vindo do Game Over o jogo volte limpo
        this.alhos = 0;
        this.dia = true;
        this.fim = false;
        this.tempoCiclo = 0;
        this.tempoInimigo = 0;
        this.placar.text = "0";
        this.relogio.text = "Dia";
        this.relogio.font.color = Color.Yellow;
        this.jogador.pos = vec(555, 210);
        if (this.casa && this.casaAbertaSprite) {
            this.casa.graphics.use(this.casaAbertaSprite);
        }
        this.limparInimigos();
    }

    override onDeactivate(context: SceneActivationContext): void {
    }

    override onPostUpdate(engine: Engine, elapsedMs: number): void {
    }

    override onPreDraw(ctx: ExcaliburGraphicsContext, elapsedMs: number): void {
    }

    override onPostDraw(ctx: ExcaliburGraphicsContext, elapsedMs: number): void {
    }
}
