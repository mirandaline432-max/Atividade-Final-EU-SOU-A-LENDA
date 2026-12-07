import { Vector, vec } from "excalibur";

// paredes do cenário: a mesma lista serve para o player e para os vampiros
export type Parede = [Vector, Vector];

const linha = (pontos: [number, number][]): Parede[] =>
    pontos.slice(1).map((p, i) => [vec(pontos[i][0], pontos[i][1]), vec(p[0], p[1])]);

export const PAREDES_FIXAS: Parede[] = [
    // contorno de fora (a base das paredes da casa, seguindo o desenho)
    ...linha([
        [432, 227],
        [354, 188],
        [350, 112],
        [540, 19],
        [777, 123],
        [778, 195],
        [679, 240],
        [563, 307],
        [488, 256],
    ]),
    // contorno de dentro (chão visível)
    ...linha([
        [440, 164],
        [405, 139],
        [543, 61],
        [735, 152],
        [563, 232],
        [495, 195],
    ]),
    // batentes da porta
    ...linha([
        [440, 164],
        [432, 227],
    ]),
    ...linha([
        [495, 195],
        [488, 256],
    ]),
];

// só bloqueiam com a porta fechada
export const PAREDES_PORTA: Parede[] = [
    ...linha([
        [432, 227],
        [488, 256],
    ]),
    ...linha([
        [440, 164],
        [495, 195],
    ]),
];

// paredes que NÃO quebram: carro, casas vizinhas e os cantos do terreno.
// As cercas e o portão agora são BARREIRAS (no fim deste arquivo).
export const PAREDES_CENARIO: Parede[] = [
    // topo: fecha o vão entre a cerca do fundo e a da direita (fica fora da tela)
    ...linha([
        [435, 0],
        [675, 0],
    ]),
    // borda da direita (fora da tela)
    ...linha([
        [800, 62],
        [800, 385],
    ]),
    // quina de baixo, entre a cerca da frente e a da direita
    ...linha([
        [558, 526],
        [545, 535],
    ]),
    // cantos da cerca da frente, lado esquerdo
    ...linha([
        [12, 222],
        [12, 250],
    ]),
    ...linha([
        [236, 352],
        [236, 378],
    ]),
    // casa vizinha de cima
    ...linha([
        [10, 68],
        [86, 114],
        [225, 36],
        [225, 0],
    ]),
    // carro
    ...linha([
        [62, 344],
        [184, 412],
        [156, 442],
        [36, 372],
        [62, 344],
    ]),
    // ruínas de baixo
    ...linha([
        [0, 445],
        [42, 472],
        [42, 600],
    ]),
    ...linha([
        [82, 578],
        [152, 536],
        [215, 578],
        [215, 600],
    ]),
    ...linha([
        [792, 416],
        [648, 492],
        [795, 565],
    ]),
    ...linha([
        [648, 492],
        [632, 600],
    ]),
];

// o gerador tem o próprio colisor no level; aqui é só para os vampiros desviarem
const PAREDES_GERADOR: Parede[] = linha([
    [337, 198],
    [353, 198],
    [353, 212],
    [337, 212],
    [337, 198],
]);

// alonga o segmento em `folga` px nas duas pontas
function estender([a, b]: Parede, folga = 2): Parede {
    const direcao = b.sub(a).normalize();
    return [a.sub(direcao.scale(folga)), b.add(direcao.scale(folga))];
}

// os dois segmentos se cruzam?
function cruzam(a: Vector, b: Vector, [c, d]: Parede): boolean {
    const lado = (p: Vector, q: Vector, r: Vector) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    return lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0;
}

// =====================================================================
// BARREIRAS: o portão e cada trecho de cerca. Os vampiros batem nelas até quebrar.
// =====================================================================
export interface Barreira {
    id: string;
    nome: string; // aparece nas dicas de construção
    tipo: "portao" | "cerca";
    parede: Parede; // o segmento que bloqueia (jogador e vampiros)
    colisao: Parede; // o mesmo segmento, 2 px mais longo nas pontas (fecha a emenda entre trechos vizinhos)
    espelhar: boolean; // linhas que descem para a direita usam o sprite espelhado
    centro: Vector;
    saida: Vector; // direção (unitária) para FORA do quintal
    fora: Vector; // onde o vampiro fica batendo
    dentro: Vector; // o outro lado da barreira
    vida: number;
    vidaMax: number;
    construida: boolean; // já foi construída pelo jogador (no começo nada existe)
    inteira: boolean; // bloqueia enquanto estiver de pé
    utilizavel: boolean; // os dois lados são alcançáveis (se não, os vampiros ignoram este trecho)
    nascimento?: Vector; // de onde os vampiros que vêm por aqui nascem
}

export const VIDA_CERCA = 4; // pancadas até um trecho de cerca quebrar
const LARGURA_PECA_CERCA = 130; // cada trecho de cerca tem cerca de 130 px de largura
const DISTANCIA_ATAQUE = 24; // distância do ponto "fora"/"dentro" até a cerca

