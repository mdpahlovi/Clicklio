import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import type { SnapLine as SnapLineProps } from "@/constants/snap-helper/types";

export class SnapLine extends Konva.Group {
    constructor(config?: Konva.GroupConfig) {
        super(config);
    }

    setLine(points: SnapLineProps) {
        const scaleX = this.getStage()?.scaleX() || 1;

        this.add(
            new Konva.Line({
                points: [points.start.x, points.start.y, points.end.x, points.end.y],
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
