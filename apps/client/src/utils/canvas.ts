import { anchorConfig, guideLineConfig, selectRectConfig, transformerConfig } from "@/constants";
import type {
    CanvasClick,
    CanvasDoubleClick,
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
import { createSpecificShape, updateSpecificShape } from "@/utils/shapes";
import { getNodes, getPoint, round, setTransformer } from "@/utils/utils";
import Konva from "konva";

export type Guide = {
    lineGuide: number;
    offset: number;
    orientation: "H" | "V";
};

export function getNodesPoints(
    contentLayer: Konva.Layer,
    overlayLayer: Konva.Layer,
    stage: Konva.Stage,
    tNode: Konva.Shape,
): { vPoints: number[]; hPoints: number[] } {
    const transform = stage.getAbsoluteTransform().copy().invert();
    const topLeft = transform.point({ x: 0, y: 0 });
    const bottomRight = transform.point({ x: stage.width(), y: stage.height() });

    const vPoints = [topLeft.x, (topLeft.x + bottomRight.x) / 2, bottomRight.x];
    const hPoints = [topLeft.y, (topLeft.y + bottomRight.y) / 2, bottomRight.y];

    const allNode = [...contentLayer.getChildren(), ...overlayLayer.getChildren()];

    for (const node of allNode) {
        if (Object.is(node, tNode)) continue;

        if ((node instanceof Konva.Line || node instanceof Konva.Arrow) && node.points().length === 4) {
            const points = node.points();
            const x = node.x();
            const y = node.y();

            vPoints.push(points[0] + x, (points[0] + points[2]) / 2 + x, points[2] + x);
            hPoints.push(points[1] + y, (points[1] + points[3]) / 2 + y, points[3] + y);
        } else {
            const x = node.x();
            const y = node.y();
            const width = node.width();
            const height = node.height();

            vPoints.push(x, x + width / 2, x + width);
            hPoints.push(y, y + height / 2, y + height);
        }
    }

    return { vPoints, hPoints };
}

export function getClosePoints(
    nodePointsRef: React.RefObject<{ vPoints: number[]; hPoints: number[] }>,
    stage: Konva.Stage,
    tNode: Konva.Shape,
): Guide[] {
    const tNodeVPoints: Array<{ guide: number; offset: number }> = [];
    const tNodeHPoints: Array<{ guide: number; offset: number }> = [];

    const sTolerance = 10 / stage.scaleX();

    if (tNode instanceof Konva.Circle && tNode.name().includes("Anchor_")) {
        const x = tNode.x();
        const y = tNode.y();

        tNodeVPoints.push({ guide: x, offset: 0 });
        tNodeHPoints.push({ guide: y, offset: 0 });
    } else if ((tNode instanceof Konva.Line || tNode instanceof Konva.Arrow) && tNode.points().length === 4) {
        const points = tNode.points();
        const x = tNode.x();
        const y = tNode.y();

        tNodeVPoints.push(
            { guide: points[0] + x, offset: -points[0] },
            { guide: (points[0] + points[2]) / 2 + x, offset: -((points[0] + points[2]) / 2) },
            { guide: points[2] + x, offset: -points[2] },
        );
        tNodeHPoints.push(
            { guide: points[1] + y, offset: -points[1] },
            { guide: (points[1] + points[3]) / 2 + y, offset: -((points[1] + points[3]) / 2) },
            { guide: points[3] + y, offset: -points[3] },
        );
    } else {
        const x = tNode.x();
        const y = tNode.y();
        const width = tNode.width();
        const height = tNode.height();

        tNodeVPoints.push({ guide: x, offset: 0 }, { guide: x + width / 2, offset: -(width / 2) }, { guide: x + width, offset: -width });
        tNodeHPoints.push(
            { guide: y, offset: 0 },
            { guide: y + height / 2, offset: -(height / 2) },
            { guide: y + height, offset: -height },
        );
    }

    let bestVPoint: Guide | null = null;
    let bestVDefer = Infinity;

    vSearch: for (const g of nodePointsRef.current.vPoints) {
        for (const anchor of tNodeVPoints) {
            const diff = Math.abs(g - anchor.guide);
            if (diff < bestVDefer && diff < sTolerance) {
                bestVDefer = diff;
                bestVPoint = { lineGuide: g, offset: anchor.offset, orientation: "V" };
                if (bestVDefer === 0) break vSearch;
            }
        }
    }

    let bestHPoint: Guide | null = null;
    let bestHDefer = Infinity;

    hSearch: for (const g of nodePointsRef.current.hPoints) {
        for (const anchor of tNodeHPoints) {
            const diff = Math.abs(g - anchor.guide);
            if (diff < bestHDefer && diff < sTolerance) {
                bestHDefer = diff;
                bestHPoint = { lineGuide: g, offset: anchor.offset, orientation: "H" };
                if (bestHDefer === 0) break hSearch;
            }
        }
    }

    return [bestVPoint, bestHPoint].filter(Boolean) as Guide[];
}

export function showGuideLines(guides: Guide[], stage: Konva.Stage, vL: Konva.Line, hL: Konva.Line) {
    const transform = stage.getAbsoluteTransform().copy().invert();
    const topLeft = transform.point({ x: 0, y: 0 });
    const bottomRight = transform.point({ x: stage.width(), y: stage.height() });

    for (const g of guides) {
        if (g.orientation === "H") {
            hL.points([topLeft.x, g.lineGuide, bottomRight.x, g.lineGuide]);
            hL.strokeWidth(1 / (stage.scaleX() || 1));
            hL.dash([4 / (stage.scaleX() || 1), 6 / (stage.scaleX() || 1)]);
            hL.visible(true);
        } else if (g.orientation === "V") {
            vL.points([g.lineGuide, topLeft.y, g.lineGuide, bottomRight.y]);
            vL.strokeWidth(1 / (stage.scaleX() || 1));
            vL.dash([4 / (stage.scaleX() || 1), 6 / (stage.scaleX() || 1)]);
            vL.visible(true);
        }
    }
}

export function hideGuideLines(vL: Konva.Line, hL: Konva.Line) {
    vL.visible(false);
    hL.visible(false);
}

export const initializeKonva = ({ stageRef, controlLayerRef, contentLayerRef, sessionLayerRef }: InitializeKonva) => {
    const stage = new Konva.Stage({
        container: "canvas",
        width: window.innerWidth,
        height: window.innerHeight,
    });

    const controlLayer = new Konva.Layer({ name: "Control" });
    const contentLayer = new Konva.Layer({ name: "Content" });
    const sessionLayer = new Konva.Layer({ name: "Session" });

    const sr = new Konva.Rect(selectRectConfig);
    const tr = new Konva.Transformer(transformerConfig);
    const a1 = new Konva.Circle({ ...anchorConfig, name: "Anchor_1" });
    const a2 = new Konva.Circle({ ...anchorConfig, name: "Anchor_2" });
    const vL = new Konva.Line({ ...guideLineConfig, name: "V_GuideLine" });
    const hL = new Konva.Line({ ...guideLineConfig, name: "H_GuideLine" });

    stageRef.current = stage;
    controlLayerRef.current = controlLayer;
    contentLayerRef.current = contentLayer;
    sessionLayerRef.current = sessionLayer;

    stage.add(contentLayer, sessionLayer, controlLayer);
    controlLayer.add(tr);
    controlLayer.add(a1);
    controlLayer.add(a2);
    controlLayer.add(vL);
    controlLayer.add(hL);
    controlLayer.add(sr);

    return { stage, controlLayer, contentLayer, sessionLayer, sr, tr, a1, a2, vL, hL };
};

export const handleCanvasMouseDown = ({
    e,
    stage,
    layer,
    sr,
    hasDraggedRef,
    startPointRef,
    selectedToolRef,
    selectedShapesRef,
    deleteObjectRef,
    throttleSyncShape,
}: CanvasMouseDown) => {
    const pointer = stage.getRelativePointerPosition();
    if (!pointer) return;
    hasDraggedRef.current = false;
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

    if (selectedToolRef.current === "eraser" && deleteObjectRef.current === null) {
        deleteObjectRef.current = new Map<string, Konva.Shape>();
        return;
    }

    let shape = createSpecificShape(selectedToolRef.current, pointer) || null;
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
    hasDraggedRef,
    startPointRef,
    selectedToolRef,
    selectedShapesRef,
    deleteObjectRef,
    throttleSyncShape,
}: CanvasMouseMove) => {
    const pointer = stage.getRelativePointerPosition();
    if (!pointer || !startPointRef.current) return;

    const distance = Math.sqrt(Math.pow(pointer.x - startPointRef.current.x, 2) + Math.pow(pointer.y - startPointRef.current.y, 2));
    if (distance > 10) hasDraggedRef.current = true;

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

    if (selectedToolRef.current === "eraser" && deleteObjectRef.current !== null) {
        if (e.target.id()) {
            e.target.opacity(0.5);
            deleteObjectRef.current.set(e.target.id(), e.target as Konva.Shape);
            throttleSyncShape({
                type: "UPDATE",
                shapeId: e.target.id(),
                shapeData: e.target.toObject(),
            });
        }
        return;
    }

    let shape = selectedShapesRef.current[0];
    if (shape) {
        updateSpecificShape(selectedToolRef.current, startPointRef.current, pointer, shape, e.evt.shiftKey);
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
    a1,
    a2,
    startPointRef,
    selectedToolRef,
    selectedShapesRef,
    deleteObjectRef,
    throttleSyncShape,
    handleBuildRecord,
    setTool,
    setCurrentObject,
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

            setTransformer(tr, a1, a2, fltShapes, setCurrentObject);
        }

        sr.visible(false);
    }

    const deletedObject = deleteObjectRef.current;
    if (selectedToolRef.current === "eraser" && deletedObject !== null) {
        if (deletedObject.size === 0) return;

        const nodes = getNodes(contentLayer, tr, a1, a2).filter((node) => !deletedObject.has(node.id()));
        deletedObject.forEach((object) => {
            object.destroy();
            object.opacity(1);
            throttleSyncShape({
                type: "DELETE",
                shapeId: object.id(),
                shapeData: null,
            });
        });

        handleBuildRecord({
            kind: "action",
            type: "DELETE",
            shapes: Array.from(deletedObject.values()),
        });
        setTransformer(tr, a1, a2, nodes, setCurrentObject);
    }

    let shape = selectedShapesRef.current[0];
    if (shape) {
        if (shape.width() > 10 || shape.height() > 10) {
            handleBuildRecord({
                kind: "action",
                type: "CREATE",
                shapes: [shape],
            });
            setTransformer(tr, a1, a2, [shape], setCurrentObject);
        } else {
            shape.destroy();
            throttleSyncShape({
                type: "DELETE",
                shapeId: shape.id(),
                shapeData: null,
            });
        }
    }

    startPointRef.current = null;
    selectedToolRef.current = "select";
    selectedShapesRef.current = [];
    deleteObjectRef.current = null;
    setTool("select");
};

