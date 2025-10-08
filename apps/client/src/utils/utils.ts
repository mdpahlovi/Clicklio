import { Anchor } from "@/constants/konva/Anchor";
import type { Action } from "@/types";
import Konva from "konva";
import toast from "react-hot-toast";

export function getRandomName() {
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
}

export const handleMediaError = (error: { name: string; message: string; constraint: string }) => {
    switch (error.name) {
        case "NotAllowedError":
            toast.error("Permission denied: User or browser blocked access.");
            break;
        case "NotFoundError":
            toast.error("No media devices found: Check camera/microphone connection.");
            break;
        case "NotReadableError":
            toast.error("Device inaccessible: Already in use or hardware error.");
            break;
        case "OverconstrainedError":
            toast.error(`Constraint '${error.constraint}' cannot be met.`);
            break;
        case "SecurityError":
            toast.error("Access blocked due to security restrictions.");
            break;
        case "TypeError":
            toast.error("Invalid constraints provided.");
            break;
        case "AbortError":
            toast.error("Operation aborted by the user or browser.");
            break;
        default:
            toast.error(`Something went wrong! ${error.message}`);
    }
};

export const getVisibleCenter = (stage: Konva.Stage) => {
    const stageCenterScreen = {
        x: stage.width() / 2,
        y: stage.height() / 2,
    };

    const stageTransform = stage.getAbsoluteTransform().copy().invert();
    return stageTransform.point(stageCenterScreen);
};

export const getNodes = (tr: Konva.Transformer, ar: Anchor) => {
    const trNodes = tr.getNodes();
    const arLine = ar.getLine();

    if (arLine) {
        return [arLine] as Konva.Shape[];
    } else {
        return trNodes as Konva.Shape[];
    }
};

export const setTransformer = (
    tr: Konva.Transformer,
    ar: Anchor,
    nodes: Konva.Node[],
    setCurrentObject?: (object: Konva.Shape | null) => void,
) => {
    if (nodes.length === 1) {
        const node = nodes[0];

        if ((node instanceof Konva.Line || node instanceof Konva.Arrow) && node.points().length === 4) {
            tr.setNodes([]);
            ar.setLine(node);
        } else {
            tr.setNodes(nodes);
            ar.setLine(null);
        }

        if (setCurrentObject) setCurrentObject(node as Konva.Shape);
    } else {
        tr.setNodes(nodes);
        ar.setLine(null);

        if (setCurrentObject) setCurrentObject(null);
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

export function debounce<T extends (...args: any[]) => any>(func: T, wait: number): (...args: Parameters<T>) => void {
    let timeout: ReturnType<typeof setTimeout>;

    return function (this: any, ...args: Parameters<T>) {
        const context = this;
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(context, args), wait);
    };
}

export function throttle<T extends (...args: any[]) => any>(func: T, wait: number): (...args: Parameters<T>) => void {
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
        case "Image": {
            return Math.floor(minSize / 2);
        }
        default: {
            return 0;
        }
    }
}

// Snapping Functions

type Guide = {
    lineGuide: number;
    offset: number;
    orientation: "H" | "V";
};

export function getNodesPoints(
    contentLayer: Konva.Layer,
    overlayLayer: Konva.Layer,
    stage: Konva.Stage,
    tNode: Konva.Shape,
): { vPoints: number[]; hPoints: number[] } {
    const transform = stage.getAbsoluteTransform().copy().invert();
    const topLeft = transform.point({ x: 0, y: 0 });
    const bottomRight = transform.point({ x: stage.width(), y: stage.height() });

    const vPoints = [topLeft.x, (topLeft.x + bottomRight.x) / 2, bottomRight.x];
    const hPoints = [topLeft.y, (topLeft.y + bottomRight.y) / 2, bottomRight.y];

    const allNode = [...contentLayer.getChildren(), ...overlayLayer.getChildren()];

    for (const node of allNode) {
        if (Object.is(node, tNode)) continue;

        if ((node instanceof Konva.Line || node instanceof Konva.Arrow) && node.points().length === 4) {
            const points = node.points();
            const x = node.x();
            const y = node.y();

            vPoints.push(points[0] + x, (points[0] + points[2]) / 2 + x, points[2] + x);
            hPoints.push(points[1] + y, (points[1] + points[3]) / 2 + y, points[3] + y);
        } else {
            const x = node.x();
            const y = node.y();
            const width = node.width();
            const height = node.height();

            vPoints.push(x, x + width / 2, x + width);
            hPoints.push(y, y + height / 2, y + height);
        }
    }

    return { vPoints, hPoints };
}

