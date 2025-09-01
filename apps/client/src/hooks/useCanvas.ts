import { useCanvasState } from "@/stores/canvas/useCanvasState";
import { useEventStore } from "@/stores/canvas/useEventStore";
import type { Tool } from "@/types";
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
    initializeKonva,
} from "@/utils/canvas";
import { handleKeyDown } from "@/utils/key-event";
import Konva from "konva";
import { useEffect, useRef } from "react";
import { useThrottledCallback } from "use-debounce";
import { useItemActions } from "./useItemActions";
import { useViewActions } from "./useViewActions";

export function useCanvas() {
    const { createEvent } = useEventStore();
    const { setTool, setZoom, setCurrentObject } = useCanvasState();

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

    const itemActions = useItemActions({ stageRef, layerRef, trRef, a1Ref, a2Ref });
    const viewActions = useViewActions({ stageRef });

    const throttledMouseMove = useThrottledCallback((e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
        const stage = stageRef.current;
        const layer = layerRef.current;
        const sr = srRef.current;
        const tr = trRef.current;
        const a1 = a1Ref.current;
        const a2 = a2Ref.current;
        if (!stage || !layer || !sr || !tr || !a1 || !a2) return;

        handleCanvasMouseMove({
            e,
            stage,
            layer,
            sr,
            tr,
            a1,
            a2,
            startPointRef,
            selectedToolRef,
            shapeRef,
            deleteObjectRef,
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
                ...konva,
                startPointRef,
                selectedToolRef,
                shapeRef,
                deleteObjectRef,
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
                createEvent,
                setCurrentObject,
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
                layer: konva.layer,
                tr: konva.tr,
                isEditing,
                createEvent,
            });
        });

        konva.stage.on("dragstart", () => {
            setCurrentObject(null);
        });

        konva.stage.on("dragmove", throttledDragMove);

        konva.stage.on("dragend", (e) => {
            handleCanvasDragEnd({
                e,
                stage: konva.stage,
                layer: konva.layer,
                createEvent,
                setCurrentObject,
            });
        });

        konva.tr.on("transformstart", () => {
            setCurrentObject(null);
        });

        konva.tr.on("transformend", (e) => {
            handleCanvasTransformEnd({
                e,
                createEvent,
                setCurrentObject,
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

            throttledMouseMove.cancel();
            throttledDragMove.cancel();
            throttledZoom.cancel();
            throttledResize.cancel();
            throttledKeyDown.cancel();
        };
    }, [
        throttledMouseMove,
        throttledDragMove,
        throttledZoom,
        throttledResize,
        throttledKeyDown,
        createEvent,
        setTool,
        setZoom,
        setCurrentObject,
    ]);

    return { stageRef, selectedToolRef, ...itemActions, ...viewActions };
}
