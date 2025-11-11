import { BoundingBox } from "./BoundingBox";
import { SnapPosition } from "./types";
import { Utils } from "./utils";
import type Konva from "konva";
import type { CoordKey, PortEnds, SnapLine, SnapResult, SorbResult } from "./types";
import { NoConnection } from "@/constants/config";
import { Line } from "@/constants/konva";
import { getCanvasNodes } from "@/utils/utils";

export class SnapHelper {
    stage: Konva.Stage;
    snapTolerance = 5;
    xAxisLines: Array<SnapLine> = [];
    yAxisLines: Array<SnapLine> = [];
    portPoints: Map<CoordKey, Array<PortEnds>> = new Map();

    constructor(stage: Konva.Stage, nodes: Array<Konva.Node>) {
        this.stage = stage;

        for (const node of getCanvasNodes(this.stage)) {
            if (nodes.includes(node)) continue;
            if (node instanceof Line && node.getConnection()) continue;

            const boundingBox = new BoundingBox(this.stage, node);
            this.xAxisLines.push(...boundingBox.getXAxisLines());
            this.yAxisLines.push(...boundingBox.getYAxisLines());

            if (!NoConnection.has(node.className)) {
                const triangle = node.className === "Triangle";
                const portKeys = boundingBox.getPortKeys(triangle);

                this.setPortPoint(portKeys.left, { shapeId: node.id(), side: "left" });
                this.setPortPoint(portKeys.right, { shapeId: node.id(), side: "right" });
                this.setPortPoint(portKeys.top, { shapeId: node.id(), side: "top" });
                if (portKeys.bottom) {
                    this.setPortPoint(portKeys.bottom, { shapeId: node.id(), side: "bottom" });
                }
            }
        }

        this.xAxisLines = Utils.mergeXAxisLines(this.xAxisLines);
        this.yAxisLines = Utils.mergeYAxisLines(this.yAxisLines);
    }

    setPortPoint(key: CoordKey, value: PortEnds) {
        if (!this.portPoints.has(key)) {
            this.portPoints.set(key, []);
        }
        this.portPoints.get(key)!.push(value);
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

    detectConnection(node: Konva.Node) {
        if (!(node instanceof Line)) return null;

        const points = node.points();
        const lineSource = {
            x: points[0] + node.x(),
            y: points[1] + node.y(),
        };
        const lineTarget = {
            x: points[points.length - 2] + node.x(),
            y: points[points.length - 1] + node.y(),
        };

        let sourceConnection: PortEnds | undefined = undefined;
        let targetConnection: PortEnds | undefined = undefined;

        for (const [key, ports] of this.portPoints) {
            const [x, y] = key.split("_").map(Number);

            if (!sourceConnection) {
                const sourceDistance = Math.hypot(lineSource.x - x, lineSource.y - y);
                if (sourceDistance <= this.snapTolerance && ports.length > 0) {
                    sourceConnection = ports[0];
                }
            }

            if (!targetConnection) {
                const targetDistance = Math.hypot(lineTarget.x - x, lineTarget.y - y);
                if (targetDistance <= this.snapTolerance && ports.length > 0) {
                    targetConnection = ports[0];
                }
            }

            if (sourceConnection && targetConnection) {
                break;
            }
        }

        if (sourceConnection || targetConnection) {
            return { source: sourceConnection, target: targetConnection };
        } else {
            return null;
        }
    }
}
