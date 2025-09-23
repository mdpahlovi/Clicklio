import { _registerNode } from "konva/lib/Global";
import Konva from "konva";

export interface DiamondConfig extends Konva.ShapeConfig {
    cornerRadius?: number;
}

export class Diamond extends Konva.Shape<DiamondConfig> {
    constructor(config?: DiamondConfig) {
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
            const right = { x: width, y: height / 2 };
            const bottom = { x: width / 2, y: height };
            const left = { x: 0, y: height / 2 };

            const dx = right.x - top.x;
            const dy = right.y - top.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const ratio = cornerRadius / dist;

            ctx.moveTo(top.x + dx * ratio, top.y + dy * ratio);

            ctx.arcTo(right.x, right.y, bottom.x, bottom.y, cornerRadius);
            ctx.arcTo(bottom.x, bottom.y, left.x, left.y, cornerRadius);
            ctx.arcTo(left.x, left.y, top.x, top.y, cornerRadius);
            ctx.arcTo(top.x, top.y, right.x, right.y, cornerRadius);
        } else {
            ctx.moveTo(width / 2, 0);
            ctx.lineTo(width, height / 2);
            ctx.lineTo(width / 2, height);
            ctx.lineTo(0, height / 2);
        }

        ctx.closePath();
        ctx.fillStrokeShape(this);
    }
}

Diamond.prototype.className = "Diamond";
_registerNode(Diamond);
