export type ShapeEvent = {
    id: string;
    type: "CREATE" | "UPDATE" | "DELETE";
    shapeId: string;
    shapeData: Record<string, unknown> | null;
    timestamp: string;
};
