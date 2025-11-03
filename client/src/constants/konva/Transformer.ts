import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

const ANCHORS_NAMES = [
    "top-center",
    "bottom-center",
    "middle-left",
    "middle-right",
    "top-left",
    "top-right",
    "bottom-left",
    "bottom-right",
] as const;

const ANGLES = {
    "top-left": -45,
    "top-center": 0,
    "top-right": 45,
    "middle-left": 90,
    "middle-right": -90,
    "bottom-left": -135,
    "bottom-center": 180,
    "bottom-right": 135,
};

function getCursor(anchorName: (typeof ANCHORS_NAMES)[number], rad: number) {
    rad += Konva.Util.degToRad(ANGLES[anchorName] || 0);
    const angle = ((Konva.Util.radToDeg(rad) % 360) + 360) % 360;
    if (Konva.Util._inRange(angle, 315 + 22.5, 360) || Konva.Util._inRange(angle, 0, 22.5)) {
        return "ns-resize";
    } else if (Konva.Util._inRange(angle, 45 - 22.5, 45 + 22.5)) {
        return "nesw-resize";
    } else if (Konva.Util._inRange(angle, 90 - 22.5, 90 + 22.5)) {
        return "ew-resize";
    } else if (Konva.Util._inRange(angle, 135 - 22.5, 135 + 22.5)) {
        return "nwse-resize";
    } else if (Konva.Util._inRange(angle, 180 - 22.5, 180 + 22.5)) {
        return "ns-resize";
    } else if (Konva.Util._inRange(angle, 225 - 22.5, 225 + 22.5)) {
        return "nesw-resize";
    } else if (Konva.Util._inRange(angle, 270 - 22.5, 270 + 22.5)) {
        return "ew-resize";
    } else if (Konva.Util._inRange(angle, 315 - 22.5, 315 + 22.5)) {
        return "nwse-resize";
    } else {
        Konva.Util.error("Transformer has unknown angle for cursor detection: " + angle);
        return "pointer";
    }
}

export class Transformer extends Konva.Transformer {
    constructor(config?: Konva.TransformerConfig) {
        const defaultConfig: Konva.TransformerConfig = {
            boundBoxFunc(oldBox, newBox) {
                if (newBox.width <= 10 || newBox.height <= 10) {
                    return oldBox;
                }
                return newBox;
            },
        };

        super({ ...defaultConfig, ...config });
    }

    _createElements() {
        ANCHORS_NAMES.forEach((name) => {
            this._createAnchor(name);
        });
    }
    _createAnchor(name: (typeof ANCHORS_NAMES)[number]) {
        let anchor: Konva.Shape;
        if (name.includes("-center") || name.includes("middle-")) {
            anchor = new Konva.Rect({
                fill: "#6729FF",
                name: name + " _anchor",
                dragDistance: 0,
                draggable: true,
                hitStrokeWidth: 10,
                perfectDrawEnabled: false,
            });
        } else {
            anchor = new Konva.Circle({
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
        }
        const self = this;
        anchor.on("mousedown touchstart", function (e) {
            self._handleMouseDown(e);
        });
        anchor.on("dragstart", (e) => {
            anchor.stopDrag();
            e.cancelBubble = true;
        });
        anchor.on("dragend", (e) => {
            e.cancelBubble = true;
        });
        anchor.on("mouseenter", () => {
            const rad = Konva.getAngle(this.rotation());
            const cursor = getCursor(name, rad);
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = cursor);
            this._cursorChange = true;
        });
        anchor.on("mouseout", () => {
            anchor.getStage() && (anchor.getStage()!.container().style.cursor = "");
            this._cursorChange = false;
        });
        this.add(anchor);
    }
    _createBack() {}
    update() {
        const rect = this._getNodeRect();
        this.rotation(Konva.Util._getRotation(rect.rotation));
        const width = rect.width;
        const height = rect.height;
        for (const anchor of this.children) {
            if (anchor.name().includes("top-left")) {
                anchor.setAttrs({ x: 0, y: 0 });
            } else if (anchor.name().includes("top-center")) {
                anchor.setAttrs({ x: 0, y: -1, width, height: 1 });
            } else if (anchor.name().includes("top-right")) {
                anchor.setAttrs({ x: width, y: 0 });
            } else if (anchor.name().includes("middle-left")) {
                anchor.setAttrs({ x: -1, y: 0, width: 1, height });
            } else if (anchor.name().includes("middle-right")) {
                anchor.setAttrs({ x: width, y: 0, width: 1, height });
            } else if (anchor.name().includes("bottom-left")) {
                anchor.setAttrs({ x: 0, y: height });
            } else if (anchor.name().includes("bottom-center")) {
                anchor.setAttrs({ x: 0, y: height, width, height: 1 });
            } else if (anchor.name().includes("bottom-right")) {
                anchor.setAttrs({ x: width, y: height });
            }
        }
    }
}

Transformer.prototype.className = "CTransformer";
_registerNode(Transformer);
