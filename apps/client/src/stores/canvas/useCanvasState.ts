import type { CurrentObject, Tool } from "@/types";
import Konva from "konva";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type CanvasStateStore = {
    tool: Tool;
    zoom: number;
    currentObject: CurrentObject | null;
    setTool: (tool: Tool) => void;
    setZoom: (zoom: number) => void;
    setCurrentObject: (object: Konva.Shape | null) => void;
};

export const useCanvasState = create<CanvasStateStore>()(
    persist(
        (set) => ({
            tool: "select",
            zoom: 100,
            currentObject: null,
            setTool: (tool) => set({ tool }),
            setZoom: (zoom) => set({ zoom }),
            setCurrentObject: (object) => {
                if (object) {
                    const clientRect = object.getClientRect();
                    const objectData = object.toObject();

                    set({
                        currentObject: {
                            id: object.id(),
                            name: object.name(),
                            type: object.className,
                            x: String(clientRect.x),
                            y: String(clientRect.y),
                            width: String(clientRect.width),
                            height: String(clientRect.height),
                            fontSize: objectData?.attrs?.fontSize ? String(objectData?.attrs?.fontSize) : "",
                            fontFamily: objectData?.attrs?.fontFamily || "",
                            fill: (objectData?.attrs?.fill as string) || "",
                            stroke: (objectData?.attrs?.stroke as string) || "",
                            strokeWidth: objectData?.attrs?.strokeWidth ? String(objectData?.attrs?.strokeWidth) : "",
                            strokeStyle: objectData?.attrs?.dash ? "dashed" : "solid",
                            cornerRadius: objectData?.attrs?.cornerRadius ? String(objectData?.attrs?.cornerRadius) : "",
                            maxCornerRadius: String(
                                Math.round(Math.min(objectData?.attrs?.width || 0, objectData?.attrs?.height || 0) / 4),
                            ),
                            opacity: String(objectData?.attrs?.opacity || 1),
                        },
                    });
                } else {
                    set({ currentObject: null });
                }
            },
        }),
        {
            name: "clicklio-canvas",
            storage: createJSONStorage(() => sessionStorage),
        },
    ),
);
