import Konva from "konva";
import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { useThrottledCallback } from "use-debounce";
import type { ConnectorHelper } from "@/constants/connector-helper";
import type { Anchor, Transformer } from "@/constants/konva";
import type { ActiveSnap, Connection, NodePoints, ShapeEvent, Tool } from "@/types";
import { SpeedTracker } from "@/constants/speed-tracker";
import { ThrottleHelper } from "@/constants/throttle-helper";
import { useRecordActions } from "@/hooks/useRecordActions";
import { useShapesActions } from "@/hooks/useShapesActions";
import { useVideoChat } from "@/hooks/useVideoChat";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import {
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
    handleCanvasZoom,
    handleResize,
    handleTransform,
    initializeKonva,
} from "@/utils/canvas";
import { handleKeyDown } from "@/utils/key-event";
import { delShape, setShape } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { setTransformer } from "@/utils/utils";

type TCanvasMouseMove = {
    e: Konva.KonvaEventObject<PointerEvent>;
    stage: Konva.Stage;
    sr: Konva.Rect;
};

type TCanvasDragMove = {
    e: Konva.KonvaEventObject<any>;
    connector: ConnectorHelper;
    stage: Konva.Stage;
    ar: Anchor;
    vL: Konva.Line;
    hL: Konva.Line;
};

type TCanvasTransform = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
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
    controlLayerRef: React.RefObject<Konva.Layer | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    sessionLayerRef: React.RefObject<Konva.Layer | null>;
    trRef: React.RefObject<Transformer | null>;
    arRef: React.RefObject<Anchor | null>;
    isEditing: React.RefObject<boolean>;
    selectedToolRef: React.RefObject<Tool>;
    resetCanvas: () => void;
} & ReturnType<typeof useRecordActions> &
    ReturnType<typeof useShapesActions> &
    ReturnType<typeof useVideoChat>;

export const CanvasContext = createContext<CanvasContextType | null>(null);

