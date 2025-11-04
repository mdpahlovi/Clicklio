import { defaultColors } from "@/constants";

export const Shape = {
    Rect: "CRect",
    Diamond: "Diamond",
    Triangle: "Triangle",
    Circle: "CCircle",
    Line: "Line",
    Arrow: "Arrow",
    Freehand: "Freehand",
    Text: "CText",
    Note: "Note",
    Image: "CImage",
    Session: "Session",
};

export const NoClipboard = new Set([Shape.Session]);
export const NoBackup = new Set([Shape.Session]);
export const NoConnection = new Set([Shape.Line, Shape.Arrow, Shape.Freehand]);
export const ForceRender = new Set([Shape.Note]);
export const SkipStroke = new Set([Shape.Line, Shape.Arrow]);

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
    [Shape.Arrow]: {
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
    [Shape.Note]: {
        ...baseAttrs,
        ...dimensionAttrs,
        ...fillAttrs,
        ...cornerRadiusAttrs,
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

export const floatingMenu = {
    [Shape.Rect]: new Map<string, any>([
        ["fill", defaultColors.fill],
        ["stroke", defaultColors.stroke],
        ["cornerRadius", true],
    ]),
    [Shape.Diamond]: new Map<string, any>([
        ["fill", defaultColors.fill],
        ["stroke", defaultColors.stroke],
        ["cornerRadius", true],
    ]),
    [Shape.Triangle]: new Map<string, any>([
        ["fill", defaultColors.fill],
        ["stroke", defaultColors.stroke],
        ["cornerRadius", true],
    ]),
    [Shape.Circle]: new Map<string, any>([
        ["fill", defaultColors.fill],
        ["stroke", defaultColors.stroke],
    ]),
    [Shape.Line]: new Map<string, any>([["stroke", defaultColors.stroke]]),
    [Shape.Arrow]: new Map<string, any>([["stroke", defaultColors.stroke]]),
    [Shape.Freehand]: new Map<string, any>([["fill", defaultColors.stroke]]),
    [Shape.Text]: new Map<string, any>([
        ["text", true],
        ["fill", defaultColors.stroke],
    ]),
    [Shape.Note]: new Map<string, any>([
        ["fill", defaultColors.fill],
        ["cornerRadius", true],
    ]),
    [Shape.Image]: new Map<string, any>([
        ["stroke", defaultColors.stroke],
        ["cornerRadius", true],
    ]),
    [Shape.Session]: new Map<string, any>([
        ["stroke", defaultColors.stroke],
        ["cornerRadius", true],
    ]),
};
