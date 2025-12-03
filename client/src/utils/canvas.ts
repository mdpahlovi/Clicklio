import Konva from "konva";
import type {
    AnchorDragMove,
    AnchorDragStart,
    CanvasClick,
    CanvasCreateConnection,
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
    ShapeEvent,
} from "@/types";
import { selectRectConfig } from "@/constants";
import { defaultAttrs, validate } from "@/constants/config";
import { Anchor, Connection, ConnectionPoint, GridView, SnapLine, Text, Transformer } from "@/constants/konva";
import { SnapHelper } from "@/constants/snap-helper";
import { createSpecificShape, updateSpecificShape } from "@/utils/shapes";
import { syncDbConnection } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { createEvent, forEachShape, getCanvasNodes, getLayer, getNodes, getTNode, round, setTransformer } from "@/utils/utils";

export const initializeKonva = ({ stageRef, animationRef, connectionRef }: InitializeKonva) => {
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
    const connection = new Connection(stage);

    const gv = new GridView();
    const sr = new Konva.Rect(selectRectConfig);
    const tr = new Transformer();
    const ar = new Anchor();
    const cp = new ConnectionPoint();
    const sl = new SnapLine();

    stageRef.current = stage;
    animationRef.current = animation;
    connectionRef.current = connection;

    stage.add(underlayLayer, contentLayer, animateLayer, overlayLayer);
    underlayLayer.add(gv);
    overlayLayer.add(tr);
    overlayLayer.add(ar);
    overlayLayer.add(cp);
    overlayLayer.add(sl);
    overlayLayer.add(sr);

    return { stage, layer: contentLayer, connection, sr, tr, ar, cp, sl };
};

export const handleCanvasMouseDown = ({
    e,
    stage,
    layer,
    connection,
    sr,
    cp,
    isEditing,
    startPointRef,
    selectedToolRef,
    selectedShapesRef,
    erasableShapesRef,
    throttleSyncShape,
}: CanvasMouseDown) => {
    if (isEditing.current) return;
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
            width: 0,
            height: 0,
            visible: true,
        });
        return;
    }

    e.target.stopDrag();

    if (selectedToolRef.current === "eraser" && erasableShapesRef.current === null) {
        erasableShapesRef.current = new Map();
        return;
    }

    const shape = createSpecificShape(selectedToolRef.current, pointer, e.evt.pressure);
    if (shape) {
        layer.add(shape);
        selectedShapesRef.current.push(shape);

        throttleSyncShape({ type: "CREATE", shape });
        connection.createConnection(shape, cp.detectConnection(shape, "source"));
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
        if (!sr.visible()) return;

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
        const tNode = getTNode(e.target);
        if (validate.canClipboard(tNode)) {
            tNode.opacity(0.5);
            erasableShapesRef.current.set(tNode.id(), tNode);
        }
        return;
    }

    if (selectedShapesRef.current.length) {
        const shape = selectedShapesRef.current[0];
        updateSpecificShape(selectedToolRef.current, startPointRef.current, pointer, shape, e.evt.shiftKey);

        throttleSyncShape({ type: "UPDATE", shape });
    }
};

