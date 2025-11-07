import { v4 as uuid } from "uuid";
import type { Tool } from "@/types";
import type Konva from "konva";
import type { Vector2d } from "konva/lib/types";
import { getRandomColor } from "@/constants";
import { Circle, Diamond, Freehand, Line, Note, Rect, Text, Triangle } from "@/constants/konva";

export const createRectangle = (pointer: Vector2d, fill: string, stroke: string) => {
    return new Rect({
        x: pointer.x,
        y: pointer.y,
        width: 0,
        height: 0,
        fill,
        stroke,
        strokeWidth: 1,
        id: uuid(),
        draggable: true,
        listening: false,
        perfectDrawEnabled: false,
    });
};

export const createDiamond = (pointer: Vector2d, fill: string, stroke: string) => {
    return new Diamond({
        x: pointer.x,
        y: pointer.y,
        width: 0,
        height: 0,
        fill,
        stroke,
        strokeWidth: 1,
        id: uuid(),
        draggable: true,
        listening: false,
        perfectDrawEnabled: false,
    });
};

export const createTriangle = (pointer: Vector2d, fill: string, stroke: string) => {
    return new Triangle({
        x: pointer.x,
        y: pointer.y,
        width: 0,
        height: 0,
        fill,
        stroke,
        strokeWidth: 1,
        id: uuid(),
        draggable: true,
        listening: false,
        perfectDrawEnabled: false,
    });
};

export const createCircle = (pointer: Vector2d, fill: string, stroke: string) => {
    return new Circle({
        x: pointer.x,
        y: pointer.y,
        width: 0,
        height: 0,
        fill,
        stroke,
        strokeWidth: 1,
        id: uuid(),
        draggable: true,
        listening: false,
        perfectDrawEnabled: false,
    });
};

export const createLine = (pointer: Vector2d, stroke: string) => {
    return new Line({
        points: [pointer.x, pointer.y, pointer.x, pointer.y],
        stroke,
        strokeWidth: 3,
        lineCap: "round",
        id: uuid(),
        draggable: true,
        listening: false,
        hitStrokeWidth: 20,
        perfectDrawEnabled: false,
    });
};

export const createArrow = (pointer: Vector2d, stroke: string) => {
    return new Line({
        points: [pointer.x, pointer.y, pointer.x, pointer.y],
        fill: stroke,
        stroke,
        strokeWidth: 3,
        lineCap: "round",
        isArrow: true,
        id: uuid(),
        draggable: true,
        listening: false,
        hitStrokeWidth: 20,
        perfectDrawEnabled: false,
    });
};

export const createPath = (pointer: Vector2d, stroke: string, pressure: number) => {
    const freehand = new Freehand({
        x: 0,
        y: 0,
        data: "",
        fill: stroke,
        id: uuid(),
        draggable: true,
        listening: false,
        perfectDrawEnabled: false,
    });

    freehand.setPoints([pointer.x, pointer.y, pressure]);

    return freehand;
};

export const createText = (pointer: Vector2d, stroke: string) => {
    return new Text({
        x: pointer.x,
        y: pointer.y,
        text: "Tap To Type",
        fill: stroke,
        fontSize: 16,
        fontFamily: "Poppins",
        lineHeight: 1.2,
        id: uuid(),
        draggable: true,
        perfectDrawEnabled: false,
    });
};

export const createNote = (pointer: Vector2d) => {
    return new Note({
        x: pointer.x,
        y: pointer.y,
        text: [],
        width: 256,
        height: 256,
        fill: "#FFFFFF",
        shadowColor: "rgba(0, 0, 0, 0.15)",
        shadowBlur: 4,
        shadowOffsetX: 0,
        shadowOffsetY: 1,
        shadowOpacity: 1,
        id: uuid(),
        draggable: true,
        perfectDrawEnabled: false,
    });
};

export const createSpecificShape = (tool: Tool, pointer: Vector2d, pressure: number = 0.5) => {
    const { fill, stroke } = getRandomColor();

    switch (tool) {
        case "rect":
            return createRectangle(pointer, fill, stroke);

        case "diamond":
            return createDiamond(pointer, fill, stroke);

        case "triangle":
            return createTriangle(pointer, fill, stroke);

        case "circle":
            return createCircle(pointer, fill, stroke);

        case "line":
            return createLine(pointer, stroke);

        case "arrow":
            return createArrow(pointer, stroke);

        case "path":
            return createPath(pointer, stroke, pressure);

        case "text":
            return createText(pointer, stroke);

        case "note":
            return createNote(pointer);
    }
};

export const updateSpecificShape = (tool: Tool, startPoint: Vector2d, pointer: Vector2d, shape: Konva.Shape, shiftKey: boolean) => {
    const x = Math.min(startPoint.x, pointer.x);
    const y = Math.min(startPoint.y, pointer.y);
    const width = Math.abs(pointer.x - startPoint.x);
    const height = Math.abs(pointer.y - startPoint.y);

    switch (tool) {
        case "rect":
        case "diamond":
        case "triangle":
        case "circle": {
            shape.setAttrs({
                x,
                y,
                width: shiftKey ? Math.max(width, height) : width,
                height: shiftKey ? Math.max(width, height) : height,
            });
            break;
        }
        case "line":
        case "arrow": {
            if (!(shape instanceof Line)) return;
            const [...points] = shape.points();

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

            shape.points([points[0], points[1], endX, endY]);
            break;
        }
        case "path": {
            if (!(shape instanceof Freehand)) return;
            shape.setPoints([pointer.x, pointer.y, 0.5]);
            break;
        }
    }
};
