import Konva from "konva";
import type {
    AnchorDragEnd,
    AnchorDragMove,
    AnchorDragStart,
    CanvasClick,
    CanvasDoubleClick,
    CanvasDragEnd,
    CanvasDragMove,
    CanvasDragStart,
    CanvasEditorClose,
    CanvasEditorInput,
    CanvasMouseDown,
    CanvasMouseMove,
    CanvasMouseUp,
    CanvasTransform,
    CanvasTransformStart,
    CanvasZoom,
    ConnectionEvent,
    InitializeKonva,
    RenderShape,
} from "@/types";
import { selectRectConfig } from "@/constants";
import { ForceRender, NoClipboard, defaultAttrs } from "@/constants/config";
import { Anchor, ConnectionPoint, Connector, Freehand, GridView, Note, SnapLine, Text, Transformer } from "@/constants/konva";
import { SnapHelper } from "@/constants/snap-helper";
import { createSpecificShape, updateSpecificShape } from "@/utils/shapes";
import { syncDbConnection } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { getCanvasNodes, getLayer, getNodes, round, setTransformer } from "@/utils/utils";

export const initializeKonva = ({ stageRef, animationRef, connectorRef, trRef, arRef }: InitializeKonva) => {
    const stage = new Konva.Stage({
        container: "canvas",
        width: window.innerWidth,
        height: window.innerHeight,
    });

    const underlayLayer = new Konva.Layer();
    const contentLayer = new Konva.Layer();
    const animateLayer = new Konva.Layer();
    const overlayLayer = new Konva.Layer();
    const animation = new Konva.Animation(() => {}, animateLayer);
    const connector = new Connector(stage);

    const gv = new GridView();
    const sr = new Konva.Rect(selectRectConfig);
    const tr = new Transformer();
    const ar = new Anchor();
    const cp = new ConnectionPoint();
    const sl = new SnapLine();

    stageRef.current = stage;
    animationRef.current = animation;
    connectorRef.current = connector;
    trRef.current = tr;
    arRef.current = ar;

    stage.add(underlayLayer, contentLayer, animateLayer, overlayLayer);
    underlayLayer.add(gv);
    overlayLayer.add(tr);
    overlayLayer.add(ar);
    overlayLayer.add(cp);
    overlayLayer.add(sl);
    overlayLayer.add(sr);

    return { stage, layer: contentLayer, connector, sr, tr, ar, cp, sl };
};

export const handleCanvasMouseDown = ({
    e,
    stage,
    layer,
    connector,
    sr,
    cp,
    startPointRef,
    selectedToolRef,
    selectedShapesRef,
    erasableShapesRef,
    throttleSyncShape,
}: CanvasMouseDown) => {
    const pointer = stage.getRelativePointerPosition();
    if (!pointer) return;

    startPointRef.current = pointer;

    if (selectedToolRef.current === "panning") {
        stage.draggable(true);
        stage.container().style.cursor = "grabbing";
        return;
    }

    if (selectedToolRef.current === "select") {
        if (!(e.target instanceof Konva.Stage)) return;

        sr.setAttrs({
            x: pointer.x,
            y: pointer.y,
            width: 1,
            height: 1,
            visible: true,
        });

        return;
    }

    e.target.stopDrag();

    if (selectedToolRef.current === "eraser" && erasableShapesRef.current === null) {
        erasableShapesRef.current = new Map<string, Konva.Shape>();
        return;
    }

    const shape = createSpecificShape(selectedToolRef.current, pointer, e.evt.pressure) || null;
    if (shape) {
        layer.add(shape);

        selectedShapesRef.current = [shape];

        const shapeId = shape.id();
        const shapeData = shape.toObject();
        shapeData.attrs.listening = true;
        throttleSyncShape({
            type: "CREATE",
            shapeId,
            shapeData,
        });

        const connection = cp.getConnectionShape();
        if (connection) {
            connector.setConnection(shape, { source: connection });
        }
    }
};

