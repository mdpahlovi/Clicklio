import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { Shape } from "@/constants/config";

export class Rect extends Konva.Rect {
    constructor(config?: Konva.RectConfig) {
        super(config);
    }
}

Rect.prototype.className = Shape.Rect;
_registerNode(Rect);
