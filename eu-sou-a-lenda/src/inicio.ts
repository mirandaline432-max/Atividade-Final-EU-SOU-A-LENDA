import { Actor, BaseAlign, Color, Engine, Font, Keys, Label, Scene, TextAlign, vec } from "excalibur";

export class Inicio extends Scene {
    override onInitialize(engine: Engine): void {
        const fundo = new Actor({ pos: vec(400, 300), width: 800, height: 600, color: Color.fromHex('#0b1020') });
        const lua = new Actor({ pos: vec(380, 90), radius: 28, color: Color.fromHex('#dfe8ff') });

        // casa à direita, com janelas acesas
        const casa = new Actor({ pos: vec(600, 400), width: 220, height: 170, color: Color.fromHex('#3a2a1e') });
        const janela1 = new Actor({ pos: vec(550, 400), width: 36, height: 44, color: Color.fromHex('#f2b640') });
        const janela2 = new Actor({ pos: vec(650, 400), width: 36, height: 44, color: Color.fromHex('#f2b640') });

        const titulo1 = new Label({
            text: 'EU SOU',
            pos: vec(40, 90),
            font: new Font({ size: 56, color: Color.White, family: 'monospace' }),
        });
        const titulo2 = new Label({
            text: 'A LENDA',
            pos: vec(40, 155),
            font: new Font({ size: 56, color: Color.fromHex('#d62828'), family: 'monospace' }),
        });

        // botão: um retângulo clicável com texto por cima
        const botao = new Actor({ pos: vec(150, 300), width: 220, height: 50, color: Color.fromHex('#2a2a33') });
        botao.on('pointerdown', () => engine.goToScene('jogo'));
        const textoBotao = new Label({
             text: 'JOGAR',
             pos: vec(150, 290),
            font: new Font({ size: 28, color: Color.White, family: 'monospace', textAlign: TextAlign.Center }),
         });

        const dica = new Label({
            text: 'ENTER ou clique para começar',
            pos: vec(40, 380),
            font: new Font({ size: 16, color: Color.Gray, family: 'monospace' }),
        });
        const controles = new Label({
            text: 'WASD ou setas: andar    E: plantar e colher alho',
            pos: vec(40, 560),
            font: new Font({ size: 16, color: Color.Gray, family: 'monospace' }),
        });

        // a ordem importa: quem entra primeiro fica por baixo
        for (const ator of [fundo, lua, casa, janela1, janela2, botao, titulo1, titulo2, textoBotao, dica, controles]) {
            this.add(ator);
        }
    }

    override onPreUpdate(engine: Engine, elapsedMs: number): void {
        if (engine.input.keyboard.wasPressed(Keys.Enter)) {
            engine.goToScene('jogo');
        }
    }
}