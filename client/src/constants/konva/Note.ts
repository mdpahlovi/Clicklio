import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

export interface NoteConfig extends Konva.ShapeConfig {}

export class Note extends Konva.Shape<NoteConfig> {
    constructor(config?: NoteConfig) {
        super(config);

        this.width(50);
        this.height(50);
    }

    _sceneFunc(ctx: Konva.Context) {
        const width = this.width();
        const height = this.height();

        ctx.beginPath();
        ctx.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fillStrokeShape(this);
    }
}

Note.prototype.className = "Note";
_registerNode(Note);
