// Recompensas por tarefa concluída.
// Cada tarefa do dia mostra o nome do prêmio no painel; ao concluir, o prêmio cai no chão
// perto do jogador, com uma frase de parabéns no meio da tela.
// Para mudar as chances ou criar prêmios, edite só este arquivo.

// prêmios novos: a lógica deles fica em itens.ts
export type TipoExtra = "livro" | "municao" | "arma" | "pregos" | "granada" | "espelho" | "racao";

export type TipoRecompensa =
    | "cerca"
    | "semente"
    | "tabua"
    | "estaca"
    | "combustivel"
    | "gerador"
    | "portao"
    | TipoExtra;

// os prêmios que têm ícone próprio na lista de imagens do level.ts (todos menos combustível e os extras)
export type TipoComum = Exclude<TipoRecompensa, "combustivel" | TipoExtra>;

const TIPOS_EXTRA: TipoRecompensa[] = ["livro", "municao", "arma", "pregos", "granada", "espelho", "racao"];

export function ehExtra(tipo: TipoRecompensa): tipo is TipoExtra {
    return TIPOS_EXTRA.includes(tipo);
}

export interface Recompensa {
    tipo: TipoRecompensa;
    nome: string; // aparece no painel de tarefas
    frase: string; // aparece no meio da tela quando o prêmio cai
}

// o portão só entra no sorteio depois de tantos trechos de cerca construídos
export const PORTAO_APOS_CERCAS = 6;

// chances relativas. A cerca NÃO usa o número daqui: ela sempre fica com 50% do sorteio
// (o peso dela é calculado em sortearRecompensa, somando o peso de todos os outros prêmios disponíveis)
const PESOS: Record<TipoRecompensa, number> = {
    cerca: 0,
    semente: 20,
    tabua: 10,
    estaca: 8,
    combustivel: 4,
    gerador: 4,
    portao: 4,
    livro: 6,
    municao: 6,
    arma: 3,
    pregos: 8,
    granada: 6,
    espelho: 5,
    racao: 8,
};

const NOMES: Record<TipoRecompensa, string> = {
    cerca: "Trecho de cerca",
    semente: "Semente de alho",
    tabua: "Tábuas (+2)",
    estaca: "Estaca de madeira",
    combustivel: "Combustível",
    gerador: "Gerador novo",
    portao: "Portão da cerca",
    livro: "Livro didático",
    municao: "Munição (+6)",
    arma: "Pistola (6 balas)",
    pregos: "Pregos (+5)",
    granada: "Granada de luz",
    espelho: "Espelho",
    racao: "Ração (+2)",
};

