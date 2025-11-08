import { SnapPosition } from "./types";
import { Utils } from "./utils";
import type Konva from "konva";
import type { SnapLine } from "./types";
import { SkipStroke } from "@/constants/config";
import { Transformer } from "@/constants/konva";

export class BoundingBox {
    private left: number;
    private top: number;
    private width: number;
    private height: number;

    constructor(stage: Konva.Stage, node: Konva.Node) {
        const x = node.x();
        const y = node.y();

        if (node instanceof Transformer) {
            const transform = stage.getAbsoluteTransform().copy();
            transform.invert();
            const rPosition = transform.point({ x, y });

            this.left = rPosition.x;
            this.top = rPosition.y;
            this.width = node.width() / stage.scaleX();
            this.height = node.height() / stage.scaleY();
        } else if (node.name().includes("anchor_")) {
            this.left = x;
            this.top = y;
            this.width = 0;
            this.height = 0;
        } else {
            const clientRect = node.getClientRect({
                skipShadow: true,
                skipStroke: SkipStroke.has(node.className),
                skipTransform: false,
                relativeTo: stage,
            });

            this.left = clientRect.x;
            this.top = clientRect.y;
            this.width = clientRect.width;
            this.height = clientRect.height;
        }
    }

    getXAxisLines(): Array<SnapLine> {
        const x = this.left;
        const y = this.top;
        const endX = this.left + this.width;
        const centerY = this.top + this.height / 2;
        const endY = this.top + this.height;

        return [
            Utils.createSnapLine(x, y, endX, y),
            Utils.createSnapLine(x, centerY, endX, centerY),
            Utils.createSnapLine(x, endY, endX, endY),
        ];
    }

    getYAxisLines(): Array<SnapLine> {
        const x = this.left;
        const y = this.top;
        const endY = this.top + this.height;
        const centerX = this.left + this.width / 2;
        const endX = this.left + this.width;

        return [
            Utils.createSnapLine(x, y, x, endY),
            Utils.createSnapLine(centerX, y, centerX, endY),
            Utils.createSnapLine(endX, y, endX, endY),
        ];
    }

    getPortKeys(triangle: boolean) {
        const x = this.left;
        const y = this.top;
        const centerX = this.left + this.width / 2;
        const centerY = this.top + this.height / 2;
        const endX = this.left + this.width;
        const endY = this.top + this.height;

        return {
            left: `${x}_${centerY}`,
            right: `${endX}_${centerY}`,
            top: `${centerX}_${y}`,
            bottom: !triangle ? (`${centerX}_${endY}` as const) : null,
        } as const;
    }

    getXAxisLinePosition(line: SnapLine): SnapPosition | null {
        const [start, center, end] = this.getXAxisLines();
        if (start.start.y === line.start.y) return SnapPosition.START;
        if (center.start.y === line.start.y) return SnapPosition.CENTER;
        if (end.start.y === line.start.y) return SnapPosition.END;

        return null;
    }

    getYAxisLinePosition(line: SnapLine): SnapPosition | null {
        const [start, center, end] = this.getYAxisLines();
        if (start.start.x === line.start.x) return SnapPosition.START;
        if (center.start.x === line.start.x) return SnapPosition.CENTER;
        if (end.start.x === line.start.x) return SnapPosition.END;

        return null;
    }

    getRelativeXAxisLine(line: SnapLine) {
        const selfs = this.getXAxisLines();
        const results: Array<SnapLine> = [];

        for (const self of selfs) {
            const startY = self.start.y;

            const diff = Utils.yAxisOffset(self, line);

            if (Math.round(diff) === 0) {
                const startX = Math.min(line.start.x, self.start.x);
                const endX = Math.max(line.end.x, self.end.x);

                const snapLine = Utils.createSnapLine(startX, startY, endX, startY);

                results.push(snapLine);
            }
        }
        return results;
    }

    getRelativeYAxisLine(line: SnapLine) {
        const selfs = this.getYAxisLines();
        const results: Array<SnapLine> = [];

        for (const self of selfs) {
            const startX = self.start.x;

            const diff = Utils.xAxisOffset(self, line);

            if (Math.round(diff) === 0) {
                const startY = Math.min(self.start.y, line.start.y);
                const endY = Math.max(self.end.y, line.end.y);

                const snapLine = Utils.createSnapLine(startX, startY, startX, endY);

                results.push(snapLine);
            }
        }
        return results;
    }
}
