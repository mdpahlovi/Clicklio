import { _registerNode } from "konva/lib/Global";
import { Rect } from "./Rect";
import type Konva from "konva";
import type { RectConfig } from "./Rect";
import { Shape } from "@/constants/config";
import { getMaxCornerRadius } from "@/utils/utils";

export class Diamond extends Rect {
    constructor(config?: RectConfig) {
        super(config);
    }

    _sceneFunc(context: Konva.Context) {
        const width = this.width();
        const height = this.height();
        let cornerRadius = this.cornerRadius();

        const vertices = [
            { x: width / 2, y: 0 },
            { x: width, y: height / 2 },
            { x: width / 2, y: height },
            { x: 0, y: height / 2 },
        ];

        context.beginPath();

        if (cornerRadius > 0) {
            cornerRadius = Math.min(cornerRadius, getMaxCornerRadius("Diamond", width, height));

            const startX = (vertices[3].x + vertices[0].x) / 2;
            const startY = (vertices[3].y + vertices[0].y) / 2;

            context.moveTo(startX, startY);

            for (let i = 0; i < 4; i++) {
                const curr = vertices[i];
                const next = vertices[(i + 1) % 4];
                context.arcTo(curr.x, curr.y, next.x, next.y, cornerRadius);
            }
        } else {
            context.moveTo(vertices[0].x, vertices[0].y);
            context.lineTo(vertices[1].x, vertices[1].y);
            context.lineTo(vertices[2].x, vertices[2].y);
            context.lineTo(vertices[3].x, vertices[3].y);
        }

        context.closePath();
        context.fillStrokeShape(this);
    }
}

Diamond.prototype.className = Shape.Diamond;
_registerNode(Diamond);