const FRASES: Record<TipoRecompensa, string[]> = {
    cerca: [
        "Parabéns! Você ganhou um trecho de cerca. Pegue no chão e aperte B onde quiser construir.",
        "Boa! Mais um trecho de cerca para a sua fortaleza. Aperte B perto do lugar escolhido.",
        "Tarefa cumprida! Ganhou um trecho de cerca. Escolha o lado e aperte B.",
    ],
    semente: [
        "Parabéns! Você ganhou uma semente de alho. Plante na horta!",
        "Boa! Uma semente de alho para a próxima noite. Plante na horta!",
        "Tarefa cumprida! Ganhou uma semente de alho. Plante na horta!",
    ],
    tabua: [
        "Parabéns! Você ganhou 2 tábuas para consertar e reforçar.",
        "Boa! Tábuas novas para a sua fortaleza.",
        "Tarefa cumprida! Ganhou 2 tábuas.",
    ],
    estaca: [
        "Parabéns! Você ganhou uma estaca. Aperte Q perto de um vampiro.",
        "Boa! Uma estaca de madeira. Os vampiros estão ficando fortes: use Q.",
        "Tarefa cumprida! Ganhou uma estaca. Aperte Q perto de um vampiro.",
    ],
    combustivel: [
        "Parabéns! Você ganhou combustível para o gerador novo.",
        "Boa! Combustível para a noite. Abasteça o gerador novo.",
        "Tarefa cumprida! Ganhou combustível.",
    ],
    gerador: [
        "Parabéns! Você ganhou um gerador novo! Ele já está perto da caixa de luz.",
        "Boa! Um segundo gerador, que usa combustível. Ele já está instalado.",
    ],
    portao: [
        "Parabéns! Você ganhou o portão! Vá até o vão da cerca da frente e aperte B.",
        "Boa! O portão da fortaleza chegou. Vá até o vão da frente e aperte B.",
    ],
    livro: [
        "Parabéns! Você achou um livro didático sobre vampiros. No começo de cada noite ele diz o que esperar.",
        "Boa! Um livro de estudos sobre os vampiros. Ele vai avisar quantos vêm a cada noite.",
    ],
    municao: [
        "Parabéns! Você ganhou 6 balas. Aperte Q perto de um vampiro para atirar.",
        "Boa! Munição nova para a pistola.",
    ],
    arma: [
        "Parabéns! Você ganhou uma pistola com 6 balas. Aperte Q para atirar em um vampiro por perto.",
        "Boa! Uma pistola! Aperte Q para atirar. Cada tiro gasta uma bala.",
    ],
    pregos: [
        "Parabéns! Você ganhou 5 pregos. Eles são usados nos consertos no lugar das tábuas.",
        "Boa! Pregos para consertar a cerca e o portão sem gastar tábuas.",
    ],
    granada: [
        "Parabéns! Você ganhou uma granada de luz. Aperte G para ofuscar os vampiros por perto.",
        "Boa! Uma granada de luz. Aperte G quando eles chegarem perto.",
    ],
    espelho: [
        "Parabéns! Você ganhou um espelho. Aperte R para afastar os vampiros por perto.",
        "Boa! Um espelho: aperte R e os vampiros por perto vão fugir um pouco.",
    ],
    racao: [
        "Parabéns! Você ganhou 2 rações. Dê ao cachorro para ele ficar de guarda à noite.",
        "Boa! Ração para o cachorro. Alimentado, ele avisa quando vampiros chegam.",
    ],
};

export interface ContextoRecompensa {
    cercasLivres: number; // trechos de cerca ainda não construídos (e sem cerca na mão para eles)
    cercasConstruidas: number;
    portaoObtido: boolean;
    gerador2Liberado: boolean;
    livroObtido: boolean;
    armaObtida: boolean;
}

function escolher<T>(lista: T[]): T {
    return lista[Math.floor(Math.random() * lista.length)];
}

export function recompensaDoTipo(tipo: TipoRecompensa): Recompensa {
    return { tipo, nome: NOMES[tipo], frase: escolher(FRASES[tipo]) };
}

export function sortearRecompensa(ctx: ContextoRecompensa): Recompensa {
    const opcoes = (Object.keys(PESOS) as TipoRecompensa[]).filter((tipo) => {
        if (tipo === "cerca") return ctx.cercasLivres > 0;
        if (tipo === "portao") return ctx.cercasConstruidas >= PORTAO_APOS_CERCAS && !ctx.portaoObtido;
        if (tipo === "gerador") return !ctx.gerador2Liberado;
        if (tipo === "combustivel") return ctx.gerador2Liberado;
        if (tipo === "livro") return !ctx.livroObtido;
        if (tipo === "arma") return !ctx.armaObtida;
        if (tipo === "municao") return ctx.armaObtida;
        return true;
    });

    // a cerca fica sempre com 50% das chances: o peso dela é igual à soma de todos os outros
    const somaOutros = opcoes.filter((t) => t !== "cerca").reduce((soma, t) => soma + PESOS[t], 0);
    const peso = (tipo: TipoRecompensa) => (tipo === "cerca" ? somaOutros : PESOS[tipo]);

    const total = opcoes.reduce((soma, tipo) => soma + peso(tipo), 0);
    let sorteio = Math.random() * total;
    for (const tipo of opcoes) {
        sorteio -= peso(tipo);
        if (sorteio <= 0) return recompensaDoTipo(tipo);
    }
    return recompensaDoTipo("semente");
}