import { clsx } from "clsx";
import Konva from "konva";
import { twMerge } from "tailwind-merge";
import type { ClassValue } from "clsx";
import type { Action, ActiveSnap, Connection, NodePoints } from "@/types";
import type { Anchor, Transformer } from "@/constants/konva";

export const getRandomName = () => {
    const firstNames = [
        "James",
        "Mary",
        "John",
        "Linda",
        "Michael",
        "Patricia",
        "Robert",
        "Jennifer",
        "William",
        "Elizabeth",
        "David",
        "Jessica",
        "Richard",
        "Susan",
        "Joseph",
        "Karen",
        "Thomas",
        "Nancy",
        "Charles",
        "Betty",
        "Daniel",
        "Helen",
        "Matthew",
        "Sandra",
        "George",
        "Margaret",
        "Anthony",
        "Ashley",
        "Mark",
        "Dorothy",
    ];

    const lastNames = [
        "Smith",
        "Johnson",
        "Williams",
        "Jones",
        "Brown",
        "Davis",
        "Miller",
        "Wilson",
        "Moore",
        "Taylor",
        "Anderson",
        "Thomas",
        "Jackson",
        "White",
        "Harris",
        "Martin",
        "Thompson",
        "Garcia",
        "Martinez",
        "Roberts",
        "Clark",
        "Rodriguez",
        "Lewis",
        "Lee",
        "Walker",
        "Hall",
        "Allen",
        "Young",
        "King",
        "Wright",
    ];

    const randomFirstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const randomLastName = lastNames[Math.floor(Math.random() * lastNames.length)];

    return `${randomFirstName} ${randomLastName}`;
};

export const setCanvasZoom = (stage: Konva.Stage, type: "zoomIn" | "zoomOut" | "resetZoom") => {
    const oldZoom = stage.scaleX();

    switch (type) {
        case "zoomIn": {
            const newZoom = round(Math.min(oldZoom + 0.1, 10));
            stage.scale({ x: newZoom, y: newZoom });
            break;
        }
        case "zoomOut": {
            const newZoom = round(Math.max(oldZoom - 0.1, 0.1));
            stage.scale({ x: newZoom, y: newZoom });
            break;
        }
        case "resetZoom":
            stage.scale({ x: 1, y: 1 });
            stage.position({ x: 0, y: 0 });
            break;
    }
};