export const RUA_DO_PORTAO = vec(245, 425);

const PAREDE_PORTAO: Parede = [vec(234, 377), vec(317, 413)];

export const BARREIRA_PORTAO: Barreira = {
    id: "portao",
    nome: "portão da frente",
    tipo: "portao",
    parede: PAREDE_PORTAO,
    colisao: estender(PAREDE_PORTAO),
    espelhar: false,
    centro: vec(275.5, 395),
    saida: vec(-0.398, 0.917),
    fora: RUA_DO_PORTAO,
    dentro: vec(318, 355),
    vida: 5,
    vidaMax: 5,
    construida: false,
    inteira: false,
    utilizavel: true,
};

export const BARREIRAS: Barreira[] = [BARREIRA_PORTAO];

// muda a cada vez que uma barreira cai ou é consertada (para refazer o mapa de caminhos)
let versaoBarreiras = 0;

export function definirBarreiraInteira(b: Barreira, inteira: boolean): void {
    if (b.inteira === inteira) return;
    b.inteira = inteira;
    versaoBarreiras++;
}

// o jogador construiu este trecho (ou o portão): passa a existir e a bloquear
export function construirBarreira(b: Barreira): void {
    b.construida = true;
    b.vida = b.vidaMax;
    definirBarreiraInteira(b, true);
}

// onde os vampiros batem na casa (uma na frente e uma nos fundos), por causa do alho na porta
export const JANELA_FRENTE = vec(380, 215);
export const JANELA_FUNDOS = vec(700, 70);

export function definirPortaoFechado(fechado: boolean): void {
    definirBarreiraInteira(BARREIRA_PORTAO, fechado);
}
export function portaoFechado(): boolean {
    return BARREIRA_PORTAO.inteira;
}

// paredes que nunca quebram
export function temParedeFixa(a: Vector, b: Vector, portaAberta = false): boolean {
    const grupos = [PAREDES_FIXAS, PAREDES_CENARIO, PAREDES_GERADOR, portaAberta ? [] : PAREDES_PORTA];
    return grupos.some((paredes) => paredes.some((p) => cruzam(a, b, p)));
}

export function temParede(a: Vector, b: Vector, portaAberta: boolean): boolean {
    if (temParedeFixa(a, b, portaAberta)) return true;
    return BARREIRAS.some((br) => br.inteira && cruzam(a, b, br.colisao));
}

// pontos pelos quais passam as cercas: x1, y1, x2, y2, espelhar, direção de fora (x, y)
const LINHAS_CERCA: [number, number, number, number, boolean, number, number, string][] = [
    [12, 222, 435, 0, false, -0.465, -0.885, "fundos"],
    [675, 0, 800, 62, true, 0.444, -0.896, "lado direito (cima)"],
    [800, 385, 558, 526, false, 0.503, 0.864, "lado direito (baixo)"],
    [12, 236, 236, 365, true, -0.499, 0.866, "frente (esquerda)"],
    [315, 412, 545, 535, true, -0.472, 0.882, "frente (direita)"],
];

// pontos de passagem: volta em torno da casa
export const RONDA = [
    vec(320, 228),
    vec(450, 330),
    vec(610, 355),
    vec(789, 250),
    vec(789, 100),
    vec(545, 5),
    vec(335, 95),
];

export const FRENTE_DA_PORTA = vec(460, 268);
export const DENTRO_DA_PORTA = vec(472, 163);

const PORTAO = [RUA_DO_PORTAO, vec(276, 385), vec(318, 355)]; // rua, vão e quintal

const DESVIOS = [
    vec(55, 325),
    vec(205, 408),
    vec(165, 462),
    vec(18, 372), // carro
    vec(150, 515),
    vec(235, 570),
    vec(590, 525),
    vec(620, 585), // ruínas
    vec(365, 190), // gerador
];

const PASSAGENS = [...RONDA, FRENTE_DA_PORTA, DENTRO_DA_PORTA, ...PORTAO, ...DESVIOS];

// divide cada linha de cerca em trechos e cria uma barreira para cada um
let numeroCerca = 0;
for (const [x1, y1, x2, y2, espelhar, sx, sy, nomeLinha] of LINHAS_CERCA) {
    const partes = Math.max(1, Math.round(Math.abs(x2 - x1) / LARGURA_PECA_CERCA));
    for (let i = 0; i < partes; i++) {
        const a = vec(x1 + ((x2 - x1) * i) / partes, y1 + ((y2 - y1) * i) / partes);
        const b = vec(x1 + ((x2 - x1) * (i + 1)) / partes, y1 + ((y2 - y1) * (i + 1)) / partes);
        const centro = vec((a.x + b.x) / 2, (a.y + b.y) / 2);
        const saida = vec(sx, sy);
        const fora = centro.add(saida.scale(DISTANCIA_ATAQUE));
        const dentro = centro.sub(saida.scale(DISTANCIA_ATAQUE));

        // só vale se os dois lados da cerca são alcançáveis (sem carro, ruína ou casa no meio)
        const utilizavel = !temParedeFixa(centro, fora) && !temParedeFixa(centro, dentro);

        // procura um ponto de nascimento do lado de fora, com caminho livre até a cerca
        let nascimento: Vector | undefined;
        if (utilizavel) {
            for (const d of [90, 70, 50, 35]) {
                const s = centro.add(saida.scale(d));
                if (!temParedeFixa(s, fora)) {
                    nascimento = s;
                    break;
                }
            }
        }

        BARREIRAS.push({
            id: `cerca_${numeroCerca++}`,
            nome: partes > 1 ? `${nomeLinha} ${i + 1}/${partes}` : nomeLinha,
            tipo: "cerca",
            parede: [a, b],
            colisao: estender([a, b]),
            espelhar,
            centro,
            saida,
            fora,
            dentro,
            vida: VIDA_CERCA,
            vidaMax: VIDA_CERCA,
            construida: false,
            inteira: false,
            utilizavel,
            nascimento,
        });
    }
}

