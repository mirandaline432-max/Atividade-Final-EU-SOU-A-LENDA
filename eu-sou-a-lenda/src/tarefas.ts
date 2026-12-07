// Tarefas do dia: o jogo sorteia 3 da lista TAREFAS a cada amanhecer.
// Só entram no sorteio as tarefas disponíveis e que ainda não estão feitas.
// Para criar uma tarefa nova, adicione um item em TAREFAS
// (e, se ela precisar de algo novo, um campo em EstadoTarefas).

export type EstadoPortao = "ausente" | "inteiro" | "reforcado" | "quebrado";

export interface EstadoTarefas {
    alhosColhidosHoje: number;
    metaAlhos: number;
    estadoColaresPorta: number; // 0 fresco, 1 velho, 2 podre
    portaAberta: boolean;
    jogadorDentro: boolean;
    energiaLigada: boolean; // gerador 1 ou gerador 2
    tomadaSolta: boolean; // a tomada do gerador 1 saiu
    gerador2Liberado: boolean;
    gerador2TemCombustivel: boolean;
    estadoPortao: EstadoPortao;
    cercasDanificadas: number; // trechos construídos com dano ou quebrados
    sementes: number;
    hortaVazia: boolean;
    plantouHoje: number;
    // NOVO (etapa 2)
    cachorroAlimentado: boolean;
    racoes: number;
    manchasDeSangue: number; // manchas no chão esperando coleta
    amostras: number; // amostras de sangue na mão
    sangueColetadoHoje: number;
    analisadasHoje: number;
    // NOVO (etapa 3)
    estresse: number; // 0 a 100
    musicaHoje: number;
}

export interface Tarefa {
    id: string;
    texto: (e: EstadoTarefas) => string;
    feita: (e: EstadoTarefas) => boolean;
    // se existir, a tarefa só entra no sorteio quando devolver true
    disponivel?: (e: EstadoTarefas) => boolean;
}

export const QUANTIDADE_POR_DIA = 3;

export const TAREFAS: Tarefa[] = [
    {
        id: "plantar_alho",
        texto: () => "Plantar alho na horta",
        feita: (e) => e.plantouHoje >= 1,
        disponivel: (e) => e.sementes > 0 && e.hortaVazia,
    },
    {
        id: "colher_alho",
        texto: (e) => `Colher alho (${Math.min(e.alhosColhidosHoje, e.metaAlhos)}/${e.metaAlhos})`,
        feita: (e) => e.alhosColhidosHoje >= e.metaAlhos,
        disponivel: (e) => e.metaAlhos >= 1,
    },
    {
        id: "trocar_alhos",
        texto: () => "Trocar alhos velhos da porta",
        feita: (e) => e.estadoColaresPorta === 0,
    },
    {
        id: "ligar_gerador",
        texto: () => "Ligar eletricidade (gerador)",
        feita: (e) => e.energiaLigada,
        disponivel: (e) => !e.tomadaSolta,
    },
    {
        id: "reconectar_tomada",
        texto: () => "Reconectar a tomada do gerador",
        feita: (e) => !e.tomadaSolta,
        disponivel: (e) => e.tomadaSolta,
    },
    {
        id: "abastecer_gerador",
        texto: () => "Abastecer o gerador novo",
        feita: (e) => e.gerador2TemCombustivel,
        disponivel: (e) => e.gerador2Liberado && !e.gerador2TemCombustivel,
    },
    {
        id: "trancar_porta",
        texto: () => "Entrar e trancar a porta",
        feita: (e) => !e.portaAberta && e.jogadorDentro,
    },
    {
        id: "reforcar_portao",
        texto: () => "Reforçar o portão da cerca",
        feita: (e) => e.estadoPortao === "reforcado",
        disponivel: (e) => e.estadoPortao === "inteiro",
    },
    {
        id: "consertar_portao",
        texto: () => "Consertar o portão arrombado",
        feita: (e) => e.estadoPortao !== "quebrado",
        disponivel: (e) => e.estadoPortao === "quebrado",
    },
    {
        id: "consertar_cerca",
        texto: (e) => `Consertar a cerca (${e.cercasDanificadas} trechos)`,
        feita: (e) => e.cercasDanificadas === 0,
        disponivel: (e) => e.cercasDanificadas > 0,
    },
    // NOVO (etapa 2)
    {
        id: "alimentar_cachorro",
        texto: () => "Alimentar o cachorro",
        feita: (e) => e.cachorroAlimentado,
        disponivel: (e) => !e.cachorroAlimentado && e.racoes > 0,
    },
    {
        id: "coletar_sangue",
        texto: () => "Coletar sangue de vampiro",
        feita: (e) => e.sangueColetadoHoje >= 1,
        disponivel: (e) => e.manchasDeSangue > 0,
    },
    {
        id: "analisar_amostra",
        texto: () => "Analisar a amostra no laboratório",
        feita: (e) => e.analisadasHoje >= 1,
        disponivel: (e) => e.amostras > 0,
    },
    // NOVO (etapa 3)
    {
        id: "ouvir_musica",
        texto: () => "Ouvir música para se acalmar",
        feita: (e) => e.musicaHoje >= 1,
        disponivel: (e) => e.estresse >= 20,
    },
];

// filtra as tarefas disponíveis (e ainda não feitas), embaralha (Fisher-Yates) e devolve `quantidade`
export function sortearTarefas(
    estado: EstadoTarefas,
    quantidade = QUANTIDADE_POR_DIA,
    pool: Tarefa[] = TAREFAS,
): Tarefa[] {
    const copia = pool.filter((t) => (!t.disponivel || t.disponivel(estado)) && !t.feita(estado));
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia.slice(0, quantidade);
}