export const handleCanvasMouseMove = ({
    e,
    stage,
    sr,
    startPointRef,
    selectedToolRef,
    selectedShapesRef,
    erasableShapesRef,
    throttleSyncShape,
}: CanvasMouseMove) => {
    const pointer = stage.getRelativePointerPosition();
    if (!pointer || !startPointRef.current) return;

    if (selectedToolRef.current === "panning") {
        return;
    }

    if (selectedToolRef.current === "select") {
        if (!sr.width() && !sr.height()) return;

        sr.setAttrs({
            x: Math.min(startPointRef.current.x, pointer.x),
            y: Math.min(startPointRef.current.y, pointer.y),
            width: Math.abs(pointer.x - startPointRef.current.x),
            height: Math.abs(pointer.y - startPointRef.current.y),
            strokeWidth: 1 / stage.scaleX(),
        });

        return;
    }

    if (selectedToolRef.current === "eraser" && erasableShapesRef.current !== null) {
        if (e.target instanceof Konva.Stage) return;

        if (!NoClipboard.has(e.target.className) && e.target.id()) {
            e.target.opacity(0.5);
            erasableShapesRef.current.set(e.target.id(), e.target);
            throttleSyncShape({
                type: "UPDATE",
                shapeId: e.target.id(),
                shapeData: e.target.toObject(),
            });
        }
        return;
    }

    if (selectedShapesRef.current.length) {
        const shape = selectedShapesRef.current[0];
        updateSpecificShape(selectedToolRef.current, startPointRef.current, pointer, shape, e.evt.shiftKey);

        const shapeId = shape.id();
        const shapeData = shape.toObject();
        shapeData.attrs.listening = true;
        throttleSyncShape({
            type: "UPDATE",
            shapeId,
            shapeData,
        });
    }
};

export const handleCanvasMouseUp = ({
    stage,
    connector,
    sr,
    tr,
    ar,
    cp,
    startPointRef,
    selectedToolRef,
    selectedShapesRef,
    erasableShapesRef,
    setTool,
    throttleSyncShape,
    handleBuildRecord,
    setSelectedNode,
}: CanvasMouseUp) => {
    const pointer = stage.getRelativePointerPosition();
    if (!pointer || !startPointRef.current) return;

    if (selectedToolRef.current === "panning") {
        stage.draggable(false);
        stage.container().style.cursor = "grab";
        return;
    }

    if (selectedToolRef.current === "select") {
        if (!sr.width() && !sr.height()) return;

        const fltNode = getCanvasNodes(stage).filter((nd) => {
            return Konva.Util.haveIntersection(sr.getClientRect(), nd.getClientRect());
        });

        setTransformer(tr, ar, fltNode, setSelectedNode);
        startPointRef.current = null;

        sr.setAttrs({ width: 0, height: 0, visible: false });
        return;
    }

    const erasableShapes = erasableShapesRef.current;
    if (selectedToolRef.current === "eraser" && erasableShapes !== null) {
        if (erasableShapes.size === 0) return;

        erasableShapes.forEach((shape) => {
            shape.destroy();
            shape.opacity(1);
            connector.destroy(shape);
            throttleSyncShape({
                type: "DELETE",
                shapeId: shape.id(),
                shapeData: null,
            });
        });

        handleBuildRecord({
            kind: "action",
            type: "DELETE",
            shapes: Array.from(erasableShapes.values()),
        });
    }

    if (selectedShapesRef.current.length) {
        const shape = selectedShapesRef.current[0];
        const sRect = shape.getSelfRect();

        if (sRect.width > 10 || sRect.height > 10) {
            const connection = cp.getConnectionShape();
            if (connection) {
                connector.setConnection(shape, { target: connection });
            }

            shape.listening(true);
            handleBuildRecord({
                kind: "action",
                type: "CREATE",
                shapes: [shape],
            });

            if (shape instanceof Freehand) shape.deletePoints();
            if (shape instanceof Text || shape instanceof Note) {
                setTool("select");
                setTransformer(tr, ar, [shape], setSelectedNode);
            }
        } else {
            shape.destroy();
            connector.destroy(shape);
            throttleSyncShape({
                type: "DELETE",
                shapeId: shape.id(),
                shapeData: null,
            });
        }
    }

    startPointRef.current = null;
    selectedShapesRef.current = [];
    erasableShapesRef.current = null;
};

export const handleCanvasClick = ({ e, tr, ar, startPointRef, setSelectedNode }: CanvasClick) => {
    if (!startPointRef.current) return;

    startPointRef.current = null;

    if (e.target instanceof Konva.Stage) {
        setTransformer(tr, ar, [], setSelectedNode);
        return;
    }

    const isMPressed = e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey;
    const isSelected = getNodes(tr, ar).includes(e.target);

    let nodes = [];
    if (!isMPressed) {
        nodes = [e.target];
    } else {
        nodes = getNodes(tr, ar);
        if (isSelected) {
            const index = nodes.indexOf(e.target);
            if (index > -1) nodes.splice(index, 1);
        } else {
            nodes.push(e.target);
        }
    }

    setTransformer(tr, ar, nodes, setSelectedNode);
};

