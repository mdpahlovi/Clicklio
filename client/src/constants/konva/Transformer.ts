import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { Shape, validate } from "@/constants/config";

export class Transformer extends Konva.Transformer {
    constructor(config?: Konva.TransformerConfig) {
        const defaultConfig: Konva.TransformerConfig = {
            rotateEnabled: false,
            boundBoxFunc(oldBox, newBox) {
                if (newBox.width <= 10 || newBox.height <= 10) {
                    return oldBox;
                }
                return newBox;
            },
        };

        super({ ...defaultConfig, ...config });
    }

    update() {
        const attrs = this._getNodeRect();
        this.rotation(Konva.Util._getRotation(attrs.rotation));
        const width = attrs.width;
        const height = attrs.height;
        const padding = this.padding();
        const isText = this._nodes.length === 1 && this._nodes[0].className === Shape.Text;
        const isCell = this._nodes.length === 1 && validate.isTableCell(this._nodes[0]);
        this.children.forEach((anchor) => {
            if (anchor.name().includes("anchor")) {
                let anchorAttrs: Konva.ShapeConfig = {
                    fill: "#FFFFFF",
                    stroke: "#6729FF",
                    strokeWidth: 1,
                    cornerRadius: 6,
                };

                if (anchor.name().includes("top-left")) {
                    anchorAttrs = {
                        ...anchorAttrs,
                        x: 0,
                        y: 0,
                        width: 12,
                        height: 12,
                        offsetX: 6 + padding,
                        offsetY: 6 + padding,
                        visible: !isCell,
                    };
                } else if (anchor.name().includes("top-center")) {
                    anchorAttrs = {
                        ...anchorAttrs,
                        x: width / 2,
                        y: 0,
                        width: 18,
                        height: 6,
                        offsetX: 9,
                        offsetY: 3 + padding,
                        visible: !isText && !isCell,
                    };
                } else if (anchor.name().includes("top-right")) {
                    anchorAttrs = {
                        ...anchorAttrs,
                        x: width,
                        y: 0,
                        width: 12,
                        height: 12,
                        offsetX: 6 - padding,
                        offsetY: 6 + padding,
                        visible: !isCell,
                    };
                } else if (anchor.name().includes("middle-left")) {
                    anchorAttrs = {
                        ...anchorAttrs,
                        x: 0,
                        y: height / 2,
                        width: 6,
                        height: 18,
                        offsetX: 3 + padding,
                        offsetY: 9,
                        visible: !isCell,
                    };
                } else if (anchor.name().includes("middle-right")) {
                    anchorAttrs = {
                        ...anchorAttrs,
                        x: width,
                        y: height / 2,
                        width: 6,
                        height: 18,
                        offsetX: 3 - padding,
                        offsetY: 9,
                        visible: !isCell,
                    };
                } else if (anchor.name().includes("bottom-left")) {
                    anchorAttrs = {
                        ...anchorAttrs,
                        x: 0,
                        y: height,
                        width: 12,
                        height: 12,
                        offsetX: 6 + padding,
                        offsetY: 6 - padding,
                        visible: !isCell,
                    };
                } else if (anchor.name().includes("bottom-center")) {
                    anchorAttrs = {
                        ...anchorAttrs,
                        x: width / 2,
                        y: height,
                        width: 18,
                        height: 6,
                        offsetX: 9,
                        offsetY: 3 - padding,
                        visible: !isText && !isCell,
                    };
                } else if (anchor.name().includes("bottom-right")) {
                    anchorAttrs = {
                        ...anchorAttrs,
                        x: width,
                        y: height,
                        width: 12,
                        height: 12,
                        offsetX: 6 - padding,
                        offsetY: 6 - padding,
                        visible: !isCell,
                    };
                } else if (anchor.name().includes("rotate")) {
                    anchorAttrs = {
                        ...anchorAttrs,
                        x: width / 2,
                        y: -12 * Konva.Util._sign(height) - padding,
                        width: 12,
                        height: 12,
                        offsetX: 6,
                        offsetY: 6,
                        visible: this.rotateEnabled(),
                    };
                }

                anchor.setAttrs(anchorAttrs);
            } else if (anchor.name().includes("back")) {
                anchor.setAttrs({
                    x: 0,
                    y: 0,
                    width: width,
                    height: height,
                    stroke: "#6729FF",
                    strokeWidth: 1,
                    visible: this.borderEnabled(),
                    draggable: this.nodes().some((node) => node.draggable()),
                });
            }
        });
    }
}

Transformer.prototype.className = "CTransformer";
_registerNode(Transformer);
