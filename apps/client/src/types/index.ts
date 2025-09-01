import Konva from "konva";
import type { Device } from "mediasoup-client";
import type { ShapeEvent } from "./event";

type Action = "CREATE" | "UPDATE" | "DELETE" | "UNDO" | "REDO";

export type CurrentObject = {
    id: string;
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
    | "eraser";

export type CanvasProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    selectedToolRef: React.RefObject<Tool | null>;
    room: string | null;
    device: Device | null;
    handleDuplicate: () => void;
    handleDelete: () => void;
    handleZoom: (type: "zoomIn" | "zoomOut" | "resetZoom") => void;
    handleUndo: () => void;
    handleRedo: () => void;
};

export type ImageUpload = {
    file: File;
    stage: Konva.Stage;
    createEvent: (event: ShapeEvent, isPrivate: boolean) => void;
};

export type SidebarProps = {
    stage: Konva.Stage;
};

export type FloatingMenuProps = {
    stage: Konva.Stage;
    handleDuplicate: () => void;
    handleDelete: () => void;
};

export type FloatingMenuItemProps = {
    open: boolean;
    onOpenChange: () => void;
    currentObject: CurrentObject;
    handleInputChange: (property: keyof CurrentObject, value: string) => void;
};

export type FloatingMenuSubItemProps = {
    currentObject: CurrentObject;
    handleInputChange: (property: keyof CurrentObject, value: string) => void;
};

export type ActionsProps = {
    currentObject: CurrentObject;
    handleDuplicate: () => void;
    handleDelete: () => void;
};

export type ToolbarProps = {
    stage: Konva.Stage;
    selectedToolRef: React.RefObject<Tool | null>;
};

export type BottomToolbarProps = {
    stage: Konva.Stage;
    handleZoom: (type: "zoomIn" | "zoomOut" | "resetZoom") => void;
    handleUndo: () => void;
    handleRedo: () => void;
};

export type InitializeKonva = {
    stageRef: React.RefObject<Konva.Stage | null>;
    layerRef: React.RefObject<Konva.Layer | null>;
    srRef: React.RefObject<Konva.Rect | null>;
    trRef: React.RefObject<Konva.Transformer | null>;
    a1Ref: React.RefObject<Konva.Circle | null>;
    a2Ref: React.RefObject<Konva.Circle | null>;
};

export type CanvasMouseDown = {
    e: Konva.KonvaEventObject<MouseEvent | TouchEvent>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    sr: Konva.Rect;
    tr: Konva.Transformer;
    a1: Konva.Circle;
    a2: Konva.Circle;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    shapeRef: React.RefObject<Konva.Shape | null>;
    deleteObjectRef: React.RefObject<Map<string, Konva.Shape> | null>;
};

export type CanvasMouseMove = {
    e: Konva.KonvaEventObject<MouseEvent | TouchEvent>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    sr: Konva.Rect;
    tr: Konva.Transformer;
    a1: Konva.Circle;
    a2: Konva.Circle;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    shapeRef: React.RefObject<Konva.Shape | null>;
    deleteObjectRef: React.RefObject<Map<string, Konva.Shape> | null>;
};

export type CanvasMouseUp = {
    e: Konva.KonvaEventObject<MouseEvent | TouchEvent>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    sr: Konva.Rect;
    tr: Konva.Transformer;
    a1: Konva.Circle;
    a2: Konva.Circle;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    shapeRef: React.RefObject<Konva.Shape | null>;
    deleteObjectRef: React.RefObject<Map<string, Konva.Shape> | null>;
    setTool: (tool: Tool) => void;
    createEvent: (event: ShapeEvent, isPrivate: boolean) => void;
    setCurrentObject: (object: Konva.Shape | null) => void;
};

export type CanvasClick = {
    e: Konva.KonvaEventObject<MouseEvent | TouchEvent>;
    tr: Konva.Transformer;
    a1: Konva.Circle;
    a2: Konva.Circle;
    setCurrentObject: (object: Konva.Shape | null) => void;
};

export type CanvasDoubleClick = {
    e: Konva.KonvaEventObject<MouseEvent | TouchEvent>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    tr: Konva.Transformer;
    isEditing: React.RefObject<boolean>;
    createEvent: (event: ShapeEvent, isPrivate: boolean) => void;
};

export type CanvasDragMove = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    a1: Konva.Circle;
    a2: Konva.Circle;
};

export type CanvasDragEnd = {
    e: Konva.KonvaEventObject<DragEvent>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    createEvent: (event: ShapeEvent, isPrivate: boolean) => void;
    setCurrentObject: (object: Konva.Shape | null) => void;
};

export type CanvasTransformMove = {
    e: Konva.KonvaEventObject<any>;
};

export type CanvasTransformEnd = {
    e: Konva.KonvaEventObject<any>;
    createEvent: (event: ShapeEvent, isPrivate: boolean) => void;
    setCurrentObject: (object: Konva.Shape | null) => void;
};

export type RenderCanvas = {
    shapes: Map<string, Record<string, unknown>>;
    stageRef: React.RefObject<Konva.Stage | null>;
};

export type CanvasZoom = {
    options: Konva.KonvaEventObject<WheelEvent>;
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
    handleUndo: () => void;
    handleRedo: () => void;
};

export type StoreCreateEvent = {
    action: Action;
    object: Konva.Node | null;
    createEvent: (event: ShapeEvent, isPrivate: boolean) => void;
};