export const handleCanvasDoubleClick = ({ e, tr, ar, isEditing, prevRecordRef, setSelectedNode }: CanvasDoubleClick) => {
    const tNode = e.target;
    if (isEditing.current) return;
    if (!(tNode instanceof Text || tNode instanceof Note)) return;

    setTransformer(tr, ar, [], setSelectedNode);

    if (tNode.id()) {
        prevRecordRef.current.push({
            type: "UPDATE",
            shapeId: tNode.id(),
            shapeData: tNode.toObject(),
        });
    }

    isEditing.current = true;
    tNode._showEditor();
};

export const handleCanvasEditorInput = ({ e, isEditing, throttleSyncShape }: CanvasEditorInput) => {
    const tNode = e.target;
    if (!isEditing.current) return;

    if (tNode.id()) {
        const shapeId = tNode.id();
        const shapeData = tNode.toObject();
        delete shapeData.attrs.visible;
        throttleSyncShape({
            type: "UPDATE",
            shapeId,
            shapeData,
            forceRender: ForceRender.has(tNode.className),
        });
    }
};

export const handleCanvasEditorClose = ({
    e,
    tr,
    ar,
    isEditing,
    prevRecordRef,
    setSelectedNode,
    throttleSyncShape,
    handleBuildRecord,
}: CanvasEditorClose) => {
    const tNode = e.target;
    if (!isEditing.current) return;

    setTransformer(tr, ar, [tNode], setSelectedNode);

    const prevRecord = prevRecordRef.current;
    const nextRecord = [];

    if (e.key === "esc") {
        tNode.setAttr("text", (prevRecord[0].shapeData as any)?.attrs?.text);

        if (tNode.id()) {
            throttleSyncShape({
                type: "UPDATE",
                shapeId: tNode.id(),
                shapeData: tNode.toObject(),
            });
        }
    } else {
        if (tNode.id()) {
            nextRecord.push({
                type: "UPDATE" as const,
                shapeId: tNode.id(),
                shapeData: tNode.toObject(),
            });
        }

        if (prevRecord.length && nextRecord.length) {
            handleBuildRecord({
                kind: "record",
                prevRecord: prevRecord,
                nextRecord: nextRecord,
            });
        }
    }

    isEditing.current = false;
    prevRecordRef.current = [];
};

export const handleCreateConnection = ({ e, roomRef }: { e: any; roomRef: React.RefObject<string | null> }) => {
    const line = e.target?.line;
    const source = e.target?.source || null;
    const target = e.target?.target || null;
    if (!(line instanceof Konva.Line)) return;

    let event: ConnectionEvent;
    if (source || target) {
        event = {
            type: "CREATE",
            connectionId: line.id(),
            connectionData: { lineId: line.id(), source, target },
        };
    } else {
        event = {
            type: "DELETE",
            connectionId: line.id(),
            connectionData: null,
        };
    }

    syncDbConnection({ event });

    const room = roomRef.current;
    if (socket.connected && room) {
        socket.emit("create:connection", { room, event });
    }
};

export const handleCanvasDragStart = ({
    e,
    stage,
    connector,
    tr,
    ar,
    selectedShapesRef,
    prevRecordRef,
    snapHelperRef,
    setSelectedNode,
}: CanvasDragStart) => {
    if (!(e.target instanceof Konva.Shape)) return;
    if (selectedShapesRef.current.length) return;

    const nodes = getNodes(tr, ar);
    const tNode = e.target;

    setSelectedNode(null);
    if (nodes.indexOf(tNode) === -1) {
        nodes.length = 0;
        nodes.push(tNode);
        setTransformer(tr, ar, [tNode]);
    }

    const lines = connector.getConnectionLines(nodes);

    nodes.forEach((node) => {
        selectedShapesRef.current.push(node);

        if (node.id()) {
            prevRecordRef.current.push({
                type: "UPDATE",
                shapeId: node.id(),
                shapeData: node.toObject(),
            });
        }
    });

    snapHelperRef.current = new SnapHelper(stage, nodes, lines);
};

