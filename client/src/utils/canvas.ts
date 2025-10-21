import Konva from "konva";
import type {
    CanvasClick,
    CanvasDoubleClick,
    CanvasDoubleClickNote,
    CanvasDoubleClickText,
    CanvasDragEnd,
    CanvasDragMove,
    CanvasDragStart,
    CanvasMouseDown,
    CanvasMouseMove,
    CanvasMouseUp,
    CanvasTransform,
    CanvasTransformStart,
    CanvasZoom,
    InitializeKonva,
    RenderShape,
    ShapeEvent,
} from "@/types";
import { guideLineConfig, selectRectConfig } from "@/constants";
import { Anchor, Freehand, GridLayer, Note, Text, Transformer } from "@/constants/konva";
import { createSpecificShape, updateSpecificShape } from "@/utils/shapes";
import { getClosePoints, getNodes, getNodesPoints, hideGuideLines, round, setTransformer, showGuideLines } from "@/utils/utils";

export const initializeKonva = ({
    stageRef,
    gridLayerRef,
    controlLayerRef,
    contentLayerRef,
    sessionLayerRef,
    animationRef,
    trRef,
    arRef,
}: InitializeKonva) => {
    const stage = new Konva.Stage({
        container: "canvas",
        width: window.innerWidth,
        height: window.innerHeight,
    });

    const gridLayer = new GridLayer();
    const controlLayer = new Konva.Layer();
    const contentLayer = new Konva.Layer();
    const sessionLayer = new Konva.Layer();
    const animation = new Konva.Animation(() => {}, sessionLayer);

    const sr = new Konva.Rect(selectRectConfig);
    const tr = new Transformer();
    const ar = new Anchor();
    const vL = new Konva.Line(guideLineConfig);
    const hL = new Konva.Line(guideLineConfig);

    stageRef.current = stage;
    gridLayerRef.current = gridLayer;
    controlLayerRef.current = controlLayer;
    contentLayerRef.current = contentLayer;
    sessionLayerRef.current = sessionLayer;
    animationRef.current = animation;
    trRef.current = tr;
    arRef.current = ar;

    stage.add(gridLayer, contentLayer, sessionLayer, controlLayer);
    controlLayer.add(tr);
    controlLayer.add(ar);
    controlLayer.add(vL);
    controlLayer.add(hL);
    controlLayer.add(sr);

    return { stage, controlLayer, contentLayer, sessionLayer, sr, tr, ar, vL, hL };
};

export const handleCanvasMouseDown = ({
    e,
    stage,
    layer,
    sr,
    startPointRef,
    selectedToolRef,
    selectedShapesRef,
    erasableShapesRef,
    throttleSyncShape,
}: CanvasMouseDown) => {
    const pointer = stage.getRelativePointerPosition();
    if (!pointer) return;
    pointer.x = Math.round(pointer.x);
    pointer.y = Math.round(pointer.y);

    startPointRef.current = { x: pointer.x, y: pointer.y };

    if (selectedToolRef.current === "panning") {
        stage.draggable(true);
        stage.container().style.cursor = "grabbing";
        return;
    }

    if (selectedToolRef.current === "select") {
        if (e.target instanceof Konva.Shape) return;

        sr.setAttrs({
            x: pointer.x,
            y: pointer.y,
            width: 0,
            height: 0,
            visible: true,
        });

        return;
    }

    if (selectedToolRef.current === "eraser" && erasableShapesRef.current === null) {
        erasableShapesRef.current = new Map<string, Konva.Shape>();
        return;
    }

    const shape = createSpecificShape(selectedToolRef.current, pointer, e.evt.pressure) || null;
    if (shape) {
        layer.add(shape);
        throttleSyncShape({
            type: "CREATE",
            shapeId: shape.id(),
            shapeData: shape.toObject(),
        });

        selectedShapesRef.current = [shape];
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
    pointer.x = Math.round(pointer.x);
    pointer.y = Math.round(pointer.y);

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
        });

        return;
    }

    if (selectedToolRef.current === "eraser" && erasableShapesRef.current !== null) {
        if (e.target.id() && !e.target.id().includes("Session_")) {
            e.target.opacity(0.5);
            erasableShapesRef.current.set(e.target.id(), e.target as Konva.Shape);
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

        updateSpecificShape(selectedToolRef.current, startPointRef.current, pointer, e.evt.pressure, shape, e.evt.shiftKey);
        throttleSyncShape({
            type: "UPDATE",
            shapeId: shape.id(),
            shapeData: shape.toObject(),
        });
    }
};

