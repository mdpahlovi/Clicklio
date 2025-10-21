import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

export class Text extends Konva.Text {
    constructor(config?: Konva.TextConfig) {
        super(config);
    }
}

Text.prototype.className = "CText";
_registerNode(Text);
