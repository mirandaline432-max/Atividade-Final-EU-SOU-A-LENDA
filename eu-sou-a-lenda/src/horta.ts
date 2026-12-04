import { Actor, Engine, Keys, SpriteSheet, vec } from "excalibur";
import { Player } from "./player";
import { getSpritesAndAnimations } from "./resources";

const TEMPO_ETAPA = 5000; // ms por etapa de crescimento
const DISTANCIA_MAXIMA = 160; // quão perto o player precisa estar

export class Horta extends Actor {
  estagio = 0; // 0 vazia, 1 plantado, 2 crescendo, 3 pronto
  private tempo = 0;
  private sheet!: SpriteSheet;

  constructor(
    private jogador: Player,
    private aoColher: () => void,
    private ehDia: () => boolean
  ) {
    super({
      name: "Horta",
      pos: vec(225, 345), // alinhado com o espaço da horta no fundo isométrico
      width: 240,
      height: 120,
      z: 1,
    });
  }

  override onInitialize(): void {
    const { hortaSheet } = getSpritesAndAnimations();
    this.sheet = hortaSheet;

    // Ajuste a escala conforme o tamanho em pixels do seu PNG
    this.scale = vec(0.26, 0.26);
    this.atualizarSprite();
  }

  private atualizarSprite(): void {
    // Mapeia estagio (0, 1, 2, 3) para (coluna, linha) na grade 2x2:
    // 0 -> (0, 0) vazia
    // 1 -> (1, 0) plantado
    // 2 -> (0, 1) crescendo
    // 3 -> (1, 1) pronto
    const col = this.estagio % 2;
    const row = Math.floor(this.estagio / 2);
    const sprite = this.sheet.getSprite(col, row);
    if (sprite) {
      this.graphics.use(sprite);
    }
  }

  override onPreUpdate(engine: Engine, elapsedMs: number): void {
    // o alho cresce sozinho enquanto não está pronto
    if (this.estagio >= 1 && this.estagio < 3) {
      this.tempo += elapsedMs;
      if (this.tempo >= TEMPO_ETAPA) {
        this.tempo = 0;
        this.estagio++;
        this.atualizarSprite();
      }
    }

    const perto = this.pos.distance(this.jogador.pos) < DISTANCIA_MAXIMA;
    if (perto && engine.input.keyboard.wasPressed(Keys.E)) {
      if (this.estagio === 0) {
        this.estagio = 1; // planta
        this.tempo = 0;
        this.atualizarSprite();
      } else if (this.estagio === 3 && this.ehDia()) {
        this.estagio = 0; // colhe
        this.atualizarSprite();
        this.aoColher();
      }
    }
  }
}
