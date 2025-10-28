import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { Shape } from "@/constants/config";

export class Circle extends Konva.Shape<Konva.ShapeConfig> {
    constructor(config?: Konva.ShapeConfig) {
        super(config);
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

Circle.prototype.className = Shape.Circle;
_registerNode(Circle);
