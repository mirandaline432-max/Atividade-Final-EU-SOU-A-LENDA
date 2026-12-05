import { Actor, Animation, CollisionType, Color, Engine, Font, Label, vec } from "excalibur";
import { Player } from "./player";
import { getSpritesAndAnimations } from "./resources";

const VELOCIDADE = 65;
const DISTANCIA_TOQUE = 32;
const FALAS_CERCO = ["Saia, Neville!", "Abra a porta!", "Sabemos que está aí!"];

export class Inimigo extends Actor {
  private walkAnim!: Animation;
  private attackAnim!: Animation;
  private tempoGolpe = 0;

  constructor(
    x: number,
    y: number,
    private jogador: Player,
    private portaFechada: () => boolean,
    private aoTocarPlayer: (inimigo: Inimigo) => void,
    private aoBaterNaPorta: (inimigo: Inimigo) => void
  ) {
    super({
      name: "Inimigo",
      pos: vec(x, y),
      width: 120,
      height: 140,
      collisionType: CollisionType.Passive,
      z: 5,
    });
  }

  override onInitialize(): void {
    const { vampiroWalkAnim, vampiroAtaqueAnim } = getSpritesAndAnimations();
    this.walkAnim = vampiroWalkAnim;
    this.attackAnim = vampiroAtaqueAnim;

    this.scale = vec(0.11, 0.11);
    this.graphics.use(this.walkAnim);

    // 40% de chance de surgir gritando na rua
    if (Math.random() < 0.4) {
      const fala = new Label({
        text: FALAS_CERCO[Math.floor(Math.random() * FALAS_CERCO.length)],
        pos: vec(0, -135),
        font: new Font({ size: 85, color: Color.fromHex("#fca5a5") }),
        z: 15,
      });
      this.addChild(fala);
    }
  }

  override onPreUpdate(engine: Engine, elapsedMs: number): void {
    // Se a porta estiver fechada e o jogador dentro de casa, os vampiros cercam a porta
    const alvo = this.portaFechada() ? vec(505, 275) : this.jogador.pos;
    const direcao = alvo.sub(this.pos);
    const distancia = direcao.distance();

    const olhandoEsquerda = direcao.x < 0;
    this.walkAnim.flipHorizontal = olhandoEsquerda;
    this.attackAnim.flipHorizontal = olhandoEsquerda;

    if (distancia < DISTANCIA_TOQUE) {
      this.vel = vec(0, 0);
      this.graphics.use(this.attackAnim);
      this.tempoGolpe += elapsedMs;

      if (this.portaFechada()) {
        // Bate na porta a cada 2,5 segundos
        if (this.tempoGolpe >= 2500) {
          this.tempoGolpe = 0;
          this.aoBaterNaPorta(this);
        }
      } else {
        this.aoTocarPlayer(this);
      }
    } else {
      this.vel = direcao.normalize().scale(VELOCIDADE);
      this.graphics.use(this.walkAnim);
    }
  }
}