export const handleCanvasDragMove = ({ e, tr, ar, sl, selectedShapesRef, snapHelperRef, throttleSyncShape }: CanvasDragMove) => {
    const shapes = selectedShapesRef.current;
    if (!Object.is(shapes[shapes.length - 1], e.target)) return;

    const snapHelper = snapHelperRef.current;

    if (snapHelper) {
        const sNode = shapes.length > 1 ? tr : shapes[0];

        const { x, y } = snapHelper.detectSnapPoints(sNode);
        shapes.forEach((node) => {
            x.offset.min && node.x(node.x() + x.offset.min);
            y.offset.min && node.y(node.y() + y.offset.min);
        });

        const { snapLines } = snapHelper.detectLinePoints(sNode);
        sl.removeChildren();
        snapLines.forEach((line) => sl.setLine(line));

        ar.setConnection(null);
        const connection = snapHelper.detectConnection(sNode);
        ar.setConnection(connection);
    }

    if (ar.getLine()) {
        ar.forceUpdate();
    }

    shapes.forEach((shape) => {
        if (shape.id()) {
            throttleSyncShape({
                type: "UPDATE",
                shapeId: shape.id(),
                shapeData: shape.toObject(),
            });
        }
    });
};

export const handleCanvasDragEnd = ({
    connector,
    ar,
    sl,
    selectedShapesRef,
    prevRecordRef,
    snapHelperRef,
    setSelectedNode,
    handleBuildRecord,
}: CanvasDragEnd) => {
    if (!selectedShapesRef.current.length) return;

    sl.removeChildren();

    const shapes = selectedShapesRef.current;
    const prevRecord = prevRecordRef.current;
    const nextRecord = [];

    const connection = ar.getConnection();
    if (connection) {
        connector.setConnection(shapes[0], connection);
    }

    for (const shape of shapes) {
        if (shape.id()) {
            nextRecord.push({
                type: "UPDATE" as const,
                shapeId: shape.id(),
                shapeData: shape.toObject(),
            });
        }
    }

    if (prevRecord.length && nextRecord.length) {
        handleBuildRecord({
            kind: "record",
            prevRecord,
            nextRecord,
        });
    }

    selectedShapesRef.current = [];
    prevRecordRef.current = [];
    snapHelperRef.current = null;

    if (shapes.length === 1) setSelectedNode(shapes[0]);
};

export const handleCanvasTransformStart = ({
    stage,
    connector,
    tr,
    ar,
    selectedShapesRef,
    prevRecordRef,
    snapHelperRef,
    setSelectedNode,
}: CanvasTransformStart) => {
    if (selectedShapesRef.current.length) return;

    setSelectedNode(null);

    const nodes = getNodes(tr, ar);
    const lines = connector.getConnectionLines(nodes);

    nodes.forEach((node) => {
        selectedShapesRef.current.push(node);

        if (node.id()) {
            prevRecordRef.current.push({
                type: "UPDATE",
                shapeId: node.id(),
                shapeData: node.toObject(),
            });
        }
    });

    const snapHelper = new SnapHelper(stage, nodes, lines);
    snapHelperRef.current = snapHelper;

    tr.anchorDragBoundFunc((_, newPos) => {
        let newX = newPos.x;
        let newY = newPos.y;
        const { x, y } = snapHelper.detectSnapPoints(tr);

        const transform = stage.getAbsoluteTransform().copy();
        const start = transform.point({ x: x.absolute.start || 0, y: y.absolute.start || 0 });
        const end = transform.point({ x: x.absolute.end || 0, y: y.absolute.end || 0 });

        if (start.y && Math.abs(newY - start.y) <= snapHelper.snapTolerance) {
            newY = start.y;
        }
        if (end.y && Math.abs(newY - end.y) <= snapHelper.snapTolerance) {
            newY = end.y;
        }
        if (start.x && Math.abs(newX - start.x) <= snapHelper.snapTolerance) {
            newX = start.x;
        }
        if (end.x && Math.abs(newX - end.x) <= snapHelper.snapTolerance) {
            newX = end.x;
        }

        return { x: newX, y: newY };
    });
};

