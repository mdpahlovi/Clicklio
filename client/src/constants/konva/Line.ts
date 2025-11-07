import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import type { PortEnds } from "@/constants/snap-helper/types";
import { Shape } from "@/constants/config";

export class Line extends Konva.Line {
    _connection?: { source: PortEnds | null; target: PortEnds | null };

    constructor(config?: Konva.LineConfig) {
        super(config);
    }

    _sceneFunc(ctx: Konva.Context) {
        super._sceneFunc(ctx);
        if (this.getAttr("isArrow")) {
            const PI2 = Math.PI * 2;
            const points = this.points();
            let tp = points;
            const fromTension = this.tension() !== 0 && points.length > 4;
            if (fromTension) {
                tp = this.getTensionPoints();
            }
            const length = 10;
            const n = points.length;
            let dx, dy;
            if (fromTension) {
                const lp = [tp[tp.length - 4], tp[tp.length - 3], tp[tp.length - 2], tp[tp.length - 1], points[n - 2], points[n - 1]];
                const lastLength = Konva.Path.calcLength(tp[tp.length - 4], tp[tp.length - 3], "C", lp);
                const previous = Konva.Path.getPointOnQuadraticBezier(
                    Math.min(1, 1 - length / lastLength),
                    lp[0],
                    lp[1],
                    lp[2],
                    lp[3],
                    lp[4],
                    lp[5]
                );
                dx = points[n - 2] - previous.x;
                dy = points[n - 1] - previous.y;
            } else {
                dx = points[n - 2] - points[n - 4];
                dy = points[n - 1] - points[n - 3];
            }
            const radians = (Math.atan2(dy, dx) + PI2) % PI2;
            const width = 10;

            ctx.save();
            ctx.beginPath();
            ctx.translate(points[n - 2], points[n - 1]);
            ctx.rotate(radians);
            ctx.moveTo(-length, width / 2);
            ctx.lineTo(0, 0);
            ctx.lineTo(-length, -width / 2);
            ctx.restore();
            this.__fillStroke(ctx);
        }
    }
    __fillStroke(ctx: Konva.Context) {
        const isDashEnabled = this.dashEnabled();
        if (isDashEnabled) {
            this.attrs.dashEnabled = false;
            ctx.setLineDash([]);
        }
        ctx.strokeShape(this);
        if (isDashEnabled) {
            this.attrs.dashEnabled = true;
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

        console.log(this._connection);
    }
    getConnection() {
        return this._connection || null;
    }
}

Line.prototype.className = Shape.Line;
_registerNode(Line);
