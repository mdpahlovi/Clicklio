import { ThrottleManager } from "@/constants/throttle-manager";
import { useItemActions } from "@/hooks/useItemActions";
import { useToolActions } from "@/hooks/useToolActions";
import { useViewActions } from "@/hooks/useViewActions";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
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
    const { setTool, setZoom, setCurrentObject } = useCanvasStore();

    const stageRef = useRef<Konva.Stage | null>(null);
    const controlLayerRef = useRef<Konva.Layer | null>(null);
    const contentLayerRef = useRef<Konva.Layer | null>(null);

    const isEditing = useRef<boolean>(false);
    const shapeRef = useRef<Konva.Shape | null>(null);

    const hasDraggedRef = useRef<boolean>(false);
    const selectedToolRef = useRef<Tool>("select");
    const startPointRef = useRef<{ x: number; y: number } | null>(null);
    const deleteObjectRef = useRef<Map<string, Konva.Shape> | null>(null);
    const prevRecordRef = useRef<ShapeEvent[] | null>(null);

    const throttleManagerRef = useRef<ThrottleManager | null>(null);

    useEffect(() => {
        throttleManagerRef.current = new ThrottleManager((event: ShapeEvent) => {
            if (socket.connected && room) {
                socket.emit("create:event", { room, event });
            }
        }, 50);

        return () => {
            throttleManagerRef.current?.cancel();
        };
    }, [room]);

    const throttledSyncShape = useCallback((event: ShapeEvent) => {
        throttleManagerRef.current?.execute(event);
    }, []);

    const { handleBuildRecord, ...viewActions } = useViewActions({ stageRef, controlLayerRef, contentLayerRef, room });

    useToolActions({ stageRef, contentLayerRef, selectedToolRef, throttledSyncShape, handleBuildRecord });
    const itemActions = useItemActions({ stageRef, controlLayerRef, contentLayerRef, throttledSyncShape, handleBuildRecord });

    const throttledMouseMove = useThrottledCallback(({ e, stage, sr }: TCanvasMouseMove) => {
        handleCanvasMouseMove({
            e,
            stage,
            sr,
            hasDraggedRef,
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
        const konva = initializeKonva({ stageRef, controlLayerRef, contentLayerRef });

        konva.stage.on("mousedown touchstart", (e) => {
            handleCanvasMouseDown({
                e,
                stage: konva.stage,
                layer: konva.layer,
                sr: konva.sr,
                hasDraggedRef,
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
                handleBuildRecord,
            });
        });

        konva.stage.on("click tap", (e) => {
            handleCanvasClick({
                e,
                tr: konva.tr,
                a1: konva.a1,
                a2: konva.a2,
                hasDraggedRef,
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
                handleBuildRecord,
            });
        });

        konva.stage.on("dragstart", (e) => {
            const node = e.target;
            const layer = konva.layer;

            if (node.name().includes("Anchor_")) {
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
            } else if (node.id()) {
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
                prevRecordRef,
                setCurrentObject,
                handleBuildRecord,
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
                prevRecordRef,
                setCurrentObject,
                handleBuildRecord,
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
        controlLayerRef,
        contentLayerRef,
        isEditing,
        ...itemActions,
        throttledSyncShape,
        ...viewActions,
    };
}
