import { create } from "zustand";
import type { CurrentObject, Tool } from "@/types";
import type Konva from "konva";
import { validate } from "@/constants/config";
import { getMaxCornerRadius } from "@/utils/utils";

type CanvasStateStore = {
    tool: Tool;
    zoom: number;
    currentObject: CurrentObject | null;
    setTool: (tool: Tool) => void;
    setZoom: (zoom: number) => void;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
};

export const useCanvasStore = create<CanvasStateStore>((set, get) => ({
    tool: "select",
    zoom: 100,
    currentObject: null,
    setTool: (tool) => set({ tool }),
    setZoom: (zoom) => set({ zoom }),
    setSelectedNode: (node) => {
        if (node) {
            const nodeRect = node.getClientRect();
            const nodeData = node.toObject();

            set({
                currentObject: {
                    type: node.className,
                    x: String(nodeRect.x),
                    y: String(nodeRect.y),
                    width: String(nodeRect.width),
                    height: String(nodeRect.height),
                    fontSize: String(nodeData.attrs.fontSize ?? 14),
                    fontFamily: nodeData.attrs.fontFamily ?? "Poppins",
                    fill: (nodeData.attrs.fill as string) || "",
                    stroke: (nodeData.attrs.stroke as string) || "",
                    strokeWidth: String(nodeData.attrs.strokeWidth ?? 0),
                    strokeStyle: nodeData.attrs.dash?.length === 2 ? "dashed" : "solid",
                    rows: String(nodeData.attrs.rows ?? 0),
                    columns: String(nodeData.attrs.columns ?? 0),
                    cornerRadius: String(nodeData.attrs.cornerRadius ?? 0),
                    maxCornerRadius: String(getMaxCornerRadius(nodeData.className, nodeData.attrs.width || 0, nodeData.attrs.height || 0)),
                    opacity: String(nodeData.attrs.opacity ?? 1),
                    canClipboard: validate.canClipboard(node),
                },
            });
        } else if (get().currentObject) {
            set({ currentObject: null });
        }
    },
}));
