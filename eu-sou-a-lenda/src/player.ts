import { Actor, Animation, Canvas, CollisionType, Engine, Keys, Vector, clamp, vec } from "excalibur";
import { getSpritesAndAnimations } from "./resources";

const VELOCIDADE_NORMAL = 115;
const VELOCIDADE_CORRENDO = 185;

export class Player extends Actor {
  private idleAnim!: Animation;
  private walkAnim!: Animation;
  private olhandoEsquerda = false;
  folego = 100;

  constructor() {
    super({
      name: "Player",
      pos: vec(555, 145), // nasce no meio da casa
      width: 16,
      height: 12,
      collisionType: CollisionType.Active,
      z: 5,
    });
  }

  override onInitialize(): void {
    const { playerIdleAnim, playerWalkAnim } = getSpritesAndAnimations();
    this.idleAnim = playerIdleAnim;
    this.walkAnim = playerWalkAnim;

    // Aplica a escala APENAS no desenho (sprite), mantendo o corpo físico 1:1!
    this.idleAnim.scale = vec(0.11, 0.11);
    this.walkAnim.scale = vec(0.11, 0.11);

    // Offset visual para os pés do sprite coincidirem com a caixa verde de colisão
    this.graphics.offset = vec(0, -14);
    this.graphics.use(this.idleAnim);

    // Barrinha de fôlego acima da cabeça
    const barraFolego = new Actor({
      pos: vec(0, -34),
      width: 24,
      height: 4,
      z: 6,
    });
    barraFolego.graphics.use(
      new Canvas({
        width: 24,
        height: 4,
        cache: false,
        draw: (ctx) => {
          if (this.folego >= 99) return;
          ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
          ctx.fillRect(0, 0, 24, 4);
          ctx.fillStyle = this.folego > 25 ? "#38bdf8" : "#ef4444";
          ctx.fillRect(1, 1, (22 * this.folego) / 100, 2);
        },
      })
    );
    this.addChild(barraFolego);
  }

  override onPreUpdate(engine: Engine, elapsedMs: number): void {
    const teclado = engine.input.keyboard;
    const dt = elapsedMs / 1000;

    let dx = 0;
    let dy = 0;
    if (teclado.isHeld(Keys.W) || teclado.isHeld(Keys.Up)) dy -= 1;
    if (teclado.isHeld(Keys.S) || teclado.isHeld(Keys.Down)) dy += 1;
    if (teclado.isHeld(Keys.A) || teclado.isHeld(Keys.Left)) dx -= 1;
    if (teclado.isHeld(Keys.D) || teclado.isHeld(Keys.Right)) dx += 1;

    const querCorrer = teclado.isHeld(Keys.ShiftLeft) || teclado.isHeld(Keys.ShiftRight);
    const andando = dx !== 0 || dy !== 0;

    let velocidadeAtual = VELOCIDADE_NORMAL;
    if (andando && querCorrer && this.folego > 5) {
      velocidadeAtual = VELOCIDADE_CORRENDO;
      this.folego = Math.max(0, this.folego - 35 * dt);
    } else {
      this.folego = Math.min(100, this.folego + 22 * dt);
    }

    if (!andando) {
      this.vel = Vector.Zero;
      this.idleAnim.flipHorizontal = this.olhandoEsquerda;
      this.graphics.use(this.idleAnim);
    } else {
      this.vel = vec(dx, dy).normalize().scale(velocidadeAtual);

      if (dx < 0) this.olhandoEsquerda = true;
      if (dx > 0) this.olhandoEsquerda = false;

      this.walkAnim.flipHorizontal = this.olhandoEsquerda;
      this.graphics.use(this.walkAnim);
    }

    this.pos.x = clamp(this.pos.x, 15, 785);
    this.pos.y = clamp(this.pos.y, 15, 585);
  }
}
