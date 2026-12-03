import { Actor, Color, Engine, Keys } from "excalibur";
import { vec } from "excalibur";
import { Player } from "./player";

const TEMPO_ETAPA = 5000; // ms por etapa de crescimento
const DISTANCIA_MAXIMA = 160; // quão perto o player precisa estar
const CORES = ['#4a3320', '#5c4a1e', '#7a8f2a', '#e8e4c9']; // vazia, plantado, crescendo, pronto

export class Horta extends Actor {
  estagio = 0; // 0 vazia, 1 plantado, 2 crescendo, 3 pronto
  private tempo = 0;

  constructor(private jogador: Player, private aoColher: () => void, private ehDia: () => boolean) {
    super({
      name: 'Horta',
      pos: vec(200, 450),
      width: 240,
      height: 120,
      color: Color.fromHex(CORES[0]),
    });
  }

  override onPreUpdate(engine: Engine, elapsedMs: number): void {
    // o alho cresce sozinho enquanto não está pronto
    if (this.estagio >= 1 && this.estagio < 3) {
      this.tempo += elapsedMs;
      if (this.tempo >= TEMPO_ETAPA) {
        this.tempo = 0;
        this.estagio++;
        this.color = Color.fromHex(CORES[this.estagio]);
      }
    }

    const perto = this.pos.distance(this.jogador.pos) < DISTANCIA_MAXIMA;
    if (perto && engine.input.keyboard.wasPressed(Keys.E)) {
      if (this.estagio === 0) {
        this.estagio = 1; // planta
        this.tempo = 0;
        this.color = Color.fromHex(CORES[1]);
      } else if (this.estagio === 3 && this.ehDia()) {
        this.estagio = 0; // colhe
        this.color = Color.fromHex(CORES[0]);
        this.aoColher();
      }
    }
  }
}