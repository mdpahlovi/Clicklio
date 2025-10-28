import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { Shape } from "@/constants/config";
import { getMaxCornerRadius } from "@/utils/utils";

export interface TriangleConfig extends Konva.ShapeConfig {
    cornerRadius?: number;
}

export class Triangle extends Konva.Shape<TriangleConfig> {
    constructor(config?: TriangleConfig) {
        super(config);
    }

    _sceneFunc(ctx: Konva.Context) {
        const width = this.width();
        const height = this.height();
        let cornerRadius = this.getAttr("cornerRadius") || 0;

        const vertices = [
            { x: width / 2, y: 0 },
            { x: width, y: height },
            { x: 0, y: height },
        ];

        ctx.beginPath();

        if (cornerRadius > 0) {
            cornerRadius = Math.min(cornerRadius, getMaxCornerRadius("Triangle", width, height));

            const startX = (vertices[2].x + vertices[0].x) / 2;
            const startY = (vertices[2].y + vertices[0].y) / 2;

            ctx.moveTo(startX, startY);

            for (let i = 0; i < 3; i++) {
                const curr = vertices[i];
                const next = vertices[(i + 1) % 3];

                ctx.arcTo(curr.x, curr.y, next.x, next.y, cornerRadius);
            }
        } else {
            ctx.moveTo(vertices[0].x, vertices[0].y);
            ctx.lineTo(vertices[1].x, vertices[1].y);
            ctx.lineTo(vertices[2].x, vertices[2].y);
        }

        ctx.closePath();
        ctx.fillStrokeShape(this);
    }
}

Triangle.prototype.className = Shape.Triangle;
_registerNode(Triangle);