export const handleCanvasClick = ({ e, tr, a1, a2, hasDraggedRef, setCurrentObject }: CanvasClick) => {
    if (hasDraggedRef.current) {
        hasDraggedRef.current = false;
        return;
    }

    if (e.target instanceof Konva.Stage) {
        setTransformer(tr, a1, a2, [], setCurrentObject);
        return;
    }

    if (e.target instanceof Konva.Shape) {
        if (e.target.name().includes("Anchor_")) return;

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

        setTransformer(tr, a1, a2, nodes, setCurrentObject);
    }
};

export const handleCanvasDoubleClick = ({ e, stage, tr, isEditing, throttleSyncShape, handleBuildRecord }: CanvasDoubleClick) => {
    if (isEditing.current || !(e.target instanceof Konva.Text)) return;

    isEditing.current = true;
    const textNode = e.target;
    textNode.hide();
    tr.hide();

    const textPosition = textNode.absolutePosition();
    const stageBox = stage.container().getBoundingClientRect();

    const areaPosition = {
        x: stageBox.left + textPosition.x,
        y: stageBox.top + textPosition.y,
    };

    const textarea = document.createElement("textarea");
    document.body.appendChild(textarea);

    textarea.value = textNode.text();
    textarea.style.position = "absolute";
    textarea.style.top = areaPosition.y + "px";
    textarea.style.left = areaPosition.x + "px";
    textarea.style.width = textNode.width() - textNode.padding() * 2 + "px";
    textarea.style.height = textNode.height() - textNode.padding() * 2 + 5 + "px";
    textarea.style.fontSize = textNode.fontSize() + "px";
    textarea.style.border = "none";
    textarea.style.padding = "0px";
    textarea.style.margin = "0px";
    textarea.style.overflow = "hidden";
    textarea.style.background = "none";
    textarea.style.outline = "none";
    textarea.style.resize = "none";
    textarea.style.lineHeight = textNode.lineHeight().toString();
    textarea.style.fontFamily = textNode.fontFamily();
    textarea.style.transformOrigin = "left top";
    textarea.style.textAlign = textNode.align();
    textarea.style.color = textNode.fill().toString();

    const rotation = textNode.rotation();
    let transform = "";
    if (rotation) {
        transform += "rotateZ(" + rotation + "deg)";
    }
    transform += "translateY(-" + 2 + "px)";
    textarea.style.transform = transform;

    textarea.style.height = "auto";
    textarea.style.height = textarea.scrollHeight + 3 + "px";

    textarea.focus();

    function removeTextarea() {
        textarea.parentNode?.removeChild(textarea);
        window.removeEventListener("click", handleOutsideClick);
        window.removeEventListener("touchstart", handleOutsideClick);
        textNode.show();
        tr.show();
        tr.forceUpdate();
    }

    function setTextareaWidth(newWidth = 0) {
        if (!newWidth) {
            newWidth = textNode.text().length * textNode.fontSize();
        }
        textarea.style.width = newWidth + "px";
    }

    textarea.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey) {
            textNode.text(textarea.value);
            throttleSyncShape({
                type: "UPDATE",
                shapeId: textNode.id(),
                shapeData: textNode.toObject(),
            });
            handleBuildRecord({
                kind: "action",
                type: "UPDATE",
                shapes: [textNode],
            });
            isEditing.current = false;
            removeTextarea();
        }
        if (e.key === "Escape") {
            isEditing.current = false;
            removeTextarea();
        }
    });

    textarea.addEventListener("keydown", function () {
        const scale = textNode.getAbsoluteScale().x;
        setTextareaWidth(textNode.width() * scale);
        textarea.style.height = "auto";
        textarea.style.height = textarea.scrollHeight + textNode.fontSize() + "px";
    });

    function handleOutsideClick(e: PointerEvent | TouchEvent) {
        if (e.target !== textarea) {
            textNode.text(textarea.value);
            throttleSyncShape({
                type: "UPDATE",
                shapeId: textNode.id(),
                shapeData: textNode.toObject(),
            });
            handleBuildRecord({
                kind: "action",
                type: "UPDATE",
                shapes: [textNode],
            });
            isEditing.current = false;
            removeTextarea();
        }
    }
    setTimeout(() => {
        window.addEventListener("click", handleOutsideClick);
    });
};

