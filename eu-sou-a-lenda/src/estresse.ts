// Estresse do jogador (0 a 100).
// Sobe à noite quando há vampiros por perto, quando o jogador está fora de casa e com sustos
// (pedras, batidas nas janelas, gritos). Desce devagar de dia e rápido ouvindo música.
// Efeitos: a lanterna encolhe quando o estresse passa de 50 e, no máximo, o jogador entra em pânico.

const MAXIMO = 100;
const DESCANSO_POR_SEGUNDO = 0.6; // de dia
const POR_VAMPIRO_PERTO = 1.2; // à noite, por vampiro por perto
const MAXIMO_POR_VAMPIROS = 4; // limite da subida por segundo
const FORA_DE_CASA = 0.8; // à noite, por segundo fora de casa
const TEMPO_ENTRE_AVISOS_PANICO = 6000; // ms
const ENCOLHE_LANTERNA = 0.35; // no estresse máximo a lanterna fica 35% menor

export interface SituacaoEstresse {
    noite: boolean;
    fora: boolean; // o jogador está fora de casa
    vampirosPerto: number;
}

export class Estresse {
    valor = 0;
    private tempoPanico = 0;

    reiniciar(): void {
        this.valor = 0;
        this.tempoPanico = 0;
    }

    susto(quanto: number): void {
        this.valor = Math.min(MAXIMO, this.valor + quanto);
    }

    acalmar(quanto: number): void {
        this.valor = Math.max(0, this.valor - quanto);
    }

    // devolve true quando é hora de avisar que o jogador está em pânico
    atualizar(elapsedMs: number, s: SituacaoEstresse): boolean {
        const seg = elapsedMs / 1000;
        if (s.noite) {
            let taxa = Math.min(MAXIMO_POR_VAMPIROS, s.vampirosPerto * POR_VAMPIRO_PERTO);
            if (s.fora) taxa += FORA_DE_CASA;
            this.valor += taxa * seg;
        } else {
            this.valor -= DESCANSO_POR_SEGUNDO * seg;
        }
        this.valor = Math.max(0, Math.min(MAXIMO, this.valor));

        if (this.valor >= MAXIMO) {
            this.tempoPanico += elapsedMs;
            if (this.tempoPanico >= TEMPO_ENTRE_AVISOS_PANICO) {
                this.tempoPanico = 0;
                return true;
            }
        } else {
            this.tempoPanico = 0;
        }
        return false;
    }

    // raio da lanterna: normal até 50 de estresse, depois vai encolhendo
    raioLanterna(base: number): number {
        const t = Math.max(0, (this.valor - 50) / 50);
        return base * (1 - ENCOLHE_LANTERNA * t);
    }

    desenharBarra(ctx: CanvasRenderingContext2D, x: number, y: number, largura: number, altura: number): void {
        ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
        ctx.fillRect(x, y, largura, altura);
        const cor = this.valor < 40 ? "#4ade80" : this.valor < 75 ? "#facc15" : "#f87171";
        ctx.fillStyle = cor;
        ctx.fillRect(x, y, (largura * this.valor) / MAXIMO, altura);
        ctx.strokeStyle = "rgba(226, 232, 240, 0.7)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, largura, altura);
    }
}