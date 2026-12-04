import { Animation, ImageSource, Loader, range, SpriteSheet } from "excalibur";

// It is convenient to put your resources in one place
export const Resources = {
  Fundo: new ImageSource("./images/fundo.jpg"),
  CasaAberta: new ImageSource("./images/casa_aberta.png"),
  CasaFechada: new ImageSource("./images/casa_fechada.png"),
  GeradorConectado: new ImageSource("./images/gerador_conectado.png"),
  GeradorDesconectado: new ImageSource("./images/gerador_desconectado.png"),
  Horta: new ImageSource("./images/horta.png"),
  Alho: new ImageSource("./images/alho_colhido.png"),
  PlayerIdle: new ImageSource("./images/player.png"),
  PlayerWalk: new ImageSource("./images/player_andando.png"),
  VampiroWalk: new ImageSource("./images/vampiro.png"),
  VampiroAtaque: new ImageSource("./images/vampiro_ataque.png"),
} as const;

// We build a loader and add all of our resources to the boot loader
export const loader = new Loader();
for (const res of Object.values(Resources)) {
  loader.addResource(res);
}

// Helper para fatiar os SpriteSheets e montar as animações assim que o jogo carregar
export function getSpritesAndAnimations() {
  // Horta (grade 2x2: (0,0)=vazia, (1,0)=plantada, (0,1)=crescendo, (1,1)=pronta)
  const hortaSheet = SpriteSheet.fromImageSource({
    image: Resources.Horta,
    grid: {
      rows: 2,
      columns: 2,
      spriteWidth: Resources.Horta.width / 2,
      spriteHeight: Resources.Horta.height / 2,
    },
  });

  // Alho (1x3: (0,0)=fresco, (1,0)=seco, (2,0)=podre)
  const alhoSheet = SpriteSheet.fromImageSource({
    image: Resources.Alho,
    grid: {
      rows: 1,
      columns: 3,
      spriteWidth: Resources.Alho.width / 3,
      spriteHeight: Resources.Alho.height,
    },
  });

  // Player Parado (1x4)
  const playerIdleSheet = SpriteSheet.fromImageSource({
    image: Resources.PlayerIdle,
    grid: {
      rows: 1,
      columns: 4,
      spriteWidth: Resources.PlayerIdle.width / 4,
      spriteHeight: Resources.PlayerIdle.height,
    },
  });
  const playerIdleAnim = Animation.fromSpriteSheet(playerIdleSheet, range(0, 3), 250);

  // Player Andando (1x4)
  const playerWalkSheet = SpriteSheet.fromImageSource({
    image: Resources.PlayerWalk,
    grid: {
      rows: 1,
      columns: 4,
      spriteWidth: Resources.PlayerWalk.width / 4,
      spriteHeight: Resources.PlayerWalk.height,
    },
  });
  const playerWalkAnim = Animation.fromSpriteSheet(playerWalkSheet, range(0, 3), 140);

  // Vampiro Andando (1x4)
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

  // Vampiro Ataque (1x4)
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
