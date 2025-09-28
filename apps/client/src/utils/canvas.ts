import { anchorConfig, selectRectConfig } from "@/constants";
import { Transformer } from "@/constants/konva";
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
} from "@/types";
import { createSpecificShape, updateSpecificShape } from "@/utils/shapes";
import { getNodes, setTransformer } from "@/utils/utils";
import Konva from "konva";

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
    const tr = new Transformer({}) as Konva.Transformer;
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
    shapeRef,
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

    shapeRef.current = createSpecificShape(selectedToolRef.current, pointer) || null;
    if (shapeRef.current) {
        contentLayer.add(shapeRef.current);
        throttleSyncShape({
            type: "CREATE",
            shapeId: shapeRef.current.id(),
            shapeData: shapeRef.current.toObject(),
        });
    }
};

export const handleCanvasMouseMove = ({
    e,
    stage,
    sr,
    hasDraggedRef,
    startPointRef,
    selectedToolRef,
    shapeRef,
    deleteObjectRef,
    throttleSyncShape,
}: CanvasMouseMove) => {
    const pointer = stage.getRelativePointerPosition();
    if (!pointer || !startPointRef.current) return;

    const distance = Math.sqrt(Math.pow(pointer.x - startPointRef.current.x, 2) + Math.pow(pointer.y - startPointRef.current.y, 2));
    if (distance > 5) hasDraggedRef.current = true;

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

    if (shapeRef.current) {
        updateSpecificShape(selectedToolRef.current, startPointRef.current, pointer, shapeRef.current, e.evt.shiftKey);
        throttleSyncShape({
            type: "UPDATE",
            shapeId: shapeRef.current.id(),
            shapeData: shapeRef.current.toObject(),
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
    shapeRef,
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

        if (sr.width() > 5 || sr.height() > 5) {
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

    let object = shapeRef.current;
    if (object) {
        if (object.width() > 5 || object.height() > 5) {
            handleBuildRecord({
                kind: "action",
                type: "CREATE",
                shapes: [object],
            });
            setTransformer(tr, a1, a2, [object], setCurrentObject);
        } else {
            object.destroy();
            throttleSyncShape({
                type: "DELETE",
                shapeId: object.id(),
                shapeData: null,
            });
        }
    }

    startPointRef.current = null;
    selectedToolRef.current = "select";
    shapeRef.current = null;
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

export const handleCanvasDragStart = ({ e, layer, tr, a1, a2, prevRecordRef, nextRecordRef, setCurrentObject }: CanvasDragStart) => {
    const nodes = getNodes(layer, tr, a1, a2);

    if (e.target.id()) {
        if (prevRecordRef.current.map((pr) => pr.shapeId).includes(e.target.id())) {
            return;
        } else {
            for (const node of nodes.length ? nodes : [e.target]) {
                if (node.id()) {
                    prevRecordRef.current.push({
                        type: "UPDATE",
                        shapeId: node.id(),
                        shapeData: node.toObject(),
                    });
                }
            }
            nextRecordRef.current = [];
        }
    }

    setCurrentObject(null);
};

export const handleCanvasDragMove = ({ e, layer, a1, a2, throttleSyncShape }: CanvasDragMove) => {
    const node = e.target;

    if (node.name() === "Anchor_1") {
        const shape = layer.findOne(`#${node.getAttr("shapeId")}`);
        if (shape) {
            const [, , x2, y2] = (shape as Konva.Line).points();
            const scaleX = shape.scaleX();
            const scaleY = shape.scaleY();

            const relativeX1 = (node.x() - shape.x()) / scaleX;
            const relativeY1 = (node.y() - shape.y()) / scaleY;

            (shape as Konva.Line).points([relativeX1, relativeY1, x2, y2]);

            throttleSyncShape({
                type: "UPDATE",
                shapeId: shape.id(),
                shapeData: shape.toObject(),
            });
        }
    }

    if (node.name() === "Anchor_2") {
        const shape = layer.findOne(`#${node.getAttr("shapeId")}`);
        if (shape) {
            const [x1, y1] = (shape as Konva.Line).points();
            const scaleX = shape.scaleX();
            const scaleY = shape.scaleY();

            const relativeX2 = (node.x() - shape.x()) / scaleX;
            const relativeY2 = (node.y() - shape.y()) / scaleY;

            (shape as Konva.Line).points([x1, y1, relativeX2, relativeY2]);

            throttleSyncShape({
                type: "UPDATE",
                shapeId: shape.id(),
                shapeData: shape.toObject(),
            });
        }
    }

    if ((node instanceof Konva.Line || node instanceof Konva.Arrow) && node.points().length === 4) {
        const points = node.points();
        a1.setPosition({ x: points[0] + node.x(), y: points[1] + node.y() });
        a2.setPosition({ x: points[2] + node.x(), y: points[3] + node.y() });
    }

    if (node.id()) {
        throttleSyncShape({
            type: "UPDATE",
            shapeId: node.id(),
            shapeData: node.toObject(),
        });
    }
};

export const handleCanvasDragEnd = ({
    e,
    layer,
    tr,
    a1,
    a2,
    prevRecordRef,
    nextRecordRef,
    setCurrentObject,
    handleBuildRecord,
}: CanvasDragEnd) => {
    const nodes = getNodes(layer, tr, a1, a2);

    if (e.target.id()) {
        if (nextRecordRef.current.map((nr) => nr.shapeId).includes(e.target.id())) {
            return;
        } else {
            for (const node of nodes.length ? nodes : [e.target]) {
                if (node.id()) {
                    nextRecordRef.current.push({
                        type: "UPDATE",
                        shapeId: node.id(),
                        shapeData: node.toObject(),
                    });
                }
            }

            handleBuildRecord({
                kind: "record",
                prevRecord: prevRecordRef.current,
                nextRecord: nextRecordRef.current,
            });

            prevRecordRef.current = [];
        }
    }

    if (nodes.length === 1) setCurrentObject(nodes[0]);
};

export const handleTransform = ({ e, throttleSyncShape }: CanvasTransform) => {
    const node = e.target;

    if (node instanceof Konva.Shape && !(node instanceof Konva.Line || node instanceof Konva.Arrow)) {
        node.setAttrs({
            width: node.width() * node.scaleX(),
            height: node.height() * node.scaleY(),
            scaleX: 1,
            scaleY: 1,
        });

        if (node.id()) {
            throttleSyncShape({
                type: "UPDATE",
                shapeId: node.id(),
                shapeData: node.toObject(),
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
