import { Actor, Animation, Engine, Keys, Vector, clamp, vec } from "excalibur";
import { getSpritesAndAnimations } from "./resources";

const VELOCIDADE = 200; // pixels por segundo

export class Player extends Actor {
  private idleAnim!: Animation;
  private walkAnim!: Animation;
  private olhandoEsquerda = false;

  constructor() {
    super({
      name: "Player",
      pos: vec(555, 210), // centro da casa no cenário isométrico (ajuste se precisar)
      width: 40,
      height: 40,
      z: 5, // fica acima da casa/horta e abaixo da escuridão (z = 10)
    });
  }

  override onInitialize(): void {
    const { playerIdleAnim, playerWalkAnim } = getSpritesAndAnimations();
    this.idleAnim = playerIdleAnim;
    this.walkAnim = playerWalkAnim;

    // Ajuste a escala conforme o tamanho em pixels do seu PNG
    this.scale = vec(0.18, 0.18);
    this.graphics.use(this.idleAnim);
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
      this.vel = Vector.Zero;
      this.idleAnim.flipHorizontal = this.olhandoEsquerda;
      this.graphics.use(this.idleAnim);
    } else {
      // normalize evita que a diagonal seja mais rápida
      this.vel = vec(dx, dy).normalize().scale(VELOCIDADE);

      if (dx < 0) this.olhandoEsquerda = true;
      if (dx > 0) this.olhandoEsquerda = false;

      this.walkAnim.flipHorizontal = this.olhandoEsquerda;
      this.graphics.use(this.walkAnim);
    }

    // Impede o jogador de sair da tela lógica (800x600)
    this.pos.x = clamp(this.pos.x, 25, 775);
    this.pos.y = clamp(this.pos.y, 25, 575);
  }
}
