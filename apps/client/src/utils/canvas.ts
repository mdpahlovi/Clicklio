import { anchorConfig, selectRectConfig, transformerConfig } from "@/constants";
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
    CanvasZoom,
    InitializeKonva,
    RenderShape,
    ShapeEvent,
} from "@/types";
import { createSpecificShape, updateSpecificShape } from "@/utils/shapes";
import { getNodes, getPoint, setTransformer } from "@/utils/utils";
import Konva from "konva";

export type Guide = {
    lineGuide: number;
    offset: number;
    orientation: "H" | "V";
    snap: "start" | "center" | "end";
};

export const GUIDELINE_OFFSET = 5;

export function getGuidePoints(
    contentLayer: Konva.Layer,
    overlayLayer: Konva.Layer,
    stage: Konva.Stage,
    nodes: Konva.Shape[],
    snapTolerance = GUIDELINE_OFFSET,
): Guide[] {
    if (!nodes?.length) return [];

    const stageWidth = stage.width();
    const stageHeight = stage.height();

    const allVNodes: number[] = [0, stageWidth / 2, stageWidth];
    const allHNodes: number[] = [0, stageHeight / 2, stageHeight];

    const referenceNodes = [...contentLayer.getChildren(), ...overlayLayer.getChildren()];

    for (const node of referenceNodes) {
        if (nodes.includes(node as Konva.Shape)) continue;

        const rect = node.getClientRect({ skipStroke: true, skipShadow: true });

        allVNodes.push(rect.x, rect.x + rect.width, rect.x + rect.width / 2);
        allHNodes.push(rect.y, rect.y + rect.height, rect.y + rect.height / 2);
    }

    const cltRec = nodes[0].getClientRect({ skipStroke: true, skipShadow: true });
    const absPos = nodes[0].getAbsolutePosition();

    const currVNode = [
        { guide: cltRec.x, offset: absPos.x - cltRec.x, snap: "start" as const },
        { guide: cltRec.x + cltRec.width / 2, offset: absPos.x - cltRec.x - cltRec.width / 2, snap: "center" as const },
        { guide: cltRec.x + cltRec.width, offset: absPos.x - cltRec.x - cltRec.width, snap: "end" as const },
    ];

    const currHNode = [
        { guide: cltRec.y, offset: absPos.y - cltRec.y, snap: "start" as const },
        { guide: cltRec.y + cltRec.height / 2, offset: absPos.y - cltRec.y - cltRec.height / 2, snap: "center" as const },
        { guide: cltRec.y + cltRec.height, offset: absPos.y - cltRec.y - cltRec.height, snap: "end" as const },
    ];

    let bestVertical: Guide | null = null;
    let bestVDiff = Infinity;

    vSearch: for (const g of allVNodes) {
        for (const anchor of currVNode) {
            const diff = Math.abs(g - anchor.guide);
            if (diff < bestVDiff && diff < snapTolerance) {
                bestVDiff = diff;
                bestVertical = { lineGuide: g, offset: anchor.offset, orientation: "V", snap: anchor.snap };
                if (bestVDiff === 0) break vSearch;
            }
        }
    }

    let bestHorizontal: Guide | null = null;
    let bestHDiff = Infinity;

    hSearch: for (const g of allHNodes) {
        for (const anchor of currHNode) {
            const diff = Math.abs(g - anchor.guide);
            if (diff < bestHDiff && diff < snapTolerance) {
                bestHDiff = diff;
                bestHorizontal = { lineGuide: g, offset: anchor.offset, orientation: "H", snap: anchor.snap };
                if (bestHDiff === 0) break hSearch;
            }
        }
    }

    return [bestVertical, bestHorizontal].filter(Boolean) as Guide[];
}

export function drawGuideLines(guides: Guide[], guideLinesRef: React.RefObject<Konva.Line[]>, layer: Konva.Layer, stage: Konva.Stage) {
    const len = Math.max(stage.width(), stage.height()) * 4;
    for (const g of guides) {
        const line = new Konva.Line({
            points: g.orientation === "H" ? [-len, 0, len, 0] : [0, -len, 0, len],
            stroke: "#4882ED",
            strokeWidth: 1,
            dash: [4, 6],
            name: "GuideLine",
            listening: false,
            perfectDrawEnabled: false,
        });
        layer.add(line);
        if (g.orientation === "H") {
            line.absolutePosition({ x: 0, y: g.lineGuide });
        } else {
            line.absolutePosition({ x: g.lineGuide, y: 0 });
        }
        guideLinesRef.current.push(line);
    }
}

export function clearGuideLines(guideLinesRef: React.RefObject<Konva.Line[]>) {
    if (!guideLinesRef.current) return;
    guideLinesRef.current.forEach((line) => line.destroy());
    guideLinesRef.current = [];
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

    stageRef.current = stage;
    controlLayerRef.current = controlLayer;
    contentLayerRef.current = contentLayer;
    sessionLayerRef.current = sessionLayer;

    stage.add(contentLayer, sessionLayer, controlLayer);
    controlLayer.add(tr);
    controlLayer.add(a1);
    controlLayer.add(a2);
    controlLayer.add(sr);

    return { stage, controlLayer, contentLayer, sessionLayer, sr, tr, a1, a2 };
};

