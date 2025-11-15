import Konva from "konva";
import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { useThrottledCallback } from "use-debounce";
import type { Anchor, Connector, SnapLine, Transformer } from "@/constants/konva";
import type { SnapHelper } from "@/constants/snap-helper";
import type { BuildEvent, ShapeEvent, Tool } from "@/types";
import { NoConnection } from "@/constants/config";
import { Table } from "@/constants/konva";
import { ThrottleHelper } from "@/constants/throttle-helper";
import { useRecordActions } from "@/hooks/useRecordActions";
import { useSessionActions } from "@/hooks/useSessionActions";
import { useShapesActions } from "@/hooks/useShapesActions";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import {
    handleAnchorDragEnd,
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
import { syncDbShape } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { getLayer, getOverlayNode, getTNode, setTransformer } from "@/utils/utils";

type TCanvasMouseMove = {
    e: Konva.KonvaEventObject<PointerEvent>;
    stage: Konva.Stage;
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
};

type TWindowKeyDown = {
    e: KeyboardEvent;
    stage: Konva.Stage | null;
};

type CanvasContextType = {
    roomRef: React.RefObject<string | null>;
    stageRef: React.RefObject<Konva.Stage | null>;
    connectorRef: React.RefObject<Connector | null>;
    isEditing: React.RefObject<boolean>;
    selectedToolRef: React.RefObject<Tool>;
    resetCanvas: () => void;
} & ReturnType<typeof useRecordActions> &
    ReturnType<typeof useShapesActions> &
    ReturnType<typeof useSessionActions>;

export const CanvasContext = createContext<CanvasContextType | null>(null);

export const CanvasProvider = ({ children }: React.PropsWithChildren) => {
    const setTool = useCanvasStore((state) => state.setTool);
    const setZoom = useCanvasStore((state) => state.setZoom);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);

    const stageRef = useRef<Konva.Stage | null>(null);
    const animationRef = useRef<Konva.Animation | null>(null);
    const connectorRef = useRef<Connector | null>(null);

    const roomRef = useRef<string | null>(null);
    const isEditing = useRef<boolean>(false);
    const startPointRef = useRef<{ x: number; y: number } | null>(null);
    const selectedToolRef = useRef<Tool>("select");

    const selectedShapesRef = useRef<Array<Konva.Shape | Konva.Group>>([]);
    const erasableShapesRef = useRef<Map<string, Konva.Shape | Konva.Group> | null>(null);

    const prevRecordRef = useRef<Array<ShapeEvent>>([]);
    const snapHelperRef = useRef<SnapHelper | null>(null);

    const throttleHelperRef = useRef<ThrottleHelper | null>(null);

    useEffect(() => {
        throttleHelperRef.current = new ThrottleHelper((event: ShapeEvent) => {
            delete event.shapeData.attrs.listening;

            syncDbShape({ event });

            const room = roomRef.current;
            if (socket.connected && room) {
                socket.emit("create:event", { room, event });
            }
        }, 50);

        return () => {
            throttleHelperRef.current?.cleanup();
        };
    }, []);

    const throttleSyncShape = useCallback(({ type, shape }: BuildEvent) => {
        if (shape.id()) {
            const event = {
                type,
                shapeId: shape.id(),
                shapeData: shape.toObject(),
                ...(type === "CREATE" && shape instanceof Table ? { childData: shape.toChildren() } : {}),
            };

            throttleHelperRef.current?.execute(event);
        }
    }, []);

    const recordActions = useRecordActions({ roomRef, stageRef, connectorRef, selectedToolRef });

    const shapesActions = useShapesActions({
        stageRef,
        connectorRef,
        selectedToolRef,
        throttleSyncShape,
        handleBuildRecord: recordActions.handleBuildRecord,
    });

    const sessionActions = useSessionActions({ roomRef, stageRef, animationRef });

    const throttledMouseMove = useThrottledCallback(({ e, stage, sr }: TCanvasMouseMove) => {
        handleCanvasMouseMove({
            e,
            stage,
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
            snapHelperRef,
            throttleSyncShape,
        });
    }, 16);

    const throttledAnchorDrag = useThrottledCallback(({ e, ar, sl }: TAnchorDragMove) => {
        handleAnchorDragMove({
            e,
            ar,
            sl,
            snapHelperRef,
            throttleSyncShape,
        });
    }, 16);

    const throttledWheel = useThrottledCallback(({ e, stage }: TCanvasZoom) => {
        handleCanvasWheel({
            e,
            stage,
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
        sessionActions.resetSession();

        getLayer(stage, "Content").destroyChildren();
        getLayer(stage, "Animate").destroyChildren();
        animation.stop();

        setTransformer(tr, ar, [], setSelectedNode);
    }, []);

    useEffect(() => {
        const konva = initializeKonva({
            stageRef,
            animationRef,
            connectorRef,
        });

        konva.stage.on("mousedown touchstart", (e) => {
            handleCanvasMouseDown({
                e,
                stage: konva.stage,
                layer: konva.layer,
                connector: konva.connector,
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
            throttledMouseMove({
                e,
                stage: konva.stage,
                sr: konva.sr,
            });
        });

        konva.stage.on("mouseup touchend", () => {
            handleCanvasMouseUp({
                stage: konva.stage,
                connector: konva.connector,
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

            if (e.target instanceof Konva.Stage || NoConnection.has(e.target.className)) {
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
                prevRecordRef,
                setSelectedNode,
            });
        });

        konva.stage.on("editor:input", (e) => {
            handleCanvasEditorInput({
                e,
                isEditing,
                throttleSyncShape,
            });
        });

        konva.stage.on("editor:close", (e) => {
            handleCanvasEditorClose({
                e,
                tr: konva.tr,
                ar: konva.ar,
                isEditing,
                prevRecordRef,
                setSelectedNode,
                throttleSyncShape,
                handleBuildRecord: recordActions.handleBuildRecord,
            });
        });

        konva.stage.on("create:connection", (e: any) => {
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
                prevRecordRef,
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
                connector: konva.connector,
                ar: konva.ar,
                sl: konva.sl,
                selectedShapesRef,
                prevRecordRef,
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
                prevRecordRef,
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
                connector: konva.connector,
                ar: konva.ar,
                sl: konva.sl,
                selectedShapesRef,
                prevRecordRef,
                snapHelperRef,
                setSelectedNode,
                handleBuildRecord: recordActions.handleBuildRecord,
            });
        });

        konva.ar.on("anchor:dragstart", () => {
            handleAnchorDragStart({
                stage: konva.stage,
                connector: konva.connector,
                ar: konva.ar,
                prevRecordRef,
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
            handleAnchorDragEnd({
                connector: konva.connector,
                ar: konva.ar,
                sl: konva.sl,
                prevRecordRef,
                snapHelperRef,
                setSelectedNode,
                handleBuildRecord: recordActions.handleBuildRecord,
            });
        });

        konva.stage.on("wheel", (e) => {
            e.evt.preventDefault();
            throttledWheel({ e, stage: konva.stage });
        });

        konva.stage.on("scaleXChange", (e: any) => {
            setSelectedNode(null);
            konva.ar.updateStyle();
            konva.cp.updateStyle();
            setZoom(Math.round(e.newVal * 100));
        });

        window.addEventListener("resize", () => throttledResize(konva.stage));
        window.addEventListener("keydown", (e) => throttledKeyDown({ e, stage: konva.stage }));

        return () => {
            konva.stage.destroy();
            window.removeEventListener("resize", () => throttledResize(null));
            window.removeEventListener("keydown", (e) => throttledKeyDown({ e, stage: null }));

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
        connectorRef,
        isEditing,
        selectedToolRef,
        resetCanvas,
        ...recordActions,
        ...shapesActions,
        ...sessionActions,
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