export const handleTransform = ({ e, tr, sl, selectedShapesRef, snapHelperRef, throttleSyncShape }: CanvasTransform) => {
    const shapes = selectedShapesRef.current;
    if (!Object.is(shapes[shapes.length - 1], e.target)) return;

    const activeAnchor = tr.getActiveAnchor();
    const snapHelper = snapHelperRef.current;

    shapes.forEach((shape) => {
        if (shape instanceof Konva.Line) {
            const points = shape.points();
            const x = shape.x();
            const y = shape.y();
            const scaleX = shape.scaleX();
            const scaleY = shape.scaleY();

            const updatedPoints = [];
            for (let i = 0; i < points.length; i += 2) {
                const pointX = points[i] * scaleX + x;
                const pointY = points[i + 1] * scaleY + y;

                updatedPoints.push(pointX, pointY);
            }

            shape.setAttrs({
                points: updatedPoints,
                scaleX: 1,
                scaleY: 1,
                x: 0,
                y: 0,
            });
        } else if (shape instanceof Freehand) {
        } else if (shape instanceof Text) {
            if (shapes.length === 1 && activeAnchor?.includes("middle-")) {
                const newWidth = shape.width() * shape.scaleX();

                shape.setAttrs({
                    width: newWidth,
                    scaleX: 1,
                    scaleY: 1,
                });
            } else {
                const newScale = (shape.scaleX() + shape.scaleY()) / 2;

                let newWidth = undefined;
                if (shape.getAttrs().width) {
                    newWidth = shape.width() * shape.scaleX();
                }

                shape.setAttrs({
                    fontSize: shape.fontSize() * newScale,
                    width: newWidth,
                    scaleX: 1,
                    scaleY: 1,
                });
            }
        } else {
            const newWidth = shape.width() * shape.scaleX();
            const newHeight = shape.height() * shape.scaleY();

            shape.setAttrs({
                width: newWidth,
                height: newHeight,
                scaleX: 1,
                scaleY: 1,
            });
        }

        if (shape.id()) {
            throttleSyncShape({
                type: "UPDATE",
                shapeId: shape.id(),
                shapeData: shape.toObject(),
            });
        }
    });

    if (snapHelper) {
        const { xAxis, yAxis } = snapHelper.detectLinePoints(tr);

        sl.removeChildren();

        if (xAxis.start) sl.setLine(xAxis.start);
        if (xAxis.end) sl.setLine(xAxis.end);
        if (yAxis.start) sl.setLine(yAxis.start);
        if (yAxis.end) sl.setLine(yAxis.end);
    }
};

export const handleAnchorDragStart = ({ stage, ar, connector, prevRecordRef, snapHelperRef, setSelectedNode }: AnchorDragStart) => {
    const tNode = ar.getLine();
    if (!tNode) return;

    setSelectedNode(null);

    connector.removeConnection(tNode.id(), ar.getActiveAnchor());

    if (tNode.id()) {
        prevRecordRef.current.push({
            type: "UPDATE",
            shapeId: tNode.id(),
            shapeData: tNode.toObject(),
        });
    }

    snapHelperRef.current = new SnapHelper(stage, [tNode]);
};

export const handleAnchorDragMove = ({ e, ar, sl, snapHelperRef, throttleSyncShape }: AnchorDragMove) => {
    const tNode = ar.getLine();
    if (!tNode) return;

    const snapHelper = snapHelperRef.current;

    if (snapHelper) {
        const { x, y } = snapHelper.detectSnapPoints(e.target);
        x.offset.min && e.target.x(e.target.x() + x.offset.min);
        y.offset.min && e.target.y(e.target.y() + y.offset.min);

        const { snapLines } = snapHelper.detectLinePoints(e.target);
        sl.removeChildren();
        snapLines.forEach((line) => sl.setLine(line));

        ar.setConnection(null);
        const connection = snapHelper.detectConnection(tNode);
        ar.setConnection(connection);
    }

    ar.updatePoint(e.target);

    if (tNode.id()) {
        throttleSyncShape({
            type: "UPDATE",
            shapeId: tNode.id(),
            shapeData: tNode.toObject(),
        });
    }
};

