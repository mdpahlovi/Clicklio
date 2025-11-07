import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { Shape } from "@/constants/config";

export class Line extends Konva.Line {
    constructor(config?: Konva.LineConfig) {
        super(config);
    }
}

Line.prototype.className = Shape.Line;
_registerNode(Line);