export const handleCanvasMouseDown = ({
    e,
    stage,
    contentLayer,
    sessionLayer,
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
        contentLayer.listening(false);
        sessionLayer.listening(false);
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
        contentLayer.add(shape);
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
        contentLayer.listening(true);
        sessionLayer.listening(true);
        return;
    }

    if (selectedToolRef.current === "select") {
        if (!sr.visible()) return;

        if (sr.width() > 10 || sr.height() > 10) {
            const cr = sr.getClientRect();

            const allShapes = contentLayer.find("Shape").filter((shape) => !!shape.id());
            const allMedias = sessionLayer.find("Image").filter((media) => !!media.name());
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

export const handleCanvasDragStart = ({ e, layer, selectedShapesRef, prevRecordRef, setCurrentObject }: CanvasDragStart) => {
    let tNode = e.target;

    if (tNode.name().includes("Anchor_") && tNode.getAttr("shapeId")) {
        tNode = layer.findOne(`#${tNode.getAttr("shapeId")}`) as Konva.Shape;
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

    setCurrentObject(null);
};

export const handleCanvasDragMove = ({
    e,
    stage,
    controlLayer,
    contentLayer,
    sessionLayer,
    a1,
    a2,
    guideLinesRef,
    selectedShapesRef,
    throttleSyncShape,
}: CanvasDragMove) => {
    if (!selectedShapesRef.current.length) return;

    clearGuideLines(guideLinesRef);

    const nodes = selectedShapesRef.current;
    const tNode = e.target;

    if (tNode.name().includes("Anchor_")) {
        const shape = nodes[0];
        if (!shape || !shape.id()) return;

        const relativeX = (tNode.x() - shape.x()) / shape.scaleX();
        const relativeY = (tNode.y() - shape.y()) / shape.scaleY();

        const currPoint = (shape as Konva.Line).points();
        const anchorNum = parseInt(tNode.name().split("_")[1]);

        (shape as Konva.Line).points(getPoint(currPoint, anchorNum, [relativeX, relativeY]));

        throttleSyncShape({
            type: "UPDATE",
            shapeId: shape.id(),
            shapeData: shape.toObject(),
        });

        return;
    }

    if (nodes.length === 1) {
        const guidePoint = getGuidePoints(contentLayer, sessionLayer, stage, nodes);

        if (guidePoint.length) {
            drawGuideLines(guidePoint, guideLinesRef, controlLayer, stage);

            const absPos = nodes[0].getAbsolutePosition();

            guidePoint.forEach((gp) => {
                switch (gp.orientation) {
                    case "V": {
                        absPos.x = gp.lineGuide + gp.offset;
                        break;
                    }
                    case "H": {
                        absPos.y = gp.lineGuide + gp.offset;
                        break;
                    }
                }
            });

            nodes[0].setAbsolutePosition(absPos);
        }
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
    guideLinesRef,
    selectedShapesRef,
    prevRecordRef,
    setCurrentObject,
    handleBuildRecord,
}: CanvasDragEnd) => {
    if (!selectedShapesRef.current.length) return;

    clearGuideLines(guideLinesRef);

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

    if (currShapes.length === 1) setTransformer(tr, a1, a2, currShapes, setCurrentObject);
};

export const handleTransform = ({ e, throttleSyncShape }: CanvasTransform) => {
    const tNode = e.target;

    if (tNode instanceof Konva.Shape && !(tNode instanceof Konva.Line || tNode instanceof Konva.Arrow)) {
        if (tNode instanceof Konva.Text) {
            const currentFontSize = tNode.fontSize();
            const scaleX = tNode.scaleX();
            const scaleY = tNode.scaleY();

            const scaleFactor = (scaleX + scaleY) / 2;
            const newFontSize = currentFontSize * scaleFactor;

            tNode.setAttrs({
                fontSize: Math.round(newFontSize),
                scaleX: 1,
                scaleY: 1,
            });
        } else {
            const newWidth = tNode.width() * tNode.scaleX();
            const newHeight = tNode.height() * tNode.scaleY();

            tNode.setAttrs({
                width: Math.round(newWidth),
                height: Math.round(newHeight),
                scaleX: 1,
                scaleY: 1,
            });
        }

        if (tNode.id()) {
            throttleSyncShape({
                type: "UPDATE",
                shapeId: tNode.id(),
                shapeData: tNode.toObject(),
            });
        }
    }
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
    const scaleBy = 1.1;
    const oldZoom = stage.scaleX() * 100;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
        x: (pointer.x - stage.x()) / stage.scaleX(),
        y: (pointer.y - stage.y()) / stage.scaleX(),
    };

    let newZoom = e.evt.deltaY > 0 ? oldZoom * scaleBy : oldZoom / scaleBy;

    newZoom = Math.min(Math.max(newZoom, 10), 1000);
    newZoom = Math.round(newZoom / 10) * 10;

    setZoom(newZoom);

    const scale = newZoom / 100;
    stage.scale({ x: scale, y: scale });

    const newPos = {
        x: pointer.x - mousePointTo.x * scale,
        y: pointer.y - mousePointTo.y * scale,
    };
    stage.position(newPos);
};
