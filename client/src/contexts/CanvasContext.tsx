import { Shape } from "@/constants/config";
import type { Anchor, Connection, SnapLine, Transformer } from "@/constants/konva";
import type { SnapHelper } from "@/constants/snap-helper";
import { ThrottleHelper } from "@/constants/throttle-helper";
import { useRecordActions } from "@/hooks/useRecordActions";
import { useShapesActions } from "@/hooks/useShapesActions";
import { useWebcamActions } from "@/hooks/useWebcamActions";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { BuildEvent, ShapeEvent, Tool } from "@/types";
import {
    handleAnchorDragMove,
    handleAnchorDragStart,
    handleCanvasClick,
    handleCanvasDoubleClick,
    handleCanvasDragEnd,
    handleCanvasDragMove,
    handleCanvasDragStart,
    handleCanvasEditorClose,
    handleCanvasEditorInput,
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleCanvasMouseUp,
    handleCanvasTransformStart,
    handleCanvasWheel,
    handleCreateConnection,
    handleResize,
    handleTransform,
    initializeKonva,
} from "@/utils/canvas";
import { handleKeyDown } from "@/utils/key-event";
import { enqueueShapeEvent } from "@/utils/outbox";
import { syncDbShape } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { createEvent, getLayer, getOverlayNode, getTNode, setTransformer } from "@/utils/utils";
import Konva from "konva";
import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { useThrottledCallback } from "use-debounce";

type TCanvasMouseMove = {
    e: Konva.KonvaEventObject<PointerEvent>;
    stage: Konva.Stage;
    pointer: Konva.Vector2d;
    sr: Konva.Rect;
};

type TCanvasDragMove = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
    ar: Anchor;
    sl: SnapLine;
};

type TCanvasTransform = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
    sl: SnapLine;
};

type TAnchorDragMove = {
    e: any;
    ar: Anchor;
    sl: SnapLine;
};

type TCanvasZoom = {
    e: Konva.KonvaEventObject<WheelEvent>;
    stage: Konva.Stage;
    pointer: Konva.Vector2d | null;
};

type TWindowKeyDown = {
    e: KeyboardEvent;
    stage: Konva.Stage | null;
};

type CanvasContextType = {
    roomRef: React.RefObject<string | null>;
    stageRef: React.RefObject<Konva.Stage | null>;
    connectionRef: React.RefObject<Connection | null>;
    isEditing: React.RefObject<boolean>;
    selectedToolRef: React.RefObject<Tool>;
    resetCanvas: () => void;
} & ReturnType<typeof useRecordActions> &
    ReturnType<typeof useShapesActions> &
    ReturnType<typeof useWebcamActions>;

export const CanvasContext = createContext<CanvasContextType | null>(null);

