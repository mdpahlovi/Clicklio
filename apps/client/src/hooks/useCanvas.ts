import { useItemActions } from "@/hooks/useItemActions";
import { useToolActions } from "@/hooks/useToolActions";
import { useViewActions } from "@/hooks/useViewActions";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useRecordStore } from "@/stores/canvas/useRecordStore";
import type { Action, ShapeEvent, Tool } from "@/types";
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

type TCanvasMouseMove = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    sr: Konva.Rect;
};

type TCanvasDragMove = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    a1: Konva.Circle;
    a2: Konva.Circle;
};

type TCanvasTransform = {
    e: Konva.KonvaEventObject<any>;
};

type TCanvasZoom = {
    e: Konva.KonvaEventObject<WheelEvent>;
    stage: Konva.Stage;
};

type TWindowKeyDown = {
    e: KeyboardEvent;
    stage: Konva.Stage | null;
};

export function useCanvas({ room }: { room: string | null }) {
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

        if (event.length && inverseEvent.length && event.length === inverseEvent.length) {
            buildRecord(event, inverseEvent);
        }
    }, []);

    useToolActions({ stageRef, layerRef, selectedToolRef, throttledSyncShape, handleBuildRecords });
    const itemActions = useItemActions({ stageRef, layerRef, trRef, a1Ref, a2Ref, throttledSyncShape, handleBuildRecords });
    const viewActions = useViewActions({ stageRef, layerRef, room });

    const throttledMouseMove = useThrottledCallback(({ e, stage, sr }: TCanvasMouseMove) => {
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

    const throttledDragMove = useThrottledCallback(({ e, stage, layer, a1, a2 }: TCanvasDragMove) => {
        handleCanvasDragMove({
            e,
            stage,
            layer,
            a1,
            a2,
            throttledSyncShape,
        });
    }, 16);

    const throttledTransform = useThrottledCallback(({ e }: TCanvasTransform) => {
        handleTransform({
            e,
            throttledSyncShape,
        });
    }, 16);

    const throttledZoom = useThrottledCallback(({ e, stage }: TCanvasZoom) => {
        handleCanvasZoom({
            e,
            stage,
            setZoom,
        });
    }, 16);

    const throttledResize = useThrottledCallback((stage: Konva.Stage | null) => {
        if (!stage) return;

        handleResize({ stage });
    }, 100);

    const throttledKeyDown = useThrottledCallback(({ e, stage }: TWindowKeyDown) => {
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

        konva.stage.on("mousemove touchmove", (e) => {
            throttledMouseMove({
                e,
                stage: konva.stage,
                sr: konva.sr,
            });
        });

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

        konva.stage.on("dragmove", (e) => {
            throttledDragMove({
                e,
                stage: konva.stage,
                layer: konva.layer,
                a1: konva.a1,
                a2: konva.a2,
            });
        });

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

        konva.tr.on("transform", (e) => throttledTransform({ e }));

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

        konva.stage.on("wheel", (e) => throttledZoom({ e, stage: konva.stage }));

        window.addEventListener("resize", () => throttledResize(konva.stage));
        window.addEventListener("keyup", (e) => e.keyCode === 32 && setTool("select"));
        window.addEventListener("keydown", (e) => throttledKeyDown({ e, stage: konva.stage }));

        return () => {
            konva.stage.destroy();
            window.removeEventListener("resize", () => throttledResize(null));
            window.removeEventListener("keyup", (e) => e.keyCode === 32 && setTool("select"));
            window.removeEventListener("keydown", (e) => throttledKeyDown({ e, stage: null }));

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
