import {
    Actor,
    Canvas,
    CollisionType,
    Color,
    DefaultLoader,
    Engine,
    ExcaliburGraphicsContext,
    Graphic,
    ImageSource,
    Keyboard,
    Keys,
    Scene,
    SceneActivationContext,
    Sprite,
    SpriteSheet,
    Vector,
    vec,
} from "excalibur";
import { Player } from "./player";
import { Horta } from "./horta";
import { Inimigo, Situacao } from "./inimigo";
import { Resources, getSpritesAndAnimations } from "./resources";
import {
    BARREIRAS,
    BARREIRA_PORTAO,
    Barreira,
    PAREDES_CENARIO,
    PAREDES_FIXAS,
    PAREDES_PORTA,
    construirBarreira,
    definirBarreiraInteira,
    sortearNascimento,
    temParede,
} from "./casa";
import { EstadoPortao, EstadoTarefas, Tarefa, sortearTarefas } from "./tarefas";
import { Peca, pecasAlinhadas } from "./sprites";
import {
    ContextoRecompensa,
    Recompensa,
    TipoComum,
    TipoRecompensa,
    ehExtra,
    recompensaDoTipo,
    sortearRecompensa,
} from "./recompensas";
import {
    DURACAO_DIA,
    MAX_VAMPIROS,
    chanceDeSobreviverAoSol,
    dicaDoLivro,
    duracaoNoite,
    intervaloInimigo,
    nivelDeInteligencia,
    velocidadeVampiro,
} from "./dificuldade";
import { Itens, iconeDeItemExtra } from "./itens";
import { Baus, BauNoChao } from "./bau";
import { Cachorro, POS_CACHORRO } from "./cachorro";
import { Laboratorio, POS_LAB } from "./laboratorio";
import { Estresse } from "./estresse";
import { POS_MUSICA, SalaMusica } from "./salaMusica";

const TEMPO_INTERACAO = 1200; // ms segurando E
const META_ALHOS_DIA = 2;
const ESCALA_TEXTO = 0.86; // tamanho dos textos da tela (1 = tamanho original; menor = texto menor)

// recompensa por sobreviver: a cada N noites o jogador ganha tábuas
const NOITES_POR_RECOMPENSA = 3;
const TABUAS_POR_RECOMPENSA = 2;

// o que o jogador tem no começo (só a casa: sem cerca nem portão)
const TABUAS_INICIAIS = 3;
const SEMENTES_INICIAIS = 2; // só dá para plantar; o resto vem das recompensas

const CHANCE_TOMADA_SOLTA = 0.4; // chance, a cada amanhecer, de a tomada do gerador 1 soltar
const CHANCE_SEMENTE_NA_COLHEITA = 0.25; // chance de a colheita devolver uma semente

const POS_PORTA = vec(465, 220);
const POS_GERADOR = vec(345, 205);
const POS_GERADOR2 = vec(520, 300); // pé do gerador novo, perto da caixa de luz da casa
const LARGURA_GERADOR2 = 46;
const POS_CASA = vec(574, 156);
const ESCALA_CASA = 0.43;
const AJUSTE_ABERTA = { escala: 1.011, dx: -2.8, dy: 0.2 };

// chão VISÍVEL da casa (a frente fica mais acima para o player não subir na parede)
const CASA_INTERIOR: [number, number][] = [
    [405, 139],
    [543, 61],
    [735, 152],
    [563, 232],
    [495, 195],
    [440, 164],
];

// === PORTÃO DA CERCA (no vão da cerca da frente; a geometria fica em casa.ts) ===
const [PORTAO_P1, PORTAO_P2] = BARREIRA_PORTAO.parede;
const PORTAO_CENTRO = BARREIRA_PORTAO.centro;
const LARGURA_PORTAO = 88; // largura do sprite no jogo (ajuste se ficar grande/pequeno)
const VIDA_PORTAO = 5; // pancadas até arrombar
const VIDA_PORTAO_REFORCADO = 10;

