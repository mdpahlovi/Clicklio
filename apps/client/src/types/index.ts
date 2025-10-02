import type { EditProps } from "@/hooks/useItemActions";
import Konva from "konva";
import type { Device } from "mediasoup-client";

export type Action = "CREATE" | "UPDATE" | "DELETE";

export type CurrentObject = {
    name: string;
    type: string;
    x: string;
    y: string;
    width: string;
    height: string;
    fontSize: string;
    fontFamily: string;
    fill: string;
    stroke: string;
    strokeWidth: string;
    strokeStyle: string;
    cornerRadius: string;
    maxCornerRadius: string;
    opacity: string;
};

export type Tool =
    | "panning"
    | "select"
    | "rect"
    | "diamond"
    | "triangle"
    | "circle"
    | "line"
    | "arrow"
    | "path"
    | "text"
    | "image"
    | "webcam"
    | "eraser";

export type CanvasProps = {
    room: string | null;
    device: Device | null;
    stageRef: React.RefObject<Konva.Stage | null>;
    isEditing: React.RefObject<boolean>;
    handleEdit: (props: EditProps) => void;
    handleDuplicate: () => void;
    handleDelete: () => void;
    handleZoom: (type: "zoomIn" | "zoomOut" | "resetZoom") => void;
    handleUndoRedo: (action: "undo" | "redo") => void;
};

export type SidebarProps = {
    stage: Konva.Stage;
};

export type FloatingMenuProps = {
    handleEdit: (props: EditProps) => void;
    handleDuplicate: () => void;
    handleDelete: () => void;
};

export type FloatingMenuItemProps = {
    open: boolean;
    onOpenChange: () => void;
    currentObject: CurrentObject;
    handleEdit: (props: EditProps) => void;
};

export type FloatingMenuSubItemProps = {
    currentObject: CurrentObject;
    handleEdit: (props: EditProps) => void;
};

export type ActionsProps = {
    currentObject: CurrentObject;
    handleDuplicate: () => void;
    handleDelete: () => void;
};

export type BottomToolbarProps = {
    handleZoom: (type: "zoomIn" | "zoomOut" | "resetZoom") => void;
    handleUndoRedo: (action: "undo" | "redo") => void;
};

export type InitializeKonva = {
    stageRef: React.RefObject<Konva.Stage | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    controlLayerRef: React.RefObject<Konva.Layer | null>;
    sessionLayerRef: React.RefObject<Konva.Layer | null>;
};

export type CanvasMouseDown = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    sr: Konva.Rect;
    hasDraggedRef: React.RefObject<boolean>;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    selectedShapesRef: React.RefObject<Konva.Shape[]>;
    deleteObjectRef: React.RefObject<Map<string, Konva.Shape> | null>;
    throttleSyncShape: (event: ShapeEvent) => void;
};

export type CanvasMouseMove = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    sr: Konva.Rect;
    hasDraggedRef: React.RefObject<boolean>;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    selectedShapesRef: React.RefObject<Konva.Shape[]>;
    deleteObjectRef: React.RefObject<Map<string, Konva.Shape> | null>;
    throttleSyncShape: (event: ShapeEvent) => void;
};

export type CanvasMouseUp = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    contentLayer: Konva.Layer;
    sessionLayer: Konva.Layer;
    sr: Konva.Rect;
    tr: Konva.Transformer;
    a1: Konva.Circle;
    a2: Konva.Circle;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    selectedShapesRef: React.RefObject<Konva.Shape[]>;
    deleteObjectRef: React.RefObject<Map<string, Konva.Shape> | null>;
    throttleSyncShape: (event: ShapeEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
    setTool: (tool: Tool) => void;
    setCurrentObject: (object: Konva.Shape | null) => void;
};

export type CanvasClick = {
    e: Konva.KonvaEventObject<any>;
    tr: Konva.Transformer;
    a1: Konva.Circle;
    a2: Konva.Circle;
    hasDraggedRef: React.RefObject<boolean>;
    setCurrentObject: (object: Konva.Shape | null) => void;
};

export type CanvasDoubleClick = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    tr: Konva.Transformer;
    isEditing: React.RefObject<boolean>;
    throttleSyncShape: (event: ShapeEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export type CanvasDragStart = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    contentLayer: Konva.Layer;
    sessionLayer: Konva.Layer;
    nodePointsRef: React.RefObject<{ vPoints: number[]; hPoints: number[] }>;
    selectedShapesRef: React.RefObject<Konva.Shape[]>;
    prevRecordRef: React.RefObject<ShapeEvent[]>;
    setCurrentObject: (object: Konva.Shape | null) => void;
};

export type CanvasDragMove = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    tr: Konva.Transformer;
    a1: Konva.Circle;
    a2: Konva.Circle;
    vL: Konva.Line;
    hL: Konva.Line;
    nodePointsRef: React.RefObject<{ vPoints: number[]; hPoints: number[] }>;
    selectedShapesRef: React.RefObject<Konva.Shape[]>;
    throttleSyncShape: (event: ShapeEvent) => void;
};

export type CanvasDragEnd = {
    tr: Konva.Transformer;
    a1: Konva.Circle;
    a2: Konva.Circle;
    vL: Konva.Line;
    hL: Konva.Line;
    nodePointsRef: React.RefObject<{ vPoints: number[]; hPoints: number[] }>;
    selectedShapesRef: React.RefObject<Konva.Shape[]>;
    prevRecordRef: React.RefObject<ShapeEvent[]>;
    setCurrentObject: (object: Konva.Shape | null) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export type CanvasTransformStart = {
    tr: Konva.Transformer;
    selectedShapesRef: React.RefObject<Konva.Shape[]>;
    prevRecordRef: React.RefObject<ShapeEvent[]>;
    setCurrentObject: (object: Konva.Shape | null) => void;
};

export type CanvasTransform = {
    e: Konva.KonvaEventObject<any>;
    selectedShapesRef: React.RefObject<Konva.Shape[]>;
    throttleSyncShape: (event: ShapeEvent) => void;
};

export type RenderShape = {
    layer: Konva.Layer;
    event: ShapeEvent;
    nodes: Konva.Node[];
};

export type CanvasZoom = {
    e: Konva.KonvaEventObject<WheelEvent>;
    stage: Konva.Stage;
    setZoom: (zoom: number) => void;
};

export type WindowKeyDown = {
    e: KeyboardEvent;
    stage: Konva.Stage | null;
    isEditing: React.RefObject<boolean>;
    setTool: (tool: Tool) => void;
    handleCopy: () => void;
    handleCut: () => void;
    handlePaste: () => void;
    handleDuplicate: () => void;
    handleDelete: () => void;
    handleZoom: (type: "zoomIn" | "zoomOut" | "resetZoom") => void;
    handleUndoRedo: (action: "undo" | "redo") => void;
};

export type ShapeEvent = {
    type: Action;
    shapeId: string;
    shapeData: Record<string, unknown> | null;
};

export type BuildRecord =
    | { kind: "action"; type: Action; shapes: Konva.Shape[] }
    | { kind: "record"; prevRecord: ShapeEvent[]; nextRecord: ShapeEvent[] };
