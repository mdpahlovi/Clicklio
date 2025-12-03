import type Konva from "konva";
import type { Circle, Diamond, Freehand, Image, Line, Rect, Session, Table, Text, Triangle } from "./konva";

export const Shape = {
    Rect: "CRect",
    Diamond: "Diamond",
    Triangle: "Triangle",
    Circle: "CCircle",
    Line: "CLine",
    Freehand: "Freehand",
    Text: "CText",
    Table: "Table",
    Image: "CImage",
    Session: "Session",
};

export const validate = {
    isRect: (node: Konva.Node): node is Rect => node.className === Shape.Rect,
    isDiamond: (node: Konva.Node): node is Diamond => node.className === Shape.Diamond,
    isTriangle: (node: Konva.Node): node is Triangle => node.className === Shape.Triangle,
    isCircle: (node: Konva.Node): node is Circle => node.className === Shape.Circle,
    isLine: (node: Konva.Node): node is Line => node.className === Shape.Line,
    isFreehand: (node: Konva.Node): node is Freehand => node.className === Shape.Freehand,
    isText: (node: Konva.Node): node is Text => node.className === Shape.Text,
    isTable: (node: Konva.Node): node is Table => node.className === Shape.Table,
    isImage: (node: Konva.Node): node is Image => node.className === Shape.Image,
    isSession: (node: Konva.Node): node is Session => node.className === Shape.Session,
    isTableCell: (node: Konva.Node) => node.name().startsWith("cell-"),
    canClipboard: (node: Konva.Node) => !!node.id() && !validate.isTableCell(node) && node.className !== Shape.Session,
    canConnect: (node: Konva.Node) =>
        new Set([Shape.Rect, Shape.Diamond, Shape.Triangle, Shape.Circle, Shape.Text, Shape.Table, Shape.Image, Shape.Session]).has(
            node.className
        ),
    hasDimension: (node: Konva.Node): node is Konva.Shape =>
        new Set([Shape.Rect, Shape.Diamond, Shape.Triangle, Shape.Circle, Shape.Image, Shape.Session]).has(node.className),
};

const baseAttrs = {
    x: 0,
    y: 0,
    opacity: 1,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
};

const dimensionAttrs = {
    width: 0,
    height: 0,
};

const fillAttrs = {
    fill: undefined,
};

const strokeAttrs = {
    stroke: undefined,
    strokeWidth: undefined,
    dash: undefined,
};

const cornerRadiusAttrs = {
    cornerRadius: 0,
};

export const defaultAttrs = {
    [Shape.Rect]: {
        ...baseAttrs,
        ...dimensionAttrs,
        ...fillAttrs,
        ...strokeAttrs,
        ...cornerRadiusAttrs,
    },
    [Shape.Diamond]: {
        ...baseAttrs,
        ...dimensionAttrs,
        ...fillAttrs,
        ...strokeAttrs,
        ...cornerRadiusAttrs,
    },
    [Shape.Triangle]: {
        ...baseAttrs,
        ...dimensionAttrs,
        ...fillAttrs,
        ...strokeAttrs,
        ...cornerRadiusAttrs,
    },
    [Shape.Circle]: {
        ...baseAttrs,
        ...dimensionAttrs,
        ...fillAttrs,
        ...strokeAttrs,
    },
    [Shape.Line]: {
        ...baseAttrs,
        ...strokeAttrs,
    },
    [Shape.Freehand]: {
        ...baseAttrs,
        ...fillAttrs,
    },
    [Shape.Text]: {
        ...baseAttrs,
        width: undefined,
        ...fillAttrs,
    },
    [Shape.Table]: {
        ...baseAttrs,
    },
    [Shape.Image]: {
        ...baseAttrs,
        ...dimensionAttrs,
        ...strokeAttrs,
        ...cornerRadiusAttrs,
    },
    [Shape.Session]: {
        ...baseAttrs,
        ...dimensionAttrs,
        ...strokeAttrs,
        ...cornerRadiusAttrs,
    },
};

export const floatingMenu: { [key in string]?: Map<string, Set<string>> } = {
    [Shape.Rect]: new Map([
        ["text", new Set(["fontSize", "fontFamily"])],
        ["fill", new Set(["fill"])],
        ["stroke", new Set(["stroke", "strokeWidth", "strokeStyle"])],
        ["properties", new Set(["cornerRadius", "opacity"])],
    ]),
    [Shape.Diamond]: new Map([
        ["text", new Set(["fontSize", "fontFamily"])],
        ["fill", new Set(["fill"])],
        ["stroke", new Set(["stroke", "strokeWidth", "strokeStyle"])],
        ["properties", new Set(["cornerRadius", "opacity"])],
    ]),
    [Shape.Triangle]: new Map([
        ["text", new Set(["fontSize", "fontFamily"])],
        ["fill", new Set(["fill"])],
        ["stroke", new Set(["stroke", "strokeWidth", "strokeStyle"])],
        ["properties", new Set(["cornerRadius", "opacity"])],
    ]),
    [Shape.Circle]: new Map([
        ["text", new Set(["fontSize", "fontFamily"])],
        ["fill", new Set(["fill"])],
        ["stroke", new Set(["stroke", "strokeWidth", "strokeStyle"])],
        ["properties", new Set(["opacity"])],
    ]),
    [Shape.Line]: new Map([
        ["stroke", new Set(["stroke", "strokeWidth", "strokeStyle"])],
        ["properties", new Set(["opacity"])],
    ]),
    [Shape.Freehand]: new Map([
        ["fill", new Set(["fill"])],
        ["properties", new Set(["opacity"])],
    ]),
    [Shape.Text]: new Map([
        ["text", new Set(["fontSize", "fontFamily"])],
        ["stroke", new Set(["stroke"])],
        ["properties", new Set(["opacity"])],
    ]),
    [Shape.Table]: new Map([
        ["table", new Set(["rows", "columns"])],
        ["properties", new Set(["opacity"])],
    ]),
    [Shape.Image]: new Map([
        ["stroke", new Set(["stroke", "strokeWidth", "strokeStyle"])],
        ["properties", new Set(["cornerRadius", "opacity"])],
    ]),
    [Shape.Session]: new Map([
        ["stroke", new Set(["stroke", "strokeWidth", "strokeStyle"])],
        ["properties", new Set(["cornerRadius", "opacity"])],
    ]),
};

export const supportAttrs = Object.entries(floatingMenu).reduce(
    (acc, [shape, menuMap]) => {
        if (!menuMap) return acc;

        acc[shape] = new Set(Array.from(menuMap.values()).flatMap((set) => Array.from(set)));

        return acc;
    },
    {} as { [key in string]: Set<string> }
);
