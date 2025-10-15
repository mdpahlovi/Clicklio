import { create } from "zustand";
import type Konva from "konva";
import type { CurrentObject, Tool } from "@/types";
import { getMaxCornerRadius } from "@/utils/utils";

type CanvasStateStore = {
    tool: Tool;
    zoom: number;
    currentObject: CurrentObject | null;
    setTool: (tool: Tool) => void;
    setZoom: (zoom: number) => void;
    setCurrentNode: (object: Konva.Shape | null) => void;
};

export const useCanvasStore = create<CanvasStateStore>((set, get) => ({
    tool: "select",
    zoom: 100,
    currentObject: null,
    setTool: (tool) => set({ tool }),
    setZoom: (zoom) => set({ zoom }),
    setCurrentNode: (object) => {
        if (object) {
            const clientRect = object.getClientRect();
            const objectData = object.toObject();

            set({
                currentObject: {
                    type: object.name().includes("Video_") ? "Video" : object.className,
                    x: String(clientRect.x),
                    y: String(clientRect.y),
                    width: String(clientRect.width),
                    height: String(clientRect.height),
                    fontSize: objectData.attrs.fontSize ? String(objectData.attrs.fontSize) : "",
                    fontFamily: objectData.attrs.fontFamily || "",
                    fill: (objectData.attrs.fill as string) || "",
                    stroke: (objectData.attrs.stroke as string) || "",
                    strokeWidth: objectData.attrs.strokeWidth ? String(objectData.attrs.strokeWidth) : "",
                    strokeStyle: objectData.attrs.dash?.length === 2 ? "dashed" : "solid",
                    cornerRadius: objectData.attrs.cornerRadius ? String(objectData.attrs.cornerRadius) : "",
                    maxCornerRadius: String(
                        getMaxCornerRadius(objectData.className, objectData.attrs.width || 0, objectData.attrs.height || 0)
                    ),
                    opacity: String(objectData.attrs.opacity ?? 1),
                },
            });
        } else if (get().currentObject) {
            set({ currentObject: null });
        }
    },
}));
