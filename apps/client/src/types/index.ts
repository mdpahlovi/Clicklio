import type { BuildRecords } from "@/hooks/useCanvas";
import type { EditProps } from "@/hooks/useItemActions";
import Konva from "konva";
import type { Device } from "mediasoup-client";
import type { DebouncedState } from "use-debounce";

export type Action = "CREATE" | "UPDATE" | "DELETE";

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
};

export type CanvasMouseDown = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    sr: Konva.Rect;
    hasDraggedRef: React.RefObject<boolean>;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    shapeRef: React.RefObject<Konva.Shape | null>;
    deleteObjectRef: React.RefObject<Map<string, Konva.Shape> | null>;
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
};

export type CanvasMouseMove = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    sr: Konva.Rect;
    hasDraggedRef: React.RefObject<boolean>;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    shapeRef: React.RefObject<Konva.Shape | null>;
    deleteObjectRef: React.RefObject<Map<string, Konva.Shape> | null>;
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
};

export type CanvasMouseUp = {
    e: Konva.KonvaEventObject<any>;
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
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
    handleBuildRecords: (prop: BuildRecords) => void;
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
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
    handleBuildRecords: (prop: BuildRecords) => void;
};

export type CanvasDragMove = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    a1: Konva.Circle;
    a2: Konva.Circle;
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
};

export type CanvasDragEnd = {
    e: Konva.KonvaEventObject<DragEvent>;
    layer: Konva.Layer;
    prevRecordRef: React.RefObject<ShapeEvent[] | null>;
    setCurrentObject: (object: Konva.Shape | null) => void;
    handleBuildRecords: (prop: BuildRecords) => void;
};

export type CanvasTransform = {
    e: Konva.KonvaEventObject<any>;
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
};

export type CanvasTransformEnd = {
    e: Konva.KonvaEventObject<any>;
    prevRecordRef: React.RefObject<ShapeEvent[] | null>;
    setCurrentObject: (object: Konva.Shape | null) => void;
    handleBuildRecords: (prop: BuildRecords) => void;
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

export type CreateEvent = {
    action: Action;
    object: Konva.Node;
};

export type BuildRecord = {
    action: Action;
    record: Konva.Node[];
    prevRecord?: ShapeEvent[];
};
