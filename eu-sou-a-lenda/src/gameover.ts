import { Actor, Color, Engine, Font, Keys, Label, Polygon, Scene, TextAlign, vec } from "excalibur";

export class GameOver extends Scene {
    override onInitialize(engine: Engine): void {
        const fundo = new Actor({ pos: vec(400, 300), width: 800, height: 600, color: Color.fromHex('#2b1a14') });
        const ceu = new Actor({ pos: vec(400, 80), width: 800, height: 160, color: Color.fromHex('#7a3b22') });
        this.add(fundo);
        this.add(ceu);

        // pinheiros: triângulos escuros enfileirados na borda do céu
        for (let x = 20; x < 800; x += 55) {
            const altura = 50 + (x % 3) * 20; // alturas variadas
            const arvore = new Actor({ pos: vec(x, 160 - altura / 2) });
            arvore.graphics.use(new Polygon({
                points: [vec(0, -altura / 2), vec(26, altura / 2), vec(-26, altura / 2)],
                color: Color.fromHex('#1a0f0f'),
            }));
            this.add(arvore);
        }

        // painel: moldura clara por baixo, miolo escuro por cima
        this.add(new Actor({ pos: vec(400, 320), width: 580, height: 200, color: Color.fromHex('#6f8a96') }));
        this.add(new Actor({ pos: vec(400, 320), width: 560, height: 180, color: Color.fromHex('#141a26') }));

        // caveira simples: crânio, olhos, nariz e mandíbula
        const pele = Color.fromHex('#cfd8dc');
        const escuro = Color.fromHex('#141a26');
        this.add(new Actor({ pos: vec(400, 215), radius: 38, color: pele }));
        this.add(new Actor({ pos: vec(400, 245), width: 36, height: 22, color: pele }));
        this.add(new Actor({ pos: vec(385, 215), radius: 10, color: escuro }));
        this.add(new Actor({ pos: vec(415, 215), radius: 10, color: escuro }));
        this.add(new Actor({ pos: vec(400, 232), width: 6, height: 8, color: escuro }));

        const titulo = new Label({
            text: 'VOCÊ MORREU',
            pos: vec(400, 340),
            font: new Font({ size: 56, color: Color.fromHex('#c0392b'), family: 'monospace', textAlign: TextAlign.Center }),
        });
        this.add(titulo);

        // botão: moldura + miolo + texto
        const molduraBotao = new Actor({ pos: vec(400, 465), width: 220, height: 56, color: Color.fromHex('#6f8a96') });
        const botao = new Actor({ pos: vec(400, 465), width: 208, height: 44, color: Color.fromHex('#141a26') });
        botao.on('pointerdown', () => window.location.reload());
        const textoBotao = new Label({
            text: 'VOLTAR',
            pos: vec(400, 475),
            font: new Font({ size: 26, color: Color.fromHex('#c0392b'), family: 'monospace', textAlign: TextAlign.Center }),
        });
        this.add(molduraBotao);
        this.add(botao);
        this.add(textoBotao);

        const dica = new Label({
            text: 'ENTER ou clique para voltar ao menu',
            pos: vec(400, 550),
            font: new Font({ size: 16, color: Color.Gray, family: 'monospace', textAlign: TextAlign.Center }),
        });
        this.add(dica);
    }

    override onPreUpdate(engine: Engine, elapsedMs: number): void {
        if (engine.input.keyboard.wasPressed(Keys.Enter)) {
            window.location.reload(); // recomeça tudo do zero, direto no menu
        }
    }
}