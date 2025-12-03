import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { getStroke } from "perfect-freehand";
import { Shape } from "@/constants/config";

function getSvgPathFromStroke(stroke: Array<Array<number>>) {
    if (!stroke.length) return "";

    const d = stroke.reduce(
        (acc, [x0, y0], i, arr) => {
            const [x1, y1] = arr[(i + 1) % arr.length];
            acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
            return acc;
        },
        ["M", ...stroke[0], "Q"]
    );

    d.push("Z");
    return d.join(" ");
}

const options = {
    size: 16,
    thinning: 0.5,
    smoothing: 0.5,
    streamline: 0.5,
    easing: (t: number) => t,
    start: {
        taper: 0,
        easing: (t: number) => t,
        cap: true,
    },
    end: {
        taper: 0,
        easing: (t: number) => t,
        cap: true,
    },
};

export class Freehand extends Konva.Path {
    _points: Array<Array<number>> = [];

    constructor(config: Konva.PathConfig) {
        super(config);

        this.on("mouseover touchover", (e) => {
            e.cancelBubble = true;
        });
    }

    setPoints(points: Array<number>) {
        this._points.push(points);

        const stroke = getStroke(this._points, options);
        this.data(getSvgPathFromStroke(stroke));
    }

    deletePoints() {
        this._points = [];
    }
}

Freehand.prototype.className = Shape.Freehand;
_registerNode(Freehand);
