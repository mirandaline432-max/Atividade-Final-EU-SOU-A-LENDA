// Itens novos: livro, pistola e munição, pregos, granada de luz e espelho.
// A lógica fica aqui para o level.ts não crescer demais.

import { Canvas, Graphic, ImageSource, Vector } from "excalibur";
import { Resources } from "./resources";
import { pecasAlinhadas } from "./sprites";
import { TipoExtra } from "./recompensas";

// o que um vampiro precisa saber fazer (o Inimigo já faz tudo isso)
export interface VampiroAlvo {
    pos: Vector;
    ofuscar(ms: number): void;
    afastar(de: Vector, ms: number): void;
    queimarAoAmanhecer(): void;
}

const ALCANCE_TIRO = 230; // px
const RAIO_GRANADA = 180; // px
const RAIO_ESPELHO = 150; // px
const TEMPO_OFUSCADO = 4500; // ms parado, sem enxergar
const TEMPO_AFASTADO = 4000; // ms fugindo
export const MUNICAO_POR_CAIXA = 6;
export const PREGOS_POR_CAIXA = 5;
export const RACOES_INICIAIS = 2;
export const RACOES_POR_PREMIO = 2;

function maisPerto(p: Vector, vampiros: VampiroAlvo[], raio: number): VampiroAlvo | undefined {
    return vampiros
        .filter((v) => v.pos.distance(p) <= raio)
        .sort((a, b) => a.pos.distance(p) - b.pos.distance(p))[0];
}

export class Itens {
    livro = false;
    arma = false;
    municao = 0;
    pregos = 0;
    granadas = 0;
    espelhos = 0;
    racoes = RACOES_INICIAIS;
    private flash = 0; // clarão branco da granada (1 -> 0)

    reiniciar(): void {
        this.livro = false;
        this.arma = false;
        this.municao = 0;
        this.pregos = 0;
        this.granadas = 0;
        this.espelhos = 0;
        this.racoes = RACOES_INICIAIS;
        this.flash = 0;
    }

    coletar(tipo: TipoExtra): void {
        switch (tipo) {
            case "livro":
                this.livro = true;
                break;
            case "arma":
                this.arma = true; // se já tinha a pistola, vira munição extra
                this.municao += MUNICAO_POR_CAIXA;
                break;
            case "municao":
                this.municao += MUNICAO_POR_CAIXA;
                break;
            case "pregos":
                this.pregos += PREGOS_POR_CAIXA;
                break;
            case "granada":
                this.granadas++;
                break;
            case "espelho":
                this.espelhos++;
                break;
            case "racao":
                this.racoes += RACOES_POR_PREMIO;
                break;
        }
    }

    atualizar(elapsedMs: number): void {
        if (this.flash > 0) this.flash = Math.max(0, this.flash - elapsedMs / 600);
    }

    // Q: tiro em um vampiro até ALCANCE_TIRO px. Devolve null se não deu para atirar
    // (aí o level tenta a estaca).
    atirar(p: Vector, vampiros: VampiroAlvo[]): string | null {
        if (!this.arma || this.municao < 1) return null;
        const alvo = maisPerto(p, vampiros, ALCANCE_TIRO);
        if (!alvo) return null;
        this.municao--;
        alvo.queimarAoAmanhecer();
        return `Tiro certeiro! Balas restantes: ${this.municao}.`;
    }

    // G
    usarGranada(p: Vector, vampiros: VampiroAlvo[]): string {
        if (this.granadas < 1) return "Você não tem granada de luz.";
        const alvos = vampiros.filter((v) => v.pos.distance(p) <= RAIO_GRANADA);
        if (alvos.length === 0) return "Nenhum vampiro perto para usar a granada.";
        this.granadas--;
        this.flash = 1;
        alvos.forEach((v) => v.ofuscar(TEMPO_OFUSCADO));
        return `Luz! ${alvos.length} vampiro(s) ofuscado(s).`;
    }

