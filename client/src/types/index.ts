import type { Anchor, ConnectionPoint, Connector, SnapLine, Transformer } from "@/constants/konva";
import type { SnapHelper } from "@/constants/snap-helper";
import type { PortEnds } from "@/constants/snap-helper/types";
import type { EditProps } from "@/hooks/useShapesActions";
import type Konva from "konva";

export type Action = "CREATE" | "UPDATE" | "DELETE";

export type CurrentObject = {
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
    currentObject: CurrentObject;
    handleEdit: (props: EditProps) => void;
    fields: Set<string>;
};

export type ActionsProps = {
    currentObject: CurrentObject;
};

export type InitializeKonva = {
    stageRef: React.RefObject<Konva.Stage | null>;
    animationRef: React.RefObject<Konva.Animation | null>;
    connectorRef: React.RefObject<Connector | null>;
};

export type CanvasMouseDown = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    connector: Connector;
    sr: Konva.Rect;
    cp: ConnectionPoint;
    isEditing: React.RefObject<boolean>;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    erasableShapesRef: React.RefObject<Map<string, Konva.Shape | Konva.Group> | null>;
    throttleSyncShape: (prop: BuildEvent) => void;
};

export type CanvasMouseMove = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    sr: Konva.Rect;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    erasableShapesRef: React.RefObject<Map<string, Konva.Shape | Konva.Group> | null>;
    throttleSyncShape: (prop: BuildEvent) => void;
};

export type CanvasMouseUp = {
    stage: Konva.Stage;
    connector: Connector;
    sr: Konva.Rect;
    tr: Transformer;
    ar: Anchor;
    cp: ConnectionPoint;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    erasableShapesRef: React.RefObject<Map<string, Konva.Shape | Konva.Group> | null>;
    setTool: (tool: Tool) => void;
    throttleSyncShape: (prop: BuildEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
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
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
};

export type CanvasEditorInput = {
    e: any;
    isEditing: React.RefObject<boolean>;
    throttleSyncShape: (prop: BuildEvent) => void;
};

export type CanvasEditorClose = {
    e: any;
    tr: Transformer;
    ar: Anchor;
    isEditing: React.RefObject<boolean>;
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
    throttleSyncShape: (prop: BuildEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export type CanvasDragStart = {
    e: Konva.KonvaEventObject<DragEvent>;
    stage: Konva.Stage;
    tr: Transformer;
    ar: Anchor;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
};

export type CanvasDragMove = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
    ar: Anchor;
    sl: SnapLine;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    throttleSyncShape: (prop: BuildEvent) => void;
};

export type CanvasDragEnd = {
    connector: Connector;
    ar: Anchor;
    sl: SnapLine;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export type CanvasTransformStart = {
    stage: Konva.Stage;
    tr: Transformer;
    ar: Anchor;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
};

export type CanvasTransform = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
    sl: SnapLine;
    selectedShapesRef: React.RefObject<Array<Konva.Shape | Konva.Group>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    throttleSyncShape: (prop: BuildEvent) => void;
};

export type AnchorDragStart = {
    stage: Konva.Stage;
    connector: Connector;
    ar: Anchor;
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
};

export type AnchorDragMove = {
    e: any;
    ar: Anchor;
    sl: SnapLine;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    throttleSyncShape: (prop: BuildEvent) => void;
};

export type AnchorDragEnd = {
    connector: Connector;
    ar: Anchor;
    sl: SnapLine;
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    snapHelperRef: React.RefObject<SnapHelper | null>;
    setSelectedNode: (node: Konva.Shape | Konva.Group | null) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export type RenderShape = {
    stage: Konva.Stage;
    connector: Connector;
    event: ShapeEvent;
    nodes: Array<Konva.Shape | Konva.Group>;
};

export type CanvasZoom = {
    e: Konva.KonvaEventObject<WheelEvent>;
    stage: Konva.Stage;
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
        children?: Array<string>;
    };
    childData?: Array<ShapeEvent["shapeData"]>;
};

export type ConnectionEvent = {
    type: Action;
    connectionId: string;
    connectionData: {
        source: PortEnds | null;
        target: PortEnds | null;
    };
};

export type BuildEvent = { type: Action; shape: Konva.Shape | Konva.Group; delete?: Array<string> };

export type BuildRecord =
    | { type: Action; shapes: Array<Konva.Shape | Konva.Group>; delete?: Array<string> }
    | { prevRecord: Array<ShapeEvent>; nextRecord: Array<ShapeEvent> };
