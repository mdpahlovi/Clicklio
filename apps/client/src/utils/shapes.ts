import { Circle, Diamond, Triangle } from "@/constants/konva";
import type { Tool } from "@/types";
import Konva from "konva";
import type { Vector2d } from "konva/lib/types";
import { v4 as uuid } from "uuid";

export const createRectangle = (pointer: Vector2d, baseColor: string) => {
    return new Konva.Rect({
        x: pointer.x,
        y: pointer.y,
        width: 0,
        height: 0,
        fill: baseColor,
        stroke: baseColor,
        strokeWidth: 1,
        id: uuid(),
        draggable: true,
        perfectDrawEnabled: false,
    });
};

export const createDiamond = (pointer: Vector2d, baseColor: string) => {
    return new Diamond({
        x: pointer.x,
        y: pointer.y,
        width: 0,
        height: 0,
        fill: baseColor,
        stroke: baseColor,
        strokeWidth: 1,
        id: uuid(),
        draggable: true,
        perfectDrawEnabled: false,
    });
};

export const createTriangle = (pointer: Vector2d, baseColor: string) => {
    return new Triangle({
        x: pointer.x,
        y: pointer.y,
        width: 0,
        height: 0,
        fill: baseColor,
        stroke: baseColor,
        strokeWidth: 1,
        id: uuid(),
        draggable: true,
        perfectDrawEnabled: false,
    });
};

export const createCircle = (pointer: Vector2d, baseColor: string) => {
    return new Circle({
        x: pointer.x,
        y: pointer.y,
        width: 0,
        height: 0,
        fill: baseColor,
        stroke: baseColor,
        strokeWidth: 1,
        id: uuid(),
        draggable: true,
        perfectDrawEnabled: false,
    });
};

export const createLine = (pointer: Vector2d, baseColor: string) => {
    return new Konva.Line({
        points: [pointer.x, pointer.y, pointer.x, pointer.y],
        stroke: baseColor,
        strokeWidth: 3,
        lineCap: "round",
        id: uuid(),
        draggable: true,
        hitStrokeWidth: 20,
        perfectDrawEnabled: false,
    });
};

export const createArrow = (pointer: Vector2d, baseColor: string) => {
    return new Konva.Arrow({
        points: [pointer.x, pointer.y, pointer.x, pointer.y],
        stroke: baseColor,
        strokeWidth: 3,
        lineCap: "round",
        id: uuid(),
        draggable: true,
        hitStrokeWidth: 20,
        perfectDrawEnabled: false,
    });
};

export const createPath = (pointer: Vector2d, baseColor: string) => {
    return new Konva.Line({
        points: [pointer.x, pointer.y],
        stroke: baseColor,
        strokeWidth: 3,
        lineCap: "round",
        lineJoin: "round",
        id: uuid(),
        draggable: true,
        hitStrokeWidth: 20,
        perfectDrawEnabled: false,
    });
};

export const createText = (pointer: Vector2d, baseColor: string) => {
    return new Konva.Text({
        x: pointer.x,
        y: pointer.y,
        text: "Tap To Type",
        fill: baseColor,
        stroke: baseColor,
        strokeWidth: 1,
        fontFamily: "Poppins",
        fontSize: 16,
        fontStyle: "normal",
        id: uuid(),
        draggable: true,
        perfectDrawEnabled: false,
    });
};

export const createSpecificShape = (shape: Tool, pointer: Vector2d) => {
    const baseColor = "#000000";

    switch (shape) {
        case "rect":
            return createRectangle(pointer, baseColor);

        case "diamond":
            return createDiamond(pointer, baseColor);

        case "triangle":
            return createTriangle(pointer, baseColor);

        case "circle":
            return createCircle(pointer, baseColor);

        case "line":
            return createLine(pointer, baseColor);

        case "arrow":
            return createArrow(pointer, baseColor);

        case "path":
            return createPath(pointer, baseColor);

        case "text":
            return createText(pointer, baseColor);
    }
};

export const updateSpecificShape = (shape: Tool, startPoint: Vector2d, pointer: Vector2d, object: Konva.Node, shiftKey: boolean) => {
    const x = Math.min(startPoint.x, pointer.x);
    const y = Math.min(startPoint.y, pointer.y);
    const width = Math.abs(pointer.x - startPoint.x);
    const height = Math.abs(pointer.y - startPoint.y);

    switch (shape) {
        case "rect":
        case "diamond":
        case "triangle":
        case "circle": {
            (object as Konva.Rect).setAttrs({
                x,
                y,
                width: shiftKey ? Math.max(width, height) : width,
                height: shiftKey ? Math.max(width, height) : height,
            });
            break;
        }
        case "line":
        case "arrow": {
            const [...points] = (object as Konva.Line).points();

            let endX = pointer.x;
            let endY = pointer.y;

            if (shiftKey) {
                const deltaX = Math.abs(pointer.x - startPoint.x);
                const deltaY = Math.abs(pointer.y - startPoint.y);

                if (deltaX > deltaY) {
                    endY = startPoint.y;
                } else {
                    endX = startPoint.x;
                }
            }

            (object as Konva.Line).points([points[0], points[1], endX, endY]);
            break;
        }
        case "path": {
            const [...points] = (object as Konva.Line).points();
            (object as Konva.Line).points([...points, pointer.x, pointer.y]);
            break;
        }
    }
};
