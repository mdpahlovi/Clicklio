import { useCanvasState } from "@/stores/canvas/useCanvasState";
import { useEventStore } from "@/stores/canvas/useEventStore";
import { handleCreateEvent } from "@/utils/event";
import { setTransformer } from "@/utils/utils";
import Konva from "konva";
import React, { useCallback } from "react";
import { v4 as uuid } from "uuid";

type ItemActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    layerRef: React.RefObject<Konva.Layer | null>;
    trRef: React.RefObject<Konva.Transformer | null>;
    a1Ref: React.RefObject<Konva.Circle | null>;
    a2Ref: React.RefObject<Konva.Circle | null>;
};

export function useItemActions({ stageRef, layerRef, trRef, a1Ref, a2Ref }: ItemActionsProps) {
    const { createEvent } = useEventStore();
    const { setCurrentObject } = useCanvasState();

    const copiedObjectRef = React.useRef<Konva.Shape[] | null>(null);

    const checkInit = useCallback(() => {
        const stage = stageRef.current;
        const layer = layerRef.current;
        const tr = trRef.current;
        const a1 = a1Ref.current;
        const a2 = a2Ref.current;

        if (!stage || !layer || !tr || !a1 || !a2) return null;

        return { stage, layer, tr, a1, a2 };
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
                handleCreateEvent({
                    action: "CREATE",
                    object: newShape,
                    createEvent,
                });
            }

            init.layer.add(newShape);
            copiedObjects.push(newShape);
        });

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
                handleCreateEvent({
                    action: "DELETE",
                    object: shape,
                    createEvent,
                });
            }
        });

        setTransformer(init.tr, init.a1, init.a2, [], setCurrentObject);
    }, []);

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
        handleCopy,
        handleCut,
        handlePaste,
        handleDuplicate,
        handleDelete,
    };
}
