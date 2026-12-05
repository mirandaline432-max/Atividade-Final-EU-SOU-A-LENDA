import { Animation, ImageSource, Loader, range, SpriteSheet } from "excalibur";

// Importa direto da sua pasta src/images/ onde os arquivos já estão
import fundoImg from "./images/fundo.jpg";
import casaAbertaImg from "./images/casa_aberta.png";
import casaFechadaImg from "./images/casa_fechada.png";
import geradorConectadoImg from "./images/gerador_conectado.png";
import geradorDesconectadoImg from "./images/gerador_desconectado.png";
import hortaImg from "./images/horta.png";
import alhoImg from "./images/alho_colhido.png";
import playerIdleImg from "./images/player.png";
import playerWalkImg from "./images/player_andando.png";
import vampiroWalkImg from "./images/vampiro.png";
import vampiroAtaqueImg from "./images/vampiro_ataque.png";

export const Resources = {
  Fundo: new ImageSource(fundoImg),
  CasaAberta: new ImageSource(casaAbertaImg),
  CasaFechada: new ImageSource(casaFechadaImg),
  GeradorConectado: new ImageSource(geradorConectadoImg),
  GeradorDesconectado: new ImageSource(geradorDesconectadoImg),
  Horta: new ImageSource(hortaImg),
  Alho: new ImageSource(alhoImg),
  PlayerIdle: new ImageSource(playerIdleImg),
  PlayerWalk: new ImageSource(playerWalkImg),
  VampiroWalk: new ImageSource(vampiroWalkImg),
  VampiroAtaque: new ImageSource(vampiroAtaqueImg),
} as const;

export const loader = new Loader();
for (const res of Object.values(Resources)) {
  loader.addResource(res);
}

export function getSpritesAndAnimations() {
  const hortaSheet = SpriteSheet.fromImageSource({
    image: Resources.Horta,
    grid: {
      rows: 2,
      columns: 2,
      spriteWidth: Resources.Horta.width / 2,
      spriteHeight: Resources.Horta.height / 2,
    },
  });

  const alhoSheet = SpriteSheet.fromImageSource({
    image: Resources.Alho,
    grid: {
      rows: 1,
      columns: 3,
      spriteWidth: Resources.Alho.width / 3,
      spriteHeight: Resources.Alho.height,
    },
  });

  const playerIdleSheet = SpriteSheet.fromImageSource({
    image: Resources.PlayerIdle,
    grid: {
      rows: 1,
      columns: 4,
      spriteWidth: Resources.PlayerIdle.width / 4,
      spriteHeight: Resources.PlayerIdle.height,
    },
  });
    const playerIdleAnim = Animation.fromSpriteSheet(playerIdleSheet, range(0, 3), 450);


  const playerWalkSheet = SpriteSheet.fromImageSource({
    image: Resources.PlayerWalk,
    grid: {
      rows: 1,
      columns: 4,
      spriteWidth: Resources.PlayerWalk.width / 4,
      spriteHeight: Resources.PlayerWalk.height,
    },
  });
    const playerWalkAnim = Animation.fromSpriteSheet(playerWalkSheet, range(0, 3), 220);


  const vampiroWalkSheet = SpriteSheet.fromImageSource({
    image: Resources.VampiroWalk,
    grid: {
      rows: 1,
      columns: 4,
      spriteWidth: Resources.VampiroWalk.width / 4,
      spriteHeight: Resources.VampiroWalk.height,
    },
  });
  const vampiroWalkAnim = Animation.fromSpriteSheet(vampiroWalkSheet, range(0, 3), 160);

  const vampiroAtaqueSheet = SpriteSheet.fromImageSource({
    image: Resources.VampiroAtaque,
    grid: {
      rows: 1,
      columns: 4,
      spriteWidth: Resources.VampiroAtaque.width / 4,
      spriteHeight: Resources.VampiroAtaque.height,
    },
  });
  const vampiroAtaqueAnim = Animation.fromSpriteSheet(vampiroAtaqueSheet, range(0, 3), 120);

  return {
    hortaSheet,
    alhoSheet,
    playerIdleAnim,
    playerWalkAnim,
    vampiroWalkAnim,
    vampiroAtaqueAnim,
  };
}
