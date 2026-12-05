import { Actor, Animation, CollisionType, Engine, vec } from "excalibur";
import { Player } from "./player";
import { getSpritesAndAnimations } from "./resources";

const VELOCIDADE = 70;
const DISTANCIA_TOQUE = 35;

export class Inimigo extends Actor {
  private walkAnim!: Animation;
  private attackAnim!: Animation;

  constructor(
    x: number,
    y: number,
    private jogador: Player,
    private aoTocar: (inimigo: Inimigo) => void
  ) {
    super({
      name: "Inimigo",
      pos: vec(x, y),
      width: 140,
      height: 160,
      collisionType: CollisionType.Passive, // não trava nas barreiras invisíveis
      z: 5,
    });
  }

  override onInitialize(): void {
    const { vampiroWalkAnim, vampiroAtaqueAnim } = getSpritesAndAnimations();
    this.walkAnim = vampiroWalkAnim;
    this.attackAnim = vampiroAtaqueAnim;

    this.scale = vec(0.11, 0.11); // mesma proporção do player
    this.graphics.use(this.walkAnim);
  }

  override onPreUpdate(engine: Engine, elapsedMs: number): void {
    // aponta para o player e vai atrás dele
    const direcao = this.jogador.pos.sub(this.pos);
    this.vel = direcao.normalize().scale(VELOCIDADE);

    // vira o sprite na direção horizontal do jogador
    const olhandoEsquerda = this.vel.x < 0;
    this.walkAnim.flipHorizontal = olhandoEsquerda;
    this.attackAnim.flipHorizontal = olhandoEsquerda;

    if (direcao.distance() < DISTANCIA_TOQUE) {
      this.graphics.use(this.attackAnim);
      this.aoTocar(this);
    }
  }
}
