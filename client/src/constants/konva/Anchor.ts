import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

export class Anchor extends Konva.Group {
    _line?: Konva.Line;

    constructor(config?: Konva.GroupConfig) {
        super(config);
    }

    setLine(line: Konva.Line | null) {
        if (line) {
            this._line = line;
            this._createAnchors();
        } else {
            this._line = undefined;
            this.destroyChildren();
        }
    }

    getLine() {
        return this._line;
    }

    _createAnchors() {
        const line = this._line;
        if (!line) return;

        this.destroyChildren();

        const points = line.points();

        for (let i = 0; i < points.length; i += 2) {
            this._createAnchor({
                index: i,
                x: points[i] + line.x(),
                y: points[i + 1] + line.y(),
                name: "Anchor_" + i,
            });
        }
    }

    _createAnchor(attrs: { index: number; x: number; y: number; name: string }) {
        const scaleX = this.getStage()?.scaleX() || 1;

        const anchor = new Konva.Circle({
            x: attrs.x,
            y: attrs.y,
            radius: 6 / scaleX,
            fill: "white",
            stroke: "#6729FF",
            strokeWidth: 1 / scaleX,
            name: attrs.name,
            dragDistance: 0,
            draggable: true,
            hitStrokeWidth: 10,
            perfectDrawEnabled: false,
        });

        anchor.on("click", (e) => {
            e.cancelBubble = true;
        });

        anchor.on("dblclick", (e) => {
            e.cancelBubble = true;
        });

        anchor.on("mouseenter", () => {
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = "crosshair");
            anchor.stroke("rgba(103, 41, 255, 0.5)");
            anchor.strokeWidth(3 / scaleX);
        });

        anchor.on("mouseleave", () => {
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = "default");
            anchor.stroke("#6729FF");
            anchor.strokeWidth(1 / scaleX);
        });

        anchor.on("dragstart", () => {
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = "crosshair");
            anchor.stroke("rgba(103, 41, 255, 0.5)");
            anchor.strokeWidth(3 / scaleX);
        });

        anchor.on("dragend", () => {
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = "default");
            anchor.stroke("#6729FF");
            anchor.strokeWidth(1 / scaleX);
        });

        this.add(anchor);
    }

    updatePoint(anchor: Konva.Shape) {
        const line = this._line;
        if (!line) return;

        const points = line.points().slice();
        const index = parseInt(anchor.name().split("_")[1]);

        points[index] = anchor.x() - line.x();
        points[index + 1] = anchor.y() - line.y();

        line.points(points);
    }

    forceUpdate() {
        const line = this._line;
        if (!line) return;

        const points = line.points();

        this.children.forEach((anchor) => {
            const index = parseInt(anchor.name().split("_")[1]);

            anchor.x(points[index] + line.x());
            anchor.y(points[index + 1] + line.y());
        });
    }

    updateStyle() {
        const scaleX = this.getStage()?.scaleX() || 1;

        this.children.forEach((anchor) => {
            anchor.setAttrs({
                radius: 6 / scaleX,
                strokeWidth: 1 / scaleX,
            });
        });
    }

    attachNode(shape: Konva.Shape, closePoints: Array<any>) {
        if (this.children.includes(shape)) {
            shape.setAttrs({
                fill: "#6729FF",
            });
        } else if (Object.is(shape, this._line)) {
            const position = { x: 0, y: 0 };

            for (const point of closePoints) {
                if (point.direction === "H") {
                    position.y = point.lineGuide;
                } else {
                    position.x = point.lineGuide;
                }
            }

            for (const anchor of this.children) {
                if (anchor.x() === position.x && anchor.y() === position.y) {
                    anchor.setAttrs({
                        fill: "#6729FF",
                    });
                }
            }
        }
    }

    detachNode() {
        this.children.forEach((anchor) => {
            anchor.setAttrs({
                fill: "#FFFFFF",
            });
        });
    }
}

Anchor.prototype.className = "Anchor";
_registerNode(Anchor);