export const handleCanvasMouseUp = ({
    stage,
    connection,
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
        startPointRef.current = null;
        return;
    }

    if (selectedToolRef.current === "select") {
        sr.setAttrs({ visible: false });
        if (sr.width() < 10 && sr.height() < 10) return;

        const nodes = getCanvasNodes(stage).filter((nd) => {
            return Konva.Util.haveIntersection(sr.getClientRect(), nd.getClientRect());
        });

        sr.setSize({ width: 0, height: 0 });

        setTransformer(tr, ar, nodes, setSelectedNode);
        startPointRef.current = null;
        return;
    }

    const erasableShapes = erasableShapesRef.current;
    if (selectedToolRef.current === "eraser" && erasableShapes?.size) {
        const prevEvents: Array<ShapeEvent> = [];
        const nextEvents: Array<ShapeEvent> = [];

        erasableShapes.forEach((shape) => {
            shape.opacity(1);
            prevEvents.push(createEvent("CREATE", shape));
            nextEvents.push(createEvent("DELETE", shape));

            shape.destroy();
            connection.destroy(shape);
            throttleSyncShape({ type: "DELETE", shape });
        });

        handleBuildRecord({ prevEvents, nextEvents });
    }

    if (selectedShapesRef.current.length) {
        const shape = selectedShapesRef.current[0];
        const cRect = shape.getClientRect({ relativeTo: stage });

        if (cRect.width > 10 || cRect.height > 10) {
            connection.createConnection(shape, cp.detectConnection(shape, "target"));

            handleBuildRecord({ type: "CREATE", shapes: [shape] });

            if (validate.isFreehand(shape)) shape.deletePoints();
            if (validate.isText(shape) || validate.isTable(shape)) {
                setTool("select");
                setTransformer(tr, ar, [shape], setSelectedNode);
            }
        } else {
            shape.destroy();
            connection.destroy(shape);
            throttleSyncShape({ type: "DELETE", shape });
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

    if (validate.isTableCell(e.target)) {
        setTransformer(tr, ar, [e.target], setSelectedNode);
        return;
    }

    let nodes = [];

    if (!(e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey)) {
        nodes = [e.target];
    } else {
        let isSelect = false;

        for (const node of getNodes(tr, ar)) {
            if (validate.isTableCell(node)) continue;
            if (Object.is(node, e.target)) {
                isSelect = true;
                continue;
            }

            nodes.push(node);
        }

        if (!isSelect) {
            nodes.push(e.target);
        }
    }

    setTransformer(tr, ar, nodes, setSelectedNode);
};

export const handleCanvasDoubleClick = ({ e, tr, ar, isEditing, prevEventsRef, setSelectedNode }: CanvasDoubleClick) => {
    const shape = e.target;
    if (isEditing.current) return;
    if (!(shape instanceof Text)) return;

    setTransformer(tr, ar, [], setSelectedNode);

    isEditing.current = true;
    prevEventsRef.current = [createEvent("UPDATE", shape)];

    shape.showEditor();
};

export const handleCanvasEditorInput = ({ e, throttleSyncShape }: CanvasEditorInput) => {
    const shape = e.target;
    if (!(shape instanceof Text)) return;

    throttleSyncShape({ type: "UPDATE", shape });
};

export const handleCanvasEditorClose = ({
    e,
    tr,
    ar,
    isEditing,
    prevEventsRef,
    setSelectedNode,
    throttleSyncShape,
    handleBuildRecord,
}: CanvasEditorClose) => {
    const shape = e.target;
    if (!(shape instanceof Text)) return;

    setTransformer(tr, ar, [shape], setSelectedNode);

    if (e.evt === "esc") {
        throttleSyncShape({ type: "UPDATE", shape });
    } else {
        handleBuildRecord({
            prevEvents: prevEventsRef.current,
            nextEvents: [createEvent("UPDATE", shape)],
        });
    }

    isEditing.current = false;
    prevEventsRef.current = [];
};

export const handleCreateConnection = ({ e, roomRef }: CanvasCreateConnection) => {
    const shape = e.target;
    if (!validate.isLine(shape)) return;

    const connection = shape.getConnection();

    const event = {
        type: connection ? "CREATE" : "DELETE",
        connectionId: shape.id(),
        connectionData: connection,
    } as ConnectionEvent;

    syncDbConnection({ event });

    const room = roomRef.current;
    if (socket.connected && room) {
        socket.emit("create:connection", { room, event });
    }
};

export const handleCanvasDragStart = ({ e, stage, tr, ar, selectedShapesRef, snapHelperRef, setSelectedNode }: CanvasDragStart) => {
    if (e.target instanceof Konva.Stage) return;
    if (selectedShapesRef.current.length) return;

    const nodes = getNodes(tr, ar);
    const tNode = e.target;

    setSelectedNode(null);
    if (nodes.indexOf(tNode) === -1) {
        nodes.length = 0;
        nodes.push(tNode);
        setTransformer(tr, ar, [tNode]);
    }

    selectedShapesRef.current = nodes;
    snapHelperRef.current = new SnapHelper(stage, nodes);
};

export const handleCanvasDragMove = ({
    e,
    tr,
    ar,
    sl,
    selectedShapesRef,
    prevEventsRef,
    nextEventsRef,
    snapHelperRef,
    throttleSyncShape,
}: CanvasDragMove) => {
    const shapes = selectedShapesRef.current;
    if (!Object.is(shapes[shapes.length - 1], e.target)) return;

    const snapHelper = snapHelperRef.current;
    const events: Array<ShapeEvent> = [];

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

        const connection = snapHelper.detectConnection(sNode);
        ar.setConnection();
        ar.setConnection(connection);
    }

    if (ar.getLine()) {
        ar.forceUpdate();
    }

    shapes.forEach((shape) => {
        const event = createEvent("UPDATE", shape);

        events.push(event);
        throttleSyncShape({ event });
    });

    if (prevEventsRef.current.length === 0) {
        prevEventsRef.current = events;
    } else {
        nextEventsRef.current = events;
    }
};

export const handleCanvasDragEnd = ({
    connection,
    ar,
    sl,
    selectedShapesRef,
    prevEventsRef,
    nextEventsRef,
    snapHelperRef,
    setSelectedNode,
    handleBuildRecord,
}: CanvasDragEnd) => {
    const shapes = selectedShapesRef.current;
    if (!shapes.length) return;

    sl.removeChildren();

    connection.createConnection(shapes[0], ar.getConnection());

    handleBuildRecord({
        prevEvents: prevEventsRef.current,
        nextEvents: nextEventsRef.current,
    });

    selectedShapesRef.current = [];
    prevEventsRef.current = [];
    nextEventsRef.current = [];
    snapHelperRef.current = null;

    if (shapes.length === 1) setSelectedNode(shapes[0]);
};

export const handleCanvasTransformStart = ({ stage, tr, ar, selectedShapesRef, snapHelperRef, setSelectedNode }: CanvasTransformStart) => {
    if (selectedShapesRef.current.length) return;

    setSelectedNode(null);

    const nodes = getNodes(tr, ar);

    selectedShapesRef.current = nodes;

    const snapHelper = new SnapHelper(stage, nodes);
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

export const handleTransform = ({
    e,
    tr,
    sl,
    selectedShapesRef,
    prevEventsRef,
    nextEventsRef,
    snapHelperRef,
    throttleSyncShape,
}: CanvasTransform) => {
    const shapes = selectedShapesRef.current;
    if (!Object.is(shapes[shapes.length - 1], e.target)) return;

    const snapHelper = snapHelperRef.current;
    const events: Array<ShapeEvent> = [];

    if (snapHelper) {
        const { xAxis, yAxis } = snapHelper.detectLinePoints(tr);

        sl.removeChildren();

        if (xAxis.start) sl.setLine(xAxis.start);
        if (xAxis.end) sl.setLine(xAxis.end);
        if (yAxis.start) sl.setLine(yAxis.start);
        if (yAxis.end) sl.setLine(yAxis.end);
    }

    shapes.forEach((shape) => {
        const scaleX = shape.scaleX();
        const scaleY = shape.scaleY();

        forEachShape(shape, (child, depth) => {
            const newX = depth === 0 ? child.x() : child.x() * scaleX;
            const newY = depth === 0 ? child.y() : child.y() * scaleY;

            if (validate.isLine(child)) {
                const points = child.points();

                const updatedPoints = [];
                for (let i = 0; i < points.length; i += 2) {
                    const pointX = points[i] * scaleX + newX;
                    const pointY = points[i + 1] * scaleY + newY;

                    updatedPoints.push(pointX, pointY);
                }

                child.setAttrs({
                    x: 0,
                    y: 0,
                    points: updatedPoints,
                    scaleX: 1,
                    scaleY: 1,
                });
            } else if (validate.isFreehand(child)) {
            } else if (validate.isText(child)) {
                if (shapes.length === 1 && tr.getActiveAnchor()?.includes("middle-")) {
                    const newWidth = child.width() * scaleX;

                    child.setAttrs({
                        x: newX,
                        y: newY,
                        width: newWidth,
                        scaleX: 1,
                        scaleY: 1,
                    });
                } else {
                    const newScale = (scaleX + scaleY) / 2;

                    let newWidth = undefined;
                    if (child.getAttrs().width) {
                        newWidth = child.width() * scaleX;
                    }

                    child.setAttrs({
                        x: newX,
                        y: newY,
                        width: newWidth,
                        fontSize: child.fontSize() * newScale,
                        scaleX: 1,
                        scaleY: 1,
                    });
                }
            } else if (validate.hasDimension(child)) {
                const newWidth = child.width() * scaleX;
                const newHeight = child.height() * scaleY;

                child.setAttrs({
                    x: newX,
                    y: newY,
                    width: newWidth,
                    height: newHeight,
                    scaleX: 1,
                    scaleY: 1,
                });
            } else if (child instanceof Konva.Group) {
                child.setAttrs({
                    scaleX: 1,
                    scaleY: 1,
                });
            }
        });

        const event = createEvent("UPDATE", shape);

        events.push(event);
        throttleSyncShape({ event });
    });

    if (prevEventsRef.current.length === 0) {
        prevEventsRef.current = events;
    } else {
        nextEventsRef.current = events;
    }
};

export const handleAnchorDragStart = ({ stage, connection, ar, selectedShapesRef, snapHelperRef, setSelectedNode }: AnchorDragStart) => {
    const tNode = ar.getLine();
    if (!tNode) return;

    setSelectedNode(null);

    connection.deleteConnection(tNode.id(), ar.getActiveAnchor());

    selectedShapesRef.current = [tNode];
    snapHelperRef.current = new SnapHelper(stage, [tNode]);
};

export const handleAnchorDragMove = ({
    e,
    ar,
    sl,
    selectedShapesRef,
    prevEventsRef,
    nextEventsRef,
    snapHelperRef,
    throttleSyncShape,
}: AnchorDragMove) => {
    const shapes = selectedShapesRef.current;
    if (!shapes.length) return;

    const snapHelper = snapHelperRef.current;
    const events: Array<ShapeEvent> = [];

    if (snapHelper) {
        const { x, y } = snapHelper.detectSnapPoints(e.target);
        x.offset.min && e.target.x(e.target.x() + x.offset.min);
        y.offset.min && e.target.y(e.target.y() + y.offset.min);

        const { snapLines } = snapHelper.detectLinePoints(e.target);
        sl.removeChildren();
        snapLines.forEach((line) => sl.setLine(line));

        const connection = snapHelper.detectConnection(shapes[0]);
        ar.setConnection();
        ar.setConnection(connection);
    }

    ar.updatePoint(e.target);

    shapes.forEach((shape) => {
        const event = createEvent("UPDATE", shape);

        events.push(event);
        throttleSyncShape({ event });
    });

    if (prevEventsRef.current.length === 0) {
        prevEventsRef.current = events;
    } else {
        nextEventsRef.current = events;
    }
};

export const renderShape = ({ stage, connection, event, nodes }: RenderShape) => {
    let layer: Konva.Layer;
    if (event.shapeData.className === "Session") {
        layer = getLayer(stage, "Animate");
    } else {
        layer = getLayer(stage, "Content");
    }

    if (event.type === "CREATE") {
        const shape = createShape({ stage, event });
        if (shape) {
            nodes.push(shape);
        }
    } else if (event.type === "UPDATE") {
        const shape = layer.findOne<Konva.Shape>(`#${event.shapeId}`);
        if (shape) {
            shape.setAttrs({ ...defaultAttrs[shape.className], ...event.shapeData.attrs });
            if (shape instanceof Konva.Group) {
                shape.children.forEach((child, index) => {
                    const cldData = event.shapeData.children![index] || {};
                    child.setAttrs({ ...defaultAttrs[child.className], ...cldData.attrs });
                });
            }
            connection.update(shape);
            nodes.push(shape);
        }
    } else {
        const shape = layer.findOne<Konva.Shape>(`#${event.shapeId}`);
        if (shape) {
            shape.destroy();
            nodes.push(shape);
        }
    }
};

export const createShape = ({ stage, event }: { stage: Konva.Stage; event: ShapeEvent }) => {
    const layer = getLayer(stage, "Content");

    const shape = Konva.Node.create(event.shapeData, undefined);
    if (shape) {
        layer.add(shape);
        return shape as Konva.Shape | Konva.Group;
    } else {
        return null;
    }
};

export const renderConnection = ({ connection, event }: { connection: Connection; event: ConnectionEvent }) => {
    if (event.type === "CREATE") {
        const line = connection.getLine(event.connectionId);
        if (!line) return;
        connection.createConnection(line, event.connectionData, false);
    } else if (event.type === "DELETE") {
        connection.deleteConnection(event.connectionId, undefined, false);
    }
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
