import { Animation, ImageSource, Loader, range, SpriteSheet } from "excalibur";

// Importa direto da sua pasta src/images/ onde os arquivos já estão
import fundoImg from "./images/fundo.jpg";
import casaAbertaImg from "./images/casa_aberta.png";
import casaFechadaImg from "./images/casa_fechada.png";
import geradorConectadoImg from "./images/gerador_conectado.png";
import geradorDesconectadoImg from "./images/gerador_desconectado.png";
import hortaImg from "./images/horta.png";
import alhoImg from "./images/alho_colhido.png";
import iconeAlhoImg from "./images/alho_icone.png";
import playerIdleImg from "./images/player.png";
import playerWalkImg from "./images/player_andando.png";
import vampiroWalkImg from "./images/vampiro.png";
import vampiroAtaqueImg from "./images/vampiro_ataque.png";

// === SPRITES NOVOS (ainda não usados no jogo; registrados para conferir os nomes) ===
// Antes de rodar, renomeie: cer_inteira -> cerca_inteira, image_797a19b6 -> item_granada_luz,
// image_9845d1e8 -> sala_musica, image_f1167dfc -> laboratorio, portao_reforçado -> portao_reforcado
import bauImg from "./images/bau.png";
import bauAbertoImg from "./images/bau_aberto.png";
import bauFechadoImg from "./images/bau_fechado.png";
import cachorroImg from "./images/cachorro.png";
import cercaInteiraImg from "./images/cerca_inteira.png";
import cercaDanificadaImg from "./images/cerca_danificada.png";
import cercaQuebradaImg from "./images/cerca_quebrada.png";
import portaoInteiroImg from "./images/portao_inteiro.png";
import portaoReforcadoImg from "./images/portao_reforcado.png";
import portaoQuebradoImg from "./images/portao_quebrado.png";
import geradorVazioImg from "./images/gerador_vazio.png";
import geradorAbastecendoImg from "./images/gerador_abastecendo.png";
import geradorLigadoImg from "./images/gerador_ligado.png";
import itemEspelhoImg from "./images/item_espelho.png";
import itemEstacaImg from "./images/item_estaca.png";
import itemGranadaLuzImg from "./images/item_granada_luz.png";
import itemKitReparosImg from "./images/item_kit_reparos.png";
import itemLivroImg from "./images/item_livro.png";
import sangueImg from "./images/sangue.png";
import laboratorioImg from "./images/laboratorio.png";
import salaMusicaImg from "./images/sala_musica.png";

export const Resources = {
  Fundo: new ImageSource(fundoImg),
  CasaAberta: new ImageSource(casaAbertaImg),
  CasaFechada: new ImageSource(casaFechadaImg),
  GeradorConectado: new ImageSource(geradorConectadoImg),
  GeradorDesconectado: new ImageSource(geradorDesconectadoImg),
  Horta: new ImageSource(hortaImg),
  Alho: new ImageSource(alhoImg),
  IconeAlho: new ImageSource(iconeAlhoImg),
  PlayerIdle: new ImageSource(playerIdleImg),
  PlayerWalk: new ImageSource(playerWalkImg),
  VampiroWalk: new ImageSource(vampiroWalkImg),
  VampiroAtaque: new ImageSource(vampiroAtaqueImg),

  // novos
  Bau: new ImageSource(bauImg), // aberto com itens
  BauAberto: new ImageSource(bauAbertoImg), // aberto sem itens
  BauFechado: new ImageSource(bauFechadoImg),
  Cachorro: new ImageSource(cachorroImg), // folha com 3 poses: sentado, latindo, dormindo
  CercaInteira: new ImageSource(cercaInteiraImg),
  CercaDanificada: new ImageSource(cercaDanificadaImg),
  CercaQuebrada: new ImageSource(cercaQuebradaImg),
  PortaoInteiro: new ImageSource(portaoInteiroImg),
  PortaoReforcado: new ImageSource(portaoReforcadoImg),
  PortaoQuebrado: new ImageSource(portaoQuebradoImg),
  GeradorVazio: new ImageSource(geradorVazioImg),
  GeradorAbastecendo: new ImageSource(geradorAbastecendoImg),
  GeradorLigado: new ImageSource(geradorLigadoImg),
  ItemEspelho: new ImageSource(itemEspelhoImg),
  ItemEstaca: new ImageSource(itemEstacaImg),
  ItemGranadaLuz: new ImageSource(itemGranadaLuzImg),
  ItemKitReparos: new ImageSource(itemKitReparosImg),
  ItemLivro: new ImageSource(itemLivroImg),
  Sangue: new ImageSource(sangueImg),
  Laboratorio: new ImageSource(laboratorioImg), // só modelo para os móveis
  SalaMusica: new ImageSource(salaMusicaImg), // só modelo para os móveis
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