export const CanvasProvider = ({ children }: React.PropsWithChildren) => {
    const setTool = useCanvasStore((state) => state.setTool);
    const setZoom = useCanvasStore((state) => state.setZoom);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);

    const stageRef = useRef<Konva.Stage | null>(null);
    const animationRef = useRef<Konva.Animation | null>(null);
    const connectionRef = useRef<Connection | null>(null);

    const roomRef = useRef<string | null>(null);
    const isEditing = useRef<boolean>(false);
    const startPointRef = useRef<{ x: number; y: number } | null>(null);
    const selectedToolRef = useRef<Tool>("select");

    const selectedShapesRef = useRef<Array<Konva.Shape | Konva.Group>>([]);
    const erasableShapesRef = useRef<Map<string, Konva.Shape | Konva.Group> | null>(null);

    const prevEventsRef = useRef<Array<ShapeEvent>>([]);
    const nextEventsRef = useRef<Array<ShapeEvent>>([]);
    const snapHelperRef = useRef<SnapHelper | null>(null);

    const throttleHelperRef = useRef<ThrottleHelper | null>(null);

    useEffect(() => {
        throttleHelperRef.current = new ThrottleHelper((event: ShapeEvent) => {
            if (event.shapeData.className === Shape.Webcam) return;

            syncDbShape({ event });

            const room = roomRef.current;
            if (room) {
                if (socket.connected) {
                    socket.emit("create:event", { room, event });
                } else {
                    enqueueShapeEvent(room, event);
                }
            }
        }, 50);

        return () => {
            throttleHelperRef.current?.cleanup();
        };
    }, []);

    const throttleSyncShape = useCallback((props: BuildEvent) => {
        if ("type" in props) {
            throttleHelperRef.current?.execute(createEvent(props.type, props.shape));
        } else {
            throttleHelperRef.current?.execute(props.event);
        }
    }, []);

    const recordActions = useRecordActions({ roomRef, stageRef, connectionRef, selectedToolRef });

    const shapesActions = useShapesActions({
        stageRef,
        connectionRef,
        selectedToolRef,
        throttleSyncShape,
        handleBuildRecord: recordActions.handleBuildRecord,
    });

    const webcamActions = useWebcamActions({ stageRef, animationRef });

    const throttledMouseMove = useThrottledCallback(({ e, stage, pointer, sr }: TCanvasMouseMove) => {
        handleCanvasMouseMove({
            e,
            stage,
            pointer,
            sr,
            startPointRef,
            selectedToolRef,
            selectedShapesRef,
            erasableShapesRef,
            throttleSyncShape,
        });
    }, 16);

    const throttledDragMove = useThrottledCallback(({ e, tr, ar, sl }: TCanvasDragMove) => {
        handleCanvasDragMove({
            e,
            tr,
            ar,
            sl,
            selectedShapesRef,
            prevEventsRef,
            nextEventsRef,
            snapHelperRef,
            throttleSyncShape,
        });
    }, 16);

    const throttledTransform = useThrottledCallback(({ e, tr, sl }: TCanvasTransform) => {
        handleTransform({
            e,
            tr,
            sl,
            selectedShapesRef,
            prevEventsRef,
            nextEventsRef,
            snapHelperRef,
            throttleSyncShape,
        });
    }, 16);

    const throttledAnchorDrag = useThrottledCallback(({ e, ar, sl }: TAnchorDragMove) => {
        handleAnchorDragMove({
            e,
            ar,
            sl,
            selectedShapesRef,
            prevEventsRef,
            nextEventsRef,
            snapHelperRef,
            throttleSyncShape,
        });
    }, 16);

    const throttledWheel = useThrottledCallback(({ e, stage, pointer }: TCanvasZoom) => {
        handleCanvasWheel({
            e,
            stage,
            pointer,
        });
    }, 16);

    const throttledResize = useThrottledCallback((stage: Konva.Stage | null) => {
        if (!stage) return;

        handleResize({ stage });
    }, 50);

    const throttledKeyDown = useThrottledCallback(({ e, stage }: TWindowKeyDown) => {
        if (!stage) return;

        handleKeyDown({
            e,
            stage,
            isEditing,
            setTool,
            ...shapesActions,
            applyRecordAction: recordActions.applyRecordAction,
        });
    }, 50);

    const resetCanvas = useCallback(() => {
        const stage = stageRef.current;
        const animation = animationRef.current;
        if (!stage || !animation) return;
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        recordActions.resetRecord();
        webcamActions.stopCamera();

        getLayer(stage, "Content").destroyChildren();
        getLayer(stage, "Animate").destroyChildren();
        animation.stop();

        setTransformer(tr, ar, [], setSelectedNode);
    }, []);

    useEffect(() => {
        const konva = initializeKonva({
            stageRef,
            animationRef,
            connectionRef,
        });

        konva.stage.on("mousedown touchstart", (e) => {
            handleCanvasMouseDown({
                e,
                stage: konva.stage,
                layer: konva.layer,
                connection: konva.connection,
                sr: konva.sr,
                cp: konva.cp,
                isEditing,
                startPointRef,
                selectedToolRef,
                selectedShapesRef,
                erasableShapesRef,
                throttleSyncShape,
            });
        });

        konva.stage.on("mousemove touchmove", (e) => {
            if (!startPointRef.current) return;
            const pointer = konva.stage.getRelativePointerPosition();
            if (!pointer) return;

            throttledMouseMove({
                e,
                stage: konva.stage,
                pointer,
                sr: konva.sr,
            });
        });

        konva.stage.on("mouseup touchend", () => {
            handleCanvasMouseUp({
                stage: konva.stage,
                connection: konva.connection,
                sr: konva.sr,
                tr: konva.tr,
                ar: konva.ar,
                cp: konva.cp,
                startPointRef,
                selectedToolRef,
                selectedShapesRef,
                erasableShapesRef,
                setTool,
                setSelectedNode,
                throttleSyncShape,
                handleBuildRecord: recordActions.handleBuildRecord,
            });
        });

        konva.stage.on("mouseover touchover", (e) => {
            if (!["line", "arrow"].includes(selectedToolRef.current)) return;

            if (e.target instanceof Konva.Stage) {
                konva.cp.setNode();
            } else {
                konva.cp.setNode(getTNode(e.target));
            }
        });

        konva.stage.on("click tap", (e) => {
            handleCanvasClick({
                e,
                tr: konva.tr,
                ar: konva.ar,
                startPointRef,
                setSelectedNode,
            });
        });

        konva.stage.on("dblclick dbltap", (e) => {
            handleCanvasDoubleClick({
                e,
                tr: konva.tr,
                ar: konva.ar,
                isEditing,
                prevEventsRef,
                setSelectedNode,
            });
        });

        konva.stage.on("editor:input", (e) => {
            handleCanvasEditorInput({
                e,
                throttleSyncShape,
            });
        });

        konva.stage.on("editor:close", (e) => {
            handleCanvasEditorClose({
                e,
                tr: konva.tr,
                ar: konva.ar,
                isEditing,
                prevEventsRef,
                setSelectedNode,
                throttleSyncShape,
                handleBuildRecord: recordActions.handleBuildRecord,
            });
        });

        konva.stage.on("create:connection", (e) => {
            handleCreateConnection({
                e,
                roomRef,
            });
        });

        konva.stage.on("dragstart", (e) => {
            handleCanvasDragStart({
                e,
                stage: konva.stage,
                tr: konva.tr,
                ar: konva.ar,
                selectedShapesRef,
                snapHelperRef,
                setSelectedNode,
            });
        });

        konva.stage.on("dragmove", (e) => {
            throttledDragMove({
                e,
                tr: konva.tr,
                ar: konva.ar,
                sl: konva.sl,
            });
        });

        konva.stage.on("dragend", () => {
            handleCanvasDragEnd({
                connection: konva.connection,
                ar: konva.ar,
                sl: konva.sl,
                selectedShapesRef,
                prevEventsRef,
                nextEventsRef,
                snapHelperRef,
                setSelectedNode,
                handleBuildRecord: recordActions.handleBuildRecord,
            });
        });

        konva.tr.on("transformstart", () => {
            handleCanvasTransformStart({
                stage: konva.stage,
                tr: konva.tr,
                ar: konva.ar,
                selectedShapesRef,
                snapHelperRef,
                setSelectedNode,
            });
        });

        konva.tr.on("transform", (e) => {
            throttledTransform({
                e,
                tr: konva.tr,
                sl: konva.sl,
            });
        });

        konva.tr.on("transformend", () => {
            handleCanvasDragEnd({
                connection: konva.connection,
                ar: konva.ar,
                sl: konva.sl,
                selectedShapesRef,
                prevEventsRef,
                nextEventsRef,
                snapHelperRef,
                setSelectedNode,
                handleBuildRecord: recordActions.handleBuildRecord,
            });
        });

        konva.tr.anchorDragBoundFunc((_, newPos) => {
            const snapHelper = snapHelperRef.current;
            if (!snapHelper) return newPos;

            let newX = newPos.x;
            let newY = newPos.y;
            const { x, y } = snapHelper.detectSnapPoints(konva.tr);

            const transform = konva.stage.getAbsoluteTransform().copy();
            const start = transform.point({ x: x.absolute.start || 0, y: y.absolute.start || 0 });
            const end = transform.point({ x: x.absolute.end || 0, y: y.absolute.end || 0 });

            if (start.x && Math.abs(newX - start.x) <= snapHelper.snapTolerance) {
                newX = start.x;
            }
            if (end.x && Math.abs(newX - end.x) <= snapHelper.snapTolerance) {
                newX = end.x;
            }
            if (start.y && Math.abs(newY - start.y) <= snapHelper.snapTolerance) {
                newY = start.y;
            }
            if (end.y && Math.abs(newY - end.y) <= snapHelper.snapTolerance) {
                newY = end.y;
            }

            return { x: newX, y: newY };
        });

        konva.ar.on("anchor:dragstart", () => {
            handleAnchorDragStart({
                stage: konva.stage,
                connection: konva.connection,
                ar: konva.ar,
                selectedShapesRef,
                snapHelperRef,
                setSelectedNode,
            });
        });

        konva.ar.on("anchor:drag", (e) => {
            throttledAnchorDrag({
                e,
                ar: konva.ar,
                sl: konva.sl,
            });
        });

        konva.ar.on("anchor:dragend", () => {
            handleCanvasDragEnd({
                connection: konva.connection,
                ar: konva.ar,
                sl: konva.sl,
                selectedShapesRef,
                prevEventsRef,
                nextEventsRef,
                snapHelperRef,
                setSelectedNode,
                handleBuildRecord: recordActions.handleBuildRecord,
            });
        });

        konva.stage.on("wheel", (e) => {
            e.evt.preventDefault();
            const pointer = konva.stage.getPointerPosition();
            throttledWheel({ e, stage: konva.stage, pointer });
        });

        konva.stage.on("scaleXChange", (e: any) => {
            setSelectedNode(null);
            konva.ar.updateStyle();
            konva.cp.updateStyle();
            setZoom(Math.round(e.newVal * 100));
        });

        const handleResize = () => throttledResize(konva.stage);
        const handleKeyDown = (e: KeyboardEvent) => throttledKeyDown({ e, stage: konva.stage });

        window.addEventListener("resize", handleResize);
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            konva.stage.destroy();
            window.removeEventListener("resize", handleResize);
            window.removeEventListener("keydown", handleKeyDown);

            stageRef.current = null;
            animationRef.current = null;
            connectionRef.current = null;

            throttledMouseMove.cancel();
            throttledDragMove.cancel();
            throttledTransform.cancel();
            throttledAnchorDrag.cancel();
            throttledWheel.cancel();
            throttledResize.cancel();
            throttledKeyDown.cancel();
        };
    }, []);

    const value = {
        roomRef,
        stageRef,
        connectionRef,
        isEditing,
        selectedToolRef,
        resetCanvas,
        ...recordActions,
        ...shapesActions,
        ...webcamActions,
    };
    return (
        <CanvasContext.Provider value={value}>
            <div id="canvas" />
            {children}
        </CanvasContext.Provider>
    );
};

export const useCanvas = () => {
    const context = useContext(CanvasContext);
    if (!context) {
        throw new Error("useCanvas must be used within a CanvasProvider");
    }
    return context;
};

export const withCanvas = <T extends object>(Component: React.ComponentType<T>): React.FC<T> => {
    const WrappedComponent: React.FC<T> = (props) => {
        return (
            <CanvasProvider>
                <Component {...props} />
            </CanvasProvider>
        );
    };

    WrappedComponent.displayName = `withCanvas(${Component.displayName || Component.name || "Component"})`;

    return WrappedComponent;
};
