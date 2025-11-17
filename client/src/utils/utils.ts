import { clsx } from "clsx";
import Konva from "konva";
import { twMerge } from "tailwind-merge";
import type { ClassValue } from "clsx";
import type { Action, ShapeEvent } from "@/types";
import type { Anchor, ConnectionPoint, Transformer } from "@/constants/konva";
import { Table } from "@/constants/konva";
import { Shape } from "@/constants/config";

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

export const getCanvasCenter = (stage: Konva.Stage) => {
    const stageCenterScreen = {
        x: stage.width() / 2,
        y: stage.height() / 2,
    };

    const stageTransform = stage.getAbsoluteTransform().copy().invert();
    return stageTransform.point(stageCenterScreen);
};

export const getCanvasNodes = (stage: Konva.Stage) => {
    return [
        ...stage.getLayers()[1].children, // Content Layer
        ...stage.getLayers()[2].children, // Animate Layer
    ];
};

export const getLayer = (stage: Konva.Stage, layer: "Underlay" | "Content" | "Animate" | "Overlay") => {
    switch (layer) {
        case "Underlay":
            return stage.getLayers()[0];
        case "Content":
            return stage.getLayers()[1];
        case "Animate":
            return stage.getLayers()[2];
        case "Overlay":
            return stage.getLayers()[3];
    }
};

export function getOverlayNode(stage: Konva.Stage, type: "TR"): Transformer;
export function getOverlayNode(stage: Konva.Stage, type: "AR"): Anchor;
export function getOverlayNode(stage: Konva.Stage, type: "CP"): ConnectionPoint;
export function getOverlayNode(stage: Konva.Stage, type: "TR" | "AR" | "CP") {
    const layer = getLayer(stage, "Overlay");

    switch (type) {
        case "TR":
            return layer.children[0] as Transformer;
        case "AR":
            return layer.children[1] as Anchor;
        case "CP":
            return layer.children[2] as ConnectionPoint;
    }
}

export const getTNode = (node: Konva.Shape | Konva.Group): Konva.Shape | Konva.Group => {
    const parent = node.parent;

    if (parent && parent instanceof Konva.Group) {
        return getTNode(parent);
    }

    return node;
};

export const getNodes = (tr: Transformer, ar: Anchor) => {
    const trNodes = tr.getNodes();
    const arLine = ar.getLine();

    if (arLine) {
        return [arLine];
    } else {
        return trNodes as Array<Konva.Shape | Konva.Group>;
    }
};

export const setTransformer = (
    tr: Transformer,
    ar: Anchor,
    nodes: Array<Konva.Shape | Konva.Group>,
    setSelectedNode?: (node: Konva.Shape | Konva.Group | null) => void
) => {
    if (nodes.length === 1) {
        const node = nodes[0];

        if (node instanceof Konva.Line) {
            tr.setNodes([]);
            ar.setLine(node);
        } else {
            tr.setNodes(nodes);
            ar.setLine(null);
        }

        if (setSelectedNode) setSelectedNode(node);
    } else {
        tr.setNodes(nodes);
        ar.setLine(null);

        if (setSelectedNode) setSelectedNode(null);
    }
};

export const updateTransformer = (
    tr: Transformer,
    ar: Anchor,
    tNode: Konva.Shape | Konva.Group,
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void
) => {
    const nodes: Array<Konva.Shape | Konva.Group> = [];

    let shouldUpdateTr = false;
    for (const node of getNodes(tr, ar)) {
        if (Object.is(node, tNode)) {
            shouldUpdateTr = true;
        } else if (tNode instanceof Konva.Group && tNode.children.includes(node)) {
            shouldUpdateTr = true;
        } else {
            nodes.push(node);
        }
    }

    if (shouldUpdateTr) {
        setTransformer(tr, ar, nodes, setSelectedNode);
    }
};

export const createEvent = (type: Action, shape: Konva.Shape | Konva.Group, attrs?: Array<string>): ShapeEvent => {
    const shapeId = shape.id();
    const shapeData = shape.toObject();
    attrs?.forEach((attr) => {
        delete shapeData.attrs[attr];
    });

    return {
        type,
        shapeId,
        shapeData,
        ...(type === "CREATE" && shape instanceof Table ? { childData: shape.toChildren() } : {}),
    };
};

export const createEvents = (type: Action, shapes: Array<Konva.Shape | Konva.Group>, attrs?: Array<string>): Array<ShapeEvent> => {
    const events = [];

    for (const shape of shapes) {
        if (!shape.id()) continue;
        events.push(createEvent(type, shape, attrs));
    }

    return events;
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
        case Shape.Rect:
        case Shape.Image:
        case Shape.Session: {
            return Math.floor(minSize / 2);
        }
        case Shape.Triangle: {
            const slanted = Math.hypot(minSize / 2, minSize);
            const base = minSize;
            const semi = (slanted + slanted + base) / 2;
            const area = (minSize * minSize) / 2;
            return Math.floor(area / semi);
        }
        case Shape.Diamond: {
            const side = Math.hypot(minSize / 2, minSize / 2);
            const semi = 2 * side;
            const area = (minSize * minSize) / 2;
            return Math.floor(area / semi);
        }
        default: {
            return 0;
        }
    }
}

export function cn(...inputs: Array<ClassValue>) {
    return twMerge(clsx(inputs));
}
