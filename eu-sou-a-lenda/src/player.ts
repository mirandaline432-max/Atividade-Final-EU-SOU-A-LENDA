import { Actor, Color, Engine, Keys, Vector, vec } from "excalibur";

const VELOCIDADE = 200; // pixels por segundo

export class Player extends Actor {
  constructor() {
    super({
      name: 'Player',
      pos: vec(660, 130), // o mesmo centro da casa: ele nasce dentro dela
      width: 40,
      height: 40,
      color: Color.Yellow,
    });
  }

  override onPreUpdate(engine: Engine, elapsedMs: number): void {
    const teclado = engine.input.keyboard;

    // cada tecla segurada empurra numa direção
    let dx = 0;
    let dy = 0;
    if (teclado.isHeld(Keys.W) || teclado.isHeld(Keys.Up)) dy -= 1;    // cima
    if (teclado.isHeld(Keys.S) || teclado.isHeld(Keys.Down)) dy += 1;  // baixo
    if (teclado.isHeld(Keys.A) || teclado.isHeld(Keys.Left)) dx -= 1;  // esquerda
    if (teclado.isHeld(Keys.D) || teclado.isHeld(Keys.Right)) dx += 1; // direita

    if (dx === 0 && dy === 0) {
      this.vel = Vector.Zero; // nenhuma tecla: para
    } else {
      // normalize evita que a diagonal seja mais rápida
      this.vel = vec(dx, dy).normalize().scale(VELOCIDADE);
    }
  }
}