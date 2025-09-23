import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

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

        ctx.beginPath();

        if (cornerRadius > 0) {
            cornerRadius = Math.min(cornerRadius, Math.round(Math.min(width, height) / 4));

            const top = { x: width / 2, y: 0 };
            const bottomRight = { x: width, y: height };
            const bottomLeft = { x: 0, y: height };

            const dx = bottomRight.x - top.x;
            const dy = bottomRight.y - top.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const ratio = cornerRadius / dist;

            ctx.moveTo(top.x + dx * ratio, top.y + dy * ratio);

            ctx.arcTo(bottomRight.x, bottomRight.y, bottomLeft.x, bottomLeft.y, cornerRadius);
            ctx.arcTo(bottomLeft.x, bottomLeft.y, top.x, top.y, cornerRadius);
            ctx.arcTo(top.x, top.y, bottomRight.x, bottomRight.y, cornerRadius);
        } else {
            ctx.moveTo(width / 2, 0);
            ctx.lineTo(width, height);
            ctx.lineTo(0, height);
        }

        ctx.closePath();
        ctx.fillStrokeShape(this);
    }
}

Triangle.prototype.className = "Triangle";
_registerNode(Triangle);
