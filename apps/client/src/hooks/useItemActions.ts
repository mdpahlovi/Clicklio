import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { CurrentObject, ShapeEvent } from "@/types";
import { setTransformer } from "@/utils/utils";
import Konva from "konva";
import React, { useCallback, useRef } from "react";
import type { DebouncedState } from "use-debounce";
import { useDebouncedCallback } from "use-debounce";
import { v4 as uuid } from "uuid";
import type { BuildRecords } from "./useCanvas";

type ItemActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    controlLayerRef: React.RefObject<Konva.Layer | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
    handleBuildRecords: (prop: BuildRecords) => void;
};

export type EditProps = {
    property: keyof CurrentObject;
    key: string;
    value: string;
};

export function useItemActions({ stageRef, controlLayerRef, contentLayerRef, throttledSyncShape, handleBuildRecords }: ItemActionsProps) {
    const { setCurrentObject } = useCanvasStore();

    const copiedObjectRef = React.useRef<Konva.Shape[] | null>(null);
    const prevRecordRef = useRef<{ [shapeId: string]: ShapeEvent[] }>({});

    const debouncedBuildRecords = useDebouncedCallback((shape: Konva.Shape) => {
        const prevRecord = prevRecordRef.current[shape.id()];
        if (!prevRecord) return;

        handleBuildRecords({
            type: "UPDATE",
            shapes: [shape],
            prevRecord: prevRecord,
        });

        delete prevRecordRef.current[shape.id()];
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

        const trNodes = init.tr.nodes() as Konva.Shape[];
        const a1ShapeId = init.a1.getAttr("shapeId");
        const a2ShapeId = init.a2.getAttr("shapeId");

        if (trNodes.length) {
            return trNodes as Konva.Shape[];
        } else if (a1ShapeId && a2ShapeId && a1ShapeId === a2ShapeId) {
            const shape = init.layer.findOne(`#${a1ShapeId}`);
            if (!shape) return [];
            return [shape] as Konva.Shape[];
        } else {
            return [];
        }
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
            });

            if (shape?.id()) {
                newShape.id(uuid());
                throttledSyncShape({
                    type: "CREATE",
                    shapeId: newShape.id(),
                    shapeData: newShape.toObject(),
                });
            }

            init.layer.add(newShape);
            copiedObjects.push(newShape);
        });

        handleBuildRecords({ type: "CREATE", shapes: copiedObjects });
        setTransformer(init.tr, init.a1, init.a2, copiedObjects, setCurrentObject);
        return copiedObjects;
    }, []);

    const deleteShape = useCallback((shapes: Konva.Shape[]) => {
        if (!shapes.length) return;

        const init = checkInit();
        if (!init) return;

        shapes.forEach((shape) => {
            shape.destroy();
            if (shape?.id()) {
                throttledSyncShape({
                    type: "DELETE",
                    shapeId: shape.id(),
                    shapeData: null,
                });
            }
        });

        handleBuildRecords({ type: "DELETE", shapes: shapes });
        setTransformer(init.tr, init.a1, init.a2, [], setCurrentObject);
    }, []);

    const handleEdit = useCallback(
        ({ property, key, value }: EditProps) => {
            const init = checkInit();
            if (!init) return;

            const selectedElement = init.layer.findOne("#" + key);
            if (!selectedElement) return;

            if (!prevRecordRef.current[key]) {
                prevRecordRef.current[key] = [
                    {
                        type: "UPDATE",
                        shapeId: selectedElement.id(),
                        shapeData: selectedElement.toObject(),
                    },
                ];
            }

            switch (property) {
                case "fontSize":
                    (selectedElement as Konva.Text).fontSize(Number(value));
                    break;
                case "fontFamily":
                    (selectedElement as Konva.Text).fontFamily(value);
                    break;
                case "fill":
                    (selectedElement as Konva.Rect).fill(value ? value : null);
                    break;
                case "stroke":
                    (selectedElement as Konva.Rect).stroke(value ? value : null);
                    break;
                case "strokeWidth":
                    (selectedElement as Konva.Rect).strokeWidth(Number(value));
                    break;
                case "strokeStyle":
                    if (value === "solid") {
                        (selectedElement as Konva.Rect).dash([]);
                    } else {
                        (selectedElement as Konva.Rect).dash([10, 5]);
                    }
                    break;
                case "cornerRadius":
                    selectedElement.setAttr("cornerRadius", Number(value));
                    break;
                case "opacity":
                    (selectedElement as Konva.Rect).opacity(Number(value));
                    break;
            }

            if (selectedElement.id()) {
                throttledSyncShape({
                    type: "UPDATE",
                    shapeId: selectedElement.id(),
                    shapeData: selectedElement.toObject(),
                });

                debouncedBuildRecords(selectedElement as Konva.Shape);
            }
        },
        [debouncedBuildRecords],
    );

    const handleCopy = useCallback(() => {
        copiedObjectRef.current = copyShape();
    }, []);

    const handleCut = useCallback(() => {
        const copiedObjects = copyShape();
        if (!copiedObjects?.length) return;

        copiedObjectRef.current = copiedObjects;
        deleteShape(copiedObjects);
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

        deleteShape(copiedObjects);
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
