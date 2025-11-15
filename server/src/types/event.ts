export type PortEnds = { shapeId: string; side: "left" | "right" | "top" | "bottom" };

export type ShapeEvent = {
    type: "CREATE" | "UPDATE" | "DELETE";
    shapeId: string;
    shapeData: {
        attrs: Record<string, unknown>;
        className: string;
        children?: Array<string>;
    };
    childData?: Array<ShapeEvent["shapeData"]>;
};

export type ConnectionEvent = {
    type: "CREATE" | "DELETE";
    connectionId: string;
    connectionData: {
        source: PortEnds | null;
        target: PortEnds | null;
    };
};
