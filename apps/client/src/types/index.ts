import type { BuildRecords } from "@/hooks/useCanvas";
import type { EditProps } from "@/hooks/useItemActions";
import type { ShapeEvent } from "@/stores/canvas/useShapesStore";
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
    handleUndo: () => void;
    handleRedo: () => void;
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
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    shapeRef: React.RefObject<Konva.Shape | null>;
    deleteObjectRef: React.RefObject<Map<string, Konva.Shape> | null>;
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
};

export type CanvasMouseMove = {
    e: Konva.KonvaEventObject<MouseEvent | TouchEvent>;
    stage: Konva.Stage;
    sr: Konva.Rect;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    shapeRef: React.RefObject<Konva.Shape | null>;
    deleteObjectRef: React.RefObject<Map<string, Konva.Shape> | null>;
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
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
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
    handleBuildRecords: (prop: BuildRecords) => void;
    setTool: (tool: Tool) => void;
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
    tr: Konva.Transformer;
    a1: Konva.Circle;
    a2: Konva.Circle;
    prevRecordRef: React.RefObject<ShapeEvent[] | null>;
    setCurrentObject: (object: Konva.Shape | null) => void;
    handleBuildRecords: (prop: BuildRecords) => void;
};

export type CanvasTransform = {
    e: Konva.KonvaEventObject<Konva.Transformer>;
    throttledSyncShape: DebouncedState<(event: ShapeEvent) => void>;
};

export type CanvasTransformEnd = {
    e: Konva.KonvaEventObject<Konva.Transformer>;
    tr: Konva.Transformer;
    a1: Konva.Circle;
    a2: Konva.Circle;
    prevRecordRef: React.RefObject<ShapeEvent[] | null>;
    setCurrentObject: (object: Konva.Shape | null) => void;
    handleBuildRecords: (prop: BuildRecords) => void;
};

export type RenderShape = {
    layer: Konva.Layer;
    event: ShapeEvent;
    createShape: (key: string, shapeData: any) => void;
    deleteShape: (key: string) => void;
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

export type CreateEvent = {
    action: Action;
    object: Konva.Node;
};

export type BuildRecord = {
    action: Action;
    record: Konva.Node[];
    prevRecord?: ShapeEvent[];
};
