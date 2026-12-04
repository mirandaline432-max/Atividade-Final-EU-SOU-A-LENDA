import { Actor, Animation, Engine, vec } from "excalibur";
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
      width: 30,
      height: 30,
      z: 5, // fica acima do cenário/casa e abaixo da escuridão (z = 10)
    });
  }

  override onInitialize(): void {
    const { vampiroWalkAnim, vampiroAtaqueAnim } = getSpritesAndAnimations();
    this.walkAnim = vampiroWalkAnim;
    this.attackAnim = vampiroAtaqueAnim;

    // Ajuste a escala conforme o tamanho em pixels do seu PNG
    this.scale = vec(0.18, 0.18);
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
