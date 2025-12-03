import Konva from "konva";
import { Factory } from "konva/lib/Factory";
import { _registerNode } from "konva/lib/Global";
import { getBooleanValidator } from "konva/lib/Validators";
import type { PortEnds } from "@/constants/snap-helper/types";
import type { GetSet } from "konva/lib/types";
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

export type LineConfig = Konva.LineConfig & {
    arrow?: boolean;
};

export class Line extends Konva.Line {
    _connection?: { source: PortEnds | null; target: PortEnds | null };

    constructor(config?: LineConfig) {
        super(config);

        this.on("mouseover touchover", (e) => {
            e.cancelBubble = true;
        });
    }

    _sceneFunc(context: Konva.Context) {
        const points = this._getPoints();
        const n = points.length;

        context.beginPath();
        context.moveTo(points[0], points[1]);

        if (this._connection) {
            let i = 2;
            while (i < n) {
                context.bezierCurveTo(points[i++], points[i++], points[i++], points[i++], points[i++], points[i++]);
            }
        } else {
            for (let i = 2; i < points.length; i += 2) {
                context.lineTo(points[i], points[i + 1]);
            }
        }

        context.strokeShape(this);

        if (this.arrow()) {
            const PI2 = Math.PI * 2;

            let dx: number;
            let dy: number;

            if (this._connection && n === 8) {
                dx = points[6] - points[4];
                dy = points[7] - points[5];

                if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
                    dx = points[6] - points[2];
                    dy = points[7] - points[3];
                }

                if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
                    dx = points[6] - points[0];
                    dy = points[7] - points[1];
                }
            } else {
                dx = points[n - 2] - points[n - 4];
                dy = points[n - 1] - points[n - 3];
            }

            if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
                dx = 1;
                dy = 0;
            }

            const radians = (Math.atan2(dy, dx) + PI2) % PI2;

            context.save();
            context.beginPath();
            context.translate(points[n - 2], points[n - 1]);
            context.rotate(radians);
            context.moveTo(-10, 5);
            context.lineTo(0, 0);
            context.lineTo(-10, -5);
            context.restore();
            context.strokeShape(this);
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
        return this._connection;
    }

    declare arrow: GetSet<boolean, this>;
}

Line.prototype.className = Shape.Line;
_registerNode(Line);

Factory.addGetterSetter(Line, "arrow", false, getBooleanValidator());
