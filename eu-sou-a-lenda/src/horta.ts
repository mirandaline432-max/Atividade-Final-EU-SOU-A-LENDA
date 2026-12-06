import { Actor, SpriteSheet, vec } from "excalibur";
import { getSpritesAndAnimations } from "./resources";

// cada etapa sorteia um tempo entre o mínimo e o máximo (ms)
const TEMPO_MINIMO = 3000;
const TEMPO_MAXIMO = 9000;
const ESCALA = 0.16;

export class Horta extends Actor {
    estagio = 0; // 0 vazia, 1 plantado, 2 crescendo, 3 pronto
    private tempo = 0;
    private tempoDaEtapa = 0;
    private sheet!: SpriteSheet;

    constructor(x: number, y: number) {
        super({ name: "Horta", pos: vec(x, y), z: 1 });
    }

    override onInitialize(): void {
        this.sheet = getSpritesAndAnimations().hortaSheet;
        this.scale = vec(ESCALA, ESCALA);
        this.atualizarSprite();
    }

    override onPreUpdate(_engine: unknown, elapsedMs: number): void {
        if (this.estagio < 1 || this.estagio >= 3) return;
        this.tempo += elapsedMs;
        if (this.tempo >= this.tempoDaEtapa) {
            this.estagio++;
            this.sortearTempo();
            this.atualizarSprite();
        }
    }

    // planta ou colhe; devolve true quando colheu
    interagir(ehDia: boolean): boolean {
        if (this.estagio === 0) {
            this.estagio = 1;
            this.sortearTempo();
            this.atualizarSprite();
        } else if (this.estagio === 3 && ehDia) {
            this.reiniciar();
            return true;
        }
        return false;
    }

    getDica(ehDia: boolean): string {
        if (this.estagio === 0) return "[E] Plantar alho";
        if (this.estagio < 3) return "O alho está crescendo...";
        return ehDia ? "[E] Colher alho" : "Só dá para colher de dia";
    }

    reiniciar(): void {
        this.estagio = 0;
        this.tempo = 0;
        if (this.sheet) this.atualizarSprite();
    }

    private sortearTempo(): void {
        this.tempo = 0;
        this.tempoDaEtapa = TEMPO_MINIMO + Math.random() * (TEMPO_MAXIMO - TEMPO_MINIMO);
    }

    // grade 2x2: o estágio vira (coluna, linha)
    private atualizarSprite(): void {
        const sprite = this.sheet.getSprite(this.estagio % 2, Math.floor(this.estagio / 2));
        if (sprite) this.graphics.use(sprite);
    }
}