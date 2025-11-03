import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

export class SnapLine extends Konva.Group {
    constructor(config?: Konva.GroupConfig) {
        super(config);
    }

    setLine(points: Array<number>) {
        const scaleX = this.getStage()?.scaleX() || 1;

        this.add(
            new Konva.Line({
                points,
                stroke: "#6729FF",
                strokeWidth: 1 / scaleX,
                dash: [4 / scaleX, 6 / scaleX],
                listening: false,
                perfectDrawEnabled: false,
            })
        );
    }
}

SnapLine.prototype.className = "SnapLine";
_registerNode(SnapLine);
