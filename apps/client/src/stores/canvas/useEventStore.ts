import { create } from "zustand";

export type ShapeEvent = {
    id: string;
    type: "CREATE" | "UPDATE" | "DELETE";
    shapeId: string;
    shapeData: Record<string, unknown> | null;
    timestamp: string;
};

export type EventStore = {
    events: Map<string, ShapeEvent>;
    shapes: Map<string, Record<string, unknown>>;
    unPersistEvent: ShapeEvent[];

    createEvent: (event: ShapeEvent, isPrivate: boolean) => void;
    createShape: (key: string, value: Record<string, unknown>) => void;
    deleteShape: (key: string) => void;

    resetEvent: () => void;

    onPersistEvent: (events: string[]) => void;
};

export const useEventStore = create<EventStore>((set) => ({
    events: new Map(),
    shapes: new Map(),
    unPersistEvent: [],

    createEvent: (event: ShapeEvent, isPrivate: boolean) => {
        set((state) => {
            const newEvents = new Map(state.events);
            const newShapes = new Map(state.shapes);

            newEvents.set(event.id, event);

            switch (event.type) {
                case "CREATE":
                case "UPDATE":
                    newShapes.set(event.shapeId, event.shapeData!);
                    break;
                case "DELETE":
                    newShapes.delete(event.shapeId);
                    break;
            }

            return {
                events: newEvents,
                shapes: newShapes,
                ...(isPrivate ? { unPersistEvent: [...state.unPersistEvent, event] } : {}),
            };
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

    resetEvent: () => {
        set({
            events: new Map(),
            shapes: new Map(),
            unPersistEvent: [],
        });
    },

    onPersistEvent: (events: string[]) => {
        set((state) => ({
            unPersistEvent: state.unPersistEvent.filter((event) => {
                return !events.includes(event.id);
            }),
        }));
    },
}));
