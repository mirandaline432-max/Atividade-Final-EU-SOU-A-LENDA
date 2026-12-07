// Sala de música: dentro da casa (área verde do lado direito do desenho).
// Segurando E o jogador ouve música e o estresse cai. Precisa de energia (gerador ligado).
// À noite a música faz barulho e atrai vampiros (o level cuida disso).

import { Actor, Canvas, CollisionType, Scene, vec } from "excalibur";
import { Resources } from "./resources";
import { pecasAlinhadas } from "./sprites";

export const POS_MUSICA = vec(655, 180); // base da sala de música; ajuste se cair numa parede
const LARGURA_MUSICA = 130; // px no jogo (ajuste se ficar grande ou pequena)

export class SalaMusica {
    energia = false; // o level atualiza a cada quadro (a luzinha acende com energia)

    constructor(private cena: Scene) {}

    criar(): void {
        const peca = pecasAlinhadas([Resources.SalaMusica], LARGURA_MUSICA)[0];
        const sala = new Actor({ pos: POS_MUSICA.add(vec(peca.dx, peca.dy)), z: 2.5 });
        sala.graphics.use(peca.sprite);
        this.cena.add(sala);

        // colisor: o jogador não atravessa a sala (retângulo no chão, sob o sprite)
        this.cena.add(
            new Actor({
                pos: vec(POS_MUSICA.x, POS_MUSICA.y - 12),
                width: 80,
                height: 24,
                collisionType: CollisionType.Fixed,
            }),
        );

        // luzinha em cima: verde com energia, vermelha sem energia
        const luz = new Actor({ pos: vec(POS_MUSICA.x, POS_MUSICA.y + peca.dy - peca.sprite.height / 2 - 6), z: 2.6 });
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
}