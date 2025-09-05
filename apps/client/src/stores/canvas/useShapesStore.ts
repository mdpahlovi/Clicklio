import type { Action } from "@/types";
import { create } from "zustand";

export type ShapeEvent = {
    type: Action;
    shapeId: string;
    shapeData: Record<string, unknown> | null;
};

export type RecordEntry = {
    event: ShapeEvent[];
    inverseEvent: ShapeEvent[];
    timestamp: number;
};

export type EventStore = {
    shapes: Map<string, Record<string, unknown>>;

    record: RecordEntry[];
    recordIndex: number;

    createEvent: (event: ShapeEvent) => void;
    createShape: (key: string, value: Record<string, unknown>) => void;
    deleteShape: (key: string) => void;
    resetShapes: () => void;

    buildRecord: (event: ShapeEvent[], inverseEvent: ShapeEvent[]) => void;
    undo: () => ShapeEvent[] | null;
    redo: () => ShapeEvent[] | null;

    canUndo: () => boolean;
    canRedo: () => boolean;
};

export const useShapesStore = create<EventStore>((set, get) => ({
    shapes: new Map(),
    record: [],
    recordIndex: -1,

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

    buildRecord: (event: ShapeEvent[], inverseEvent: ShapeEvent[]) => {
        set((state) => {
            const newRecord = [...state.record];

            if (state.recordIndex < state.record.length - 1) {
                newRecord.splice(state.recordIndex + 1);
            }

            const recordEntry: RecordEntry = {
                event,
                inverseEvent,
                timestamp: Date.now(),
            };

            newRecord.push(recordEntry);

            if (newRecord.length > 100) {
                newRecord.shift();
            }

            return {
                record: newRecord,
                recordIndex: newRecord.length - 1,
            };
        });
    },

    undo: () => {
        const state = get();

        if (state.recordIndex < 0) return null;

        const recordEntry = state.record[state.recordIndex];

        set((prevState) => ({
            recordIndex: prevState.recordIndex - 1,
        }));

        return recordEntry.inverseEvent;
    },

    redo: () => {
        const state = get();

        if (state.recordIndex >= state.record.length - 1) return null;

        const recordEntry = state.record[state.recordIndex + 1];

        set(() => ({
            recordIndex: state.recordIndex + 1,
        }));

        return recordEntry.event;
    },

    canUndo: () => {
        const state = get();
        return state.recordIndex >= 0;
    },

    canRedo: () => {
        const state = get();
        return state.recordIndex < state.record.length - 1;
    },

    resetShapes: () =>
        set({
            shapes: new Map(),
            record: [],
            recordIndex: -1,
        }),
}));
