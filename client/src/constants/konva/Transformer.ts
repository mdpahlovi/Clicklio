import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

export class Transformer extends Konva.Transformer {
    constructor(config?: Konva.TransformerConfig) {
        const defaultConfig: Konva.TransformerConfig = {
            nodes: [],
            anchorSize: 12,
            anchorStroke: "#6729FF",
            anchorStrokeWidth: 1,
            anchorCornerRadius: 6,
            borderStroke: "#6729FF",
            borderStrokeWidth: 1,
            rotateEnabled: false,
            anchorStyleFunc(anchor) {
                if (anchor.name().includes("middle-")) {
                    anchor.x(anchor.x() + 3);
                    anchor.y(anchor.y() - 3);
                    anchor.width(6);
                    anchor.height(18);
                }
                if (anchor.name().includes("-center")) {
                    anchor.x(anchor.x() - 3);
                    anchor.y(anchor.y() + 3);
                    anchor.width(18);
                    anchor.height(6);
                }
            },
            boundBoxFunc(oldBox, newBox) {
                if (newBox.width <= 10 || newBox.height <= 10) {
                    return oldBox;
                }
                return newBox;
            },
        };

        super({ ...defaultConfig, ...config });
    }
}

Transformer.prototype.className = "CTransformer";
_registerNode(Transformer);
