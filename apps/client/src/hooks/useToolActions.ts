import { circle } from "@/constants";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { ShapeEvent } from "@/stores/canvas/useShapesStore";
import { getVisibleCenter } from "@/utils/utils";
import Konva from "konva";
import { useCallback, useEffect } from "react";
import { toast } from "react-hot-toast";
import type { DebouncedState } from "use-debounce";
import { v4 as uuid } from "uuid";
import type { BuildRecords } from "./useCanvas";

type ToolActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    layerRef: React.RefObject<Konva.Layer | null>;
    selectedToolRef: React.RefObject<string | null>;
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
    handleBuildRecords: (prop: BuildRecords) => void;
};

export function useToolActions({ stageRef, layerRef, selectedToolRef, throttledSyncShape, handleBuildRecords }: ToolActionsProps) {
    const { tool, setTool } = useCanvasStore();

    const handleImageUpload = useCallback(() => {
        const stage = stageRef.current;
        const layer = layerRef.current;
        if (!stage || !layer) return;

        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.style.display = "none";

        fileInput.onchange = (event) => {
            const file = (event.target as HTMLInputElement).files?.[0];
            if (!file) return;

            if (!file.type.startsWith("image/")) {
                toast.error("Please select a valid image file");
                return;
            }

            const maxSize = 100 * 1024; // 100KB
            if (file.size > maxSize) {
                toast.error("Please select a image under 100KB");
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                Konva.Image.fromURL(reader.result as string, (image) => {
                    const canvasCenter = getVisibleCenter(stage);
                    const height = 160 * (image.height() / image.width());

                    image.setAttrs({
                        x: canvasCenter.x - 160 / 2,
                        y: canvasCenter.y - height / 2,
                        imageSrc: reader.result as string,
                        width: 160,
                        height: height,
                        id: uuid(),
                        draggable: true,
                        perfectDrawEnabled: false,
                    });

                    layer.add(image);

                    throttledSyncShape({
                        type: "CREATE",
                        shapeId: image.id(),
                        shapeData: image.toObject(),
                    });
                    handleBuildRecords({ type: "CREATE", shapes: [image] });
                });
            };

            reader.onerror = () => {
                toast.error("Failed to read file. Please try again.");
            };

            reader.readAsDataURL(file);
        };

        const cleanup = () => {
            document.body.removeChild(fileInput);
            setTool("select");
        };

        fileInput.oncancel = cleanup;

        document.body.appendChild(fileInput);
        fileInput.click();

        setTimeout(cleanup, 1000);
    }, []);

    useEffect(() => {
        const stage = stageRef.current;
        if (!stage) return;

        switch (tool) {
            case "panning":
                stage.container().style.cursor = "grab";
                selectedToolRef.current = tool;
                break;
            case "select":
                stage.container().style.cursor = "default";
                selectedToolRef.current = tool;
                break;
            case "image":
                handleImageUpload();
                break;
            case "eraser":
                stage.container().style.cursor = circle;
                selectedToolRef.current = tool;
                break;
            default:
                stage.container().style.cursor = "crosshair";
                selectedToolRef.current = tool;
                break;
        }
    }, [tool]);

    return null;
}
