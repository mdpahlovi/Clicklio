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

export const getNodes = (layer: Konva.Layer, tr: Konva.Transformer, a1: Konva.Circle, a2: Konva.Circle) => {
    const trNodes = tr.getNodes();
    const a1ShapeId = a1.getAttr("shapeId");
    const a2ShapeId = a2.getAttr("shapeId");

    if (a1ShapeId && a2ShapeId && a1ShapeId === a2ShapeId) {
        const node = layer.findOne(`#${a1ShapeId}`);
        return (node ? [node] : []) as Konva.Shape[];
    } else {
        return trNodes as Konva.Shape[];
    }
};

export const setTransformer = (
    tr: Konva.Transformer,
    a1: Konva.Circle,
    a2: Konva.Circle,
    nodes: Konva.Node[],
    setCurrentObject?: (object: Konva.Shape | null) => void,
) => {
    if (nodes.length === 1) {
        const node = nodes[0];

        if ((node instanceof Konva.Line || node instanceof Konva.Arrow) && node.points().length === 4) {
            const points = node.points();
            const stage = node.getStage();

            tr.setNodes([]);
            a1.setAttrs({
                x: points[0] + node.x(),
                y: points[1] + node.y(),
                radius: 5.5 / (stage?.scaleX() || 1),
                strokeWidth: 1 / (stage?.scaleX() || 1),
                shapeId: node.id(),
                visible: true,
            });
            a2.setAttrs({
                x: points[2] + node.x(),
                y: points[3] + node.y(),
                radius: 5.5 / (stage?.scaleX() || 1),
                strokeWidth: 1 / (stage?.scaleX() || 1),
                shapeId: node.id(),
                visible: true,
            });
        } else {
            tr.setNodes(nodes);
            a1.setAttrs({ shapeId: null, visible: false });
            a2.setAttrs({ shapeId: null, visible: false });
        }

        if (setCurrentObject) setCurrentObject(node as Konva.Shape);
    } else {
        tr.setNodes(nodes);
        a1.setAttrs({ shapeId: null, visible: false });
        a2.setAttrs({ shapeId: null, visible: false });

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

export const getPoint = (points: number[], anchorNo: number, newPoint: [number, number]): number[] => {
    const start = (anchorNo - 1) * 2;

    if (start < 0 || start + 1 >= points.length) {
        return points;
    }

    const result = [...points];
    result[start] = newPoint[0];
    result[start + 1] = newPoint[1];

    return result;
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
