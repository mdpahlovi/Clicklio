export enum SnapLineType {
    X_Axis = "x-axis",
    Y_Axis = "y-axis",
}

export enum SnapPosition {
    START = "start",
    CENTER = "center",
    END = "end",
}

export type PortSide = "left" | "right" | "top" | "bottom";
export type CoordKey = `${number}_${number}`;
export type PortEnds = { shapeId: string; side: PortSide };

export interface SnapLine {
    type: SnapLineType;
    start: { x: number; y: number };
    end: { x: number; y: number };
}

export interface SorbResult {
    x: {
        offset: {
            start: number | null;
            center: number | null;
            end: number | null;
            min: number | null;
        };
        absolute: {
            start: number | null;
            center: number | null;
            end: number | null;
        };
    };
    y: {
        offset: {
            start: number | null;
            center: number | null;
            end: number | null;
            min: number | null;
        };
        absolute: {
            start: number | null;
            center: number | null;
            end: number | null;
        };
    };
}

export interface SnapResult {
    xAxisSnapLines: Array<SnapLine>;
    yAxisSnapLines: Array<SnapLine>;
    xAxis: Record<SnapPosition, SnapLine | null>;
    yAxis: Record<SnapPosition, SnapLine | null>;
    snapLines: Array<SnapLine>;
}
