// Sangue e laboratório.
// Vampiro que morre à noite deixa uma mancha de sangue. Passar por cima coleta uma amostra.
// No laboratório (dentro da casa, precisa de energia) a amostra é analisada: o scanner mostra
// quantos vampiros vêm e quantos resistem ao sol, e a cada 3 análises dá uma granada de luz.
//
// O sprite do laboratório é o laboratorio.png.

import { Actor, Canvas, CollisionType, Scene, Vector, vec } from "excalibur";
import { Resources } from "./resources";
import { Peca, pecasAlinhadas } from "./sprites";
import { chanceDeSobreviverAoSol, nivelDeInteligencia, vampirosEstimados } from "./dificuldade";

export const POS_LAB = vec(546, 134); // base do laboratório: canto de trás da casa (área verde do desenho)
const LARGURA_LAB = 118; // px no jogo (ajuste se ficar grande ou pequeno)
const MAX_MANCHAS = 6; // manchas ao mesmo tempo no chão
const RAIO_COLETA = 24; // px
const LARGURA_SANGUE = 28; // px no jogo
export const ANALISES_POR_GRANADA = 3;

export class Laboratorio {
    amostras = 0;
    analisadas = 0;
    energia = false; // o level atualiza a cada quadro (o scanner acende com energia)
    private manchas: Actor[] = [];
    private pecaSangue?: Peca;

    constructor(private cena: Scene) {}

    criar(): void {
        // o sprite do laboratório (laboratorio.png), com a base apoiada em POS_LAB
        const peca = pecasAlinhadas([Resources.Laboratorio], LARGURA_LAB)[0];
        const lab = new Actor({ pos: POS_LAB.add(vec(peca.dx, peca.dy)), z: 2.5 });
        lab.graphics.use(peca.sprite);
        this.cena.add(lab);

        // colisor: o jogador não atravessa o laboratório (retângulo no chão, sob o sprite)
        this.cena.add(
            new Actor({
                pos: vec(POS_LAB.x, POS_LAB.y - 10),
                width: 74,
                height: 22,
                collisionType: CollisionType.Fixed,
            }),
        );

        // luzinha em cima: verde com energia, vermelha sem energia (o scanner precisa de energia)
        const luz = new Actor({ pos: vec(POS_LAB.x, POS_LAB.y + peca.dy - peca.sprite.height / 2 - 6), z: 2.6 });
        luz.graphics.use(
            new Canvas({
                width: 14,
                height: 14,
                cache: false,
                draw: (ctx: CanvasRenderingContext2D) => {
                    ctx.clearRect(0, 0, 14, 14);
                    const pisca = Math.floor(performance.now() / 500) % 2 === 0;
                    ctx.fillStyle = this.energia ? (pisca ? "#4ade80" : "#16a34a") : "#ef4444";
                    ctx.strokeStyle = "#0f172a";
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(7, 7, 5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                },
            }),
        );
        this.cena.add(luz);
    }

    get manchasNoChao(): number {
        return this.manchas.length;
    }

    // o vampiro morreu aqui
    soltarSangue(pos: Vector): void {
        if (this.manchas.length >= MAX_MANCHAS) return;
        if (!this.pecaSangue) this.pecaSangue = pecasAlinhadas([Resources.Sangue], LARGURA_SANGUE)[0];
        const ator = new Actor({ pos: pos.add(vec(this.pecaSangue.dx, this.pecaSangue.dy)), z: 1.5 });
        ator.graphics.use(this.pecaSangue.sprite);
        this.cena.add(ator);
        this.manchas.push(ator);
    }

    // coleta as manchas perto do jogador; devolve quantas amostras pegou
    recolher(p: Vector): number {
        let pegou = 0;
        this.manchas = this.manchas.filter((m) => {
            if (m.pos.distance(p) > RAIO_COLETA) return true;
            m.kill();
            pegou++;
            return false;
        });
        this.amostras += pegou;
        return pegou;
    }

    // gasta uma amostra. `dia` = dia atual (a noite que vem é a deste dia)
    analisar(dia: number): { texto: string; bonusGranada: boolean } {
        this.amostras--;
        this.analisadas++;
        const resistem = Math.round(chanceDeSobreviverAoSol(dia - 1) * 100);
        const texto =
            `Análise: esta noite vêm uns ${vampirosEstimados(dia)} vampiros (nível ${nivelDeInteligencia(dia)}). ` +
            (resistem > 0 ? `${resistem}% já resistem ao sol.` : "Nenhum resiste ao sol ainda.");
        return { texto, bonusGranada: this.analisadas % ANALISES_POR_GRANADA === 0 };
    }

    reiniciar(): void {
        this.manchas.forEach((m) => m.kill());
        this.manchas = [];
        this.amostras = 0;
        this.analisadas = 0;
    }
}