export const handleCanvasDragStart = ({
    e,
    stage,
    contentLayer,
    sessionLayer,
    nodePointsRef,
    selectedShapesRef,
    prevRecordRef,
    setCurrentObject,
}: CanvasDragStart) => {
    let tNode = e.target;

    if (tNode.name().includes("Anchor_") && tNode.getAttr("shapeId")) {
        tNode = contentLayer.findOne(`#${tNode.getAttr("shapeId")}`) as Konva.Shape;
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

        nodePointsRef.current = getNodesPoints(contentLayer, sessionLayer, stage, tNode);
    }

    setCurrentObject(null);
};

export const handleCanvasDragMove = ({ e, stage, a1, a2, vL, hL, nodePointsRef, selectedShapesRef, throttleSyncShape }: CanvasDragMove) => {
    if (!selectedShapesRef.current.length) return;

    hideGuideLines(vL, hL);

    const nodes = selectedShapesRef.current;
    const tNode = e.target;

    if (nodes.length === 1) {
        const closePoints = getClosePoints(nodePointsRef, stage, tNode as Konva.Shape);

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

    if (tNode.name().includes("Anchor_")) {
        const shape = nodes[0];
        if (!shape || !shape.id() || !(shape instanceof Konva.Line || shape instanceof Konva.Arrow)) return;

        const anchorNum = parseInt(tNode.name().split("_")[1]);

        const relativeX = tNode.x() - shape.x();
        const relativeY = tNode.y() - shape.y();

        const currPoint = shape.points();
        shape.points(getPoint(currPoint, anchorNum, [relativeX, relativeY]));

        throttleSyncShape({
            type: "UPDATE",
            shapeId: shape.id(),
            shapeData: shape.toObject(),
        });

        return;
    }

    if ((tNode instanceof Konva.Line || tNode instanceof Konva.Arrow) && tNode.points().length === 4) {
        const points = tNode.points();
        a1.setPosition({ x: points[0] + tNode.x(), y: points[1] + tNode.y() });
        a2.setPosition({ x: points[2] + tNode.x(), y: points[3] + tNode.y() });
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
    a1,
    a2,
    vL,
    hL,
    nodePointsRef,
    selectedShapesRef,
    prevRecordRef,
    setCurrentObject,
    handleBuildRecord,
}: CanvasDragEnd) => {
    if (!selectedShapesRef.current.length) return;

    hideGuideLines(vL, hL);

    const currShapes = selectedShapesRef.current;
    const nextRecord: ShapeEvent[] = [];

    for (const shape of currShapes) {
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
    nodePointsRef.current = { vPoints: [], hPoints: [] };

    if (currShapes.length === 1) setTransformer(tr, a1, a2, currShapes, setCurrentObject);
};

export const handleCanvasTransformStart = ({ tr, selectedShapesRef, prevRecordRef, setCurrentObject }: CanvasTransformStart) => {
    const nodes = tr.nodes();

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

    setCurrentObject(null);
};

export const handleTransform = ({ selectedShapesRef, throttleSyncShape }: CanvasTransform) => {
    if (!selectedShapesRef.current.length) return;

    selectedShapesRef.current.forEach((shape) => {
        if ((shape instanceof Konva.Line || shape instanceof Konva.Arrow) && shape.points().length === 4) {
            const points = shape.points();
            const x = shape.x();
            const y = shape.y();
            const scaleX = shape.scaleX();
            const scaleY = shape.scaleY();

            const updatedPoints: number[] = [];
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
        } else if (shape instanceof Konva.Text) {
            const currentFontSize = shape.fontSize();
            const scaleX = shape.scaleX();
            const scaleY = shape.scaleY();

            const scaleFactor = (scaleX + scaleY) / 2;
            const newFontSize = currentFontSize * scaleFactor;

            shape.setAttrs({
                fontSize: Math.round(newFontSize),
                scaleX: 1,
                scaleY: 1,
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

export const renderShape = ({ layer, event, nodes }: RenderShape) => {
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
                fill: null,
                stroke: null,
                rotation: 0,
                opacity: 1,
                scaleX: 1,
                scaleY: 1,
                ...(["Rect", "Diamond", "Triangle", "Image"].includes(shape.className) ? { cornerRadius: 0 } : {}),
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

export const handleCanvasZoom = ({ e, stage, setZoom }: CanvasZoom) => {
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

    setZoom(Math.round(newZoom * 100));
};
