import type { Anchor, Connection, ConnectionPoint, SnapLine, Transformer } from "@/constants/konva";
import type { SnapHelper } from "@/constants/snap-helper";
import type { PortEnds } from "@/constants/snap-helper/types";
import type { EditProps } from "@/hooks/useShapesActions";
import type Konva from "konva";

export type Action = "CREATE" | "UPDATE" | "DELETE";

export type SelectedNode = {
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
    rows: string;
    columns: string;
    cornerRadius: string;
    maxCornerRadius: string;
    opacity: string;
    canClipboard: boolean;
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
    | "table"
    | "image"
    | "webcam"
    | "eraser";

export type SidebarProps = {
    stage: Konva.Stage;
};

export type FloatingMenuItemProps = {
    selectedNode: SelectedNode;
    handleEdit: (props: EditProps) => void;
    fields: Set<string>;
};

export type ActionsProps = {
    selectedNode: SelectedNode;
};

export type InitializeKonva = {
    stageRef: React.RefObject<Konva.Stage | null>;
    animationRef: React.RefObject<Konva.Animation | null>;
    connectionRef: React.RefObject<Connection | null>;
};

export type CanvasMouseDown = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    connection: Connection;
    sr: Konva.Rect;
    cp: ConnectionPoint;
    isEditing: React.RefObject<boolean>;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    erasableShapesRef: React.RefObject<Map<string, Konva.Shape | Konva.Group> | null>;
    throttleSyncShape: (props: BuildEvent) => void;
};

export type CanvasMouseMove = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    pointer: Konva.Vector2d;
    sr: Konva.Rect;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    erasableShapesRef: React.RefObject<Map<string, Konva.Shape | Konva.Group> | null>;
    throttleSyncShape: (props: BuildEvent) => void;
};

export type CanvasMouseUp = {
    stage: Konva.Stage;
    connection: Connection;
    sr: Konva.Rect;
    tr: Transformer;
    ar: Anchor;
    cp: ConnectionPoint;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    erasableShapesRef: React.RefObject<Map<string, Konva.Shape | Konva.Group> | null>;
    setTool: (tool: Tool) => void;
    throttleSyncShape: (props: BuildEvent) => void;
    handleBuildRecord: (props: BuildRecord) => void;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
};

export type CanvasClick = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
    ar: Anchor;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
};

export type CanvasDoubleClick = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
    ar: Anchor;
    isEditing: React.RefObject<boolean>;
    prevEventsRef: React.RefObject<Array<ShapeEvent>>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
};

export type CanvasEditorInput = {
    e: Konva.KonvaEventObject<undefined>;
    throttleSyncShape: (props: BuildEvent) => void;
};

export type CanvasEditorClose = {
    e: Konva.KonvaEventObject<"click" | "enter" | "esc" | "switch">;
    tr: Transformer;
    ar: Anchor;
    isEditing: React.RefObject<boolean>;
    prevEventsRef: React.RefObject<Array<ShapeEvent>>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
    throttleSyncShape: (props: BuildEvent) => void;
    handleBuildRecord: (props: BuildRecord) => void;
};

export type CanvasCreateConnection = {
    e: Konva.KonvaEventObject<undefined>;
    roomRef: React.RefObject<string | null>;
};

export type CanvasDragStart = {
    e: Konva.KonvaEventObject<DragEvent>;
    stage: Konva.Stage;
    tr: Transformer;
    ar: Anchor;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
};

export type CanvasDragMove = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
    ar: Anchor;
    sl: SnapLine;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    prevEventsRef: React.RefObject<Array<ShapeEvent>>;
    nextEventsRef: React.RefObject<Array<ShapeEvent>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    throttleSyncShape: (props: BuildEvent) => void;
};

export type CanvasDragEnd = {
    connection: Connection;
    ar: Anchor;
    sl: SnapLine;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    prevEventsRef: React.RefObject<Array<ShapeEvent>>;
    nextEventsRef: React.RefObject<Array<ShapeEvent>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
    handleBuildRecord: (props: BuildRecord) => void;
};

export type CanvasTransformStart = {
    stage: Konva.Stage;
    tr: Transformer;
    ar: Anchor;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
};

export type CanvasTransform = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
    sl: SnapLine;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    prevEventsRef: React.RefObject<Array<ShapeEvent>>;
    nextEventsRef: React.RefObject<Array<ShapeEvent>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    throttleSyncShape: (props: BuildEvent) => void;
};

export type AnchorDragStart = {
    stage: Konva.Stage;
    connection: Connection;
    ar: Anchor;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
};

export type AnchorDragMove = {
    e: any;
    ar: Anchor;
    sl: SnapLine;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    prevEventsRef: React.RefObject<Array<ShapeEvent>>;
    nextEventsRef: React.RefObject<Array<ShapeEvent>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    throttleSyncShape: (props: BuildEvent) => void;
};

export type RenderShape = {
    stage: Konva.Stage;
    connection: Connection;
    event: ShapeEvent;
    nodes: Array<Konva.Shape | Konva.Group>;
};

export type CanvasZoom = {
    e: Konva.KonvaEventObject<WheelEvent>;
    stage: Konva.Stage;
    pointer: Konva.Vector2d | null;
};

export type WindowKeyDown = {
    e: KeyboardEvent;
    stage: Konva.Stage | null;
    isEditing: React.RefObject<boolean>;
    setTool: (tool: Tool) => void;
    handleSelect: () => void;
    handleCopy: () => void;
    handleCut: () => void;
    handlePaste: () => void;
    handleDuplicate: () => void;
    handleDelete: () => void;
    applyRecordAction: (action: "undo" | "redo") => void;
};

export type ShapeEvent = {
    type: Action;
    shapeId: string;
    shapeData: {
        attrs: Record<string, unknown>;
        className: string;
        children?: Array<ShapeEvent["shapeData"]>;
    };
};

export type ConnectionEvent = {
    type: Action;
    connectionId: string;
    connectionData: {
        source: PortEnds | null;
        target: PortEnds | null;
    };
};

export type BuildEvent = { type: Action; shape: Konva.Shape | Konva.Group } | { event: ShapeEvent };

export type BuildRecord =
    | { type: Action; shapes: Array<Konva.Shape | Konva.Group> }
    | { prevEvents: Array<ShapeEvent>; nextEvents: Array<ShapeEvent> };