export const handleCanvasMouseUp = ({
    stage,
    contentLayer,
    sessionLayer,
    sr,
    tr,
    ar,
    selectedToolRef,
    selectedShapesRef,
    erasableShapesRef,
    setTool,
    throttleSyncShape,
    handleBuildRecord,
    setSelectedNode,
}: CanvasMouseUp) => {
    if (selectedToolRef.current === "panning") {
        stage.draggable(false);
        stage.container().style.cursor = "grab";
        return;
    }

    if (selectedToolRef.current === "select") {
        if (!sr.visible()) return;

        if (sr.width() > 10 || sr.height() > 10) {
            const cr = sr.getClientRect();

            const allShapes = contentLayer.children;
            const allMedias = sessionLayer.children;
            const fltShapes = [...allShapes, ...allMedias].filter((shape) => {
                return Konva.Util.haveIntersection(cr, shape.getClientRect());
            });

            setTransformer(tr, ar, fltShapes, setSelectedNode);
        }

        sr.visible(false);
    }

    const erasableShapes = erasableShapesRef.current;
    if (selectedToolRef.current === "eraser" && erasableShapes !== null) {
        if (erasableShapes.size === 0) return;

        erasableShapes.forEach((shape) => {
            shape.destroy();
            shape.opacity(1);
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

        const boundingRect = shape.getClientRect();

        if (boundingRect.width > 10 || boundingRect.height > 10) {
            if (shape instanceof Freehand) shape.deletePoints();
            if (shape instanceof Text || shape instanceof Note) setTool("select");
            handleBuildRecord({
                kind: "action",
                type: "CREATE",
                shapes: [shape],
            });
        } else {
            shape.destroy();
            throttleSyncShape({
                type: "DELETE",
                shapeId: shape.id(),
                shapeData: null,
            });
        }
    }

    selectedShapesRef.current = [];
    erasableShapesRef.current = null;
};

export const handleCanvasClick = ({ e, stage, tr, ar, startPointRef, setSelectedNode }: CanvasClick) => {
    const pointer = stage.getRelativePointerPosition();
    if (!pointer || !startPointRef.current) return;

    const distance = Math.hypot(pointer.x - startPointRef.current.x, pointer.y - startPointRef.current.y);

    startPointRef.current = null;

    if (distance > 10) return;

    if (e.target instanceof Konva.Stage) {
        setTransformer(tr, ar, [], setSelectedNode);
        return;
    }

    if (e.target instanceof Konva.Shape) {
        const isMPressed = e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey;
        const isSelected = tr.getNodes().includes(e.target);

        let nodes = [];
        if (!isMPressed) {
            nodes = [e.target];
        } else {
            nodes = tr.getNodes();
            if (isSelected) {
                const index = nodes.indexOf(e.target);
                if (index > -1) nodes.splice(index, 1);
            } else {
                nodes.push(e.target);
            }
        }

        setTransformer(tr, ar, nodes, setSelectedNode);
    }
};

export const handleCanvasDoubleClick = ({
    e,
    stage,
    tr,
    ar,
    isEditing,
    setSelectedNode,
    throttleSyncShape,
    handleBuildRecord,
}: CanvasDoubleClick) => {
    const tNode = e.target;
    if (isEditing.current) return;

    if (tNode instanceof Text) {
        handleCanvasDoubleClickText({
            tNode,
            stage,
            tr,
            ar,
            isEditing,
            setSelectedNode,
            throttleSyncShape,
            handleBuildRecord,
        });
    } else if (tNode instanceof Note) {
        handleCanvasDoubleClickNote({
            tNode,
            stage,
            tr,
            ar,
            isEditing,
            setSelectedNode,
            throttleSyncShape,
            handleBuildRecord,
        });
    }
};

export const handleCanvasDoubleClickText = ({
    tNode,
    stage,
    tr,
    ar,
    isEditing,
    setSelectedNode,
    throttleSyncShape,
    handleBuildRecord,
}: CanvasDoubleClickText) => {
    setTransformer(tr, ar, [], setSelectedNode);

    let prevRecord: Array<ShapeEvent> = [];
    if (tNode.id()) {
        prevRecord = [
            {
                type: "UPDATE",
                shapeId: tNode.id(),
                shapeData: tNode.toObject(),
            },
        ];
    }

    isEditing.current = true;
    tNode.hide();

    const absPos = tNode.getAbsolutePosition();

    const editableDiv = document.createElement("div");
    document.body.appendChild(editableDiv);

    const initialText = tNode.textArr.map((line) => line.text).join("\n");
    const maxWidth = tNode.getAttrs().width || 0;

    editableDiv.contentEditable = "true";
    editableDiv.innerText = initialText;
    editableDiv.style.position = "absolute";
    editableDiv.style.top = absPos.y + "px";
    editableDiv.style.left = absPos.x + "px";
    editableDiv.style.width = "auto";
    editableDiv.style.height = "auto";
    if (maxWidth) editableDiv.style.maxWidth = maxWidth + "px";
    editableDiv.style.transform = "scale(" + stage.scaleX() + ")";
    editableDiv.style.fontSize = tNode.fontSize() + "px";
    editableDiv.style.border = "none";
    editableDiv.style.padding = "0px";
    editableDiv.style.margin = "0px";
    editableDiv.style.background = "none";
    editableDiv.style.outline = "none";
    editableDiv.style.lineHeight = tNode.lineHeight().toString();
    editableDiv.style.fontFamily = tNode.fontFamily();
    editableDiv.style.transformOrigin = "left top";
    editableDiv.style.textAlign = tNode.align();
    editableDiv.style.color = tNode.fill().toString();

    editableDiv.focus();

    const range = document.createRange();
    range.selectNodeContents(editableDiv);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);

    function removeEditableDiv() {
        isEditing.current = false;
        tNode.show();
        editableDiv.parentNode?.removeChild(editableDiv);
        window.removeEventListener("click", removeEditableDiv);

        if (tNode.id()) {
            handleBuildRecord({
                kind: "record",
                prevRecord,
                nextRecord: [
                    {
                        type: "UPDATE",
                        shapeId: tNode.id(),
                        shapeData: tNode.toObject(),
                    },
                ],
            });
        }
        setTransformer(tr, ar, [tNode], setSelectedNode);
    }

    editableDiv.addEventListener("keydown", function (ke) {
        if (ke.ctrlKey || ke.metaKey) {
            if (["b", "i", "u"].includes(ke.key.toLowerCase())) {
                ke.preventDefault();
            }
        }

        if (ke.key === "Enter" && !ke.shiftKey) {
            ke.preventDefault();
            removeEditableDiv();
        } else if (ke.key === "Escape") {
            ke.preventDefault();
            removeEditableDiv();
        }
    });

    editableDiv.addEventListener("input", function () {
        const text = editableDiv.innerText;

        tNode.setText(text);

        if (tNode.id()) {
            const shapeId = tNode.id();
            const shapeData = tNode.toObject();
            shapeData.attrs.visible = undefined;
            throttleSyncShape({
                type: "UPDATE",
                shapeId,
                shapeData,
            });
        }
    });

    editableDiv.addEventListener("paste", function (ce) {
        ce.preventDefault();
        const text = ce.clipboardData?.getData("text/plain");
        if (text) {
            document.execCommand("insertText", false, text);
        }
    });

    setTimeout(() => {
        window.addEventListener("click", removeEditableDiv);
    });
};

export const handleCanvasDoubleClickNote = ({
    tNode,
    stage,
    tr,
    ar,
    isEditing,
    setSelectedNode,
    throttleSyncShape,
    handleBuildRecord,
}: CanvasDoubleClickNote) => {
    setTransformer(tr, ar, [], setSelectedNode);

    let prevRecord: Array<ShapeEvent> = [];
    if (tNode.id()) {
        prevRecord = [
            {
                type: "UPDATE",
                shapeId: tNode.id(),
                shapeData: tNode.toObject(),
            },
        ];
    }

    isEditing.current = true;
    tNode._showNote();

    const removeNote = (ce: PointerEvent) => {
        isEditing.current = false;
        tNode._hideNote();
        window.removeEventListener("click", removeNote);
    };

    setTimeout(() => {
        window.addEventListener("click", removeNote);
    });
};

export const handleCanvasDragStart = ({
    e,
    stage,
    contentLayer,
    sessionLayer,
    tr,
    ar,
    nodePointsRef,
    selectedShapesRef,
    prevRecordRef,
    setSelectedNode,
}: CanvasDragStart) => {
    if (e.target instanceof Konva.Stage) return;

    let tNode = e.target;

    if (tNode.name().includes("Anchor_")) {
        tNode = ar.getLine()!;
    }

    if (tNode instanceof Konva.Shape) {
        selectedShapesRef.current.push(tNode);

        if (tNode.id()) {
            prevRecordRef.current.push({
                type: "UPDATE",
                shapeId: tNode.id(),
                shapeData: tNode.toObject(),
            });
        }
    }

    if (nodePointsRef.current === null) {
        nodePointsRef.current = getNodesPoints(contentLayer, sessionLayer, stage, tNode);
    }

    if (!getNodes(tr, ar).includes(tNode)) {
        setTransformer(tr, ar, [tNode], setSelectedNode);
    }

    setSelectedNode(null);
};

export const handleCanvasDragMove = ({
    e,
    stage,
    ar,
    vL,
    hL,
    nodePointsRef,
    speedTrackerRef,
    selectedShapesRef,
    throttleSyncShape,
}: CanvasDragMove) => {
    if (e.target instanceof Konva.Stage) return;
    if (!selectedShapesRef.current.length) return;

    hideGuideLines(vL, hL);

    const shapes = selectedShapesRef.current;
    const points = nodePointsRef.current;
    let tNode = e.target;

    if (shapes.length === 1 && points) {
        speedTrackerRef.current.update(tNode.x(), tNode.y());

        if (speedTrackerRef.current.getSpeed() < 150) {
            const closePoints = getClosePoints(points, stage, tNode);

            if (closePoints.length) {
                showGuideLines(closePoints, stage, vL, hL);

                const currPos = tNode.position();

                closePoints.forEach((cp) => {
                    switch (cp.orientation) {
                        case "V": {
                            currPos.x = cp.lineGuide + cp.offset;
                            break;
                        }
                        case "H": {
                            currPos.y = cp.lineGuide + cp.offset;
                            break;
                        }
                    }
                });

                tNode.position(currPos);
            }
        }
    }

    if (tNode.name().includes("Anchor_")) {
        tNode = ar.getLine()!;
        ar.updatePoint(e.target as Konva.Circle);
    }

    if (ar.getLine()) {
        ar.forceUpdate();
    }

    if (tNode.id()) {
        throttleSyncShape({
            type: "UPDATE",
            shapeId: tNode.id(),
            shapeData: tNode.toObject(),
        });
    }
};

export const handleCanvasDragEnd = ({
    tr,
    ar,
    vL,
    hL,
    nodePointsRef,
    speedTrackerRef,
    selectedShapesRef,
    prevRecordRef,
    setSelectedNode,
    handleBuildRecord,
}: CanvasDragEnd) => {
    if (!selectedShapesRef.current.length) return;

    hideGuideLines(vL, hL);

    const shapes = selectedShapesRef.current;
    const nextRecord: Array<ShapeEvent> = [];

    for (const shape of shapes) {
        if (shape.id()) {
            nextRecord.push({
                type: "UPDATE",
                shapeId: shape.id(),
                shapeData: shape.toObject(),
            });
        }
    }

    if (prevRecordRef.current.length && nextRecord.length) {
        handleBuildRecord({
            kind: "record",
            prevRecord: prevRecordRef.current,
            nextRecord,
        });
    }

    selectedShapesRef.current = [];
    prevRecordRef.current = [];
    nodePointsRef.current = null;
    speedTrackerRef.current.reset();

    if (shapes.length === 1) setTransformer(tr, ar, shapes, setSelectedNode);
};

export const handleCanvasTransformStart = ({ tr, selectedShapesRef, prevRecordRef, setSelectedNode }: CanvasTransformStart) => {
    const nodes = tr.getNodes();

    nodes.forEach((node) => {
        selectedShapesRef.current.push(node as Konva.Shape);

        if (node.id()) {
            prevRecordRef.current.push({
                type: "UPDATE",
                shapeId: node.id(),
                shapeData: node.toObject(),
            });
        }
    });

    setSelectedNode(null);
};

export const handleTransform = ({ tr, selectedShapesRef, throttleSyncShape }: CanvasTransform) => {
    if (!selectedShapesRef.current.length) return;

    const shapes = selectedShapesRef.current;
    const activeAnchor = tr.getActiveAnchor();

    shapes.forEach((shape) => {
        if (shape instanceof Konva.Line || shape instanceof Konva.Arrow) {
            const points = shape.points();
            const x = shape.x();
            const y = shape.y();
            const scaleX = shape.scaleX();
            const scaleY = shape.scaleY();

            const updatedPoints: Array<number> = [];
            for (let i = 0; i < points.length; i += 2) {
                const pointX = points[i] * scaleX + x;
                const pointY = points[i + 1] * scaleY + y;

                updatedPoints.push(Math.round(pointX), Math.round(pointY));
            }

            shape.setAttrs({
                points: updatedPoints,
                scaleX: 1,
                scaleY: 1,
                x: 0,
                y: 0,
            });
        } else if (shape instanceof Text) {
            if (shapes.length === 1 && activeAnchor?.includes("-center")) {
                shape.setAttrs({
                    scaleX: 1,
                    scaleY: 1,
                    x: Math.round(shape.x()),
                    y: Math.round(shape.y()),
                });
            } else if (shapes.length === 1 && activeAnchor?.includes("middle-")) {
                const newWidth = shape.width() * shape.scaleX();

                shape.setAttrs({
                    width: newWidth,
                    scaleX: 1,
                    scaleY: 1,
                    x: Math.round(shape.x()),
                    y: Math.round(shape.y()),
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
                    x: Math.round(shape.x()),
                    y: Math.round(shape.y()),
                });
            }
        } else if (shape instanceof Freehand) {
            shape.setAttrs({
                x: Math.round(shape.x()),
                y: Math.round(shape.y()),
            });
        } else {
            const newWidth = shape.width() * shape.scaleX();
            const newHeight = shape.height() * shape.scaleY();

            shape.setAttrs({
                width: Math.round(newWidth),
                height: Math.round(newHeight),
                scaleX: 1,
                scaleY: 1,
                x: Math.round(shape.x()),
                y: Math.round(shape.y()),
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
};

export const renderShape = ({ contentLayer, sessionLayer, event, nodes }: RenderShape) => {
    let layer: Konva.Layer;
    if (event.shapeId.includes("Session_")) {
        layer = sessionLayer;
    } else {
        layer = contentLayer;
    }

    if (event.type === "CREATE" && event.shapeData) {
        const shape = Konva.Node.create(event.shapeData, undefined);
        if (shape) {
            if (shape.className === "Image" && shape.getAttr("imageSrc")) {
                const image = new Image();
                image.src = shape.getAttr("imageSrc");
                image.onload = () => {
                    shape.image(image);
                };
                image.onerror = () => {
                    return;
                };
            }

            layer.add(shape);
            nodes.push(shape);
        }
    } else if (event.type === "UPDATE" && event.shapeData) {
        const shape = layer.findOne(`#${event.shapeId}`);
        if (shape) {
            const defaults = {
                x: 0,
                y: 0,
                ...(!["Line", "Arrow", "Path", "CText"].includes(shape.className) ? { width: 0, height: 0 } : {}),
                fill: undefined,
                stroke: undefined,
                strokeWidth: undefined,
                dash: undefined,
                ...(["Rect", "Diamond", "Triangle", "Image"].includes(shape.className) ? { cornerRadius: 0 } : {}),
                opacity: 1,
                rotation: 0,
                scaleX: 1,
                scaleY: 1,
            };

            shape.setAttrs({ ...defaults, ...event.shapeData });
            nodes.push(shape);
        }
    } else if (event.type === "DELETE") {
        const shape = layer.findOne(`#${event.shapeId}`);
        if (shape) {
            shape.destroy();
        }
    }
};

export const createShape = ({ layer, shapeData }: { layer: Konva.Layer; shapeData: any }) => {
    const shape = Konva.Node.create(shapeData, undefined);
    if (shape) {
        if (shape.className === "Image" && shape.getAttr("imageSrc")) {
            const image = new Image();
            image.src = shape.getAttr("imageSrc");
            image.onload = () => {
                shape.image(image);
            };
            image.onerror = () => {
                return;
            };
        }

        layer.add(shape);
    }
};

export const handleResize = ({ stage }: { stage: Konva.Stage | null }) => {
    const canvasElement = document.getElementById("canvas");
    if (!stage || !canvasElement) return;

    stage.width(canvasElement.clientWidth);
    stage.height(canvasElement.clientHeight);
};

export const handleCanvasZoom = ({ e, stage }: CanvasZoom) => {
    const oldZoom = stage.scaleX();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
        x: (pointer.x - stage.x()) / oldZoom,
        y: (pointer.y - stage.y()) / oldZoom,
    };

    let newZoom = e.evt.deltaY > 0 ? oldZoom * 1.05 : oldZoom / 1.05;
    if (e.evt.ctrlKey) {
        newZoom = e.evt.deltaY < 0 ? oldZoom * 1.01 : oldZoom / 1.01;
    }

    newZoom = Math.min(Math.max(newZoom, 0.1), 10);
    newZoom = round(newZoom);

    stage.scale({ x: newZoom, y: newZoom });

    const newPos = {
        x: round(pointer.x - mousePointTo.x * newZoom),
        y: round(pointer.y - mousePointTo.y * newZoom),
    };
    stage.position(newPos);
};
