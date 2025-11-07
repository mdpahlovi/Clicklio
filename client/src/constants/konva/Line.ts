import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import type { PortEnds } from "@/constants/snap-helper/types";
import { Shape } from "@/constants/config";

function getDirection(side?: PortEnds["side"]) {
    if (!side) {
        return { x: 0, y: 0 };
    }

    const directions = {
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 },
        top: { x: 0, y: -1 },
        bottom: { x: 0, y: 1 },
    };

    return directions[side];
}

export class Line extends Konva.Line {
    _connection?: { source: PortEnds | null; target: PortEnds | null };

    constructor(config?: Konva.LineConfig) {
        super(config);
    }

    _sceneFunc(ctx: Konva.Context) {
        const points = this._getPoints();
        const n = points.length;

        ctx.beginPath();
        ctx.moveTo(points[0], points[1]);

        if (this._connection) {
            let i = 2;
            while (i < n) {
                ctx.bezierCurveTo(points[i++], points[i++], points[i++], points[i++], points[i++], points[i++]);
            }
        } else {
            for (let i = 2; i < points.length; i += 2) {
                ctx.lineTo(points[i], points[i + 1]);
            }
        }

        ctx.strokeShape(this);

        if (this.getAttr("isArrow")) {
            const PI2 = Math.PI * 2;
            const dx = points[n - 2] - points[0];
            const dy = points[n - 1] - points[1];

            const radians = (Math.atan2(dy, dx) + PI2) % PI2;

            ctx.save();
            ctx.beginPath();
            ctx.translate(points[n - 2], points[n - 1]);
            ctx.rotate(radians);
            ctx.moveTo(-10, 5);
            ctx.lineTo(0, 0);
            ctx.lineTo(-10, -5);
            ctx.restore();
            ctx.strokeShape(this);
        }
    }
    _getPoints() {
        const [x1, y1, x2, y2] = this.points();

        if (this._connection) {
            const sourceDir = getDirection(this._connection.source?.side);
            const targetDir = getDirection(this._connection.target?.side);

            const distance = Math.hypot(x2 - x1, y2 - y1);
            const offset = Math.max(50, Math.min(200, distance * 0.5));

            const cp1x = x1 + sourceDir.x * offset;
            const cp1y = y1 + sourceDir.y * offset;
            const cp2x = x2 + targetDir.x * offset;
            const cp2y = y2 + targetDir.y * offset;

            return [x1, y1, cp1x, cp1y, cp2x, cp2y, x2, y2];
        } else {
            return [x1, y1, x2, y2];
        }
    }
    setConnection(connection?: { source: PortEnds | null; target: PortEnds | null }) {
        if (connection && (connection.source || connection.target)) {
            this._connection = connection;
            this.draggable(false);
        } else {
            this._connection = undefined;
            this.draggable(true);
        }
    }
    getConnection() {
        return this._connection || null;
    }
}

Line.prototype.className = Shape.Line;
_registerNode(Line);
