export type ShapeEvent = {
    type: "CREATE" | "UPDATE" | "DELETE";
    shapeId: string;
    shapeData: Record<string, any> | null;
    forceRender?: boolean;
};

export type ConnectionEvent = {
    type: "CREATE" | "DELETE";
    connectionId: string;
    connectionData: Record<string, any> | null;
};
