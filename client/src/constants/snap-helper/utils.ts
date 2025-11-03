import { SnapLineType } from "./types";
import type { BoundingBox } from "./BoundingBox";
import type { SnapLine } from "./types";

export class Utils {
    static createSnapLine(startX: number, startY: number, endX: number, endY: number): SnapLine {
        const isXAxis = startY === endY;
        return {
            type: isXAxis ? SnapLineType.X_Axis : SnapLineType.Y_Axis,
            start: { x: startX, y: startY },
            end: { x: endX, y: endY },
        };
    }

    static yAxisOffset(line1: SnapLine, line2: SnapLine) {
        return line1.start.y - line2.start.y;
    }

    static xAxisOffset(line1: SnapLine, line2: SnapLine) {
        return line1.start.x - line2.start.x;
    }

    static calcDeltaY(boundingBox: BoundingBox, lines: Array<SnapLine>, sorbRange: number) {
        const [top, center, bottom] = boundingBox.getXAxisLines();

        let start_offset = Infinity;
        let center_offset = Infinity;
        let end_offset = Infinity;

        let start_line: number | null = null;
        let center_line: number | null = null;
        let end_line: number | null = null;

        lines.forEach((line) => {
            const s_diff = this.yAxisOffset(line, top);
            const c_diff = this.yAxisOffset(line, center);
            const e_diff = this.yAxisOffset(line, bottom);

            if (Math.abs(s_diff) <= sorbRange && Math.abs(s_diff) < Math.abs(start_offset)) {
                start_offset = s_diff;
                start_line = line.start.y;
            }

            if (Math.abs(c_diff) <= sorbRange && Math.abs(c_diff) < Math.abs(center_offset)) {
                center_offset = c_diff;
                center_line = line.start.y;
            }

            if (Math.abs(e_diff) <= sorbRange && Math.abs(e_diff) < Math.abs(end_offset)) {
                end_offset = e_diff;
                end_line = line.start.y;
            }
        });

        const min = this.getMinOffset([start_offset, center_offset, end_offset]);

        return {
            offset: {
                start: start_offset === Infinity ? null : start_offset,
                center: center_offset === Infinity ? null : center_offset,
                end: end_offset === Infinity ? null : end_offset,
                min: min === Infinity ? null : min,
            },
            absolute: {
                start: start_line,
                center: center_line,
                end: end_line,
            },
        };
    }

    static calcDeltaX(boundingBox: BoundingBox, lines: Array<SnapLine>, sorbRange: number) {
        const [left, center, right] = boundingBox.getYAxisLines();

        let start_offset = Infinity;
        let center_offset = Infinity;
        let end_offset = Infinity;

        let start_line: number | null = null;
        let center_line: number | null = null;
        let end_line: number | null = null;

        lines.forEach((line) => {
            const s_diff = this.xAxisOffset(line, left);
            const c_diff = this.xAxisOffset(line, center);
            const e_diff = this.xAxisOffset(line, right);

            if (Math.abs(s_diff) <= sorbRange && Math.abs(s_diff) < Math.abs(start_offset)) {
                start_offset = s_diff;
                start_line = line.start.x;
            }

            if (Math.abs(c_diff) <= sorbRange && Math.abs(c_diff) < Math.abs(center_offset)) {
                center_offset = c_diff;
                center_line = line.start.x;
            }

            if (Math.abs(e_diff) <= sorbRange && Math.abs(e_diff) < Math.abs(end_offset)) {
                end_offset = e_diff;
                end_line = line.start.x;
            }
        });

        const min = this.getMinOffset([start_offset, center_offset, end_offset]);
        return {
            offset: {
                start: start_offset === Infinity ? null : start_offset,
                center: center_offset === Infinity ? null : center_offset,
                end: end_offset === Infinity ? null : end_offset,
                min: min === Infinity ? null : min,
            },
            absolute: {
                start: start_line,
                center: center_line,
                end: end_line,
            },
        };
    }

    static getMinOffset(offsets: Array<number>) {
        return offsets.reduce((accumulator, current) => {
            if (Math.abs(accumulator) < Math.abs(current)) return accumulator;
            return current;
        }, Infinity);
    }

    static mergeXAxisLines(lines: Array<SnapLine>) {
        const snapLinesMap = new Map<number, Array<number>>();

        lines.forEach((line) => {
            if (!Utils.isXAxisLine(line)) return;
            const y = line.start.y;
            const startX = line.start.x;
            const endX = line.end.x;

            snapLinesMap.set(y, [...(snapLinesMap.get(y) || []), startX, endX]);
        });

        const keys = Array.from(snapLinesMap.keys());

        return keys.map((y) => ({
            type: SnapLineType.X_Axis,
            start: { x: Math.min(...snapLinesMap.get(y)!), y },
            end: { x: Math.max(...snapLinesMap.get(y)!), y },
        }));
    }

    static mergeYAxisLines(lines: Array<SnapLine>) {
        const snapLinesMap = new Map<number, Array<number>>();

        lines.forEach((line) => {
            if (!Utils.isYAxisLine(line)) return;
            const x = line.start.x;
            const startY = line.start.y;
            const endY = line.end.y;

            snapLinesMap.set(x, [...(snapLinesMap.get(x) || []), startY, endY]);
        });

        const keys = Array.from(snapLinesMap.keys());

        return keys.map((x) => ({
            type: SnapLineType.Y_Axis,
            start: { x, y: Math.min(...snapLinesMap.get(x)!) },
            end: { x, y: Math.max(...snapLinesMap.get(x)!) },
        }));
    }

    static isXAxisLine(line: SnapLine) {
        return line.start.y === line.end.y;
    }

    static isYAxisLine(line: SnapLine) {
        return line.start.x === line.end.x;
    }
}