export const handleAnchorDragEnd = ({
    connector,
    ar,
    sl,
    prevRecordRef,
    snapHelperRef,
    handleBuildRecord,
    setSelectedNode,
}: AnchorDragEnd) => {
    const tNode = ar.getLine();
    if (!tNode) return;

    sl.removeChildren();

    const prevRecord = prevRecordRef.current;
    const nextRecord = [];

    const connection = ar.getConnection();
    if (connection) {
        connector.setConnection(tNode, connection);
    }

    if (tNode.id()) {
        nextRecord.push({
            type: "UPDATE" as const,
            shapeId: tNode.id(),
            shapeData: tNode.toObject(),
        });
    }

    if (prevRecord.length && nextRecord.length) {
        handleBuildRecord({
            kind: "record",
            prevRecord,
            nextRecord,
        });
    }

    prevRecordRef.current = [];
    snapHelperRef.current = null;

    setSelectedNode(tNode);
};

export const renderShape = ({ stage, connector, event, nodes }: RenderShape) => {
    let layer: Konva.Layer;
    if (event.shapeData?.className === "Session") {
        layer = getLayer(stage, "Animate");
    } else {
        layer = getLayer(stage, "Content");
    }

    if (event.type === "CREATE" && event.shapeData) {
        const shape = Konva.Node.create(event.shapeData, undefined);
        if (shape) {
            layer.add(shape);
            nodes.push(shape);
        }
    } else if (event.type === "UPDATE" && event.shapeData) {
        const shape = layer.findOne<Konva.Shape>(`#${event.shapeId}`);
        if (shape) {
            shape.setAttrs({ ...defaultAttrs[shape.className], ...event.shapeData.attrs });
            connector.update(shape);
            nodes.push(shape);
            if (shape instanceof Note && event.forceRender) {
                shape._renderNote();
            }
        }
    } else if (event.type === "DELETE") {
        const shape = layer.findOne<Konva.Shape>(`#${event.shapeId}`);
        if (shape) {
            shape.destroy();
            nodes.push(shape);
        }
    }
};

export const createShape = ({ stage, shapeData }: { stage: Konva.Stage; shapeData: any }) => {
    const layer = getLayer(stage, "Content");
    const shape = Konva.Node.create(shapeData, undefined);
    if (shape) {
        layer.add(shape);
    }
};

export const renderConnection = ({ connector, event }: { connector: Connector; event: ConnectionEvent }) => {
    if (event.type === "CREATE") {
        connector.createConnection(event.connectionData);
    } else if (event.type === "DELETE") {
        connector.deleteConnection(event.connectionId);
    }
};

export const createConnection = ({ connector, connectionData }: { connector: Connector; connectionData: any }) => {
    connector.createConnection(connectionData);
};

export const handleResize = ({ stage }: { stage: Konva.Stage | null }) => {
    const canvasElement = document.getElementById("canvas");
    if (!stage || !canvasElement) return;

    stage.width(canvasElement.clientWidth);
    stage.height(canvasElement.clientHeight);
};

export const handleCanvasWheel = ({ e, stage }: CanvasZoom) => {
    const isMac = /Mac|iPod|iPhone|iPad/.test(navigator.platform);
    const zoomModifier = isMac ? e.evt.metaKey : e.evt.ctrlKey;

    if (zoomModifier) {
        const oldZoom = stage.scaleX();
        const pointer = stage.getPointerPosition();
        if (!pointer) return;

        const mousePointTo = {
            x: (pointer.x - stage.x()) / oldZoom,
            y: (pointer.y - stage.y()) / oldZoom,
        };

        const isTrackPad = Math.abs(e.evt.deltaY) < 50;
        let newZoom;

        if (isTrackPad) {
            const delta = -e.evt.deltaY * 0.01;
            newZoom = oldZoom * (1 + delta);
        } else {
            const ZOOM_FACTOR = 1.1;
            newZoom = e.evt.deltaY > 0 ? oldZoom / ZOOM_FACTOR : oldZoom * ZOOM_FACTOR;
        }

        newZoom = Math.min(Math.max(newZoom, 0.1), 10);
        newZoom = round(newZoom);

        stage.scale({ x: newZoom, y: newZoom });

        const newPos = {
            x: round(pointer.x - mousePointTo.x * newZoom),
            y: round(pointer.y - mousePointTo.y * newZoom),
        };
        stage.position(newPos);
    } else {
        const position = stage.position();

        if (e.evt.shiftKey) {
            stage.position({
                x: Math.round(position.x - e.evt.deltaY),
                y: position.y,
            });
        } else {
            stage.position({
                x: position.x,
                y: Math.round(position.y - e.evt.deltaY),
            });
        }
    }
};
