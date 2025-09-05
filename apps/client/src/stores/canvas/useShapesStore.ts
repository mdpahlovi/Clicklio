import type { Action } from "@/types";
import { create } from "zustand";

export type ShapeEvent = {
    type: Action;
    shapeId: string;
    shapeData: Record<string, unknown> | null;
};

export type ShapesStore = {
    shapes: Map<string, Record<string, unknown>>;

    createEvent: (event: ShapeEvent) => void;
    createShape: (key: string, value: Record<string, unknown>) => void;
    deleteShape: (key: string) => void;
    resetShapes: () => void;
};

export const useShapesStore = create<ShapesStore>((set) => ({
    shapes: new Map(),

    createEvent: (event: ShapeEvent) => {
        set((state) => {
            const newShapes = new Map(state.shapes);

            switch (event.type) {
                case "CREATE":
                case "UPDATE":
                    newShapes.set(event.shapeId, event.shapeData!);
                    break;
                case "DELETE":
                    newShapes.delete(event.shapeId);
                    break;
            }

            return { shapes: newShapes };
        });
    },

    createShape: (key: string, value: Record<string, unknown>) => {
        set((state) => {
            const newShapes = new Map(state.shapes);
            newShapes.set(key, value);
            return { shapes: newShapes };
        });
    },

    deleteShape: (key: string) => {
        set((state) => {
            const newShapes = new Map(state.shapes);
            newShapes.delete(key);
            return { shapes: newShapes };
        });
    },

    resetShapes: () =>
        set({
            shapes: new Map(),
        }),
}));