export const CanvasProvider = ({ children }: React.PropsWithChildren) => {
    const setTool = useCanvasStore((state) => state.setTool);
    const setZoom = useCanvasStore((state) => state.setZoom);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);

    const roomRef = useRef<string | null>(null);
    const stageRef = useRef<Konva.Stage | null>(null);
    const controlLayerRef = useRef<Konva.Layer | null>(null);
    const contentLayerRef = useRef<Konva.Layer | null>(null);
    const sessionLayerRef = useRef<Konva.Layer | null>(null);
    const animationRef = useRef<Konva.Animation | null>(null);
    const trRef = useRef<Transformer | null>(null);
    const arRef = useRef<Anchor | null>(null);

    const isEditing = useRef<boolean>(false);
    const startPointRef = useRef<{ x: number; y: number } | null>(null);
    const selectedToolRef = useRef<Tool>("select");

    const dragstopShapesRef = useRef<Array<Konva.Shape>>([]);
    const selectedShapesRef = useRef<Array<Konva.Shape>>([]);
    const erasableShapesRef = useRef<Map<string, Konva.Shape> | null>(null);

    const prevRecordRef = useRef<Array<ShapeEvent>>([]);
    const nodePointsRef = useRef<NodePoints | null>(null);
    const speedTrackerRef = useRef<SpeedTracker>(new SpeedTracker());
    const activeSnapRef = useRef<ActiveSnap | null>(null);
    const connectionRef = useRef<Connection | null>(null);

    const throttleHelperRef = useRef<ThrottleHelper | null>(null);

    useEffect(() => {
        throttleHelperRef.current = new ThrottleHelper((event: ShapeEvent) => {
            if (event.type === "DELETE") {
                delShape(event.shapeId);
            } else {
                setShape(event.shapeId, event.shapeData);
            }

            const room = roomRef.current;
            if (socket.connected && room) {
                socket.emit("create:event", { room, event });
            }
        }, 50);

        return () => {
            throttleHelperRef.current?.cleanup();
        };
    }, []);

    const throttleSyncShape = useCallback((event: ShapeEvent) => {
        throttleHelperRef.current?.execute(event);
    }, []);

    const recordActions = useRecordActions({
        roomRef,
        contentLayerRef,
        sessionLayerRef,
        trRef,
        arRef,
    });

    const shapesActions = useShapesActions({
        contentLayerRef,
        trRef,
        arRef,
        throttleSyncShape,
        handleBuildRecord: recordActions.handleBuildRecord,
    });

    const videoChatAction = useVideoChat({ roomRef, sessionLayerRef, animationRef, trRef, arRef });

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

    const throttledDragMove = useThrottledCallback(({ e, connector, stage, ar, vL, hL }: TCanvasDragMove) => {
        handleCanvasDragMove({
            e,
            connector,
            stage,
            ar,
            vL,
            hL,
            selectedShapesRef,
            nodePointsRef,
            speedTrackerRef,
            activeSnapRef,
            connectionRef,
            throttleSyncShape,
        });
    }, 16);

    const throttledTransform = useThrottledCallback(({ e, tr }: TCanvasTransform) => {
        handleTransform({
            e,
            tr,
            selectedShapesRef,
            throttleSyncShape,
        });
    }, 16);

    const throttledZoom = useThrottledCallback(({ e, stage }: TCanvasZoom) => {
        handleCanvasZoom({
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
        const contentLayer = contentLayerRef.current;
        const sessionLayer = sessionLayerRef.current;
        const animation = animationRef.current;
        const tr = trRef.current;
        const ar = arRef.current;

        if (!contentLayer || !sessionLayer || !animation || !tr || !ar) return;

        recordActions.resetRecord();
        videoChatAction.resetVideoChat();

        contentLayer.destroyChildren();
        sessionLayer.destroyChildren();
        animation.stop();

        setTransformer(tr, ar, [], setSelectedNode);
    }, []);

    useEffect(() => {
        const konva = initializeKonva({
            stageRef,
            controlLayerRef,
            contentLayerRef,
            sessionLayerRef,
            animationRef,
            trRef,
            arRef,
        });

        konva.stage.on("pointerdown", (e) => {
            handleCanvasMouseDown({
                e,
                stage: konva.stage,
                layer: konva.contentLayer,
                connector: konva.connector,
                sr: konva.sr,
                cr: konva.cr,
                startPointRef,
                selectedToolRef,
                dragstopShapesRef,
                selectedShapesRef,
                erasableShapesRef,
                throttleSyncShape,
            });
        });

        konva.stage.on("pointermove", (e) => {
            throttledMouseMove({
                e,
                stage: konva.stage,
                sr: konva.sr,
            });
        });

        konva.stage.on("pointerup", (e) => {
            handleCanvasMouseUp({
                e,
                stage: konva.stage,
                contentLayer: konva.contentLayer,
                sessionLayer: konva.sessionLayer,
                connector: konva.connector,
                sr: konva.sr,
                tr: konva.tr,
                ar: konva.ar,
                cr: konva.cr,
                startPointRef,
                selectedToolRef,
                dragstopShapesRef,
                selectedShapesRef,
                erasableShapesRef,
                setTool,
                setSelectedNode,
                throttleSyncShape,
                handleBuildRecord: recordActions.handleBuildRecord,
            });
        });

        konva.stage.on("pointerover", (e) => {
            if (["line", "arrow"].includes(selectedToolRef.current)) {
                if (e.target instanceof Konva.Stage || ["Line", "Arrow"].includes(e.target.className)) {
                    konva.cr.setNode();
                } else {
                    konva.cr.setNode(e.target);
                }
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

        konva.stage.on("dragstart", (e) => {
            handleCanvasDragStart({
                e,
                stage: konva.stage,
                contentLayer: konva.contentLayer,
                sessionLayer: konva.sessionLayer,
                tr: konva.tr,
                ar: konva.ar,
                selectedShapesRef,
                prevRecordRef,
                nodePointsRef,
                setSelectedNode,
            });
        });

        konva.stage.on("dragmove", (e) => {
            throttledDragMove({
                e,
                connector: konva.connector,
                stage: konva.stage,
                ar: konva.ar,
                vL: konva.vL,
                hL: konva.hL,
            });
        });

        konva.stage.on("dragend", () => {
            handleCanvasDragEnd({
                connector: konva.connector,
                tr: konva.tr,
                ar: konva.ar,
                vL: konva.vL,
                hL: konva.hL,
                selectedShapesRef,
                prevRecordRef,
                nodePointsRef,
                speedTrackerRef,
                activeSnapRef,
                connectionRef,
                setSelectedNode,
                handleBuildRecord: recordActions.handleBuildRecord,
            });
        });

        konva.tr.on("transformstart", () => {
            handleCanvasTransformStart({
                tr: konva.tr,
                ar: konva.ar,
                selectedShapesRef,
                prevRecordRef,
                setSelectedNode,
            });
        });

        konva.tr.on("transform", (e) => {
            throttledTransform({
                e,
                tr: konva.tr,
            });
        });

        konva.tr.on("transformend", () => {
            handleCanvasDragEnd({
                connector: konva.connector,
                tr: konva.tr,
                ar: konva.ar,
                vL: konva.vL,
                hL: konva.hL,
                selectedShapesRef,
                prevRecordRef,
                nodePointsRef,
                speedTrackerRef,
                activeSnapRef,
                connectionRef,
                setSelectedNode,
                handleBuildRecord: recordActions.handleBuildRecord,
            });
        });

        konva.stage.on("wheel", (e) => {
            e.evt.preventDefault();
            throttledZoom({ e, stage: konva.stage });
        });

        konva.stage.on("scaleXChange", (e: any) => {
            setSelectedNode(null);
            konva.ar.updateStyle();
            konva.cr.updateStyle();
            setZoom(Math.round(e.newVal * 100));
        });

        window.addEventListener("resize", () => throttledResize(konva.stage));
        window.addEventListener("keyup", (e) => e.key === " " && setTool("select"));
        window.addEventListener("keydown", (e) => throttledKeyDown({ e, stage: konva.stage }));

        return () => {
            konva.stage.destroy();
            window.removeEventListener("resize", () => throttledResize(null));
            window.removeEventListener("keyup", (e) => e.key === " " && setTool("select"));
            window.removeEventListener("keydown", (e) => throttledKeyDown({ e, stage: null }));

            throttledMouseMove.cancel();
            throttledDragMove.cancel();
            throttledTransform.cancel();
            throttledZoom.cancel();
            throttledResize.cancel();
            throttledKeyDown.cancel();

            resetCanvas();
        };
    }, []);

    const value = {
        roomRef,
        stageRef,
        controlLayerRef,
        contentLayerRef,
        sessionLayerRef,
        trRef,
        arRef,
        isEditing,
        selectedToolRef,
        resetCanvas,
        ...recordActions,
        ...shapesActions,
        ...videoChatAction,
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
