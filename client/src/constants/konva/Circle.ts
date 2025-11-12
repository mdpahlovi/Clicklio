import { _registerNode } from "konva/lib/Global";
import { Text } from "./Text";
import type Konva from "konva";
import { Shape } from "@/constants/config";

export class Circle extends Text {
    constructor(config?: Konva.ShapeConfig) {
        super(config);
    }

    _sceneFunc(context: Konva.Context) {
        const width = this.width();
        const height = this.height();

        context.beginPath();
        context.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
        context.closePath();
        context.fillStrokeShape(this);

        super._sceneFunc(context);
    }
}

Circle.prototype.className = Shape.Circle;
_registerNode(Circle);
