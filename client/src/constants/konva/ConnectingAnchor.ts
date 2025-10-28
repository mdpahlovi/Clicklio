import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import type { CPointType, SnappedShape } from "@/types";

const ANCHORS_NAMES = ["left-middle", "right-middle", "top-center", "bottom-center"] as const;

export class ConnectingAnchor extends Konva.Group {
    _shape?: Konva.Shape;
    _activeAnchor?: CPointType | null;

    constructor(config?: Konva.GroupConfig) {
        super(config);
        this._createElements();
        this.hide();
    }

    setNode(shape?: Konva.Shape) {
        if (shape) {
            if (this.children.includes(shape)) return;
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
    _createAnchor(name: CPointType) {
        const anchor = new Konva.Circle({
            radius: 6,
            fill: "white",
            stroke: "#6729FF",
            strokeWidth: 1,
            name: name + " _anchor",
            dragDistance: 0,
            draggable: false,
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
    _updateAnchor(shape: Konva.Shape) {
        const x = shape.x();
        const y = shape.y();
        const width = shape.width();
        const height = shape.height();
        const scaleX = this.getStage()?.scaleX() || 1;
        for (const anchor of this.children) {
            if (anchor.name().includes("left-middle")) {
                anchor.setAttrs({
                    x: x,
                    y: y + height / 2,
                    radius: 6 / scaleX,
                    strokeWidth: 1 / scaleX,
                });
            } else if (anchor.name().includes("right-middle")) {
                anchor.setAttrs({
                    x: x + width,
                    y: y + height / 2,
                    radius: 6 / scaleX,
                    strokeWidth: 1 / scaleX,
                });
            } else if (anchor.name().includes("top-center")) {
                anchor.setAttrs({
                    x: x + width / 2,
                    y: y,
                    radius: 6 / scaleX,
                    strokeWidth: 1 / scaleX,
                });
            } else if (anchor.name().includes("bottom-center")) {
                anchor.setAttrs({
                    x: x + width / 2,
                    y: y + height,
                    radius: 6 / scaleX,
                    strokeWidth: 1 / scaleX,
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
    getConnectableShape(): SnappedShape | null {
        if (this._shape && this._activeAnchor) {
            return {
                shape: this._shape,
                point: this._activeAnchor,
            };
        } else {
            return null;
        }
    }
}

ConnectingAnchor.prototype.className = "ConnectingAnchor";
_registerNode(ConnectingAnchor);
