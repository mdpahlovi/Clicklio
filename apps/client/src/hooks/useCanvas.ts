import { useItemActions } from "@/hooks/useItemActions";
import { useToolActions } from "@/hooks/useToolActions";
import { useViewActions } from "@/hooks/useViewActions";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useRecordStore } from "@/stores/canvas/useRecordStore";
import { useShapesStore, type ShapeEvent } from "@/stores/canvas/useShapesStore";
import type { Action, Tool } from "@/types";
import {
    handleCanvasClick,
    handleCanvasDoubleClick,
    handleCanvasDragEnd,
    handleCanvasDragMove,
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleCanvasMouseUp,
    handleCanvasTransformEnd,
    handleCanvasZoom,
    handleResize,
    handleTransform,
    initializeKonva,
} from "@/utils/canvas";
import { handleKeyDown } from "@/utils/key-event";
import { socket } from "@/utils/socket";
import Konva from "konva";
import { useCallback, useEffect, useRef } from "react";
import { useThrottledCallback } from "use-debounce";

export type BuildRecords = {
    type: Action;
    shapes: Konva.Shape[];
    prevRecord?: ShapeEvent[];
};

export function useCanvas({ room }: { room: string | null }) {
    const { createEvent } = useShapesStore();
    const { buildRecord } = useRecordStore();
    const { setTool, setZoom, setCurrentObject } = useCanvasStore();

    const stageRef = useRef<Konva.Stage | null>(null);
    const layerRef = useRef<Konva.Layer | null>(null);
    const srRef = useRef<Konva.Rect | null>(null);
    const trRef = useRef<Konva.Transformer | null>(null);
    const a1Ref = useRef<Konva.Circle | null>(null);
    const a2Ref = useRef<Konva.Circle | null>(null);

    const isEditing = useRef<boolean>(false);
    const shapeRef = useRef<Konva.Shape | null>(null);

    const selectedToolRef = useRef<Tool>("select");
    const startPointRef = useRef<{ x: number; y: number } | null>(null);
    const deleteObjectRef = useRef<Map<string, Konva.Shape> | null>(null);
    const prevRecordRef = useRef<ShapeEvent[] | null>(null);

    const throttledSyncShape = useThrottledCallback((event: ShapeEvent) => {
        createEvent(event);

        if (socket.connected && room) {
            socket.emit("create:event", { room, event });
        }
    }, 50);

    const handleBuildRecords = useCallback(({ type, shapes, prevRecord }: BuildRecords) => {
        let event: ShapeEvent[] = [];
        let inverseEvent: ShapeEvent[] = [];
        switch (type) {
            case "CREATE":
                event = shapes.map((shape) => {
                    return {
                        type,
                        shapeId: shape.id(),
                        shapeData: shape.toObject(),
                    };
                });
                inverseEvent = shapes.map((shape) => {
                    return {
                        type: "DELETE",
                        shapeId: shape.id(),
                        shapeData: null,
                    };
                });
                break;
            case "UPDATE":
                event = shapes.map((shape) => {
                    return {
                        type,
                        shapeId: shape.id(),
                        shapeData: shape.toObject(),
                    };
                });
                if (prevRecord) {
                    inverseEvent = prevRecord;
                } else {
                    inverseEvent = shapes.map((shape) => {
                        return {
                            type: "UPDATE",
                            shapeId: shape.id(),
                            shapeData: shape.toObject(),
                        };
                    });
                }
                break;
            case "DELETE":
                event = shapes.map((shape) => {
                    return {
                        type,
                        shapeId: shape.id(),
                        shapeData: null,
                    };
                });
                inverseEvent = shapes.map((shape) => {
                    return {
                        type: "CREATE",
                        shapeId: shape.id(),
                        shapeData: shape.toObject(),
                    };
                });
                break;
        }

        if (event.length > 0 && inverseEvent.length > 0) {
            buildRecord(event, inverseEvent);
        }
    }, []);

    useToolActions({ stageRef, layerRef, selectedToolRef, throttledSyncShape, handleBuildRecords });
    const itemActions = useItemActions({ stageRef, layerRef, trRef, a1Ref, a2Ref, throttledSyncShape, handleBuildRecords });
    const viewActions = useViewActions({ stageRef, layerRef, room });

    const throttledMouseMove = useThrottledCallback((e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
        const stage = stageRef.current;
        const sr = srRef.current;
        if (!stage || !sr) return;

        handleCanvasMouseMove({
            e,
            stage,
            sr,
            startPointRef,
            selectedToolRef,
            shapeRef,
            deleteObjectRef,
            throttledSyncShape,
        });
    }, 16);

    const throttledDragMove = useThrottledCallback((e: Konva.KonvaEventObject<DragEvent>) => {
        const stage = stageRef.current;
        const layer = layerRef.current;
        const a1 = a1Ref.current;
        const a2 = a2Ref.current;
        if (!stage || !layer || !a1 || !a2) return;

        handleCanvasDragMove({
            e,
            stage,
            layer,
            a1,
            a2,
            throttledSyncShape,
        });
    }, 16);

    const throttledTransform = useThrottledCallback((e: Konva.KonvaEventObject<Konva.Transformer>) => {
        handleTransform({
            e,
            throttledSyncShape,
        });
    }, 16);

    const throttledZoom = useThrottledCallback((options: Konva.KonvaEventObject<WheelEvent>) => {
        const stage = stageRef.current;
        if (!stage) return;

        handleCanvasZoom({
            options,
            stage,
            setZoom,
        });
    }, 16);

    const throttledResize = useThrottledCallback(() => {
        const stage = stageRef.current;
        if (!stage) return;

        handleResize({ stage });
    }, 100);

    const throttledKeyDown = useThrottledCallback((e: KeyboardEvent) => {
        const stage = stageRef.current;
        if (!stage) return;

        handleKeyDown({
            e,
            stage,
            isEditing,
            setTool,
            ...itemActions,
            ...viewActions,
        });
    }, 50);

    useEffect(() => {
        const konva = initializeKonva({ stageRef, layerRef, srRef, trRef, a1Ref, a2Ref });

        konva.stage.on("mousedown touchstart", (e) => {
            handleCanvasMouseDown({
                e,
                stage: konva.stage,
                layer: konva.layer,
                sr: konva.sr,
                startPointRef,
                selectedToolRef,
                shapeRef,
                deleteObjectRef,
                throttledSyncShape,
            });
        });

        konva.stage.on("mousemove touchmove", throttledMouseMove);

        konva.stage.on("mouseup touchend", (e) => {
            handleCanvasMouseUp({
                e,
                ...konva,
                startPointRef,
                selectedToolRef,
                shapeRef,
                deleteObjectRef,
                setTool,
                setCurrentObject,
                throttledSyncShape,
                handleBuildRecords,
            });
        });

        konva.stage.on("click tap", (e) => {
            handleCanvasClick({
                e,
                tr: konva.tr,
                a1: konva.a1,
                a2: konva.a2,
                setCurrentObject,
            });
        });

        konva.stage.on("dblclick dbltap", (e) => {
            handleCanvasDoubleClick({
                e,
                stage: konva.stage,
                tr: konva.tr,
                isEditing,
                throttledSyncShape,
                handleBuildRecords,
            });
        });

        konva.stage.on("dragstart", (e) => {
            const node = e.target;
            const layer = konva.layer;

            if (node.name() === "Anchor_1") {
                const shape = layer.findOne(`#${node.getAttr("shapeId")}`);
                if (shape) {
                    prevRecordRef.current = [
                        {
                            type: "UPDATE",
                            shapeId: shape.id(),
                            shapeData: shape.toObject(),
                        },
                    ];
                }
            }

            if (node.name() === "Anchor_2") {
                const shape = layer.findOne(`#${node.getAttr("shapeId")}`);
                if (shape) {
                    prevRecordRef.current = [
                        {
                            type: "UPDATE",
                            shapeId: shape.id(),
                            shapeData: shape.toObject(),
                        },
                    ];
                }
            }

            if (node.id()) {
                prevRecordRef.current = [
                    {
                        type: "UPDATE",
                        shapeId: node.id(),
                        shapeData: node.toObject(),
                    },
                ];
            }

            setCurrentObject(null);
        });

        konva.stage.on("dragmove", throttledDragMove);

        konva.stage.on("dragend", (e) => {
            handleCanvasDragEnd({
                e,
                layer: konva.layer,
                tr: konva.tr,
                a1: konva.a1,
                a2: konva.a2,
                prevRecordRef,
                setCurrentObject,
                handleBuildRecords,
            });
        });

        konva.tr.on("transformstart", (e) => {
            const node = e.target;

            if (node.id()) {
                prevRecordRef.current = [
                    {
                        type: "UPDATE",
                        shapeId: node.id(),
                        shapeData: node.toObject(),
                    },
                ];
            }

            setCurrentObject(null);
        });

        konva.tr.on("transform", throttledTransform);

        konva.tr.on("transformend", (e) => {
            handleCanvasTransformEnd({
                e,
                tr: konva.tr,
                a1: konva.a1,
                a2: konva.a2,
                prevRecordRef,
                setCurrentObject,
                handleBuildRecords,
            });
        });

        konva.stage.on("wheel", throttledZoom);

        window.addEventListener("resize", throttledResize);

        window.addEventListener("keyup", (e) => e.keyCode === 32 && setTool("select"));

        window.addEventListener("keydown", throttledKeyDown);

        return () => {
            konva.stage.destroy();
            window.removeEventListener("resize", throttledResize);
            window.removeEventListener("keyup", (e) => e.keyCode === 32 && setTool("select"));
            window.removeEventListener("keydown", throttledKeyDown);

            throttledSyncShape.cancel();
            throttledMouseMove.cancel();
            throttledDragMove.cancel();
            throttledTransform.cancel();
            throttledZoom.cancel();
            throttledResize.cancel();
            throttledKeyDown.cancel();
        };
    }, []);

    return {
        stageRef,
        layerRef,
        isEditing,
        ...itemActions,
        throttledSyncShape,
        ...viewActions,
    };
}
