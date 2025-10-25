import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

const ANCHORS_NAMES = ["top", "bottom", "left", "right"] as const;

export class Connector extends Konva.Group {
    _shape?: Konva.Shape;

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
    _createAnchor(name: (typeof ANCHORS_NAMES)[number]) {
        const anchor = new Konva.Circle({
            radius: 6,
            fill: "white",
            stroke: "#6729FF",
            strokeWidth: 1,
            name: name + " _anchor",
            dragDistance: 0,
            draggable: true,
            hitStrokeWidth: 10,
            perfectDrawEnabled: false,
        });

        anchor.on("mouseenter", () => {
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = "crosshair");
            anchor.fill("#6729FF");
        });

        anchor.on("mouseleave", () => {
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = "default");
            anchor.fill("#FFFFFF");
        });

        this.add(anchor);
    }
    _updateAnchor(shape: Konva.Shape) {
        const x = shape.x();
        const y = shape.y();
        const width = shape.width();
        const height = shape.height();
        for (const anchor of this.children) {
            if (anchor.name().includes("top")) {
                anchor.setAttrs({ x: x + width / 2, y: y });
            } else if (anchor.name().includes("bottom")) {
                anchor.setAttrs({ x: x + width / 2, y: y + height });
            } else if (anchor.name().includes("left")) {
                anchor.setAttrs({ x: x, y: y + height / 2 });
            } else if (anchor.name().includes("right")) {
                anchor.setAttrs({ x: x + width, y: y + height / 2 });
            }
        }

        this.show();
    }
}

Connector.prototype.className = "Connector";
_registerNode(Connector);