// escolhe por onde o próximo vampiro vai nascer.
// Nível 1: por qualquer lado. Nível 2 ou mais: preferem o ponto mais fraco (vão aberto ou cerca caída).
export function sortearNascimento(nivel = 1): { pos: Vector; barreira: Barreira } | undefined {
    const opcoes = BARREIRAS.filter((b) => b.tipo === "portao" || (b.utilizavel && b.nascimento));
    if (opcoes.length === 0) return undefined;
    const pesos = opcoes.map((b) => {
        const base = b.tipo === "portao" ? 2 : 1;
        if (nivel < 2) return base;
        if (!b.construida || !b.inteira) return base * 5;
        if (b.vida < b.vidaMax) return base * 3;
        return base;
    });
    let sorteio = Math.random() * pesos.reduce((soma, p) => soma + p, 0);
    for (let i = 0; i < opcoes.length; i++) {
        sorteio -= pesos[i];
        if (sorteio <= 0) return { pos: posicaoDeNascimento(opcoes[i]), barreira: opcoes[i] };
    }
    return { pos: posicaoDeNascimento(opcoes[0]), barreira: opcoes[0] };
}

function posicaoDeNascimento(b: Barreira): Vector {
    if (b.tipo === "portao") return vec(250 + Math.random() * 300, 592); // rua da frente
    return b.nascimento!.clone();
}

// =====================================================================
// CAMINHOS: o mapa de passagens só é refeito quando uma barreira muda
// =====================================================================
let grafoChave = "";
let grafoNos: Vector[] = [];
let grafoLigacoes: number[][] = [];

function obterGrafo(portaAberta: boolean): void {
    const chave = `${versaoBarreiras}-${portaAberta}`;
    if (chave === grafoChave) return;

    grafoNos = [...PASSAGENS];
    for (const b of BARREIRAS) {
        if (b.utilizavel) grafoNos.push(b.fora, b.dentro);
    }
    const n = grafoNos.length;
    grafoLigacoes = Array.from({ length: n }, () => new Array<number>(n).fill(Infinity));
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            if (!temParede(grafoNos[i], grafoNos[j], portaAberta)) {
                const d = grafoNos[i].distance(grafoNos[j]);
                grafoLigacoes[i][j] = d;
                grafoLigacoes[j][i] = d;
            }
        }
    }
    grafoChave = chave;
}

// próximo ponto do menor caminho sem atravessar parede (undefined = não há caminho)
export function proximoPasso(origem: Vector, destino: Vector, portaAberta: boolean): Vector | undefined {
    if (!temParede(origem, destino, portaAberta)) return destino;

    obterGrafo(portaAberta);
    const n = grafoNos.length;

    // distância de cada passagem até o destino (Dijkstra a partir do destino)
    const custo = new Array<number>(n).fill(Infinity);
    const pronto = new Array<boolean>(n).fill(false);
    for (let i = 0; i < n; i++) {
        if (!temParede(grafoNos[i], destino, portaAberta)) custo[i] = grafoNos[i].distance(destino);
    }
    for (let passo = 0; passo < n; passo++) {
        let u = -1;
        for (let i = 0; i < n; i++) {
            if (!pronto[i] && (u < 0 || custo[i] < custo[u])) u = i;
        }
        if (u < 0 || custo[u] === Infinity) break;
        pronto[u] = true;
        for (let v = 0; v < n; v++) {
            if (!pronto[v] && grafoLigacoes[u][v] < Infinity && custo[u] + grafoLigacoes[u][v] < custo[v]) {
                custo[v] = custo[u] + grafoLigacoes[u][v];
            }
        }
    }

    let melhor: Vector | undefined;
    let menor = Infinity;
    for (let i = 0; i < n; i++) {
        const distancia = origem.distance(grafoNos[i]);
        if (distancia > 4 && distancia + custo[i] < menor && !temParede(origem, grafoNos[i], portaAberta)) {
            menor = distancia + custo[i];
            melhor = grafoNos[i];
        }
    }
    return melhor;
}