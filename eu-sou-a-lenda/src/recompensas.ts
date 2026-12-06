// Recompensas por tarefa concluída.
// Cada tarefa do dia mostra o nome do prêmio no painel; ao concluir, o prêmio cai no chão
// perto do jogador, com uma frase de parabéns no meio da tela.
// Para mudar as chances ou criar prêmios, edite só este arquivo.

export type TipoRecompensa = "cerca" | "semente" | "tabua" | "estaca" | "combustivel" | "gerador" | "portao";

export interface Recompensa {
    tipo: TipoRecompensa;
    nome: string; // aparece no painel de tarefas
    frase: string; // aparece no meio da tela quando o prêmio cai
}

// o portão só entra no sorteio depois de tantos trechos de cerca construídos
export const PORTAO_APOS_CERCAS = 6;

// chances relativas (a cerca tem 50% do total quando todos os prêmios estão disponíveis)
const PESOS: Record<TipoRecompensa, number> = {
    cerca: 50,
    semente: 20,
    tabua: 10,
    estaca: 8,
    combustivel: 4,
    gerador: 4,
    portao: 4,
};

const NOMES: Record<TipoRecompensa, string> = {
    cerca: "Trecho de cerca",
    semente: "Semente de alho",
    tabua: "Tábuas (+2)",
    estaca: "Estaca de madeira",
    combustivel: "Combustível",
    gerador: "Gerador novo",
    portao: "Portão da cerca",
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
};

export interface ContextoRecompensa {
    cercasLivres: number; // trechos de cerca ainda não construídos (e sem cerca na mão para eles)
    cercasConstruidas: number;
    portaoObtido: boolean;
    gerador2Liberado: boolean;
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
        return true;
    });
    const total = opcoes.reduce((soma, tipo) => soma + PESOS[tipo], 0);
    let sorteio = Math.random() * total;
    for (const tipo of opcoes) {
        sorteio -= PESOS[tipo];
        if (sorteio <= 0) return recompensaDoTipo(tipo);
    }
    return recompensaDoTipo("semente");
}