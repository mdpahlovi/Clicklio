import { create } from "zustand";
import type { ShapeEvent } from "./useShapesStore";

export type RecordEntry = {
    event: ShapeEvent[];
    inverseEvent: ShapeEvent[];
    timestamp: number;
};

export type RecordStore = {
    record: RecordEntry[];
    recordIndex: number;

    buildRecord: (event: ShapeEvent[], inverseEvent: ShapeEvent[]) => void;
    undo: () => ShapeEvent[] | null;
    redo: () => ShapeEvent[] | null;

    canUndo: () => boolean;
    canRedo: () => boolean;
    resetRecord: () => void;
};

export const useRecordStore = create<RecordStore>((set, get) => ({
    record: [],
    recordIndex: -1,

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

    resetRecord: () =>
        set({
            record: [],
            recordIndex: -1,
        }),
}));