    // R
    usarEspelho(p: Vector, vampiros: VampiroAlvo[]): string {
        if (this.espelhos < 1) return "Você não tem espelho.";
        const alvos = vampiros.filter((v) => v.pos.distance(p) <= RAIO_ESPELHO);
        if (alvos.length === 0) return "Nenhum vampiro perto para usar o espelho.";
        this.espelhos--;
        alvos.forEach((v) => v.afastar(p, TEMPO_AFASTADO));
        return `O espelho afastou ${alvos.length} vampiro(s).`;
    }

    // linhas extras do placar: [nome, quantidade, cor]
    itensDoHud(): [string, number, string][] {
        const lista: [string, number, string][] = [];
        if (this.arma) lista.push(["Balas [Q]", this.municao, "#fca5a5"]);
        if (this.pregos > 0) lista.push(["Pregos", this.pregos, "#cbd5e1"]);
        if (this.granadas > 0) lista.push(["Granada [G]", this.granadas, "#fde047"]);
        if (this.espelhos > 0) lista.push(["Espelho [R]", this.espelhos, "#93c5fd"]);
        lista.push(["Ração", this.racoes, "#fdba74"]);
        return lista;
    }

    // clarão branco da granada (chamado no começo do desenho da tela)
    desenharEfeitos(ctx: CanvasRenderingContext2D): void {
        if (this.flash <= 0) return;
        ctx.fillStyle = `rgba(255, 255, 255, ${this.flash * 0.75})`;
        ctx.fillRect(0, 0, 800, 600);
    }
}

// =====================================================================
// ÍCONES DOS PRÊMIOS NO CHÃO
// =====================================================================
const icone = (img: ImageSource, largura: number): Graphic => pecasAlinhadas([img], largura)[0].sprite;

function desenhado(largura: number, altura: number, desenho: (ctx: CanvasRenderingContext2D) => void): Graphic {
    return new Canvas({ width: largura, height: altura, cache: true, draw: desenho });
}

export function iconeDeItemExtra(tipo: TipoExtra): Graphic {
    switch (tipo) {
        case "livro":
            return icone(Resources.ItemLivro, 30);
        case "granada":
            return icone(Resources.ItemGranadaLuz, 28);
        case "espelho":
            return icone(Resources.ItemEspelho, 28);
        case "municao":
            return desenhado(30, 30, (ctx) => {
                for (let i = 0; i < 3; i++) {
                    ctx.fillStyle = "#facc15";
                    ctx.fillRect(4 + i * 8, 13, 6, 14);
                    ctx.fillStyle = "#d97706";
                    ctx.fillRect(4 + i * 8, 7, 6, 7);
                }
            });
        case "arma":
            return desenhado(34, 28, (ctx) => {
                ctx.fillStyle = "#475569";
                ctx.strokeStyle = "#0f172a";
                ctx.lineWidth = 2;
                ctx.fillRect(3, 6, 26, 8); // cano e corpo
                ctx.strokeRect(3, 6, 26, 8);
                ctx.fillStyle = "#1f2937";
                ctx.fillRect(7, 14, 8, 11); // cabo
                ctx.strokeRect(7, 14, 8, 11);
            });
        case "racao":
            return desenhado(30, 24, (ctx) => {
                ctx.fillStyle = "#b45309";
                ctx.strokeStyle = "#1f2937";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(3, 10);
                ctx.lineTo(27, 10);
                ctx.lineTo(23, 22);
                ctx.lineTo(7, 22);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = "#92400e";
                for (let i = 0; i < 4; i++) ctx.fillRect(6 + i * 5, 5, 4, 5); // ração no pote
            });
        case "pregos":
            return desenhado(30, 30, (ctx) => {
                ctx.strokeStyle = "#cbd5e1";
                ctx.fillStyle = "#e2e8f0";
                ctx.lineWidth = 2;
                for (let i = 0; i < 3; i++) {
                    const x = 7 + i * 8;
                    ctx.beginPath();
                    ctx.moveTo(x, 8);
                    ctx.lineTo(x, 26);
                    ctx.stroke();
                    ctx.fillRect(x - 3, 5, 6, 3); // cabeça do prego
                }
            });
    }
}