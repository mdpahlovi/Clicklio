import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

export class Anchor extends Konva.Group {
    _line?: Konva.Line;
    _lineEventHandlers: { [key: string]: () => void } = {};
    _scale: number = 1;

    constructor(config?: Konva.GroupConfig) {
        super(config);
    }

    setLine(line: Konva.Line | null) {
        if (this._line) {
            this._remLineEventListeners();
        }

        if (line) {
            this._line = line;
            this._createAnchors();
            this._addLineEventListeners();
        } else {
            this._line = undefined;
            this.destroyChildren();
        }
    }

    getLine() {
        return this._line;
    }

    _addLineEventListeners() {
        if (!this._line) return;

        this._lineEventHandlers.dragmove = () => {
            this._updateAnchor();
        };

        this._lineEventHandlers.dragend = () => {
            this._updateAnchor();
        };

        this._line.on("dragmove", this._lineEventHandlers.dragmove);
        this._line.on("dragend", this._lineEventHandlers.dragend);
    }

    _remLineEventListeners() {
        if (!this._line) return;

        Object.keys(this._lineEventHandlers).forEach((eventName) => {
            this._line?.off(eventName, this._lineEventHandlers[eventName]);
        });

        this._lineEventHandlers = {};
    }

    _createAnchors() {
        const line = this._line;
        if (!line) return;

        this.destroyChildren();
        this._scale = line.getStage()?.scaleX() || 1;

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
        const anchor = new Konva.Circle({
            x: attrs.x,
            y: attrs.y,
            radius: 5.5 / this._scale,
            fill: "white",
            stroke: "#4882ed",
            strokeWidth: 1 / this._scale,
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

        anchor.on("mouseenter", (e) => {
            anchor.getStage()!.content && (anchor.getStage()!.content.style.cursor = "crosshair");
            anchor.stroke("rgba(72, 130, 237, 0.75)");
            anchor.strokeWidth(2.5 / this._scale);
            e.cancelBubble = true;
        });

        anchor.on("mouseleave", (e) => {
            anchor.getStage()!.content && (anchor.getStage()!.content.style.cursor = "default");
            anchor.stroke("#4882ED");
            anchor.strokeWidth(1 / this._scale);
            e.cancelBubble = true;
        });

        anchor.on("dragstart", () => {
            anchor.getStage()!.content && (anchor.getStage()!.content.style.cursor = "crosshair");
            anchor.stroke("rgba(72, 130, 237, 0.75)");
            anchor.strokeWidth(2.5 / this._scale);
        });

        anchor.on("dragmove", () => {
            this._updateLine(anchor);
        });

        anchor.on("dragend", () => {
            anchor.getStage()!.content && (anchor.getStage()!.content.style.cursor = "default");
            anchor.stroke("#4882ED");
            anchor.strokeWidth(1 / this._scale);
        });

        this.add(anchor);
    }

    _updateLine(anchor: Konva.Circle) {
        const line = this._line;
        if (!line) return;

        const points = line.points().slice();

        const index = parseInt(anchor.name().split("_")[1]);

        points[index] = anchor.x() - line.x();
        points[index + 1] = anchor.y() - line.y();

        line.points(points);
    }

    _updateAnchor() {
        const line = this._line;
        if (!line) return;

        const points = line.points();

        this.children.forEach((anchor) => {
            if (anchor instanceof Konva.Circle) {
                const index = parseInt(anchor.name().split("_")[1]);

                anchor.x(points[index] + line.x());
                anchor.y(points[index + 1] + line.y());
            }
        });
    }

    _updateStyle() {
        const line = this._line;
        if (!line) return;

        this._scale = line.getStage()?.scaleX() || 1;

        this.children.forEach((anchor) => {
            if (anchor instanceof Konva.Circle) {
                anchor.radius(5.5 / this._scale);
                anchor.strokeWidth(1 / this._scale);
            }
        });
    }

    destroy() {
        this._remLineEventListeners();
        return super.destroy();
    }
}

Anchor.prototype.className = "Anchor";
_registerNode(Anchor);
