// Tudo que muda com os dias fica aqui. Ajuste os números sem mexer no resto do jogo.

export const DURACAO_DIA = 30000; // ms

// a noite começa curta e vai crescendo a cada dia, até no máximo 35 s (para continuar jogável)
export const DURACAO_MAXIMA_NOITE = 35000; // ms
export function duracaoNoite(dia: number): number {
    return Math.min(DURACAO_MAXIMA_NOITE, 20000 + 5000 * (dia - 1));
}

// tempo entre um vampiro e o próximo (diminui com os dias, mínimo 3 s)
export function intervaloInimigo(dia: number): number {
    return Math.max(3000, 7000 - 500 * (dia - 1));
}

// velocidade dos vampiros: começam lentos e aceleram devagar
export function velocidadeVampiro(dia: number): number {
    return Math.min(70, 34 + 5 * (dia - 1));
}

// inteligência: 1 = bobos, 2 = acham o ponto fraco, 3 = rodeiam a casa, 4 = cerco coordenado
export function nivelDeInteligencia(dia: number): number {
    if (dia <= 2) return 1;
    if (dia <= 4) return 2;
    if (dia <= 7) return 3;
    return 4;
}

// chance de um vampiro sobreviver ao amanhecer (adaptação ao sol). `noite` = quantas noites já passaram.
export function chanceDeSobreviverAoSol(noite: number): number {
    if (noite <= 3) return 0;
    return Math.min(0.6, 0.1 * (noite - 3));
}

// chance de o vampiro gritar uma frase de cerco
export function chanceDeFala(nivel: number): number {
    return [0.3, 0.4, 0.55, 0.75][Math.min(Math.max(nivel, 1), 4) - 1];
}

export const FRASES_POR_NIVEL: string[][] = [
    ["Hmm... tem alguém aí?", "Abra... estou com fome...", "Ei... Neville..."],
    ["Saia, Neville!", "Abra a porta!", "Sabemos que está aí!"],
    ["Você não pode se esconder para sempre!", "Já achamos a sua janela!", "O sol não vai nos deter!"],
    ["Neville... nós voltamos mais fortes.", "O sol já não nos queima!", "Você está sozinho, Neville!"],
];

// de quanto em quanto tempo o vampiro joga pedra na casa (null = ainda não joga)
export function intervaloPedra(nivel: number): number | null {
    if (nivel < 2) return null;
    return Math.max(2500, 6000 - 1000 * (nivel - 2));
}

// tempo entre pancadas numa cerca ou no portão
export function intervaloPancada(nivel: number): number {
    return Math.max(900, 1700 - 250 * (nivel - 1));
}

// =====================================================================
// NOVO: vampiros que chamam os outros (só no nível 4: cerco coordenado)
// =====================================================================

// de quanto em quanto tempo um vampiro tenta chamar reforços (null = ainda não chama)
export function intervaloChamado(nivel: number): number | null {
    return nivel >= 4 ? 14000 : null;
}

// chance de o grito realmente chamar outro vampiro
export const CHANCE_CHAMAR = 0.6;

// limite de vampiros ao mesmo tempo (os reforços não podem lotar o mapa)
export const MAX_VAMPIROS = 14;

// =====================================================================
// NOVO: livro didático (a dica que aparece no começo de cada noite)
// =====================================================================

// quantos vampiros vêm numa noite, mais ou menos
export function vampirosEstimados(dia: number): number {
    return Math.max(1, Math.round(duracaoNoite(dia) / intervaloInimigo(dia)));
}

const DICAS_POR_NIVEL = [
    "Eles ainda são bobos: só batem nas janelas.",
    "Eles já procuram o ponto mais fraco da cerca e jogam pedras.",
    "Eles rodeiam a casa inteira procurando uma entrada.",
    "Eles atacam em grupo e chamam reforços. Cuidado!",
];

export function dicaDoLivro(dia: number): string {
    const nivel = nivelDeInteligencia(dia);
    const sol = chanceDeSobreviverAoSol(dia - 1) > 0 ? " Alguns já resistem ao sol." : "";
    return `Livro: esta noite vêm uns ${vampirosEstimados(dia)} vampiros (nível ${nivel}). ${DICAS_POR_NIVEL[nivel - 1]}${sol}`;
}