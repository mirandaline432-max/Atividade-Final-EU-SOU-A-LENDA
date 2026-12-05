import { Actor, Animation, CollisionType, Engine, Keys, Vector, clamp, vec } from "excalibur";
import { getSpritesAndAnimations } from "./resources";

const VELOCIDADE = 200; // pixels por segundo

export class Player extends Actor {
  private idleAnim!: Animation;
  private walkAnim!: Animation;
  private olhandoEsquerda = false;

  constructor() {
    super({
      name: "Player",
      pos: vec(555, 195), // nasce dentro da casa
      width: 140,
      height: 160,
      collisionType: CollisionType.Active,
      z: 5,
    });
  }

  override onInitialize(): void {
    const { playerIdleAnim, playerWalkAnim } = getSpritesAndAnimations();
    this.idleAnim = playerIdleAnim;
    this.walkAnim = playerWalkAnim;

    this.scale = vec(0.11, 0.11);
    this.graphics.use(this.idleAnim);
  }

  override onPreUpdate(engine: Engine, elapsedMs: number): void {
    const teclado = engine.input.keyboard;

    let dx = 0;
    let dy = 0;
    if (teclado.isHeld(Keys.W) || teclado.isHeld(Keys.Up)) dy -= 1;
    if (teclado.isHeld(Keys.S) || teclado.isHeld(Keys.Down)) dy += 1;
    if (teclado.isHeld(Keys.A) || teclado.isHeld(Keys.Left)) dx -= 1;
    if (teclado.isHeld(Keys.D) || teclado.isHeld(Keys.Right)) dx += 1;

    if (dx === 0 && dy === 0) {
      this.vel = Vector.Zero;
      this.idleAnim.flipHorizontal = this.olhandoEsquerda;
      this.graphics.use(this.idleAnim);
    } else {
      this.vel = vec(dx, dy).normalize().scale(VELOCIDADE);

      if (dx < 0) this.olhandoEsquerda = true;
      if (dx > 0) this.olhandoEsquerda = false;

      this.walkAnim.flipHorizontal = this.olhandoEsquerda;
      this.graphics.use(this.walkAnim);
    }

    this.pos.x = clamp(this.pos.x, 25, 775);
    this.pos.y = clamp(this.pos.y, 25, 575);
  }
}
