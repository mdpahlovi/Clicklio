export type ShapeEvent = {
    type: "CREATE" | "UPDATE" | "DELETE";
    shapeId: string;
    shapeData: Record<string, any> | null;
};
