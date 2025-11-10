import Konva from "konva";
import React, { useCallback, useRef } from "react";
import { toast } from "react-toastify";
import { useDebouncedCallback } from "use-debounce";
import { v4 as uuid } from "uuid";
import type { BuildRecord, CurrentObject, ShapeEvent, Tool } from "@/types";
import type { Connector, Text } from "@/constants/konva";
import { getCanvasNodes, getLayer, getNodes, getOverlayNode, setTransformer } from "@/utils/utils";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { CImage, Table } from "@/constants/konva";
import { validate } from "@/constants/config";

type ShapesActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    connectorRef: React.RefObject<Connector | null>;
    selectedToolRef: React.RefObject<Tool>;
    throttleSyncShape: (event: ShapeEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export type EditProps = { attr: keyof CurrentObject; value: string };

export function useShapesActions({ stageRef, connectorRef, selectedToolRef, throttleSyncShape, handleBuildRecord }: ShapesActionsProps) {
    const setTool = useCanvasStore((state) => state.setTool);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);

    const copiedShapesRef = React.useRef<Array<Konva.Shape | Konva.Group> | null>(null);
    const prevRecordRef = useRef<Array<ShapeEvent>>([]);

    const debouncedBuildRecord = useDebouncedCallback((shapes: Array<Konva.Shape | Konva.Group>) => {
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
        const stage = stageRef.current;
        if (!stage) return;
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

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
            if (node instanceof Konva.Group) continue;

            switch (attr) {
                case "fontSize":
                    (node as Text).fontSize(Number(value));
                    break;
                case "fontFamily":
                    (node as Text).fontFamily(value);
                    break;
                case "fill":
                    node.fill(value);
                    break;
                case "stroke":
                    node.stroke(value);
                    break;
                case "strokeWidth":
                    node.strokeWidth(Number(value));
                    break;
                case "strokeStyle":
                    if (value === "solid") {
                        node.dash([]);
                    } else if (value === "dashed") {
                        node.dash([8, 4]);
                    } else if (value === "dotted") {
                        node.dash([2, 2]);
                    }
                    break;
                case "cornerRadius":
                    node.setAttr("cornerRadius", Number(value));
                    break;
                case "opacity":
                    node.opacity(Number(value));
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
        const stage = stageRef.current;
        if (!stage) return [];
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        return getNodes(tr, ar).filter((node) => validate.canClipboard(node));
    }, []);

    const createShapes = useCallback((shapes: Array<Konva.Shape | Konva.Group>) => {
        const stage = stageRef.current;
        if (!stage || !shapes.length) return [];
        const layer = getLayer(stage, "Content");
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        const newShapes: Array<Konva.Shape | Konva.Group> = [];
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
                childData: newShape instanceof Table ? newShape.toChildren() : undefined,
            });

            layer.add(newShape);
            newShapes.push(newShape);
        });

        handleBuildRecord({
            kind: "action",
            type: "CREATE",
            shapes: newShapes,
        });

        if (selectedToolRef.current === "select") {
            setTransformer(tr, ar, newShapes, setSelectedNode);
        }

        return newShapes;
    }, []);

    const deleteShapes = useCallback((shapes: Array<Konva.Shape | Konva.Group>) => {
        const stage = stageRef.current;
        const connector = connectorRef.current;
        if (!stage || !connector || !shapes.length) return;
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        shapes.forEach((shape) => {
            shape.destroy();
            connector.destroy(shape);
            throttleSyncShape({
                type: "DELETE",
                shapeId: shape.id(),
                shapeData: shape.toObject(),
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

    const handleSelect = useCallback(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");
        const nodes = getCanvasNodes(stage);

        setTransformer(tr, ar, nodes, setSelectedNode);
    }, []);

    const handleImageUpload = useCallback(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const layer = getLayer(stage, "Content");
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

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
                CImage.createFromURL(reader.result as string, (shape) => {
                    layer.add(shape);
                    shape.setDefaultAttrs();
                    shape.setAttrs({
                        imageData: reader.result as string,
                        id: uuid(),
                        draggable: true,
                        perfectDrawEnabled: false,
                    });

                    throttleSyncShape({
                        type: "CREATE",
                        shapeId: shape.id(),
                        shapeData: shape.toObject(),
                    });
                    handleBuildRecord({
                        kind: "action",
                        type: "CREATE",
                        shapes: [shape],
                    });
                    setTransformer(tr, ar, [shape], setSelectedNode);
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
        handleSelect,
        handleImageUpload,
    };
}
