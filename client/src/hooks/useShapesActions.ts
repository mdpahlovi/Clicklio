import Konva from "konva";
import { useCallback, useRef } from "react";
import { toast } from "react-toastify";
import { useDebouncedCallback } from "use-debounce";
import { v4 as uuid } from "uuid";
import type React from "react";
import type { Connection } from "@/constants/konva";
import type { BuildEvent, BuildRecord, CurrentObject, ShapeEvent, Tool } from "@/types";
import { supportAttrs, validate } from "@/constants/config";
import { Image } from "@/constants/konva";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { createShape } from "@/utils/canvas";
import { createEvent, getCanvasNodes, getLayer, getNodes, getOverlayNode, setTransformer } from "@/utils/utils";

type ShapesActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    connectionRef: React.RefObject<Connection | null>;
    selectedToolRef: React.RefObject<Tool>;
    throttleSyncShape: (prop: BuildEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export type EditProps = { attr: keyof CurrentObject; value: string };

export function useShapesActions({ stageRef, connectionRef, selectedToolRef, throttleSyncShape, handleBuildRecord }: ShapesActionsProps) {
    const setTool = useCanvasStore((state) => state.setTool);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);
    const copiedEventsRef = useRef<Array<ShapeEvent>>([]);

    const debouncedBuildRecord = useDebouncedCallback((prop: BuildRecord) => {
        handleBuildRecord(prop);
    }, 500);

    const handleEdit = useCallback(({ attr, value }: EditProps) => {
        const stage = stageRef.current;
        if (!stage) return;
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        const nodes = getNodes(tr, ar);
        if (!nodes.length) return;

        const prevEvents: Array<ShapeEvent> = [];
        const nextEvents: Array<ShapeEvent> = [];

        for (const node of nodes) {
            if (!supportAttrs[node.className].has(attr)) continue;

            prevEvents.push(createEvent("UPDATE", node));

            switch (attr) {
                case "fontSize":
                    node.setAttrs({ fontSize: Number(value) });
                    break;
                case "fontFamily":
                    node.setAttrs({ fontFamily: value });
                    break;
                case "fill":
                    node.setAttrs({ fill: value });
                    break;
                case "stroke":
                    node.setAttrs({ stroke: value });
                    break;
                case "strokeWidth":
                    node.setAttrs({ strokeWidth: Number(value) });
                    break;
                case "strokeStyle":
                    if (value === "solid") {
                        node.setAttrs({ dash: [] });
                    } else if (value === "dashed") {
                        node.setAttrs({ dash: [8, 4] });
                    } else if (value === "dotted") {
                        node.setAttrs({ dash: [2, 2] });
                    }
                    break;
                case "rows":
                    node.setAttrs({ rows: Number(value) });
                    break;
                case "columns":
                    node.setAttrs({ columns: Number(value) });
                    break;
                case "cornerRadius":
                    node.setAttrs({ cornerRadius: Number(value) });
                    break;
                case "opacity":
                    node.setAttrs({ opacity: Number(value) });
                    break;
                default:
                    continue;
            }

            nextEvents.push(createEvent("UPDATE", node));

            throttleSyncShape({ type: "UPDATE", shape: node });
        }

        debouncedBuildRecord({ prevEvents, nextEvents });
    }, []);

    const getSelectedShapes = useCallback(() => {
        const stage = stageRef.current;
        if (!stage) return { shapes: [], events: [] };
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        const shapes: Array<Konva.Shape | Konva.Group> = [];
        const events: Array<ShapeEvent> = [];

        for (const node of getNodes(tr, ar)) {
            if (validate.canClipboard(node)) {
                shapes.push(node);
                events.push(createEvent("CREATE", node));
            }
        }

        return { shapes, events };
    }, []);

    const createShapes = useCallback((events: Array<ShapeEvent>) => {
        const stage = stageRef.current;
        if (!stage || !events.length) return [];
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        const shapes: Array<Konva.Shape | Konva.Group> = [];
        const prevEvents: Array<ShapeEvent> = [];
        const nextEvents: Array<ShapeEvent> = [];

        for (const event of events) {
            const shape = createShape({ stage, event });
            if (!shape) continue;

            shape.setAttrs({
                x: shape.x() + 20,
                y: shape.y() + 20,
                id: uuid(),
            });

            if (shape instanceof Konva.Group) {
                const childId: Array<string> = [];

                shape.children.forEach((child) => {
                    child.setAttrs({ id: uuid() });
                    childId.push(child.id());
                });

                shape.setAttrs({ childId });
            }

            shapes.push(shape);
            prevEvents.push(createEvent("DELETE", shape));
            nextEvents.push(createEvent("CREATE", shape));

            throttleSyncShape({ type: "CREATE", shape });
        }

        handleBuildRecord({ prevEvents, nextEvents });

        if (selectedToolRef.current === "select") {
            setTransformer(tr, ar, shapes, setSelectedNode);
        }

        return events;
    }, []);

    const deleteShapes = useCallback((shapes: Array<Konva.Shape | Konva.Group>) => {
        const stage = stageRef.current;
        const connection = connectionRef.current;
        if (!stage || !connection || !shapes.length) return;
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        const prevEvents: Array<ShapeEvent> = [];
        const nextEvents: Array<ShapeEvent> = [];

        shapes.forEach((shape) => {
            prevEvents.push(createEvent("CREATE", shape));
            nextEvents.push(createEvent("DELETE", shape));

            shape.destroy();
            connection.destroy(shape);
            throttleSyncShape({ type: "DELETE", shape });
        });

        handleBuildRecord({ prevEvents, nextEvents });

        setTransformer(tr, ar, [], setSelectedNode);
    }, []);

    const handleCopy = useCallback(() => {
        const { events } = getSelectedShapes();

        copiedEventsRef.current = events;
    }, []);

    const handleCut = useCallback(() => {
        const { shapes, events } = getSelectedShapes();

        copiedEventsRef.current = events;
        deleteShapes(shapes);
    }, []);

    const handlePaste = useCallback(() => {
        const copiedEvents = copiedEventsRef.current;
        const pastedEvents = createShapes(copiedEvents);

        copiedEventsRef.current = pastedEvents;
    }, []);

    const handleDuplicate = useCallback(() => {
        const { events } = getSelectedShapes();
        const pastedEvents = createShapes(events);

        copiedEventsRef.current = pastedEvents;
    }, []);

    const handleDelete = useCallback(() => {
        const { shapes } = getSelectedShapes();

        deleteShapes(shapes);
    }, []);

    const handleSelect = useCallback(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");
        const nodes = getCanvasNodes(stage);

        setTransformer(tr, ar, nodes, setSelectedNode);
    }, []);

    const handleImageUpload = useCallback(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const layer = getLayer(stage, "Content");
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.style.display = "none";

        const cleanup = () => {
            if (document.body.contains(fileInput)) {
                document.body.removeChild(fileInput);
            }
            setTool("select");
        };

        fileInput.onchange = (event) => {
            const file = (event.target as HTMLInputElement).files?.[0];
            if (!file) {
                cleanup();
                return;
            }

            if (!file.type.startsWith("image/")) {
                toast.error("Please select a valid image file");
                cleanup();
                return;
            }

            if (file.size > 500 * 1024) {
                toast.error("Please select a image under 500KB");
                cleanup();
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                Image.createFromURL(reader.result as string, (shape) => {
                    layer.add(shape);
                    shape.setDefaultAttrs();
                    shape.setAttrs({
                        imageData: reader.result as string,
                        id: uuid(),
                        draggable: true,
                        perfectDrawEnabled: false,
                    });

                    throttleSyncShape({ type: "CREATE", shape });
                    handleBuildRecord({ type: "CREATE", shapes: [shape] });

                    setTransformer(tr, ar, [shape], setSelectedNode);
                    cleanup();
                });
            };

            reader.onerror = () => {
                toast.error("Failed to read file. Please try again.");
                cleanup();
            };

            reader.readAsDataURL(file);
        };

        fileInput.oncancel = () => cleanup();

        document.body.appendChild(fileInput);
        fileInput.click();
    }, []);

    return {
        handleEdit,
        handleCopy,
        handleCut,
        handlePaste,
        handleDuplicate,
        handleDelete,
        handleSelect,
        handleImageUpload,
    };
}
