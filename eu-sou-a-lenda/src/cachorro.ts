// Cachorro de guarda. Dormindo até ser alimentado; alimentado, fica sentado e late
// avisando quando um vampiro chega perto (só à noite).
//
// ATENÇÃO: assume que cachorro.png tem 3 poses de larguras iguais, lado a lado:
// 0 = sentado, 1 = latindo, 2 = dormindo. Se a ordem for outra, troque POSE_* abaixo.

import { Actor, Scene, Sprite, Vector, vec } from "excalibur";
import { Resources } from "./resources";

export const POS_CACHORRO = vec(605, 178); // dentro da casa, no lugar marcado (à esquerda da sala de música)
const LARGURA_CACHORRO = 46; // px no jogo
const RAIO_ALERTA = 330; // px: distância em que ele percebe um vampiro
const INTERVALO_AVISO = 9000; // ms entre um aviso e outro

const POSE_SENTADO = 0;
const POSE_LATINDO = 1;
const POSE_DORMINDO = 2;

export class Cachorro {
    alimentado = false;
    private ator?: Actor;
    private poses: Sprite[] = [];
    private tempoAviso = 0;
    private tempo = 0;

    constructor(private cena: Scene) {}

    criar(): void {
        const img = Resources.Cachorro;
        const w = img.width / 3;
        const h = img.height;
        const k = LARGURA_CACHORRO / w;
        this.poses = [0, 1, 2].map(
            (i) =>
                new Sprite({
                    image: img,
                    sourceView: { x: i * w, y: 0, width: w, height: h },
                    destSize: { width: w * k, height: h * k },
                }),
        );
        this.ator = new Actor({ pos: POS_CACHORRO.clone(), z: 2.7 }); // acima do laboratório (2.5), para a ponta dele não cobrir o cachorro
        this.ator.graphics.use(this.poses[POSE_DORMINDO]);
        this.cena.add(this.ator);
    }

    alimentar(): void {
        this.alimentado = true;
    }

    // ao amanhecer ele gasta a ração e volta a dormir até ser alimentado de novo
    amanhecer(): void {
        this.alimentado = false;
    }

    reiniciar(): void {
        this.alimentado = false;
        this.tempoAviso = 0;
        if (this.ator) this.ator.pos = POS_CACHORRO.clone();
    }

    // devolve uma mensagem quando ele late avisando de vampiros (senão null)
    atualizar(elapsedMs: number, vampiros: { pos: Vector }[], dia: boolean): string | null {
        if (!this.ator || this.poses.length === 0) return null;
        this.tempo += elapsedMs;
        this.tempoAviso = Math.max(0, this.tempoAviso - elapsedMs);

        const perto = !dia && this.alimentado && vampiros.some((v) => v.pos.distance(POS_CACHORRO) < RAIO_ALERTA);
        let aviso: string | null = null;
        let pose = this.alimentado ? POSE_SENTADO : POSE_DORMINDO;

        if (perto) {
            pose = POSE_LATINDO;
            // pulinho de quem está latindo
            this.ator.pos = vec(POS_CACHORRO.x, POS_CACHORRO.y + Math.sin(this.tempo / 60) * 1.2);
            if (this.tempoAviso <= 0) {
                this.tempoAviso = INTERVALO_AVISO;
                aviso = "Au! Au! O cachorro está latindo: tem vampiro por perto!";
            }
        } else {
            this.ator.pos = POS_CACHORRO.clone();
        }
        this.ator.graphics.use(this.poses[pose]);
        return aviso;
    }
}