export function setCanvasGrid(zoom: number) {
    const baseSize = 16;
    const gridSize = Math.max(4, Math.min(zoom * baseSize, 64));

    let gridOpacity = 0.25;
    if (zoom < 25) gridOpacity = 0.1;
    else if (zoom < 50) gridOpacity = 0.15;

    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='${gridSize}' height='${gridSize}' fill='none'><circle fill='rgb(0 0 0 / ${gridOpacity})' cx='16' cy='16' r='1.6'></circle></svg>`;
    const encodeSvg = encodeURIComponent(svg);

    return `url("data:image/svg+xml,${encodeSvg}")`;
}

export const getCanvasCenter = (stage: Konva.Stage) => {
    const stageCenterScreen = {
        x: stage.width() / 2,
        y: stage.height() / 2,
    };

    const stageTransform = stage.getAbsoluteTransform().copy().invert();
    return stageTransform.point(stageCenterScreen);
};

export const getNodes = (tr: Transformer, ar: Anchor) => {
    const trNodes = tr.getNodes();
    const arLine = ar.getLine();

    if (arLine) {
        return [arLine] as Array<Konva.Shape>;
    } else {
        return trNodes as Array<Konva.Shape>;
    }
};

export const setTransformer = (
    tr: Transformer,
    ar: Anchor,
    nodes: Array<Konva.Group | Konva.Shape>,
    setSelectedNode: (object: Konva.Shape | null) => void
) => {
    if (nodes.length === 1) {
        const node = nodes[0];
        if (node instanceof Konva.Group) return;

        if (node instanceof Konva.Line || node instanceof Konva.Arrow) {
            tr.setNodes([]);
            ar.setLine(node);
        } else {
            tr.setNodes(nodes);
            ar.setLine(null);
        }

        setSelectedNode(node);
    } else {
        tr.setNodes(nodes);
        ar.setLine(null);

        setSelectedNode(null);
    }
};

export const getReverseType = (type: Action): Action => {
    switch (type) {
        case "CREATE":
            return "DELETE";
        case "UPDATE":
            return "UPDATE";
        case "DELETE":
            return "CREATE";
    }
};

export const round = (number: number) => {
    return Math.round((number + Number.EPSILON) * 100) / 100;
};

export function debounce<T extends (...args: Array<any>) => any>(func: T, wait: number): (...args: Parameters<T>) => void {
    let timeout: ReturnType<typeof setTimeout>;

    return function (this: any, ...args: Parameters<T>) {
        const context = this;
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(context, args), wait);
    };
}

export function throttle<T extends (...args: Array<any>) => any>(func: T, wait: number): (...args: Parameters<T>) => void {
    let lastTime = 0;

    return function (this: any, ...args: Parameters<T>) {
        const now = Date.now();
        if (now - lastTime >= wait) {
            lastTime = now;
            func.apply(this, args);
        }
    };
}

export function getMaxCornerRadius(type: string, width: number, height: number) {
    const minSize = Math.min(width, height);

    switch (type) {
        case "Rect": {
            return Math.floor(minSize / 2);
        }
        case "Triangle": {
            const slanted = Math.hypot(minSize / 2, minSize);
            const base = minSize;
            const semi = (slanted + slanted + base) / 2;
            const area = (minSize * minSize) / 2;
            return Math.floor(area / semi);
        }
        case "Diamond": {
            const side = Math.hypot(minSize / 2, minSize / 2);
            const semi = 2 * side;
            const area = (minSize * minSize) / 2;
            return Math.floor(area / semi);
        }
        case "Note": {
            return 16;
        }
        case "CImage": {
            return Math.floor(minSize / 2);
        }
        default: {
            return 0;
        }
    }
}

export function cn(...inputs: Array<ClassValue>) {
    return twMerge(clsx(inputs));
}

export type Guide =
    | {
          lineGuide: number;
          offset: number;
          direction: "V";
          snappedTo: ActiveSnap["vPoints"];
      }
    | {
          lineGuide: number;
          offset: number;
          direction: "H";
          snappedTo: ActiveSnap["hPoints"];
      };

export function getNodesPoints(contentLayer: Konva.Layer, sessionLayer: Konva.Layer, stage: Konva.Stage, tNode: Konva.Shape): NodePoints {
    const transform = stage.getAbsoluteTransform().copy().invert();
    const topLeft = transform.point({ x: 0, y: 0 });
    const bottomRight = transform.point({ x: stage.width(), y: stage.height() });

    const vPoints = new Set([topLeft.x, (topLeft.x + bottomRight.x) / 2, bottomRight.x]);
    const hPoints = new Set([topLeft.y, (topLeft.y + bottomRight.y) / 2, bottomRight.y]);

    const vPointsMap: NodePoints["vPointsMap"] = new Map();
    const hPointsMap: NodePoints["hPointsMap"] = new Map();

    const allNode = [...contentLayer.getChildren(), ...sessionLayer.getChildren()];

    for (const node of allNode) {
        if (Object.is(node, tNode) || tNode.className === "Freehand") continue;

        if (node instanceof Konva.Line || node instanceof Konva.Arrow) {
            const points = node.points();
            const x = node.x();
            const y = node.y();

            vPoints.add(points[0] + x);
            vPoints.add(points[2] + x);
            hPoints.add(points[1] + y);
            hPoints.add(points[3] + y);

            addToMap(vPointsMap, points[0] + x, { shape: node, type: "left" });
            addToMap(vPointsMap, points[2] + x, { shape: node, type: "right" });
            addToMap(hPointsMap, points[1] + y, { shape: node, type: "top" });
            addToMap(hPointsMap, points[3] + y, { shape: node, type: "bottom" });
        } else {
            const x = node.x();
            const y = node.y();
            const width = node.width();
            const height = node.height();

            const halfStroke = (node.getAttr("strokeWidth") || 0) / 2;

            vPoints.add(x - halfStroke);
            vPoints.add(x + width / 2);
            vPoints.add(x + width + halfStroke);
            hPoints.add(y - halfStroke);
            hPoints.add(y + height / 2);
            hPoints.add(y + height + halfStroke);

            addToMap(vPointsMap, x - halfStroke, { shape: node, type: "left" });
            addToMap(vPointsMap, x + width / 2, { shape: node, type: "center" });
            addToMap(vPointsMap, x + width + halfStroke, { shape: node, type: "right" });
            addToMap(hPointsMap, y - halfStroke, { shape: node, type: "top" });
            addToMap(hPointsMap, y + height / 2, { shape: node, type: "middle" });
            addToMap(hPointsMap, y + height + halfStroke, { shape: node, type: "bottom" });
        }
    }

    return { vPoints, hPoints, vPointsMap, hPointsMap };
}

function addToMap<T>(map: Map<number, Array<T>>, key: number, value: T) {
    if (!map.has(key)) {
        map.set(key, []);
    }
    map.get(key)!.push(value);
}

export function getClosePoints(nodePoints: NodePoints, stage: Konva.Stage, tNode: Konva.Shape): Array<Guide> {
    if (tNode.className === "Freehand") return [];

    const tNodeVPoints: Array<{ guide: number; offset: number }> = [];
    const tNodeHPoints: Array<{ guide: number; offset: number }> = [];

    const sTolerance = 4 / stage.scaleX();

    if (tNode.name().includes("Anchor_")) {
        const x = tNode.x();
        const y = tNode.y();

        tNodeVPoints.push({ guide: x, offset: 0 });
        tNodeHPoints.push({ guide: y, offset: 0 });
    } else if (tNode instanceof Konva.Line || tNode instanceof Konva.Arrow) {
        const points = tNode.points();
        const x = tNode.x();
        const y = tNode.y();

        tNodeVPoints.push({ guide: points[0] + x, offset: -points[0] }, { guide: points[2] + x, offset: -points[2] });
        tNodeHPoints.push({ guide: points[1] + y, offset: -points[1] }, { guide: points[3] + y, offset: -points[3] });
    } else {
        const x = tNode.x();
        const y = tNode.y();
        const width = tNode.width();
        const height = tNode.height();

        const halfStroke = (tNode.getAttr("strokeWidth") || 0) / 2;

        tNodeVPoints.push(
            { guide: x - halfStroke, offset: halfStroke },
            { guide: x + width / 2, offset: -(width / 2) },
            { guide: x + width + halfStroke, offset: -(width + halfStroke) }
        );
        tNodeHPoints.push(
            { guide: y - halfStroke, offset: halfStroke },
            { guide: y + height / 2, offset: -(height / 2) },
            { guide: y + height + halfStroke, offset: -(height + halfStroke) }
        );
    }

    let bestVPoint: Guide | null = null;
    let bestVDefer = Infinity;

    vSearch: for (const g of nodePoints.vPoints) {
        for (const anchor of tNodeVPoints) {
            const diff = Math.abs(g - anchor.guide);
            if (diff < bestVDefer && diff < sTolerance) {
                bestVDefer = diff;
                bestVPoint = {
                    lineGuide: g,
                    offset: anchor.offset,
                    direction: "V",
                    snappedTo: nodePoints.vPointsMap.get(g),
                };
                if (bestVDefer === 0) break vSearch;
            }
        }
    }

    let bestHPoint: Guide | null = null;
    let bestHDefer = Infinity;

    hSearch: for (const g of nodePoints.hPoints) {
        for (const anchor of tNodeHPoints) {
            const diff = Math.abs(g - anchor.guide);
            if (diff < bestHDefer && diff < sTolerance) {
                bestHDefer = diff;
                bestHPoint = {
                    lineGuide: g,
                    offset: anchor.offset,
                    direction: "H",
                    snappedTo: nodePoints.hPointsMap.get(g),
                };
                if (bestHDefer === 0) break hSearch;
            }
        }
    }

    return [bestVPoint, bestHPoint].filter(Boolean) as Array<Guide>;
}

export function showGuideLines(guides: Array<Guide>, stage: Konva.Stage, vL: Konva.Line, hL: Konva.Line) {
    const transform = stage.getAbsoluteTransform().copy().invert();
    const topLeft = transform.point({ x: 0, y: 0 });
    const bottomRight = transform.point({ x: stage.width(), y: stage.height() });

    for (const g of guides) {
        if (g.direction === "H") {
            hL.points([topLeft.x, g.lineGuide, bottomRight.x, g.lineGuide]);
            hL.strokeWidth(1 / (stage.scaleX() || 1));
            hL.dash([4 / (stage.scaleX() || 1), 6 / (stage.scaleX() || 1)]);
            hL.visible(true);
        } else {
            vL.points([g.lineGuide, topLeft.y, g.lineGuide, bottomRight.y]);
            vL.strokeWidth(1 / (stage.scaleX() || 1));
            vL.dash([4 / (stage.scaleX() || 1), 6 / (stage.scaleX() || 1)]);
            vL.visible(true);
        }
    }
}

export function hideGuideLines(vL: Konva.Line, hL: Konva.Line) {
    vL.visible(false);
    hL.visible(false);
}

export function detectConnection(shape: Konva.Shape, activeSnap: ActiveSnap): Connection | null {
    if (!["Line", "Arrow", "Circle"].includes(shape.className)) return null;
    if (!activeSnap.vPoints?.length || !activeSnap.hPoints?.length) return null;

    const { vPoints, hPoints } = activeSnap;

    let vPoint = null;
    let hPoint = null;
    outer: for (const v of vPoints) {
        for (const h of hPoints) {
            if (Object.is(v.shape, h.shape)) {
                vPoint = v;
                hPoint = h;
                break outer;
            }
        }
    }
    if (!vPoint || !hPoint) return null;

    let connectTo: Connection["connectTo"] | null = null;

    if (vPoint.type === "left" && hPoint.type === "middle") {
        connectTo = "left-middle";
    } else if (vPoint.type === "right" && hPoint.type === "middle") {
        connectTo = "right-middle";
    } else if (hPoint.type === "top" && vPoint.type === "center") {
        connectTo = "top-center";
    } else if (hPoint.type === "bottom" && vPoint.type === "center") {
        connectTo = "bottom-center";
    }

    if (!connectTo) return null;

    return { shape: vPoint.shape, connectTo };
}
