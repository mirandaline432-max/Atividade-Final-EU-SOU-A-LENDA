import { Actor, Canvas, Color, DefaultLoader, Engine, ExcaliburGraphicsContext, Font, Label, Scene, SceneActivationContext, vec } from "excalibur";
import { Player } from "./player";
import { Horta } from "./horta";
import { Inimigo } from "./inimigo";

const DURACAO_DIA = 30000;   // ms
const DURACAO_NOITE = 30000; // ms
const INTERVALO_INIMIGO = 5000; // ms

export class MyLevel extends Scene {
    alhos = 0;
    dia = true;
    fim = false;
    private tempoCiclo = 0;
    private tempoInimigo = 0;
    jogador = new Player();

    placar = new Label({
        text: 'Alho: 0',
        pos: vec(20, 80),
        font: new Font({ size: 24, color: Color.White }),
    });

    relogio = new Label({
        text: 'Dia',
        pos: vec(20, 120),
        font: new Font({ size: 24, color: Color.Yellow }),
    });

    aviso = new Label({
        text: '',
        pos: vec(300, 280),
        font: new Font({ size: 48, color: Color.Red }),
    });

    override onInitialize(engine: Engine): void {
        engine.backgroundColor = Color.fromHex('#1e2a1e');

        const chao = new Actor({
            pos: vec(400, 300),
            width: 800,
            height: 600,
            color: Color.fromHex('#2f4a2f'),
        });

        const casa = new Actor({
            pos: vec(660, 130),
            width: 200,
            height: 160,
            color: Color.fromHex('#8b5a2b'),
        });

        const texto = new Label({
            text: 'teste',
            pos: vec(20, 40),
            font: new Font({ size: 24, color: Color.White }),
        });

        const horta = new Horta(
            this.jogador,
            () => {
                this.alhos++;
                this.placar.text = 'Alho: ' + this.alhos;
            },
            () => this.dia
        );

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
                luz.addColorStop(0, 'rgba(0,0,0,0)');
                luz.addColorStop(1, 'rgba(0,0,0,0.92)');
                ctx.fillStyle = luz;
                ctx.fillRect(0, 0, 800, 600);
            },
        }));

        texto.z = 20;
        this.placar.z = 20;
        this.relogio.z = 20;
        this.aviso.z = 20;

        this.add(chao);
        this.add(casa);
        this.add(horta);
        this.add(this.jogador);
        this.add(escuridao);
        this.add(texto);
        this.add(this.placar);
        this.add(this.relogio);
        this.add(this.aviso);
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
            this.placar.text = 'Alho: ' + this.alhos;
            inimigo.kill();
        } else {
    this.fim = true;
    this.limparInimigos();
    this.engine.goToScene('gameover'); // troca para o palco da derrota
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
            this.relogio.text = this.dia ? 'Dia' : 'Noite';
            if (this.dia) this.limparInimigos(); // amanheceu: eles somem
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