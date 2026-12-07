// Baú: guarda o prêmio de uma tarefa. Aparece fechado perto do jogador; [E] abre e o prêmio cai
// no chão. O baú fica aberto até o jogador pegar o prêmio; depois mostra o baú vazio por um instante e some.

import { Actor, Scene, Vector } from "excalibur";
import { Resources } from "./resources";
import { Peca, pecasAlinhadas } from "./sprites";
import { Recompensa, TipoRecompensa } from "./recompensas";

const LARGURA_BAU = 38; // px no jogo
const TEMPO_VAZIO = 700; // ms mostrando o baú vazio antes de sumir
const ALCANCE = 38; // px para o jogador conseguir abrir

export interface BauNoChao {
    ator: Actor;
    apoio: Vector; // centro da base do baú
    premio: Recompensa;
    estado: "fechado" | "aberto" | "vazio";
    tempo: number;
    premioAtor?: Actor; // o prêmio que caiu no chão quando o baú foi aberto
}

export class Baus {
    private lista: BauNoChao[] = [];
    private pecas: Peca[] = []; // 0 = fechado, 1 = aberto com itens, 2 = aberto vazio

    constructor(private cena: Scene) {}

    private garantirPecas(): void {
        if (this.pecas.length === 0) {
            this.pecas = pecasAlinhadas([Resources.BauFechado, Resources.Bau, Resources.BauAberto], LARGURA_BAU);
        }
    }

    private mostrar(b: BauNoChao, i: number): void {
        const peca = this.pecas[i];
        if (!peca) return;
        b.ator.graphics.use(peca.sprite);
        b.ator.pos = b.apoio.add(new Vector(peca.dx, peca.dy));
    }

    colocar(premio: Recompensa, pos: Vector): void {
        this.garantirPecas();
        const b: BauNoChao = {
            ator: new Actor({ pos: pos.clone(), z: 3.5 }),
            apoio: pos.clone(),
            premio,
            estado: "fechado",
            tempo: 0,
        };
        this.mostrar(b, 0);
        this.cena.add(b.ator);
        this.lista.push(b);
    }

    fechadoPerto(p: Vector): BauNoChao | undefined {
        return this.lista
            .filter((b) => b.estado === "fechado" && b.apoio.distance(p) <= ALCANCE)
            .sort((x, y) => x.apoio.distance(p) - y.apoio.distance(p))[0];
    }

    // abre o baú; `premioAtor` é o prêmio que acabou de cair no chão (quando ele for pego, o baú some)
    abrir(b: BauNoChao, premioAtor: Actor): void {
        b.estado = "aberto";
        b.tempo = 0;
        b.premioAtor = premioAtor;
        this.mostrar(b, 1);
    }

    atualizar(elapsedMs: number): void {
        for (const b of this.lista) {
            if (b.estado === "aberto" && b.premioAtor?.isKilled) {
                b.estado = "vazio";
                b.tempo = 0;
                this.mostrar(b, 2);
            } else if (b.estado === "vazio") {
                b.tempo += elapsedMs;
            }
        }
        this.lista = this.lista.filter((b) => {
            if (b.estado === "vazio" && b.tempo >= TEMPO_VAZIO) {
                b.ator.kill();
                return false;
            }
            return true;
        });
    }

    // sobra de baús vazios (o level chama ao amanhecer, por segurança)
    limparVazios(): void {
        this.lista = this.lista.filter((b) => {
            if (b.estado !== "vazio") return true;
            b.ator.kill();
            return false;
        });
    }

    // quantos baús fechados guardam este tipo de prêmio (para não prometer a mesma cerca duas vezes)
    quantidade(tipo: TipoRecompensa): number {
        return this.lista.filter((b) => b.estado === "fechado" && b.premio.tipo === tipo).length;
    }

    desenharAneis(ctx: CanvasRenderingContext2D, t: number): void {
        for (const b of this.lista) {
            if (b.estado !== "fechado") continue;
            ctx.strokeStyle = "rgba(250, 204, 21, 0.95)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(b.apoio.x, b.apoio.y - 8, 22 + 2 * Math.sin(t * 4), 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    reiniciar(): void {
        this.lista.forEach((b) => b.ator.kill());
        this.lista = [];
    }
}