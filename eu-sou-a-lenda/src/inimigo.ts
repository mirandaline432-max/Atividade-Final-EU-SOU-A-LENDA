import { Actor, Color, Engine, vec } from "excalibur";
import { Player } from "./player";

const VELOCIDADE = 70;
const DISTANCIA_TOQUE = 35;

export class Inimigo extends Actor {
  constructor(x: number, y: number, private jogador: Player, private aoTocar: (inimigo: Inimigo) => void) {
    super({
      name: 'Inimigo',
      pos: vec(x, y),
      width: 30,
      height: 30,
      color: Color.Red,
    });
  }

  override onPreUpdate(engine: Engine, elapsedMs: number): void {
    // aponta para o player e vai atrás dele
    const direcao = this.jogador.pos.sub(this.pos);
    this.vel = direcao.normalize().scale(VELOCIDADE);

    if (direcao.distance()< DISTANCIA_TOQUE) {
      this.aoTocar(this);
    }
  }
}