import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { validate } from "@/constants/config";

const ANCHORS_NAMES = ["left", "right", "top", "bottom"] as const;

export class ConnectionPoint extends Konva.Group {
    _shape?: Konva.Shape | Konva.Group;
    _activeAnchor?: (typeof ANCHORS_NAMES)[number] | null;

    constructor(config?: Konva.GroupConfig) {
        super(config);
        this._createElements();
        this.hide();
    }

    setNode(shape?: Konva.Shape | Konva.Group) {
        if (shape) {
            if (Object.is(shape, this)) return;
            this._updateAnchor(shape);
            this._shape = shape;
        } else {
            this.hide();
            this._shape = undefined;
        }
    }

    _createElements() {
        ANCHORS_NAMES.forEach((name) => {
            this._createAnchor(name);
        });
    }
    _createAnchor(name: (typeof ANCHORS_NAMES)[number]) {
        const anchor = new Konva.Circle({
            radius: 6,
            fill: "white",
            stroke: "#6729FF",
            strokeWidth: 1,
            name: name + " _anchor",
            hitStrokeWidth: 10,
            perfectDrawEnabled: false,
        });
        anchor.on("click tap", (e) => {
            e.cancelBubble = true;
        });
        anchor.on("dblclick dbltap", (e) => {
            e.cancelBubble = true;
        });
        anchor.on("mouseenter", () => {
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = "crosshair");
            anchor.fill("#6729FF");
            this._activeAnchor = name;
        });
        anchor.on("mouseleave", () => {
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = "default");
            anchor.fill("#FFFFFF");
            this._activeAnchor = null;
        });

        this.add(anchor);
    }
    _updateAnchor(shape: Konva.Shape | Konva.Group) {
        const x = shape.x();
        const y = shape.y();
        const width = shape.width();
        const height = shape.height();
        const scaleX = this.getStage()?.scaleX() || 1;
        const triangle = shape.className === "Triangle";
        for (const anchor of this.children) {
            if (anchor.name().includes("left")) {
                anchor.setAttrs({
                    x: x,
                    y: y + height / (!triangle ? 2 : 1),
                    radius: 6 / scaleX,
                    strokeWidth: 1 / scaleX,
                });
            } else if (anchor.name().includes("right")) {
                anchor.setAttrs({
                    x: x + width,
                    y: y + height / (!triangle ? 2 : 1),
                    radius: 6 / scaleX,
                    strokeWidth: 1 / scaleX,
                });
            } else if (anchor.name().includes("top")) {
                anchor.setAttrs({
                    x: x + width / 2,
                    y: y,
                    radius: 6 / scaleX,
                    strokeWidth: 1 / scaleX,
                });
            } else if (anchor.name().includes("bottom")) {
                anchor.setAttrs({
                    x: x + width / 2,
                    y: y + height,
                    radius: 6 / scaleX,
                    strokeWidth: 1 / scaleX,
                    visible: !triangle,
                });
            }
        }

        this.show();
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
    detectConnection(shape: Konva.Shape | Konva.Group, ends: "source" | "target") {
        if (!this._shape || !this._activeAnchor || !validate.isLine(shape)) return;

        switch (ends) {
            case "source":
                return {
                    source: { shapeId: this._shape.id(), side: this._activeAnchor },
                    target: null,
                };
            case "target":
                return {
                    source: shape.getConnection()?.source || null,
                    target: { shapeId: this._shape.id(), side: this._activeAnchor },
                };
        }
    }
}
ConnectionPoint.prototype.className = "ConnectionPoint";
_registerNode(ConnectionPoint);
