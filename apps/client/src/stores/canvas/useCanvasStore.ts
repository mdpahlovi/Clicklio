import type { CurrentObject, Tool } from "@/types";
import { getMaxCornerRadius } from "@/utils/utils";
import Konva from "konva";
import { create } from "zustand";

type CanvasStateStore = {
    tool: Tool;
    zoom: number;
    webcam: boolean;
    webcamLoading: boolean;
    currentObject: CurrentObject | null;
    setTool: (tool: Tool) => void;
    setZoom: (zoom: number) => void;
    setWebcam: (webcam: boolean) => void;
    setWebcamLoading: (webcamLoading: boolean) => void;
    setCurrentObject: (object: Konva.Shape | null) => void;
    updateCurrentObject: (attr: string, value: string) => void;
};

export const useCanvasStore = create<CanvasStateStore>((set) => ({
    tool: "select",
    zoom: 100,
    webcam: false,
    webcamLoading: false,
    currentObject: null,
    setTool: (tool) => set({ tool }),
    setZoom: (zoom) => set({ zoom }),
    setWebcam: (webcam) => set({ webcam }),
    setWebcamLoading: (webcamLoading) => set({ webcamLoading }),
    setCurrentObject: (object) => {
        if (object) {
            const clientRect = object.getClientRect();
            const objectData = object.toObject();

            set({
                currentObject: {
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
                    strokeStyle: objectData?.attrs?.dash ? "dash" : "solid",
                    cornerRadius: objectData?.attrs?.cornerRadius ? String(objectData?.attrs?.cornerRadius) : "",
                    maxCornerRadius: String(
                        getMaxCornerRadius(objectData.className, objectData?.attrs?.width || 0, objectData?.attrs?.height || 0),
                    ),
                    opacity: String(objectData?.attrs?.opacity || 1),
                },
            });
        } else {
            set({ currentObject: null });
        }
    },
    updateCurrentObject: (attr: string, value: string) =>
        set((state) => {
            if (!state.currentObject) return state;

            return {
                currentObject: {
                    ...state.currentObject,
                    [attr]: value,
                },
            };
        }),
}));
