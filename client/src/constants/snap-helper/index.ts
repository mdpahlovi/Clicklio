import { BoundingBox } from "./BoundingBox";
import { SnapPosition } from "./types";
import { Utils } from "./utils";
import type { SnapLine, SnapResult, SorbResult } from "./types";
import type Konva from "konva";
import { getCanvasNodes } from "@/utils/utils";
import { NoSnapping } from "@/constants/config";

export class SnapHelper {
    stage: Konva.Stage;
    snapTolerance: number;
    xAxisLines: Array<SnapLine> = [];
    yAxisLines: Array<SnapLine> = [];

    constructor(stage: Konva.Stage, nodes: Array<Konva.Node>, snapTolerance: number = 5) {
        this.stage = stage;
        this.snapTolerance = snapTolerance / stage.scaleX();

        for (const node of getCanvasNodes(this.stage)) {
            if (NoSnapping.has(node.className)) continue;
            if (nodes.includes(node)) continue;

            const boundingBox = new BoundingBox(this.stage, node);
            this.xAxisLines.push(...boundingBox.getXAxisLines());
            this.yAxisLines.push(...boundingBox.getYAxisLines());
        }

        this.xAxisLines = Utils.mergeXAxisLines(this.xAxisLines);
        this.yAxisLines = Utils.mergeYAxisLines(this.yAxisLines);
    }

    detectSnapPoints(tNode: Konva.Node): SorbResult {
        const boundingBox = new BoundingBox(this.stage, tNode);

        const xAxisSorb = Utils.calcDeltaX(boundingBox, this.yAxisLines, this.snapTolerance);
        const yAxisSorb = Utils.calcDeltaY(boundingBox, this.xAxisLines, this.snapTolerance);

        return {
            x: xAxisSorb,
            y: yAxisSorb,
        };
    }

    detectLinePoints(tNode: Konva.Node): SnapResult {
        const xAxisSnapLines: Array<SnapLine> = [];
        const yAxisSnapLines: Array<SnapLine> = [];

        const xAxis: Record<SnapPosition, SnapLine | null> = {
            [SnapPosition.START]: null,
            [SnapPosition.CENTER]: null,
            [SnapPosition.END]: null,
        };

        const yAxis: Record<SnapPosition, SnapLine | null> = {
            [SnapPosition.START]: null,
            [SnapPosition.CENTER]: null,
            [SnapPosition.END]: null,
        };

        const boundingBox = new BoundingBox(this.stage, tNode);

        this.xAxisLines.forEach((h) => {
            xAxisSnapLines.push(...boundingBox.getRelativeXAxisLine(h));
        });

        this.yAxisLines.forEach((v) => {
            yAxisSnapLines.push(...boundingBox.getRelativeYAxisLine(v));
        });

        xAxisSnapLines.forEach((line) => {
            const direction = boundingBox.getXAxisLinePosition(line);
            if (direction) xAxis[direction] = line;
        });

        yAxisSnapLines.forEach((line) => {
            const direction = boundingBox.getYAxisLinePosition(line);
            if (direction) yAxis[direction] = line;
        });

        return {
            xAxisSnapLines,
            yAxisSnapLines,
            xAxis,
            yAxis,
            snapLines: [...xAxisSnapLines, ...yAxisSnapLines],
        };
    }
}
