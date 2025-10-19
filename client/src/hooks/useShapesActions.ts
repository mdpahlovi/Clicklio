import Konva from "konva";
import React, { useCallback, useRef } from "react";
import { toast } from "react-toastify";
import { useDebouncedCallback } from "use-debounce";
import { v4 as uuid } from "uuid";
import type { BuildRecord, CurrentObject, ShapeEvent } from "@/types";
import type { Anchor } from "@/constants/konva/Anchor";
import { getCanvasCenter, getNodes, setTransformer } from "@/utils/utils";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";

type ShapesActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    trRef: React.RefObject<Konva.Transformer | null>;
    arRef: React.RefObject<Anchor | null>;
    throttleSyncShape: (event: ShapeEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export type EditProps = { attr: keyof CurrentObject; value: string };

export function useShapesActions({ stageRef, contentLayerRef, trRef, arRef, throttleSyncShape, handleBuildRecord }: ShapesActionsProps) {
    const setTool = useCanvasStore((state) => state.setTool);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);

    const copiedShapesRef = React.useRef<Array<Konva.Shape> | null>(null);
    const prevRecordRef = useRef<Array<ShapeEvent>>([]);

    const debouncedBuildRecord = useDebouncedCallback((shapes: Array<Konva.Shape>) => {
        if (!prevRecordRef.current.length) return;

        const nextRecord: Array<ShapeEvent> = [];
        shapes.forEach((shape) => {
            if (shape.id()) {
                nextRecord.push({
                    type: "UPDATE",
                    shapeId: shape.id(),
                    shapeData: shape.toObject(),
                });
            }
        });

        handleBuildRecord({
            kind: "record",
            prevRecord: prevRecordRef.current,
            nextRecord: nextRecord,
        });

        prevRecordRef.current = [];
    }, 500);

    const handleEdit = useCallback(({ attr, value }: EditProps) => {
        const tr = trRef.current;
        const ar = arRef.current;
        if (!tr || !ar) return;

        const nodes = getNodes(tr, ar);
        if (!nodes.length) return;

        if (prevRecordRef.current.length === 0) {
            for (const node of nodes) {
                if (node.id()) {
                    prevRecordRef.current.push({
                        type: "UPDATE",
                        shapeId: node.id(),
                        shapeData: node.toObject(),
                    });
                }
            }
        }

        for (const node of nodes) {
            switch (attr) {
                case "fontSize":
                    (node as Konva.Text).fontSize(Number(value));
                    break;
                case "fontFamily":
                    (node as Konva.Text).fontFamily(value);
                    break;
                case "fill":
                    (node as any).fill(value);
                    break;
                case "stroke":
                    (node as any).stroke(value);
                    break;
                case "strokeWidth":
                    (node as any).strokeWidth(Number(value));
                    break;
                case "strokeStyle":
                    if (value === "solid") {
                        (node as any).dash([]);
                    } else if (value === "dashed") {
                        (node as any).dash([8, 4]);
                    } else if (value === "dotted") {
                        (node as any).dash([2, 2]);
                    }
                    break;
                case "cornerRadius":
                    (node as Konva.Rect).setAttr("cornerRadius", Number(value));
                    break;
                case "opacity":
                    (node as any).opacity(Number(value));
                    break;
                default:
                    continue;
            }

            if (node.id()) {
                throttleSyncShape({
                    type: "UPDATE",
                    shapeId: node.id(),
                    shapeData: node.toObject(),
                });
            }
        }

        debouncedBuildRecord(nodes);
    }, []);

    const getSelectedShapes = useCallback(() => {
        const tr = trRef.current;
        const ar = arRef.current;
        if (!tr || !ar) return [];

        return getNodes(tr, ar).filter((node) => node.id() && !node.id().includes("Session_"));
    }, []);

    const createShapes = useCallback((shapes: Array<Konva.Shape>) => {
        const layer = contentLayerRef.current;
        const tr = trRef.current;
        const ar = arRef.current;
        if (!layer || !tr || !ar || !shapes.length) return [];

        const newShapes: Array<Konva.Shape> = [];
        shapes.forEach((shape) => {
            const newShape = shape.clone();

            newShape.setAttrs({
                x: shape.x() + 20,
                y: shape.y() + 20,
                id: uuid(),
            });

            throttleSyncShape({
                type: "CREATE",
                shapeId: newShape.id(),
                shapeData: newShape.toObject(),
            });

            layer.add(newShape);
            newShapes.push(newShape);
        });

        handleBuildRecord({
            kind: "action",
            type: "CREATE",
            shapes: newShapes,
        });

        setTransformer(tr, ar, newShapes, setSelectedNode);
        return newShapes;
    }, []);

    const deleteShapes = useCallback((shapes: Array<Konva.Shape>) => {
        const layer = contentLayerRef.current;
        const tr = trRef.current;
        const ar = arRef.current;
        if (!layer || !tr || !ar || !shapes.length) return;

        shapes.forEach((shape) => {
            shape.destroy();
            throttleSyncShape({
                type: "DELETE",
                shapeId: shape.id(),
                shapeData: null,
            });
        });

        handleBuildRecord({
            kind: "action",
            type: "DELETE",
            shapes: shapes,
        });

        setTransformer(tr, ar, [], setSelectedNode);
    }, []);

    const handleCopy = useCallback(() => {
        copiedShapesRef.current = getSelectedShapes();
    }, []);

    const handleCut = useCallback(() => {
        const selectedShapes = getSelectedShapes();
        if (!selectedShapes.length) return;

        copiedShapesRef.current = selectedShapes;
        deleteShapes(selectedShapes);
    }, []);

    const handlePaste = useCallback(() => {
        const copiedShapes = copiedShapesRef.current;
        if (!copiedShapes?.length) return;

        const pastedShapes = createShapes(copiedShapes);
        copiedShapesRef.current = pastedShapes;
    }, []);

    const handleDuplicate = useCallback(() => {
        const selectedShapes = getSelectedShapes();
        if (!selectedShapes.length) return;

        const duplicatedShapes = createShapes(selectedShapes);
        copiedShapesRef.current = duplicatedShapes;
    }, []);

    const handleDelete = useCallback(() => {
        const selectedShapes = getSelectedShapes();
        if (!selectedShapes.length) return;

        deleteShapes(selectedShapes);
    }, []);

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

                    image.setAttrs({
                        x: canvasCenter.x - 256 / 2,
                        y: canvasCenter.y - height / 2,
                        imageSrc: reader.result as string,
                        width: 256,
                        height,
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

    return {
        handleEdit,
        handleCopy,
        handleCut,
        handlePaste,
        handleDuplicate,
        handleDelete,
        handleImageUpload,
    };
}