function distanciaAoSegmento(p: Vector, a: Vector, b: Vector): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export class MyLevel extends Scene {
    // inventário
    alhos = 0; // alhos frescos (proteção contra os vampiros)
    sementes = SEMENTES_INICIAIS;
    tabuas = TABUAS_INICIAIS;
    estacas = 0;
    combustiveis = 0;
    cercasParaConstruir = 0; // trechos de cerca ganhos e ainda não colocados
    portaoParaConstruir = 0;
    portaoObtido = false;

    alhosColhidosHoje = 0;
    plantouHoje = 0;
    metaAlhosHoje = 0;
    estadoColaresPorta = 1; // 0 = roxo fresco (2 cargas), 1 = amarelo velho (1 carga), 2 = marrom podre (0 cargas)
    diaAtual = 1;
    dia = true;
    fim = false;
    portaAberta = false;

    // gerador 1 (o antigo): só liga; às vezes a tomada solta
    gerador1Ligado = false;
    tomadaSolta = false;
    // gerador 2 (o novo): vem de recompensa e gasta combustível
    gerador2Liberado = false;
    gerador2Combustivel = false;
    gerador2Ligado = false;

    // portão da cerca
    estadoPortao: EstadoPortao = "ausente";
    vidaPortao = VIDA_PORTAO;

    // tarefas sorteadas para o dia atual, o prêmio de cada uma e as que já foram concluídas
    tarefasDoDia: Tarefa[] = [];
    private tarefasConcluidas = new Set<string>();
    private recompensaDaTarefa = new Map<string, Recompensa>();
    private premiosNoChao: { ator: Actor; tipo: TipoRecompensa }[] = [];

    // texto da tela
    private painelVisivel = true;
    private dicaAcao = "";
    private aviso = "";
    private tempoAviso = 0;
    private textoRelogio = "Dia 1 (30)";
    private avisouSol = false;

    private tempoCiclo = 0;
    private tempoInimigo = 0;
    private progressoTarefa = 0;
    private golpesPedra = 0;
    private flashAmanhecer = 0; // brilho da luz do sol ao amanhecer

    jogador = new Player();
    itens = new Itens();
    baus = new Baus(this);
    cachorro = new Cachorro(this);
    laboratorio = new Laboratorio(this);
    estresse = new Estresse();
    salaMusica = new SalaMusica(this);
    private musicaHoje = 0;
    private sangueColetadoHoje = 0;
    private analisadasHoje = 0;

    private hortas: Horta[] = [];
    private casa!: Actor;
    private colarEsquerdo!: Actor;
    private colarDireito!: Actor;
    private alhoSheet!: SpriteSheet;
    private barreirasPorta: { ator: Actor; fim: Vector }[] = [];

    private gerador!: Actor;
    private gerador2Ator!: Actor;
    private gerador2Pecas: Peca[] = [];

    private portaoAtor!: Actor;
    // colisores (para o jogador) e sprites de cada barreira
    private colisoresBarreira = new Map<string, Actor>();
    private visuaisCerca = new Map<string, { ator: Actor; pecas: Peca[]; apoio: Vector }>();
    private portaoPecas: Peca[] = [];
    private portaoApoio = vec(0, 0);

    private casaAbertaSprite!: Sprite;
    private casaFechadaSprite!: Sprite;
    private geradorLigadoSprite!: Sprite;
    private geradorDesligadoSprite!: Sprite;

    // a casa tem energia se qualquer um dos geradores estiver ligado
    get casaComEnergia(): boolean {
        return this.gerador1Ligado || this.gerador2Ligado;
    }

    override onInitialize(engine: Engine): void {
        engine.backgroundColor = Color.fromHex("#1e2a1e");

        const anims = getSpritesAndAnimations();
        this.alhoSheet = anims.alhoSheet;

        // 1. Cenário externo (800x600)
        const fundoSprite = Resources.Fundo.toSprite();
        fundoSprite.destSize = { width: 800, height: 600 };

        const chao = new Actor({
            pos: vec(400, 300),
            width: 800,
            height: 600,
            z: 0,
        });
        chao.graphics.use(fundoSprite);

        // 2. Casa (fechada e aberta)
        this.casaAbertaSprite = Resources.CasaAberta.toSprite();
        this.casaFechadaSprite = Resources.CasaFechada.toSprite();

        this.casa = new Actor({
            pos: POS_CASA,
            scale: vec(ESCALA_CASA, ESCALA_CASA),
            z: 2,
        });
        this.casa.graphics.use(this.casaFechadaSprite);

        // 2b. Dois colares de alho pendurados nos DOIS lados da porta
        this.colarEsquerdo = new Actor({
            pos: vec(418, 200),
            scale: vec(0.08, 0.08),
            z: 3,
        });
        this.colarDireito = new Actor({
            pos: vec(502, 248),
            scale: vec(0.08, 0.08),
            z: 3,
        });
        this.add(this.colarEsquerdo);
        this.add(this.colarDireito);

        // 3. Gerador 1 (o antigo)
        this.geradorLigadoSprite = Resources.GeradorConectado.toSprite();
        this.geradorDesligadoSprite = Resources.GeradorDesconectado.toSprite();

        this.gerador = new Actor({
            pos: POS_GERADOR,
            scale: vec(0.058, 0.058),
            width: 240,
            height: 220,
            collisionType: CollisionType.Fixed,
            z: 2,
        });
        this.gerador.graphics.use(this.geradorDesligadoSprite);

        // 4. Duas hortas no canteiro de terra
        this.hortas = [new Horta(180, 228), new Horta(262, 274)];

        // 5. Ícone do alho no placar (um alho só, sprite separado)
        const spriteIcone = Resources.IconeAlho.toSprite();
        spriteIcone.destSize = { width: 36, height: 36 }; // serve para qualquer imagem quadrada

        const iconeAlho = new Actor({
            pos: vec(38, 30),
            z: 20,
        });
        iconeAlho.graphics.use(spriteIcone);

        // 6. Barra de progresso ao segurar E
        const barraProgresso = new Actor({
            pos: vec(400, 300),
            width: 800,
            height: 600,
            z: 21,
        });
        barraProgresso.graphics.use(
            new Canvas({
                width: 800,
                height: 600,
                cache: false,
                draw: (ctx: CanvasRenderingContext2D) => {
                    ctx.clearRect(0, 0, 800, 600);
                    if (this.progressoTarefa <= 0) return;

                    const bx = this.jogador.pos.x - 35;
                    const by = this.jogador.pos.y - 46;

                    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
                    ctx.fillRect(bx, by, 70, 10);
                    ctx.strokeStyle = "#ffffff";
                    ctx.lineWidth = 1;
                    ctx.strokeRect(bx, by, 70, 10);

                    ctx.fillStyle = "#4ade80";
                    ctx.fillRect(bx + 2, by + 2, 66 * this.progressoTarefa, 6);
                },
            }),
        );

        // 7. Escuridão noturna + eletricidade dentro de casa + clarão do amanhecer
        const escuridao = new Actor({ pos: vec(400, 300), width: 800, height: 600, z: 10 });
        escuridao.graphics.use(
            new Canvas({
                width: 800,
                height: 600,
                cache: false,
                draw: (ctx: CanvasRenderingContext2D) => {
                    ctx.clearRect(0, 0, 800, 600);

                    // Luz dourada do sol nascendo ao amanhecer
                    if (this.dia && this.flashAmanhecer > 0) {
                        ctx.fillStyle = `rgba(255, 230, 140, ${this.flashAmanhecer * 0.45})`;
                        ctx.fillRect(0, 0, 800, 600);
                        return;
                    }

                    if (this.dia) return;
                    ctx.fillStyle = "rgba(0, 0, 0, 0.93)";
                    ctx.fillRect(0, 0, 800, 600);
                    ctx.globalCompositeOperation = "destination-out";
                    // Lanterna curta do jogador
                    const p = this.jogador.pos;
                    const raioLuz = this.estresse.raioLanterna(115);
                    const luzPlayer = ctx.createRadialGradient(p.x, p.y, 30, p.x, p.y, raioLuz);
                    luzPlayer.addColorStop(0, "rgba(0, 0, 0, 1)");
                    luzPlayer.addColorStop(1, "rgba(0, 0, 0, 0)");
                    ctx.fillStyle = luzPlayer;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, raioLuz, 0, Math.PI * 2);
                    ctx.fill();
                    // Eletricidade dos geradores ilumina TODO o interior da casa à noite
                    if (this.casaComEnergia) {
                        const luzCasa = ctx.createRadialGradient(574, 156, 70, 574, 156, 185);
                        luzCasa.addColorStop(0, "rgba(0, 0, 0, 1)");
                        luzCasa.addColorStop(1, "rgba(0, 0, 0, 0)");
                        ctx.fillStyle = luzCasa;
                        ctx.beginPath();
                        ctx.arc(574, 156, 185, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.globalCompositeOperation = "source-over";
                },
            }),
        );

        // 8. Marcadores no chão: anéis dos prêmios e os locais onde dá para construir
        const marcadores = new Actor({ pos: vec(400, 300), width: 800, height: 600, z: 3.7 });
        marcadores.graphics.use(
            new Canvas({
                width: 800,
                height: 600,
                cache: false,
                draw: (ctx: CanvasRenderingContext2D) => this.desenharMarcadores(ctx),
            }),
        );

        // 9. Tela: contadores, tarefas, dicas e avisos (por cima de tudo, com contorno para ler de dia e de noite)
        const hud = new Actor({ pos: vec(400, 300), width: 800, height: 600, z: 22 });
        hud.graphics.use(
            new Canvas({
                width: 800,
                height: 600,
                cache: false,
                draw: (ctx: CanvasRenderingContext2D) => this.desenharHud(ctx),
            }),
        );

        this.add(chao);
        this.add(this.casa);
        this.add(this.gerador);
        this.hortas.forEach((h) => this.add(h));
        this.add(this.jogador);
        this.add(escuridao);
        this.add(marcadores);
        this.add(iconeAlho);
        this.add(barraProgresso);
        this.add(hud);
        this.atualizarColaresPorta();
        this.criarGerador2();
        this.criarCercas();
        this.criarPortao();
        this.criarColisoesCenario();
        this.cachorro.criar();
        this.laboratorio.criar();
        this.salaMusica.criar();
    }

    // =====================================================================
    // TELA (HUD)
    // =====================================================================

    // texto com contorno escuro: dá para ler sobre o chão claro e sobre a noite
    private texto(
        ctx: CanvasRenderingContext2D,
        texto: string,
        x: number,
        y: number,
        cor: string,
        tamanho = 16,
        alinhar: CanvasTextAlign = "left",
    ): void {
        ctx.font = `bold ${Math.max(10, Math.round(tamanho * ESCALA_TEXTO))}px sans-serif`;
        ctx.textAlign = alinhar;
        ctx.textBaseline = "alphabetic";
        // sem borda: uma sombra suave atrás das letras dá o contraste (desenhada duas vezes para ficar mais forte)
        ctx.shadowColor = "rgba(0, 0, 0, 0.95)";
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 1;
        ctx.fillStyle = cor;
        ctx.fillText(texto, x, y);
        ctx.fillText(texto, x, y);
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
    }

    private quebrarTexto(ctx: CanvasRenderingContext2D, texto: string, larguraMax: number, tamanho: number): string[] {
        ctx.font = `bold ${Math.max(10, Math.round(tamanho * ESCALA_TEXTO))}px sans-serif`;
        const linhas: string[] = [];
        let atual = "";
        for (const palavra of texto.split(" ")) {
            const teste = atual ? `${atual} ${palavra}` : palavra;
            if (ctx.measureText(teste).width > larguraMax && atual) {
                linhas.push(atual);
                atual = palavra;
            } else {
                atual = teste;
            }
        }
        if (atual) linhas.push(atual);
        return linhas;
    }

    private desenharHud(ctx: CanvasRenderingContext2D): void {
        ctx.clearRect(0, 0, 800, 600);

        // clarão branco da granada de luz
        this.itens.desenharEfeitos(ctx);

        // barra de cima: alhos, relógio e inventário
        this.texto(ctx, String(this.alhos), 62, 42, "#ffffff", 26);
        this.texto(ctx, this.textoRelogio, 112, 40, this.dia ? "#fde047" : "#67e8f9", 22);
        this.estresse.desenharBarra(ctx, 112, 47, 120, 6);
        this.texto(ctx, "Estresse", 240, 54, "#e2e8f0", 11);

        const itens: [string, number, string][] = [
            ["Tábuas", this.tabuas, "#fbbf24"],
            ["Sementes", this.sementes, "#86efac"],
            ["Cercas", this.cercasParaConstruir, "#fdba74"],
        ];
        if (this.portaoParaConstruir > 0) itens.push(["Portão", this.portaoParaConstruir, "#fdba74"]);
        if (this.estacas > 0) itens.push(["Estacas", this.estacas, "#fca5a5"]);
        if (this.gerador2Liberado || this.combustiveis > 0) itens.push(["Combustível", this.combustiveis, "#93c5fd"]);
        let x = 290;
        for (const [nome, qtd, cor] of itens) {
            const t = `${nome}: ${qtd}`;
            this.texto(ctx, t, x, 40, cor, 14);
            x += ctx.measureText(t).width + 14;
        }

        // segunda linha do placar: itens novos (pistola, pregos, granada, espelho, ração, amostras)
        const extras = this.itens.itensDoHud();
        if (this.laboratorio.amostras > 0) extras.push(["Amostras", this.laboratorio.amostras, "#f87171"]);
        let x2 = 330;
        for (const [nome, qtd, cor] of extras) {
            const t = `${nome}: ${qtd}`;
            this.texto(ctx, t, x2, 64, cor, 14);
            x2 += ctx.measureText(t).width + 14;
        }

        // painel de tarefas (T mostra e esconde)
        if (this.painelVisivel) this.desenharPainel(ctx);
        else this.texto(ctx, "[T] mostrar tarefas", 22, 72, "#e2e8f0", 13);

        // dica da ação perto de algo
        if (this.dicaAcao) this.texto(ctx, this.dicaAcao, 400, 582, "#ffffff", 18, "center");

        // aviso no meio da tela (recompensas e mensagens importantes)
        if (this.aviso && this.tempoAviso > 0) {
            const opacidade = Math.min(1, this.tempoAviso / 700);
            ctx.globalAlpha = opacidade;
            const linhas = this.quebrarTexto(ctx, this.aviso, 500, 22);
            const alturaLinha = 30;
            const h = linhas.length * alturaLinha + 26;
            const w = 560;
            const bx = (800 - w) / 2;
            const by = 270 - h / 2;
            ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(bx, by, w, h, 12);
            ctx.fill();
            ctx.stroke();
            linhas.forEach((linha, i) => {
                this.texto(ctx, linha, 400, by + 38 + i * alturaLinha, "#fef08a", 22, "center");
            });
            ctx.globalAlpha = 1;
        }
    }

    private desenharPainel(ctx: CanvasRenderingContext2D): void {
        ctx.save();
        ctx.translate(20, 56);

        // mais transparente para dar para ver o cenário atrás
        ctx.fillStyle = "rgba(15, 23, 42, 0.5)";
        ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(0, 0, 300, 140, 8);
        ctx.fill();
        ctx.stroke();

        this.texto(ctx, this.dia ? "TAREFAS DO DIA:" : "SOBREVIVA À NOITE:", 12, 24, "#f8fafc", 14);
        this.texto(ctx, "[T] esconder", 288, 24, "#cbd5e1", 11, "right");

        if (this.dia) {
            const estado = this.estadoTarefas();
            if (this.tarefasDoDia.length === 0) {
                this.texto(ctx, "Sem tarefas hoje. Descanse!", 12, 52, "#e2e8f0", 13);
            }
            this.tarefasDoDia.forEach((t, i) => {
                const feita = t.feita(estado);
                const y = 52 + i * 30;
                this.texto(ctx, `${feita ? "[✓]" : "[ ]"} ${t.texto(estado)}`, 12, y, feita ? "#4ade80" : "#f1f5f9", 13);
                const premio = this.recompensaDaTarefa.get(t.id);
                if (premio && !feita) this.texto(ctx, `→ ${premio.nome}`, 34, y + 13, "#fde047", 11);
            });
        } else {
            const protegido = !this.portaAberta && this.jogadorDentroDeCasa();
            this.texto(
                ctx,
                protegido ? "[✓] Abrigado dentro de casa" : "[!] PERIGO: Porta aberta / fora!",
                12,
                52,
                protegido ? "#4ade80" : "#f87171",
                13,
            );
            this.texto(
                ctx,
                this.casaComEnergia ? "[✓] Eletricidade da casa ligada" : "[!] Sem energia (casa escura)",
                12,
                78,
                this.casaComEnergia ? "#4ade80" : "#fbbf24",
                13,
            );
            const estadoTexto =
                this.estadoColaresPorta === 0
                    ? "Frescos (Proteção forte)"
                    : this.estadoColaresPorta === 1
                      ? "Velhos (1 defesa restante)"
                      : "Podres (Sem proteção!)";
            this.texto(
                ctx,
                `[•] Alhos na porta: ${estadoTexto}`,
                12,
                104,
                this.estadoColaresPorta === 0 ? "#4ade80" : this.estadoColaresPorta === 1 ? "#fbbf24" : "#f87171",
                13,
            );
            const [textoCerca, corCerca] = this.resumoDaCerca();
            this.texto(ctx, textoCerca, 12, 128, corCerca, 13);
        }
        ctx.restore();
    }

    private resumoDaCerca(): [string, string] {
        const cercas = BARREIRAS.filter((b) => b.tipo === "cerca");
        const construidas = cercas.filter((b) => b.construida).length;
        const quebradas = cercas.filter((b) => b.construida && !b.inteira).length;
        if (this.estadoPortao === "quebrado") return ["[!] Portão da cerca arrombado!", "#f87171"];
        if (quebradas > 0) return [`[!] Cerca quebrada em ${quebradas} ponto(s)`, "#f87171"];
        if (construidas === 0) return ["[•] Sem cercas: construa com as tarefas", "#fbbf24"];
        return [`[•] Cercas construídas: ${construidas}/${cercas.length}`, "#4ade80"];
    }

    // anéis dos prêmios no chão e locais onde a cerca ou o portão podem ser construídos
    private desenharMarcadores(ctx: CanvasRenderingContext2D): void {
        ctx.clearRect(0, 0, 800, 600);
        const t = performance.now() / 1000;

        for (const premio of this.premiosNoChao) {
            ctx.strokeStyle = "rgba(250, 204, 21, 0.95)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(premio.ator.pos.x, premio.ator.pos.y, 16 + 2 * Math.sin(t * 4), 0, Math.PI * 2);
            ctx.stroke();
        }
        this.baus.desenharAneis(ctx, t);

        const p = this.jogador.pos;
        if (this.cercasParaConstruir > 0) {
            const alvo = this.slotMaisPerto(p);
            const alcance = alvo && alvo.centro.distance(p) < 140 ? alvo : undefined;
            for (const b of BARREIRAS) {
                if (b.tipo !== "cerca" || b.construida) continue;
                const destaque = b === alcance;
                ctx.setLineDash([8, 6]);
                ctx.strokeStyle = destaque ? "rgba(74, 222, 128, 0.95)" : "rgba(250, 204, 21, 0.55)";
                ctx.lineWidth = destaque ? 5 : 3;
                ctx.beginPath();
                ctx.moveTo(b.parede[0].x, b.parede[0].y);
                ctx.lineTo(b.parede[1].x, b.parede[1].y);
                ctx.stroke();
                ctx.setLineDash([]);
                if (destaque) this.texto(ctx, b.nome, b.centro.x, b.centro.y - 8, "#bbf7d0", 12, "center");
            }
        }
        if (this.portaoParaConstruir > 0 && !BARREIRA_PORTAO.construida) {
            const perto = BARREIRA_PORTAO.centro.distance(p) < 120;
            ctx.setLineDash([8, 6]);
            ctx.strokeStyle = perto ? "rgba(74, 222, 128, 0.95)" : "rgba(250, 204, 21, 0.55)";
            ctx.lineWidth = perto ? 5 : 3;
            ctx.beginPath();
            ctx.moveTo(PORTAO_P1.x, PORTAO_P1.y);
            ctx.lineTo(PORTAO_P2.x, PORTAO_P2.y);
            ctx.stroke();
            ctx.setLineDash([]);
            if (perto) this.texto(ctx, "portão", PORTAO_CENTRO.x, PORTAO_CENTRO.y - 8, "#bbf7d0", 12, "center");
        }
    }

    private mostrarAviso(texto: string, duracao = 5500): void {
        this.aviso = texto;
        this.tempoAviso = duracao;
    }

    // =====================================================================
    // GERADORES
    // =====================================================================
    private criarGerador2(): void {
        this.gerador2Pecas = pecasAlinhadas(
            [Resources.GeradorVazio, Resources.GeradorAbastecendo, Resources.GeradorLigado],
            LARGURA_GERADOR2,
        );
        this.gerador2Ator = new Actor({ pos: POS_GERADOR2.clone(), z: 2 });
        this.add(this.gerador2Ator);
        // o colisor é um retângulo pequeno no chão, sob o gerador
        this.add(
            new Actor({
                pos: vec(POS_GERADOR2.x, POS_GERADOR2.y - 5),
                width: 28,
                height: 12,
                collisionType: CollisionType.Fixed,
            }),
        );
        this.atualizarGerador2();
    }

    private atualizarGerador1(): void {
        const ligado = this.gerador1Ligado && !this.tomadaSolta;
        this.gerador.graphics.use(ligado ? this.geradorLigadoSprite : this.geradorDesligadoSprite);
    }

    private atualizarGerador2(): void {
        if (!this.gerador2Ator) return;
        const i = this.gerador2Ligado ? 2 : this.gerador2Combustivel ? 1 : 0;
        const peca = this.gerador2Pecas[i];
        if (!peca) return;
        this.gerador2Ator.graphics.use(peca.sprite);
        this.gerador2Ator.graphics.opacity = this.gerador2Liberado ? 1 : 0;
        this.gerador2Ator.pos = vec(POS_GERADOR2.x + peca.dx, POS_GERADOR2.y + peca.dy);
    }

    // segurar E: devolve true quando a barra de progresso enche
    private segurarE(teclado: Keyboard, elapsedMs: number): boolean {
        if (teclado.isHeld(Keys.E)) {
            this.progressoTarefa += elapsedMs / TEMPO_INTERACAO;
            if (this.progressoTarefa >= 1) {
                this.progressoTarefa = 0;
                return true;
            }
        } else {
            this.progressoTarefa = 0;
        }
        return false;
    }

    private interagirComGerador1(teclado: Keyboard, elapsedMs: number): void {
        if (this.tomadaSolta) {
            this.dicaAcao = "A tomada soltou! Segure [E] para reconectar";
            if (this.segurarE(teclado, elapsedMs)) {
                this.tomadaSolta = false;
                this.atualizarGerador1();
            }
        } else if (!this.gerador1Ligado) {
            this.dicaAcao = "Segure [E] para conectar a eletricidade da casa";
            if (this.segurarE(teclado, elapsedMs)) {
                this.gerador1Ligado = true;
                this.atualizarGerador1();
            }
        } else {
            this.progressoTarefa = 0;
            this.dicaAcao = "Eletricidade conectada! [E] Desconectar";
            if (teclado.wasPressed(Keys.E)) {
                this.gerador1Ligado = false;
                this.atualizarGerador1();
            }
        }
    }

    private interagirComGerador2(teclado: Keyboard, elapsedMs: number): void {
        if (!this.gerador2Combustivel) {
            if (this.combustiveis > 0) {
                this.dicaAcao = `Segure [E] para abastecer o gerador (combustível: ${this.combustiveis})`;
                if (this.segurarE(teclado, elapsedMs)) {
                    this.combustiveis--;
                    this.gerador2Combustivel = true;
                    this.atualizarGerador2();
                }
            } else {
                this.progressoTarefa = 0;
                this.dicaAcao = "Gerador sem combustível (ganhe nas tarefas)";
            }
        } else if (!this.gerador2Ligado) {
            this.dicaAcao = "Segure [E] para ligar o gerador";
            if (this.segurarE(teclado, elapsedMs)) {
                this.gerador2Ligado = true;
                this.atualizarGerador2();
            }
        } else {
            this.progressoTarefa = 0;
            this.dicaAcao = "Gerador ligado! [E] Desligar";
            if (teclado.wasPressed(Keys.E)) {
                this.gerador2Ligado = false;
                this.atualizarGerador2();
            }
        }
    }

    // =====================================================================
    // CERCAS E PORTÃO (a geometria fica em casa.ts)
    // =====================================================================

    // um sprite por trecho de cerca (invisível até o jogador construir)
    private criarCercas(): void {
        for (const barreira of BARREIRAS) {
            if (barreira.tipo !== "cerca") continue;
            const [a, b] = barreira.parede;
            const pecas = pecasAlinhadas(
                [Resources.CercaInteira, Resources.CercaDanificada, Resources.CercaQuebrada],
                Math.abs(b.x - a.x),
                barreira.espelhar,
            );
            // o apoio do sprite é o centro da base: o ponto mais baixo do trecho de chão
            const apoio = vec(barreira.centro.x, barreira.centro.y + Math.abs(b.y - a.y) / 2);
            const ator = new Actor({ pos: vec(apoio.x + pecas[0].dx, apoio.y + pecas[0].dy), z: 1.8 });
            ator.graphics.use(pecas[0].sprite);
            ator.graphics.opacity = 0;
            this.add(ator);
            this.visuaisCerca.set(barreira.id, { ator, pecas, apoio });
        }
    }

    // troca o sprite do trecho conforme a vida: inteira, danificada ou quebrada (ou some se não foi construído)
    private mostrarCerca(b: Barreira): void {
        const visual = this.visuaisCerca.get(b.id);
        if (!visual) return;
        if (!b.construida) {
            visual.ator.graphics.opacity = 0;
            return;
        }
        const i = b.vida >= 3 ? 0 : b.vida >= 1 ? 1 : 2;
        const peca = visual.pecas[i];
        if (!peca) return;
        visual.ator.graphics.use(peca.sprite);
        visual.ator.graphics.opacity = 1;
        visual.ator.pos = vec(visual.apoio.x + peca.dx, visual.apoio.y + peca.dy);
    }

    private ligarColisor(b: Barreira): void {
        const ator = this.colisoresBarreira.get(b.id);
        if (!ator) return;
        ator.collider.useEdgeCollider(vec(0, 0), b.parede[1].sub(b.parede[0]));
    }

    private desligarColisor(b: Barreira): void {
        this.colisoresBarreira.get(b.id)?.collider.clear();
    }

    // volta ao começo do jogo: só a casa, sem cerca nem portão
    private reiniciarBarreiras(): void {
        for (const b of BARREIRAS) {
            b.vida = b.vidaMax;
            b.construida = false;
            definirBarreiraInteira(b, false);
            this.desligarColisor(b);
            if (b.tipo === "cerca") this.mostrarCerca(b);
        }
        this.estadoPortao = "ausente";
        this.vidaPortao = VIDA_PORTAO;
        this.mostrarPortao();
    }

    // chamado a cada pancada de um vampiro numa barreira
    private barreiraApanhou(b: Barreira): void {
        if (b.tipo === "portao") {
            this.portaoApanhou();
            return;
        }
        if (this.fim || !b.construida || !b.inteira) return;
        b.vida--;
        this.camera.shake(1.2, 1.2, 90);
        this.mostrarCerca(b);
        if (b.vida <= 0) {
            b.vida = 0;
            this.desligarColisor(b);
            definirBarreiraInteira(b, false); // o buraco vira caminho para os vampiros
            this.mostrarCerca(b);
        }
    }

    private cercaDanificadaPerto(): Barreira | undefined {
        const p = this.jogador.pos;
        return BARREIRAS.filter(
            (b) => b.tipo === "cerca" && b.construida && b.vida < b.vidaMax && b.centro.distance(p) < 70,
        ).sort((x, y) => x.centro.distance(p) - y.centro.distance(p))[0];
    }

    // pregos são usados primeiro; se não tiver prego, gasta tábua
    private temMaterial(): boolean {
        return this.tabuas >= 1 || this.itens.pregos >= 1;
    }

    private gastarMaterial(): void {
        if (this.itens.pregos >= 1) this.itens.pregos--;
        else this.tabuas--;
    }

    private consertarCerca(b: Barreira): void {
        if (!this.temMaterial()) return;
        this.gastarMaterial();
        b.vida = b.vidaMax;
        this.ligarColisor(b);
        definirBarreiraInteira(b, true);
        this.mostrarCerca(b);
    }

    // interação com um trecho de cerca danificado (segurar E), só de dia e gastando tábuas ou pregos
    private interagirComCerca(b: Barreira, teclado: Keyboard, elapsedMs: number): void {
        const estado = b.inteira ? "danificada" : "quebrada";
        let podeConsertar = false;
        if (!this.dia) {
            this.dicaAcao = `Cerca ${estado}: só dá para consertar de dia`;
        } else if (!this.temMaterial()) {
            this.dicaAcao = `Cerca ${estado}: falta uma tábua ou prego`;
        } else {
            this.dicaAcao = "Segure [E] para consertar a cerca (1 tábua ou 1 prego)";
            podeConsertar = true;
        }
        if (podeConsertar) {
            if (this.segurarE(teclado, elapsedMs)) this.consertarCerca(b);
        } else {
            this.progressoTarefa = 0;
        }
    }

    // --- portão ---
    private criarPortao(): void {
        this.portaoPecas = pecasAlinhadas(
            [Resources.PortaoInteiro, Resources.PortaoReforcado, Resources.PortaoQuebrado],
            LARGURA_PORTAO,
        );
        this.portaoApoio = vec(PORTAO_CENTRO.x, PORTAO_CENTRO.y + (PORTAO_P2.y - PORTAO_P1.y) / 2);
        this.portaoAtor = new Actor({ pos: this.portaoApoio.clone(), z: 1.9 });
        this.add(this.portaoAtor);
        this.mostrarPortao();
    }

    private mostrarPortao(): void {
        if (!this.portaoAtor) return;
        if (this.estadoPortao === "ausente") {
            this.portaoAtor.graphics.opacity = 0;
            return;
        }
        const i = this.estadoPortao === "inteiro" ? 0 : this.estadoPortao === "reforcado" ? 1 : 2;
        const peca = this.portaoPecas[i];
        if (!peca) return;
        this.portaoAtor.graphics.use(peca.sprite);
        this.portaoAtor.graphics.opacity = 1;
        this.portaoAtor.pos = vec(this.portaoApoio.x + peca.dx, this.portaoApoio.y + peca.dy);
    }

    // chamado a cada pancada de um vampiro no portão
    private portaoApanhou(): void {
        if (this.fim || this.estadoPortao === "ausente" || this.estadoPortao === "quebrado") return;
        this.vidaPortao--;
        this.camera.shake(1.5, 1.5, 100);
        if (this.vidaPortao <= 0) {
            this.vidaPortao = 0;
            this.estadoPortao = "quebrado";
            BARREIRA_PORTAO.vida = 0;
            this.desligarColisor(BARREIRA_PORTAO);
            definirBarreiraInteira(BARREIRA_PORTAO, false); // o vão abre também para o caminho dos vampiros
            this.mostrarPortao();
        }
    }

    private consertarPortao(): void {
        if (!this.temMaterial()) return;
        this.gastarMaterial();
        this.estadoPortao = "inteiro";
        this.vidaPortao = VIDA_PORTAO;
        BARREIRA_PORTAO.vida = BARREIRA_PORTAO.vidaMax;
        this.ligarColisor(BARREIRA_PORTAO);
        definirBarreiraInteira(BARREIRA_PORTAO, true);
        this.mostrarPortao();
    }

    private reforcarPortao(): void {
        if (!this.temMaterial()) return;
        this.gastarMaterial();
        this.estadoPortao = "reforcado";
        this.vidaPortao = VIDA_PORTAO_REFORCADO;
        this.mostrarPortao();
    }

    // interação com o portão (segurar E): consertar ou reforçar, só de dia e gastando tábuas ou pregos
    private interagirComPortao(teclado: Keyboard, elapsedMs: number): void {
        const vidaMax = this.estadoPortao === "reforcado" ? VIDA_PORTAO_REFORCADO : VIDA_PORTAO;
        let acao: (() => void) | undefined;

        if (this.estadoPortao === "quebrado") {
            if (!this.dia) {
                this.dicaAcao = "Portão arrombado! Só dá para consertar de dia";
            } else if (!this.temMaterial()) {
                this.dicaAcao = "Portão arrombado! Falta uma tábua ou prego";
            } else {
                this.dicaAcao = "Segure [E] para consertar o portão (1 tábua ou 1 prego)";
                acao = () => this.consertarPortao();
            }
        } else if (this.estadoPortao === "inteiro" && this.dia && this.temMaterial()) {
            if (this.vidaPortao < VIDA_PORTAO) {
                this.dicaAcao = "Segure [E] para consertar o portão (1 tábua ou 1 prego)";
                acao = () => this.consertarPortao();
            } else {
                this.dicaAcao = "Segure [E] para reforçar o portão (1 tábua ou 1 prego)";
                acao = () => this.reforcarPortao();
            }
        } else {
            const nome = this.estadoPortao === "reforcado" ? "Portão reforçado" : "Portão";
            this.dicaAcao = `${nome}: ${this.vidaPortao}/${vidaMax}`;
        }

        if (acao) {
            if (this.segurarE(teclado, elapsedMs)) acao();
        } else {
            this.progressoTarefa = 0;
        }
    }

    // =====================================================================
    // CONSTRUÇÃO (tecla B): cada trecho de cerca ganho é colocado onde o jogador escolher
    // =====================================================================
    private slotsLivres(): Barreira[] {
        return BARREIRAS.filter((b) => b.tipo === "cerca" && !b.construida);
    }

    private slotMaisPerto(p: Vector): Barreira | undefined {
        return this.slotsLivres().sort((x, y) => x.centro.distance(p) - y.centro.distance(p))[0];
    }

    private construirComB(): void {
        const p = this.jogador.pos;

        if (this.portaoParaConstruir > 0 && !BARREIRA_PORTAO.construida && PORTAO_CENTRO.distance(p) < 120) {
            if (distanciaAoSegmento(p, PORTAO_P1, PORTAO_P2) < 22) {
                this.mostrarAviso("Saia da frente do vão para construir o portão.", 3000);
                return;
            }
            this.portaoParaConstruir--;
            construirBarreira(BARREIRA_PORTAO);
            this.estadoPortao = "inteiro";
            this.vidaPortao = VIDA_PORTAO;
            this.ligarColisor(BARREIRA_PORTAO);
            this.mostrarPortao();
            this.mostrarAviso("Portão construído! Os vampiros vão ter que quebrá-lo.", 4000);
            return;
        }

        if (this.cercasParaConstruir > 0) {
            const alvo = this.slotMaisPerto(p);
            if (!alvo || alvo.centro.distance(p) > 140) {
                this.mostrarAviso("Chegue perto do lugar onde quer construir a cerca e aperte B.", 3500);
                return;
            }
            if (distanciaAoSegmento(p, alvo.parede[0], alvo.parede[1]) < 22) {
                this.mostrarAviso("Saia da frente da cerca para construir.", 3000);
                return;
            }
            this.cercasParaConstruir--;
            construirBarreira(alvo);
            this.ligarColisor(alvo);
            this.mostrarCerca(alvo);
            this.mostrarAviso(`Cerca construída: ${alvo.nome}.`, 3000);
            return;
        }

        this.mostrarAviso("Você não tem nada para construir. Conclua tarefas para ganhar cercas.", 3500);
    }

    private dicaDeConstrucao(): string {
        const p = this.jogador.pos;
        if (this.portaoParaConstruir > 0 && !BARREIRA_PORTAO.construida && PORTAO_CENTRO.distance(p) < 120) {
            return "[B] Construir o portão aqui";
        }
        if (this.cercasParaConstruir > 0) {
            const alvo = this.slotMaisPerto(p);
            if (alvo && alvo.centro.distance(p) < 140) return `[B] Construir cerca: ${alvo.nome}`;
        }
        return "";
    }

    // =====================================================================
    // PRÊMIOS NO CHÃO E BAÚS
    // =====================================================================
    private cercasConstruidas(): number {
        return BARREIRAS.filter((b) => b.tipo === "cerca" && b.construida).length;
    }

    // trechos de cerca ainda sem dono: nem construídos, nem na mão, nem no chão, nem num baú
    private cercasLivres(): number {
        const noChao = this.premiosNoChao.filter((p) => p.tipo === "cerca").length + this.baus.quantidade("cerca");
        return Math.max(0, this.slotsLivres().length - this.cercasParaConstruir - noChao);
    }

    private contextoRecompensa(): ContextoRecompensa {
        return {
            cercasLivres: this.cercasLivres(),
            cercasConstruidas: this.cercasConstruidas(),
            portaoObtido: this.portaoObtido,
            gerador2Liberado: this.gerador2Liberado,
            livroObtido: this.itens.livro,
            armaObtida: this.itens.arma,
        };
    }

    private iconeDoPremio(tipo: TipoRecompensa): Graphic {
        if (ehExtra(tipo)) return iconeDeItemExtra(tipo);
        if (tipo === "combustivel") {
            return new Canvas({
                width: 26,
                height: 30,
                cache: true,
                draw: (ctx: CanvasRenderingContext2D) => {
                    ctx.fillStyle = "#b91c1c";
                    ctx.strokeStyle = "#1f2937";
                    ctx.lineWidth = 2;
                    ctx.fillRect(4, 8, 18, 20);
                    ctx.strokeRect(4, 8, 18, 20);
                    ctx.fillRect(14, 3, 8, 6);
                    ctx.strokeRect(14, 3, 8, 6);
                    ctx.fillStyle = "#fecaca";
                    ctx.fillRect(8, 14, 10, 3);
                },
            });
        }
        const imagens: Record<TipoComum, [ImageSource, number]> = {
            semente: [Resources.IconeAlho, 22],
            cerca: [Resources.CercaInteira, 44],
            tabua: [Resources.ItemKitReparos, 28],
            estaca: [Resources.ItemEstaca, 32],
            gerador: [Resources.GeradorVazio, 40],
            portao: [Resources.PortaoInteiro, 40],
        };
        const [imagem, largura] = imagens[tipo];
        return pecasAlinhadas([imagem], largura)[0].sprite;
    }

    // o prêmio cai perto do jogador, dentro ou fora da casa, onde ele estiver
    private posicaoParaPremio(): Vector {
        const p = this.jogador.pos;
        for (let i = 0; i < 24; i++) {
            const angulo = Math.random() * Math.PI * 2;
            const raio = 34 + Math.random() * 14;
            const c = vec(p.x + Math.cos(angulo) * raio, p.y + Math.sin(angulo) * raio * 0.6);
            // não deixa o prêmio ou o baú caírem em cima do laboratório ou do cachorro
            const livre = c.distance(POS_LAB) > 80 && c.distance(POS_CACHORRO) > 45 && c.distance(POS_MUSICA) > 80;
            if (livre && c.x > 14 && c.x < 786 && c.y > 14 && c.y < 586 && !temParede(p, c, this.portaAberta)) {
                return c;
            }
        }
        return p.clone();
    }

    private soltarPremio(premio: Recompensa): Actor {
        const ator = new Actor({ pos: this.posicaoParaPremio(), z: 3.6 });
        ator.graphics.use(this.iconeDoPremio(premio.tipo));
        this.add(ator);
        this.premiosNoChao.push({ ator, tipo: premio.tipo });
        return ator;
    }

    // o prêmio da tarefa fica guardado num baú perto do jogador
    private guardarNoBau(premio: Recompensa): void {
        this.baus.colocar(premio, this.posicaoParaPremio());
    }

    private abrirBau(bau: BauNoChao): void {
        const premio = bau.premio;
        const ator = this.soltarPremio(premio);
        this.baus.abrir(bau, ator); // o baú some quando o jogador pegar o prêmio
        this.mostrarAviso(premio.frase);
    }

    private coletarPremio(tipo: TipoRecompensa): void {
        switch (tipo) {
            case "semente":
                this.sementes++;
                break;
            case "cerca":
                this.cercasParaConstruir++;
                break;
            case "tabua":
                this.tabuas += 2;
                break;
            case "estaca":
                this.estacas++;
                break;
            case "combustivel":
                this.combustiveis++;
                break;
            case "gerador":
                this.gerador2Liberado = true;
                this.atualizarGerador2();
                break;
            case "portao":
                this.portaoParaConstruir++;
                this.portaoObtido = true;
                break;
            default:
                this.itens.coletar(tipo);
                break;
        }
    }

    private recolherPremios(): void {
        const p = this.jogador.pos;
        this.premiosNoChao = this.premiosNoChao.filter((premio) => {
            if (premio.ator.pos.distance(p) > 26) return true;
            this.coletarPremio(premio.tipo);
            premio.ator.kill();
            return false;
        });
    }

    // =====================================================================
    // TAREFAS SORTEADAS
    // =====================================================================

    // sorteia as 3 tarefas do dia (chamado no início do jogo e a cada amanhecer)
    private novoDia(): void {
        const plantasAtivas = this.hortas.filter((h) => h.estagio >= 1).length;
        this.metaAlhosHoje = Math.min(META_ALHOS_DIA, plantasAtivas + this.sementes);

        this.tarefasDoDia = sortearTarefas(this.estadoTarefas());
        this.tarefasConcluidas.clear();
        this.recompensaDaTarefa.clear();
        const contexto = this.contextoRecompensa();
        for (const t of this.tarefasDoDia) {
            const premio = sortearRecompensa(contexto);
            this.recompensaDaTarefa.set(t.id, premio);
            // reserva o que já foi prometido, para o painel não prometer a mesma cerca duas vezes
            if (premio.tipo === "cerca") contexto.cercasLivres = Math.max(0, contexto.cercasLivres - 1);
            if (premio.tipo === "portao") contexto.portaoObtido = true;
            if (premio.tipo === "gerador") contexto.gerador2Liberado = true;
            if (premio.tipo === "livro") contexto.livroObtido = true;
            if (premio.tipo === "arma") contexto.armaObtida = true;
        }
    }

    // retrato do jogo que as tarefas consultam para saber se estão feitas
    private estadoTarefas(): EstadoTarefas {
        return {
            alhosColhidosHoje: this.alhosColhidosHoje,
            metaAlhos: this.metaAlhosHoje,
            estadoColaresPorta: this.estadoColaresPorta,
            portaAberta: this.portaAberta,
            jogadorDentro: this.jogadorDentroDeCasa(),
            energiaLigada: this.casaComEnergia,
            tomadaSolta: this.tomadaSolta,
            gerador2Liberado: this.gerador2Liberado,
            gerador2TemCombustivel: this.gerador2Combustivel,
            estadoPortao: this.estadoPortao,
            cercasDanificadas: BARREIRAS.filter((b) => b.tipo === "cerca" && b.construida && b.vida < b.vidaMax)
                .length,
            sementes: this.sementes,
            hortaVazia: this.hortas.some((h) => h.estagio === 0),
            plantouHoje: this.plantouHoje,
            cachorroAlimentado: this.cachorro.alimentado,
            racoes: this.itens.racoes,
            manchasDeSangue: this.laboratorio.manchasNoChao,
            amostras: this.laboratorio.amostras,
            sangueColetadoHoje: this.sangueColetadoHoje,
            analisadasHoje: this.analisadasHoje,
            estresse: this.estresse.valor,
            musicaHoje: this.musicaHoje,
        };
    }

    // detecta a primeira vez que cada tarefa fica pronta
    private verificarTarefas(): void {
        const estado = this.estadoTarefas();
        for (const tarefa of this.tarefasDoDia) {
            if (tarefa.feita(estado) && !this.tarefasConcluidas.has(tarefa.id)) {
                this.tarefasConcluidas.add(tarefa.id);
                this.aoConcluirTarefa(tarefa);
            }
        }
    }

    // a tarefa foi concluída: o prêmio que já estava anunciado no painel vem num baú
    private aoConcluirTarefa(tarefa: Tarefa): void {
        let premio = this.recompensaDaTarefa.get(tarefa.id);
        if (!premio) return;
        // se não sobrou lugar para construir, a cerca vira tábuas
        if (premio.tipo === "cerca" && this.cercasLivres() <= 0) premio = recompensaDoTipo("tabua");
        this.guardarNoBau(premio);
        this.mostrarAviso("Tarefa cumprida! Apareceu um baú perto de você: aperte [E] para abrir.");
    }

    // toda noite sobrevivida dá um prêmio (para o jogo não ficar difícil nem chato).
    // A primeira noite sempre dá um trecho de cerca, para o jogador aprender a construir.
    // A cada NOITES_POR_RECOMPENSA noites vem um bônus de tábuas.
    private recompensarSobrevivencia(avisoSol: boolean): void {
        const noite = this.diaAtual - 1;
        let premio = noite === 1 ? recompensaDoTipo("cerca") : sortearRecompensa(this.contextoRecompensa());
        if (premio.tipo === "cerca" && this.cercasLivres() <= 0) premio = recompensaDoTipo("tabua");
        this.guardarNoBau(premio);

        let texto = `Você sobreviveu à noite ${noite}! Prêmio no baú: ${premio.nome}. Aperte [E] no baú perto de você.`;
        if (noite % NOITES_POR_RECOMPENSA === 0) {
            this.tabuas += TABUAS_POR_RECOMPENSA;
            texto += ` Bônus: +${TABUAS_POR_RECOMPENSA} tábuas.`;
        }
        if (avisoSol) texto += " Os vampiros estão se adaptando ao sol! Use estacas (Q) contra os que sobrarem.";
        this.mostrarAviso(texto, 8000);
    }

    // =====================================================================
    // CENÁRIO, PORTA E VAMPIROS
    // =====================================================================

    // Atualiza os dois colares de alho ao lado da porta (0=roxo fresco, 1=amarelo velho, 2=marrom podre)
    private atualizarColaresPorta(): void {
        if (!this.colarEsquerdo || !this.colarDireito || !this.alhoSheet) return;
        const sprite = this.alhoSheet.getSprite(this.estadoColaresPorta, 0);
        if (sprite) {
            this.colarEsquerdo.graphics.use(sprite);
            this.colarDireito.graphics.use(sprite);
        }
    }

    private criarColisoesCenario(): void {
        const criarLinhaSolida = (x1: number, y1: number, x2: number, y2: number) => {
            const p1 = vec(x1, y1);
            const p2 = vec(x2, y2);
            const barreira = new Actor({
                pos: p1,
                collisionType: CollisionType.Fixed,
            });
            barreira.collider.useEdgeCollider(vec(0, 0), p2.sub(p1));
            this.add(barreira);
            return barreira;
        };
        // === 1. CASA (as paredes ficam em casa.ts) ===
        PAREDES_FIXAS.forEach(([a, b]) => criarLinhaSolida(a.x, a.y, b.x, b.y));
        for (const [a, b] of PAREDES_PORTA) {
            const ator = criarLinhaSolida(a.x, a.y, b.x, b.y);
            this.barreirasPorta.push({ ator, fim: b.sub(a) });
        }
        // === 2. CARRO, CASAS VIZINHAS E CANTOS DO TERRENO (lista em casa.ts) ===
        PAREDES_CENARIO.forEach(([a, b]) => criarLinhaSolida(a.x, a.y, b.x, b.y));
        // === 3. PORTÃO E TRECHOS DE CERCA: começam sem colisor, até o jogador construir ===
        for (const barreira of BARREIRAS) {
            const [a, b] = barreira.parede;
            const ator = criarLinhaSolida(a.x, a.y, b.x, b.y);
            ator.collider.clear();
            this.colisoresBarreira.set(barreira.id, ator);
        }
    }

    private alternarPorta(abrir: boolean): void {
        this.portaAberta = abrir;
        this.casa.graphics.use(abrir ? this.casaAbertaSprite : this.casaFechadaSprite);
        const e = abrir ? ESCALA_CASA * AJUSTE_ABERTA.escala : ESCALA_CASA;
        this.casa.scale = vec(e, e);
        this.casa.pos = abrir ? vec(POS_CASA.x + AJUSTE_ABERTA.dx, POS_CASA.y + AJUSTE_ABERTA.dy) : POS_CASA;
        for (const b of this.barreirasPorta) {
            if (abrir) b.ator.collider.clear();
            else b.ator.collider.useEdgeCollider(vec(0, 0), b.fim);
        }
    }

    private jogadorDentroDeCasa(): boolean {
        const { x, y } = this.jogador.pos;
        let dentro = false;
        for (let i = 0, j = CASA_INTERIOR.length - 1; i < CASA_INTERIOR.length; j = i++) {
            const [xi, yi] = CASA_INTERIOR[i];
            const [xj, yj] = CASA_INTERIOR[j];
            if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
        }
        return dentro;
    }

    // vampiros nascem de todos os lados: cada um escolhe um trecho de cerca (ou o vão) para entrar
    private criarInimigo(): void {
        const nivel = nivelDeInteligencia(this.diaAtual);
        const nascimento = sortearNascimento(nivel);
        const pos = nascimento ? nascimento.pos : vec(250 + Math.random() * 300, 592);
        const barreira = nascimento ? nascimento.barreira : BARREIRA_PORTAO;

        this.add(
            new Inimigo({
                x: pos.x,
                y: pos.y,
                jogador: this.jogador,
                nivel,
                velocidade: velocidadeVampiro(this.diaAtual),
                barreiraAlvo: barreira,
                situacao: () => this.situacaoDosVampiros(),
                portaAberta: () => this.portaAberta,
                ehDia: () => this.dia,
                aoTocarPlayer: (inimigo) => this.inimigoTocou(inimigo),
                aoJogarPedra: () => this.pedraAcertouCasa(),
                aoArrombar: () => this.alternarPorta(true),
                aoBaterBarreira: (b) => this.barreiraApanhou(b),
                aoBaterJanela: () => {
                    this.camera.shake(1, 1, 80);
                    this.estresse.susto(1.5);
                },
                aoChamar: () => this.chamarReforco(),
                aoMorrer: (pos) => {
                    if (!this.fim) this.laboratorio.soltarSangue(pos);
                },
            }),
        );
    }

    // alho válido na porta espanta (eles só rondam); alho podre deixa arrombar
    private situacaoDosVampiros(): Situacao {
        const abrigado = !this.portaAberta && this.jogadorDentroDeCasa();
        if (!abrigado) return "perseguir";
        return this.estadoColaresPorta < 2 ? "rondar" : "arrombar";
    }

    // a horta mais próxima ao alcance do jogador
    private hortaPerto(): Horta | undefined {
        const distancia = (h: Horta) => h.pos.distance(this.jogador.pos);
        return this.hortas.filter((h) => distancia(h) < 70).sort((a, b) => distancia(a) - distancia(b))[0];
    }

    private pedraAcertouCasa(): void {
        if (this.fim) return;
        this.camera.shake(2.5, 2.5, 160);
        this.estresse.susto(3);
        this.golpesPedra++;

        // a cada 8 pedradas, o alho da porta enfraquece um nível
        if (this.golpesPedra >= 8) {
            this.golpesPedra = 0;
            this.estadoColaresPorta = Math.min(2, this.estadoColaresPorta + 1);
            this.atualizarColaresPorta();
        }
    }

    private inimigoTocou(inimigo: Inimigo): void {
        if (this.fim) return;
        if (this.alhos > 0) {
            this.alhos--;
            inimigo.queimarAoAmanhecer();
        } else {
            this.fim = true;
            this.limparInimigos(true);
            this.engine.goToScene("gameover");
        }
    }

    private limparInimigos(imediato = false): void {
        for (const ator of this.actors) {
            if (ator instanceof Inimigo) {
                if (imediato) ator.kill();
                else ator.queimarAoAmanhecer();
            }
        }
    }

    // ao amanhecer: o sol queima os vampiros, mas alguns já se adaptaram e continuam por aí.
    // Devolve true na primeira vez que algum sobrevive (para avisar o jogador).
    private amanhecerParaVampiros(): boolean {
        const chance = chanceDeSobreviverAoSol(this.diaAtual - 1);
        let sobreviventes = 0;
        for (const ator of this.actors) {
            if (!(ator instanceof Inimigo)) continue;
            if (Math.random() < chance) {
                ator.adaptarAoSol();
                sobreviventes++;
            } else {
                ator.queimarAoAmanhecer();
            }
        }
        if (sobreviventes > 0 && !this.avisouSol) {
            this.avisouSol = true;
            return true;
        }
        return false;
    }

    // todos os vampiros que estão em cena
    private vampiros(): Inimigo[] {
        return this.actors.filter((a): a is Inimigo => a instanceof Inimigo);
    }

    // um vampiro do nível 4 gritou: chega mais um (dentro do limite)
    private chamarReforco(): void {
        if (this.fim || this.dia || this.vampiros().length >= MAX_VAMPIROS) return;
        this.criarInimigo();
        this.mostrarAviso("Um vampiro chamou reforços!", 2500);
    }

    // =====================================================================
    // ARMAS (tecla Q: pistola ou estaca; G: granada de luz; R: espelho)
    // =====================================================================
    private vampiroPerto(raio: number): Inimigo | undefined {
        const p = this.jogador.pos;
        let melhor: Inimigo | undefined;
        for (const ator of this.actors) {
            if (!(ator instanceof Inimigo)) continue;
            if (ator.pos.distance(p) > raio) continue;
            if (!melhor || ator.pos.distance(p) < melhor.pos.distance(p)) melhor = ator;
        }
        return melhor;
    }

    // Q: atira se tiver pistola, bala e vampiro ao alcance; senão usa a estaca
    private usarArma(): void {
        const tiro = this.itens.atirar(this.jogador.pos, this.vampiros());
        if (tiro) {
            this.mostrarAviso(tiro, 2000);
            return;
        }
        this.usarEstaca();
    }

    private usarEstaca(): void {
        const alvo = this.vampiroPerto(70);
        if (!alvo) {
            this.mostrarAviso("Nenhum vampiro perto para usar a estaca.", 2500);
            return;
        }
        if (this.estacas < 1) {
            this.mostrarAviso("Você não tem estacas. Ganhe nas tarefas.", 3000);
            return;
        }
        this.estacas--;
        alvo.queimarAoAmanhecer();
        this.mostrarAviso("Vampiro destruído!", 2000);
    }

    private dicaDeEstaca(): string {
        if (this.estacas > 0 && this.vampiroPerto(70)) return "[Q] Usar estaca no vampiro";
        return "";
    }

    // =====================================================================
    // CACHORRO E LABORATÓRIO
    // =====================================================================
    private interagirComCachorro(teclado: Keyboard, elapsedMs: number): void {
        // (a barra só é zerada nas saídas abaixo: se zerasse aqui, segurar E nunca encheria a barra)
        if (this.cachorro.alimentado) {
            this.progressoTarefa = 0;
            this.dicaAcao = "Cachorro alimentado: ele avisa quando vampiros chegam";
            return;
        }
        if (this.itens.racoes < 1) {
            this.progressoTarefa = 0;
            this.dicaAcao = "Sem ração (ganhe nas tarefas)";
            return;
        }
        this.dicaAcao = `Segure [E] para alimentar o cachorro (ração: ${this.itens.racoes})`;
        if (this.segurarE(teclado, elapsedMs)) {
            this.itens.racoes--;
            this.cachorro.alimentar();
            this.mostrarAviso("O cachorro comeu e está de guarda esta noite!", 3000);
        }
    }

    private interagirComMusica(teclado: Keyboard, elapsedMs: number): void {
        if (!this.casaComEnergia) {
            this.progressoTarefa = 0;
            this.dicaAcao = "A sala de música precisa de energia: ligue o gerador";
            return;
        }
        if (this.estresse.valor < 5) {
            this.progressoTarefa = 0;
            this.dicaAcao = "Você está calmo: não precisa de música agora";
            return;
        }
        this.dicaAcao = "Segure [E] para ouvir música e acalmar o estresse";
        if (this.segurarE(teclado, elapsedMs)) {
            this.estresse.acalmar(40);
            this.musicaHoje++;
            if (this.dia) {
                this.mostrarAviso("A música acalmou você.", 3000);
            } else {
                // o barulho da música atrai vampiros: o próximo chega logo
                this.tempoInimigo = Math.max(this.tempoInimigo, intervaloInimigo(this.diaAtual) - 500);
                this.mostrarAviso("A música acalmou você, mas o barulho atraiu vampiros!", 4000);
            }
        }
    }

    private interagirComLaboratorio(teclado: Keyboard, elapsedMs: number): void {
        if (this.laboratorio.amostras < 1) {
            this.progressoTarefa = 0;
            this.dicaAcao = "Laboratório: traga sangue de vampiro (mancha no chão)";
            return;
        }
        if (!this.casaComEnergia) {
            this.progressoTarefa = 0;
            this.dicaAcao = "O scanner precisa de energia: ligue o gerador";
            return;
        }
        this.dicaAcao = `Segure [E] para analisar a amostra (${this.laboratorio.amostras})`;
        if (this.segurarE(teclado, elapsedMs)) {
            const r = this.laboratorio.analisar(this.diaAtual);
            this.analisadasHoje++;
            let texto = r.texto;
            if (r.bonusGranada) {
                this.itens.coletar("granada");
                texto += " Bônus: uma granada de luz!";
            }
            this.mostrarAviso(texto, 7000);
        }
    }

    // =====================================================================
    // LOOP DO JOGO
    // =====================================================================
    override onPreUpdate(engine: Engine, elapsedMs: number): void {
        if (this.fim) return;
        this.itens.atualizar(elapsedMs);
        this.baus.atualizar(elapsedMs);
        this.laboratorio.energia = this.casaComEnergia;
        this.salaMusica.energia = this.casaComEnergia;

        // estresse: sobe à noite com vampiros por perto e fora de casa
        const vampirosPerto = this.vampiros().filter((v) => v.pos.distance(this.jogador.pos) < 220).length;
        const emPanico = this.estresse.atualizar(elapsedMs, {
            noite: !this.dia,
            fora: !this.jogadorDentroDeCasa(),
            vampirosPerto,
        });
        if (emPanico) {
            this.camera.shake(2, 2, 300);
            this.mostrarAviso("Você está em pânico! Ouça música na sala de música para se acalmar.", 3500);
        }

        // passar por cima de uma mancha de sangue coleta uma amostra
        const coletadas = this.laboratorio.recolher(this.jogador.pos);
        if (coletadas > 0) {
            this.sangueColetadoHoje += coletadas;
            this.mostrarAviso("Amostra de sangue coletada! Analise no laboratório, dentro da casa.", 3500);
        }

        // o cachorro late quando um vampiro chega perto
        const avisoCao = this.cachorro.atualizar(elapsedMs, this.vampiros(), this.dia);
        if (avisoCao) this.mostrarAviso(avisoCao, 3500);

        if (this.flashAmanhecer > 0) {
            this.flashAmanhecer = Math.max(0, this.flashAmanhecer - elapsedMs / 1500);
        }
        if (this.tempoAviso > 0) {
            this.tempoAviso -= elapsedMs;
            if (this.tempoAviso <= 0) this.aviso = "";
        }
        if (this.dia) this.verificarTarefas();
        this.recolherPremios();

        const teclado = engine.input.keyboard;
        if (teclado.wasPressed(Keys.T)) this.painelVisivel = !this.painelVisivel;
        if (teclado.wasPressed(Keys.B)) this.construirComB();
        if (teclado.wasPressed(Keys.Q)) this.usarArma();
        if (teclado.wasPressed(Keys.G)) {
            this.mostrarAviso(this.itens.usarGranada(this.jogador.pos, this.vampiros()), 2500);
        }
        if (teclado.wasPressed(Keys.R)) {
            this.mostrarAviso(this.itens.usarEspelho(this.jogador.pos, this.vampiros()), 2500);
        }

        const p = this.jogador.pos;
        const pertoPorta = p.distance(POS_PORTA) < 85;
        const pertoGerador1 = p.distance(POS_GERADOR) < 85;
        const pertoGerador2 = this.gerador2Liberado && p.distance(POS_GERADOR2) < 70;
        const pertoPortao = this.estadoPortao !== "ausente" && p.distance(PORTAO_CENTRO) < 75;
        const cercaPerto = this.cercaDanificadaPerto();
        const bauPerto = this.baus.fechadoPerto(p);
        // o laboratório é grande: vale chegar de frente (a zona é um retângulo na frente dele)
        const pertoLab = Math.abs(p.x - POS_LAB.x) < 62 && p.y < POS_LAB.y + 26;
        const pertoMusica = p.distance(POS_MUSICA) < 70;
        // o cachorro fica colado na sala de música: vale o que estiver mais perto
        const pertoCachorro = p.distance(POS_CACHORRO) < 55 && p.distance(POS_CACHORRO) < p.distance(POS_MUSICA);

        this.dicaAcao = "";
        if (bauPerto) {
            this.progressoTarefa = 0;
            this.dicaAcao = "[E] Abrir o baú";
            if (teclado.wasPressed(Keys.E)) this.abrirBau(bauPerto);
        } else if (pertoCachorro) {
            // vem antes da porta: o cachorro fica a menos de 85 px dela e a porta "roubava" a dica
            this.interagirComCachorro(teclado, elapsedMs);
        } else if (pertoPorta) {
            // Se tem alhos velhos/podres na porta e o jogador colheu alho fresco, oferece trocar!
            if (this.estadoColaresPorta > 0 && this.alhos > 0) {
                this.dicaAcao = "Segure [E] para trocar os alhos velhos da porta";
                if (this.segurarE(teclado, elapsedMs)) {
                    this.alhos--;
                    this.estadoColaresPorta = 0; // renova os dois lados para roxo fresco!
                    this.atualizarColaresPorta();
                }
            } else if (!this.portaAberta) {
                this.progressoTarefa = 0;
                this.dicaAcao = "[E] Abrir porta";
                if (teclado.wasPressed(Keys.E)) {
                    this.alternarPorta(true);
                }
            } else {
                this.dicaAcao = "Segure [E] para trancar a porta";
                if (this.segurarE(teclado, elapsedMs)) this.alternarPorta(false);
            }
        } else if (pertoGerador1) {
            this.interagirComGerador1(teclado, elapsedMs);
        } else if (pertoGerador2) {
            this.interagirComGerador2(teclado, elapsedMs);
        } else if (pertoLab) {
            this.interagirComLaboratorio(teclado, elapsedMs);
        } else if (pertoMusica) {
            this.interagirComMusica(teclado, elapsedMs);
        } else if (pertoPortao) {
            this.interagirComPortao(teclado, elapsedMs);
        } else if (cercaPerto) {
            this.interagirComCerca(cercaPerto, teclado, elapsedMs);
        } else if (this.hortaPerto()) {
            const horta = this.hortaPerto()!;
            this.progressoTarefa = 0;
            if (horta.estagio === 0) {
                // plantar gasta uma semente
                if (this.sementes > 0) {
                    this.dicaAcao = `[E] Plantar alho (sementes: ${this.sementes})`;
                    if (teclado.wasPressed(Keys.E)) {
                        horta.interagir(this.dia);
                        this.sementes--;
                        this.plantouHoje++;
                    }
                } else {
                    this.dicaAcao = "Sem sementes de alho (ganhe nas tarefas)";
                }
            } else {
                if (teclado.wasPressed(Keys.E) && horta.interagir(this.dia)) {
                    this.alhos++;
                    this.alhosColhidosHoje++;
                    if (Math.random() < CHANCE_SEMENTE_NA_COLHEITA) {
                        this.sementes++;
                        this.mostrarAviso("A colheita rendeu uma semente!", 2500);
                    }
                }
                this.dicaAcao = horta.getDica(this.dia);
            }
        } else {
            this.progressoTarefa = 0;
        }
        if (this.dicaAcao === "") this.dicaAcao = this.dicaDeConstrucao() || this.dicaDeEstaca();

        // Ciclo Dia / Noite (a noite fica mais longa a cada dia)
        this.tempoCiclo += elapsedMs;
        const duracao = this.dia ? DURACAO_DIA : duracaoNoite(this.diaAtual);
        const segundosRestantes = Math.max(0, Math.ceil((duracao - this.tempoCiclo) / 1000));
        this.textoRelogio = this.dia
            ? `Dia ${this.diaAtual} (${segundosRestantes})`
            : `Noite ${this.diaAtual} (${segundosRestantes})`;
        if (this.tempoCiclo >= duracao) {
            this.tempoCiclo = 0;
            this.dia = !this.dia;
            if (this.dia) {
                this.diaAtual++;
                this.alhosColhidosHoje = 0;
                this.plantouHoje = 0;
                this.sangueColetadoHoje = 0;
                this.analisadasHoje = 0;
                this.musicaHoje = 0;
                this.estresse.acalmar(15); // sobreviver à noite alivia um pouco
                this.cachorro.amanhecer();
                this.baus.limparVazios();
                this.flashAmanhecer = 1; // luz do sol nasce!
                const adaptouAgora = this.amanhecerParaVampiros();
                // Ao amanhecer: o gerador 1 desliga e a tomada pode soltar; o gerador 2 gasta o combustível
                this.gerador1Ligado = false;
                if (Math.random() < CHANCE_TOMADA_SOLTA) this.tomadaSolta = true;
                if (this.gerador2Ligado) this.gerador2Combustivel = false;
                this.gerador2Ligado = false;
                this.atualizarGerador1();
                this.atualizarGerador2();
                // os alhos da porta envelhecem um nível
                this.estadoColaresPorta = Math.min(2, this.estadoColaresPorta + 1);
                this.atualizarColaresPorta();
                this.recompensarSobrevivencia(adaptouAgora);
                this.novoDia(); // sorteia as 3 tarefas do novo dia
            } else {
                // o primeiro vampiro chega logo no começo da noite
                this.tempoInimigo = Math.max(0, intervaloInimigo(this.diaAtual) - 2500);
                // com o livro didático, a noite começa com uma dica
                if (this.itens.livro) this.mostrarAviso(dicaDoLivro(this.diaAtual), 7000);
            }
        }
        if (!this.dia) {
            this.tempoInimigo += elapsedMs;
            if (this.tempoInimigo >= intervaloInimigo(this.diaAtual)) {
                this.tempoInimigo = 0;
                this.criarInimigo();
            }
        }
    }

    override onPreLoad(loader: DefaultLoader): void {}

    override onActivate(context: SceneActivationContext): void {
        this.alhos = 0;
        this.sementes = SEMENTES_INICIAIS;
        this.tabuas = TABUAS_INICIAIS;
        this.estacas = 0;
        this.itens.reiniciar();
        this.baus.reiniciar();
        this.cachorro.reiniciar();
        this.laboratorio.reiniciar();
        this.estresse.reiniciar();
        this.musicaHoje = 0;
        this.sangueColetadoHoje = 0;
        this.analisadasHoje = 0;
        this.combustiveis = 0;
        this.cercasParaConstruir = 0;
        this.portaoParaConstruir = 0;
        this.portaoObtido = false;
        this.alhosColhidosHoje = 0;
        this.plantouHoje = 0;
        this.estadoColaresPorta = 1; // começa com colares velhos/secos para o jogador trocar!
        this.diaAtual = 1;
        this.dia = true;
        this.fim = false;
        this.gerador1Ligado = false;
        this.tomadaSolta = false;
        this.gerador2Liberado = false;
        this.gerador2Combustivel = false;
        this.gerador2Ligado = false;
        this.tempoCiclo = 0;
        this.tempoInimigo = 0;
        this.golpesPedra = 0;
        this.hortas.forEach((h) => h.reiniciar());
        this.progressoTarefa = 0;
        this.flashAmanhecer = 0;
        this.tempoAviso = 0;
        this.aviso = "";
        this.avisouSol = false;
        this.painelVisivel = true;
        this.textoRelogio = "Dia 1 (30)";
        this.dicaAcao = "";
        this.jogador.pos = vec(540, 172); // meio do chão da casa, na frente do laboratório
        this.jogador.folego = 100;
        if (this.casa && this.barreirasPorta.length) {
            this.alternarPorta(false);
        }
        if (this.gerador && this.geradorDesligadoSprite) this.atualizarGerador1();
        this.atualizarGerador2();
        if (this.colisoresBarreira.size > 0) this.reiniciarBarreiras();
        for (const premio of this.premiosNoChao) premio.ator.kill();
        this.premiosNoChao = [];
        this.atualizarColaresPorta();
        this.limparInimigos(true);
        this.novoDia(); // sorteia as 3 tarefas do primeiro dia
        this.mostrarAviso(
            "Você começa só com a casa. Conclua tarefas para ganhar cercas e construir a sua fortaleza (tecla B).",
            7000,
        );
    }

    override onDeactivate(context: SceneActivationContext): void {}
    override onPostUpdate(engine: Engine, elapsedMs: number): void {}
    override onPreDraw(ctx: ExcaliburGraphicsContext, elapsedMs: number): void {}
    override onPostDraw(ctx: ExcaliburGraphicsContext, elapsedMs: number): void {}
}