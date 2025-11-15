import type Konva from "konva";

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

export const NoClipboard = new Set([Shape.Session]);
export const NoBackup = new Set([Shape.Session]);
export const NoConnection = new Set([Shape.Line, Shape.Freehand]);
export const SkipStroke = new Set([Shape.Line]);

export const validate = {
    isTableCell: (node: Konva.Node) => node.name().startsWith("cell-"),
    canClipboard: (node: Konva.Node) => !!node.id() && !validate.isTableCell(node) && !NoClipboard.has(node.className),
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
        ...dimensionAttrs,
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
    [Shape.Table]: new Map([]),
    [Shape.Image]: new Map([
        ["stroke", new Set(["stroke", "strokeWidth", "strokeStyle"])],
        ["properties", new Set(["cornerRadius", "opacity"])],
    ]),
    [Shape.Session]: new Map([
        ["stroke", new Set(["stroke", "strokeWidth", "strokeStyle"])],
        ["properties", new Set(["cornerRadius", "opacity"])],
    ]),
};
