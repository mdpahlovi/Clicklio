import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import type { PortEnds } from "@/constants/snap-helper/types";

export class Anchor extends Konva.Group {
    _line?: Konva.Line;
    _movingAnchorName?: "source" | "target";
    _connection?: { source: PortEnds | null; target: PortEnds | null };

    constructor(config?: Konva.GroupConfig) {
        super(config);
    }

    setLine(line: Konva.Line | null) {
        if (line) {
            this._line = line;
            this._movingAnchorName = undefined;
            this._connection = undefined;
            this._createElements();
        } else {
            this._line = undefined;
            this._movingAnchorName = undefined;
            this._connection = undefined;
            this.destroyChildren();
        }
    }

    getLine() {
        return this._line;
    }

    getActiveAnchor() {
        return this._movingAnchorName;
    }

    _createElements() {
        const line = this._line;
        if (!line) return;

        this.destroyChildren();

        const points = line.points();

        this._createAnchor({
            x: points[0] + line.x(),
            y: points[1] + line.y(),
            name: "source",
        });

        this._createAnchor({
            x: points[points.length - 2] + line.x(),
            y: points[points.length - 1] + line.y(),
            name: "target",
        });
    }

    _createAnchor(attrs: { x: number; y: number; name: "source" | "target" }) {
        const scaleX = this.getStage()?.scaleX() || 1;

        const anchor = new Konva.Circle({
            x: attrs.x,
            y: attrs.y,
            radius: 6 / scaleX,
            fill: "white",
            stroke: "#6729FF",
            strokeWidth: 1 / scaleX,
            name: "anchor_" + attrs.name,
            dragDistance: 0,
            draggable: true,
            hitStrokeWidth: 10,
            perfectDrawEnabled: false,
        });

        anchor.on("mousedown touchstart", function (e) {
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

        anchor.on("dragstart", (e) => {
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = "crosshair");
            anchor.stroke("rgba(103, 41, 255, 0.5)");
            anchor.strokeWidth(3 / scaleX);
            this._movingAnchorName = attrs.name;
            this.fire("anchor:dragstart", { target: anchor });
            e.cancelBubble = true;
        });

        anchor.on("dragmove", (e) => {
            this.fire("anchor:drag", { target: anchor });
            e.cancelBubble = true;
        });

        anchor.on("dragend", (e) => {
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = "default");
            anchor.stroke("#6729FF");
            anchor.strokeWidth(1 / scaleX);
            this._movingAnchorName = undefined;
            this.fire("anchor:dragend", { target: anchor });
            e.cancelBubble = true;
        });

        this.add(anchor);
    }

    updatePoint(anchor: Konva.Shape) {
        const line = this._line;
        const movingAnchorName = this._movingAnchorName;
        if (!line || !movingAnchorName) return;

        const points = line.points();

        if (movingAnchorName === "source") {
            points[0] = anchor.x() - line.x();
            points[1] = anchor.y() - line.y();
        } else {
            points[points.length - 2] = anchor.x() - line.x();
            points[points.length - 1] = anchor.y() - line.y();
        }

        line.points(points);
    }

    forceUpdate() {
        const line = this._line;
        if (!line) return;

        const points = line.points();

        this.children.forEach((anchor) => {
            if (anchor.name().includes("source")) {
                anchor.x(points[0] + line.x());
                anchor.y(points[1] + line.y());
            } else if (anchor.name().includes("target")) {
                anchor.x(points[points.length - 2] + line.x());
                anchor.y(points[points.length - 1] + line.y());
            }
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

    setConnection(connection: { source: PortEnds | null; target: PortEnds | null } | null) {
        if (connection) {
            this._connection = connection;
            this.children.forEach((anchor) => {
                const anchorName = anchor.name().replace("anchor_", "") as "source" | "target";
                if (connection[`${anchorName}`]) {
                    anchor.setAttrs({
                        fill: "#6729FF",
                    });
                }
            });
        } else if (this._connection) {
            this._connection = undefined;
            this.children.forEach((anchor) => {
                anchor.setAttrs({
                    fill: "#FFFFFF",
                });
            });
        }
    }

    getConnection() {
        const line = this._line;
        const connection = this._connection;

        if (line && connection) {
            return { line, ...connection };
        } else {
            return null;
        }
    }
}

Anchor.prototype.className = "Anchor";
_registerNode(Anchor);
