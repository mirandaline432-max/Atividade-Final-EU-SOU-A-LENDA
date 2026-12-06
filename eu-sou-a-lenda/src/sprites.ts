import { ImageSource, Sprite } from "excalibur";

// Uma peça pronta para o jogo: o sprite já recortado e redimensionado, mais o
// deslocamento do seu centro em relação ao "ponto de apoio" (centro da base do objeto).
export interface Peca {
    sprite: Sprite;
    dx: number;
    dy: number;
}

interface Caixa {
    x: number;
    y: number;
    w: number;
    h: number;
}

const cacheCaixas = new Map<ImageSource, Caixa>();

// menor retângulo que contém todos os pixels não transparentes da imagem
function caixaOpaca(img: ImageSource): Caixa {
    const guardada = cacheCaixas.get(img);
    if (guardada) return guardada;

    const el = img.image;
    const largura = el.naturalWidth;
    const altura = el.naturalHeight;
    let caixa: Caixa = { x: 0, y: 0, w: largura, h: altura };

    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (ctx) {
        ctx.drawImage(el, 0, 0);
        const dados = ctx.getImageData(0, 0, largura, altura).data;
        let x0 = largura;
        let y0 = altura;
        let x1 = -1;
        let y1 = -1;
        for (let y = 0; y < altura; y++) {
            for (let x = 0; x < largura; x++) {
                if (dados[(y * largura + x) * 4 + 3] > 24) {
                    if (x < x0) x0 = x;
                    if (x > x1) x1 = x;
                    if (y < y0) y0 = y;
                    if (y > y1) y1 = y;
                }
            }
        }
        if (x1 >= 0) caixa = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    }
    cacheCaixas.set(img, caixa);
    return caixa;
}

// Recorta a margem transparente e escala as imagens para que o objeto da PRIMEIRA
// imagem tenha `larguraAlvo` pixels de largura no jogo.
// Se todas as imagens têm o mesmo tamanho (estados do mesmo objeto), elas são
// alinhadas pela posição original, e o objeto não "pula" ao trocar de estado.
export function pecasAlinhadas(imgs: ImageSource[], larguraAlvo: number, espelhar = false): Peca[] {
    const caixas = imgs.map(caixaOpaca);
    const ref = caixas[0];
    const k = larguraAlvo / ref.w;

    const mesmoTamanho = imgs.every((i) => i.width === imgs[0].width && i.height === imgs[0].height);

    let uniao: Caixa = ref;
    if (mesmoTamanho) {
        const x0 = Math.min(...caixas.map((c) => c.x));
        const y0 = Math.min(...caixas.map((c) => c.y));
        const x1 = Math.max(...caixas.map((c) => c.x + c.w));
        const y1 = Math.max(...caixas.map((c) => c.y + c.h));
        uniao = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }

    return imgs.map((img, i) => {
        const vista = mesmoTamanho ? uniao : caixas[i];
        const apoio = mesmoTamanho ? ref : caixas[i];
        const apoioX = apoio.x + apoio.w / 2;
        const apoioY = apoio.y + apoio.h;

        const sprite = new Sprite({
            image: img,
            sourceView: { x: vista.x, y: vista.y, width: vista.w, height: vista.h },
            destSize: { width: vista.w * k, height: vista.h * k },
        });
        if (espelhar) sprite.flipHorizontal = true;

        const dx = (vista.x + vista.w / 2 - apoioX) * k;
        const dy = (vista.y + vista.h / 2 - apoioY) * k;
        return { sprite, dx: espelhar ? -dx : dx, dy };
    });
}