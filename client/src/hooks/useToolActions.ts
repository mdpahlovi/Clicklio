import Konva from "konva";
import { useCallback, useEffect } from "react";
import { toast } from "react-toastify";
import { v4 as uuid } from "uuid";
import type { BuildRecord, ShapeEvent } from "@/types";
import type { Anchor } from "@/constants/konva/Anchor";
import { getCanvasCenter, setTransformer } from "@/utils/utils";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { circle, getRandomColor } from "@/constants";

type ToolActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    controlLayerRef: React.RefObject<Konva.Layer | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    sessionLayerRef: React.RefObject<Konva.Layer | null>;
    trRef: React.RefObject<Konva.Transformer | null>;
    arRef: React.RefObject<Anchor | null>;
    selectedToolRef: React.RefObject<string | null>;
    throttleSyncShape: (event: ShapeEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export function useToolActions({
    stageRef,
    controlLayerRef,
    contentLayerRef,
    sessionLayerRef,
    trRef,
    arRef,
    selectedToolRef,
    throttleSyncShape,
    handleBuildRecord,
}: ToolActionsProps) {
    const tool = useCanvasStore((state) => state.tool);
    const setTool = useCanvasStore((state) => state.setTool);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);

    const handleImageUpload = useCallback(() => {
        const stage = stageRef.current;
        const layer = contentLayerRef.current;
        const tr = trRef.current;
        const ar = arRef.current;
        if (!stage || !layer || !tr || !ar) return;

        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.style.display = "none";

        const cleanup = () => {
            if (document.body.contains(fileInput)) {
                document.body.removeChild(fileInput);
            }
            setTool("select");
        };

        fileInput.onchange = (event) => {
            const file = (event.target as HTMLInputElement).files?.[0];
            if (!file) {
                cleanup();
                return;
            }

            if (!file.type.startsWith("image/")) {
                toast.error("Please select a valid image file");
                cleanup();
                return;
            }

            if (file.size > 500 * 1024) {
                toast.error("Please select a image under 500KB");
                cleanup();
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                Konva.Image.fromURL(reader.result as string, (image) => {
                    const canvasCenter = getCanvasCenter(stage);
                    const height = 256 * (image.height() / image.width());
                    const stroke = getRandomColor().stroke;

                    image.setAttrs({
                        x: canvasCenter.x - 256 / 2,
                        y: canvasCenter.y - height / 2,
                        imageSrc: reader.result as string,
                        width: 256,
                        height,
                        stroke,
                        strokeWidth: 1,
                        id: uuid(),
                        draggable: true,
                        perfectDrawEnabled: false,
                    });

                    layer.add(image);

                    throttleSyncShape({
                        type: "CREATE",
                        shapeId: image.id(),
                        shapeData: image.toObject(),
                    });
                    handleBuildRecord({
                        kind: "action",
                        type: "CREATE",
                        shapes: [image],
                    });
                    setTransformer(tr, ar, [image], setSelectedNode);
                    cleanup();
                });
            };

            reader.onerror = () => {
                toast.error("Failed to read file. Please try again.");
                cleanup();
            };

            reader.readAsDataURL(file);
        };

        fileInput.oncancel = () => cleanup();

        document.body.appendChild(fileInput);
        fileInput.click();
    }, []);

    useEffect(() => {
        const stage = stageRef.current;
        const controlLayer = controlLayerRef.current;
        const contentLayer = contentLayerRef.current;
        const sessionLayer = sessionLayerRef.current;
        const tr = trRef.current;
        const ar = arRef.current;
        if (!stage || !controlLayer || !contentLayer || !sessionLayer || !tr || !ar) return;

        switch (tool) {
            case "panning":
                stage.container().style.cursor = "grab";
                controlLayer.listening(false);
                contentLayer.listening(false);
                sessionLayer.listening(false);
                setTransformer(tr, ar, [], setSelectedNode);
                selectedToolRef.current = tool;
                break;
            case "select":
                stage.container().style.cursor = "default";
                controlLayer.listening(true);
                contentLayer.listening(true);
                sessionLayer.listening(true);
                selectedToolRef.current = tool;
                break;
            case "image":
                handleImageUpload();
                break;
            case "eraser":
                stage.container().style.cursor = circle;
                controlLayer.listening(false);
                contentLayer.listening(true);
                sessionLayer.listening(true);
                setTransformer(tr, ar, [], setSelectedNode);
                selectedToolRef.current = tool;
                break;
            default:
                stage.container().style.cursor = "crosshair";
                controlLayer.listening(false);
                contentLayer.listening(false);
                sessionLayer.listening(false);
                setTransformer(tr, ar, [], setSelectedNode);
                selectedToolRef.current = tool;
                break;
        }
    }, [tool]);

    return null;
}
