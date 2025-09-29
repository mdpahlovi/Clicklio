import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { BuildRecord, CurrentObject, ShapeEvent } from "@/types";
import { getNodes, setTransformer } from "@/utils/utils";
import Konva from "konva";
import React, { useCallback, useRef } from "react";
import { useDebouncedCallback } from "use-debounce";
import { v4 as uuid } from "uuid";

type ItemActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    controlLayerRef: React.RefObject<Konva.Layer | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    throttleSyncShape: (event: ShapeEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export type EditProps = { attr: keyof CurrentObject; value: string };

export function useItemActions({ stageRef, controlLayerRef, contentLayerRef, throttleSyncShape, handleBuildRecord }: ItemActionsProps) {
    const { setCurrentObject } = useCanvasStore();

    const copiedObjectRef = React.useRef<Konva.Shape[] | null>(null);
    const prevRecordRef = useRef<ShapeEvent[]>([]);

    const debouncedBuildRecord = useDebouncedCallback((shapes: Konva.Shape[]) => {
        if (!prevRecordRef.current.length) return;

        const nextRecord: ShapeEvent[] = [];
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

    const checkInit = useCallback(() => {
        const stage = stageRef.current;
        const controlLayer = controlLayerRef.current;
        const contentLayer = contentLayerRef.current;
        if (!stage || !controlLayer || !contentLayer) return null;

        const tr = controlLayer.findOne("Transformer") as Konva.Transformer;
        const a1 = controlLayer.findOne(".Anchor_1") as Konva.Circle;
        const a2 = controlLayer.findOne(".Anchor_2") as Konva.Circle;

        if (!tr || !a1 || !a2) return null;

        return { stage, layer: contentLayer, tr, a1, a2 };
    }, []);

    const copyShape = useCallback(() => {
        const init = checkInit();
        if (!init) return [];

        return getNodes(init.layer, init.tr, init.a1, init.a2).filter((node) => node.id());
    }, []);

    const pasteShape = useCallback((shapes: Konva.Shape[]) => {
        if (!shapes.length) return [];

        const init = checkInit();
        if (!init) return [];

        const copiedObjects: Konva.Shape[] = [];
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

            init.layer.add(newShape);
            copiedObjects.push(newShape);
        });

        handleBuildRecord({
            kind: "action",
            type: "CREATE",
            shapes: copiedObjects,
        });
        setTransformer(init.tr, init.a1, init.a2, copiedObjects, setCurrentObject);
        return copiedObjects;
    }, []);

    const delShape = useCallback((shapes: Konva.Shape[]) => {
        if (!shapes.length) return;

        const init = checkInit();
        if (!init) return;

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
        setTransformer(init.tr, init.a1, init.a2, [], setCurrentObject);
    }, []);

    const canApplyAttr = useCallback((shape: Konva.Shape, attr: keyof CurrentObject): boolean => {
        switch (attr) {
            case "fontSize":
            case "fontFamily":
                return shape.className === "Text";
            case "fill":
                return ["Rect", "Diamond", "Triangle", "CCircle", "Text"].includes(shape.className);
            case "stroke":
            case "strokeWidth":
            case "strokeStyle":
            case "opacity":
                return ["Rect", "Diamond", "Triangle", "CCircle", "Line", "Arrow", "Text", "Image"].includes(shape.className);
            case "cornerRadius":
                return ["Rect", "Diamond", "Triangle", "Image"].includes(shape.className);
            default:
                return false;
        }
    }, []);

    const handleEdit = useCallback(
        ({ attr, value }: EditProps) => {
            const init = checkInit();
            if (!init) return;

            const nodes = getNodes(init.layer, init.tr, init.a1, init.a2);
            if (!nodes?.length) return;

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
                if (!canApplyAttr(node, attr)) continue;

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
                            (node as any).dash([10, 5]);
                        } else if (value === "dotted") {
                            (node as any).dash([2, 3]);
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
        },
        [debouncedBuildRecord, canApplyAttr],
    );

    const handleCopy = useCallback(() => {
        copiedObjectRef.current = copyShape();
    }, []);

    const handleCut = useCallback(() => {
        const copiedObjects = copyShape();
        if (!copiedObjects?.length) return;

        copiedObjectRef.current = copiedObjects;
        delShape(copiedObjects);
    }, []);

    const handlePaste = useCallback(() => {
        const copiedObjects = copiedObjectRef.current;
        if (!copiedObjects?.length) return;

        const pastedObjects = pasteShape(copiedObjects);
        copiedObjectRef.current = pastedObjects;
    }, []);

    const handleDuplicate = useCallback(() => {
        const copiedObjects = copyShape();
        if (!copiedObjects?.length) return;

        const pastedObjects = pasteShape(copiedObjects);
        copiedObjectRef.current = pastedObjects;
    }, []);

    const handleDelete = useCallback(() => {
        const copiedObjects = copyShape();
        if (!copiedObjects?.length) return;

        delShape(copiedObjects);
    }, []);

    return {
        handleEdit,
        handleCopy,
        handleCut,
        handlePaste,
        handleDuplicate,
        handleDelete,
    };
}
