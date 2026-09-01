import { Shape } from "@/constants/config";
import { getCanvasCenter } from "@/utils/utils";
import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

export class Webcam extends Konva.Image {
    constructor(config: Konva.ImageConfig) {
        super(config);
    }

    setDefaultAttrs() {
        const stage = this.getStage();
        if (!stage) return;

        const canvasCenter = getCanvasCenter(stage);

        this.setAttrs({
            x: canvasCenter.x - 256 / 2,
            y: canvasCenter.y - 256 / 2,
            width: 256,
            height: 256,
        });
    }
}

Webcam.prototype.className = Shape.Webcam;
_registerNode(Webcam);