export function getClosePoints(
    nodePointsRef: React.RefObject<{ vPoints: number[]; hPoints: number[] }>,
    stage: Konva.Stage,
    tNode: Konva.Shape,
): Guide[] {
    const tNodeVPoints: Array<{ guide: number; offset: number }> = [];
    const tNodeHPoints: Array<{ guide: number; offset: number }> = [];

    const sTolerance = 10 / stage.scaleX();

    if (tNode.name().includes("Anchor_")) {
        const x = tNode.x();
        const y = tNode.y();

        tNodeVPoints.push({ guide: x, offset: 0 });
        tNodeHPoints.push({ guide: y, offset: 0 });
    } else if ((tNode instanceof Konva.Line || tNode instanceof Konva.Arrow) && tNode.points().length === 4) {
        const points = tNode.points();
        const x = tNode.x();
        const y = tNode.y();

        tNodeVPoints.push(
            { guide: points[0] + x, offset: -points[0] },
            { guide: (points[0] + points[2]) / 2 + x, offset: -((points[0] + points[2]) / 2) },
            { guide: points[2] + x, offset: -points[2] },
        );
        tNodeHPoints.push(
            { guide: points[1] + y, offset: -points[1] },
            { guide: (points[1] + points[3]) / 2 + y, offset: -((points[1] + points[3]) / 2) },
            { guide: points[3] + y, offset: -points[3] },
        );
    } else {
        const x = tNode.x();
        const y = tNode.y();
        const width = tNode.width();
        const height = tNode.height();

        tNodeVPoints.push({ guide: x, offset: 0 }, { guide: x + width / 2, offset: -(width / 2) }, { guide: x + width, offset: -width });
        tNodeHPoints.push(
            { guide: y, offset: 0 },
            { guide: y + height / 2, offset: -(height / 2) },
            { guide: y + height, offset: -height },
        );
    }

    let bestVPoint: Guide | null = null;
    let bestVDefer = Infinity;

    vSearch: for (const g of nodePointsRef.current.vPoints) {
        for (const anchor of tNodeVPoints) {
            const diff = Math.abs(g - anchor.guide);
            if (diff < bestVDefer && diff < sTolerance) {
                bestVDefer = diff;
                bestVPoint = { lineGuide: g, offset: anchor.offset, orientation: "V" };
                if (bestVDefer === 0) break vSearch;
            }
        }
    }

    let bestHPoint: Guide | null = null;
    let bestHDefer = Infinity;

    hSearch: for (const g of nodePointsRef.current.hPoints) {
        for (const anchor of tNodeHPoints) {
            const diff = Math.abs(g - anchor.guide);
            if (diff < bestHDefer && diff < sTolerance) {
                bestHDefer = diff;
                bestHPoint = { lineGuide: g, offset: anchor.offset, orientation: "H" };
                if (bestHDefer === 0) break hSearch;
            }
        }
    }

    return [bestVPoint, bestHPoint].filter(Boolean) as Guide[];
}

export function showGuideLines(guides: Guide[], stage: Konva.Stage, vL: Konva.Line, hL: Konva.Line) {
    const transform = stage.getAbsoluteTransform().copy().invert();
    const topLeft = transform.point({ x: 0, y: 0 });
    const bottomRight = transform.point({ x: stage.width(), y: stage.height() });

    for (const g of guides) {
        if (g.orientation === "H") {
            hL.points([topLeft.x, g.lineGuide, bottomRight.x, g.lineGuide]);
            hL.strokeWidth(1 / (stage.scaleX() || 1));
            hL.dash([4 / (stage.scaleX() || 1), 6 / (stage.scaleX() || 1)]);
            hL.visible(true);
        } else if (g.orientation === "V") {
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
