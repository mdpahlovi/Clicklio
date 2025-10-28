import type { Anchor, ConnectingAnchor, Transformer } from "@/constants/konva";
import type { SpeedTracker } from "@/constants/speed-tracker";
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
    | "note"
    | "image"
    | "webcam"
    | "eraser";

export type SidebarProps = {
    stage: Konva.Stage;
};

export type FloatingMenuItemProps = {
    currentObject: CurrentObject;
    handleEdit: (props: EditProps) => void;
};

export type FloatingMenuSubItemProps = {
    currentObject: CurrentObject;
    handleEdit: (props: EditProps) => void;
};

export type ActionsProps = {
    currentObject: CurrentObject;
};

export type VPointType = "left" | "center" | "right";
export type HPointType = "top" | "middle" | "bottom";

export type CPointType = "left-middle" | "right-middle" | "top-center" | "bottom-center";

export type PointInfo<T extends string> = {
    shape: Konva.Shape;
    type: T;
};

export type NodePoints = {
    vPoints: Set<number>;
    hPoints: Set<number>;
    vPointsMap: Map<number, Array<PointInfo<VPointType>>>;
    hPointsMap: Map<number, Array<PointInfo<HPointType>>>;
};

export type SnappedPoint = {
    vPoints?: Array<PointInfo<VPointType>>;
    hPoints?: Array<PointInfo<HPointType>>;
};

export type SnappedShape = {
    shape: Konva.Shape;
    point: CPointType;
};

export type ClosePoint =
    | {
          lineGuide: number;
          offset: number;
          direction: "V";
          snappedTo: SnappedPoint["vPoints"];
      }
    | {
          lineGuide: number;
          offset: number;
          direction: "H";
          snappedTo: SnappedPoint["hPoints"];
      };

export type InitializeKonva = {
    stageRef: React.RefObject<Konva.Stage | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    controlLayerRef: React.RefObject<Konva.Layer | null>;
    sessionLayerRef: React.RefObject<Konva.Layer | null>;
    animationRef: React.RefObject<Konva.Animation | null>;
    trRef: React.RefObject<Transformer | null>;
    arRef: React.RefObject<Anchor | null>;
};

export type CanvasMouseDown = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    layer: Konva.Layer;
    sr: Konva.Rect;
    ca: ConnectingAnchor;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    dragstopShapesRef: React.RefObject<Array<Konva.Shape>>;
    selectedShapesRef: React.RefObject<Array<Konva.Shape>>;
    erasableShapesRef: React.RefObject<Map<string, Konva.Shape> | null>;
    throttleSyncShape: (event: ShapeEvent) => void;
};

export type CanvasMouseMove = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    sr: Konva.Rect;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    selectedShapesRef: React.RefObject<Array<Konva.Shape>>;
    erasableShapesRef: React.RefObject<Map<string, Konva.Shape> | null>;
    throttleSyncShape: (event: ShapeEvent) => void;
};

export type CanvasMouseUp = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    contentLayer: Konva.Layer;
    sessionLayer: Konva.Layer;
    sr: Konva.Rect;
    tr: Transformer;
    ar: Anchor;
    ca: ConnectingAnchor;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    selectedToolRef: React.RefObject<Tool>;
    dragstopShapesRef: React.RefObject<Array<Konva.Shape>>;
    selectedShapesRef: React.RefObject<Array<Konva.Shape>>;
    erasableShapesRef: React.RefObject<Map<string, Konva.Shape> | null>;
    setTool: (tool: Tool) => void;
    throttleSyncShape: (event: ShapeEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
    setSelectedNode: (node: Konva.Shape | null) => void;
};

export type CanvasClick = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
    ar: Anchor;
    startPointRef: React.RefObject<{ x: number; y: number } | null>;
    setSelectedNode: (node: Konva.Shape | null) => void;
};

export type CanvasDoubleClick = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
    ar: Anchor;
    isEditing: React.RefObject<boolean>;
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    setSelectedNode: (node: Konva.Shape | null) => void;
};

export type CanvasEditorInput = {
    e: any;
    isEditing: React.RefObject<boolean>;
    throttleSyncShape: (event: ShapeEvent) => void;
};

export type CanvasEditorClose = {
    e: any;
    tr: Transformer;
    ar: Anchor;
    isEditing: React.RefObject<boolean>;
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    setSelectedNode: (node: Konva.Shape | null) => void;
    throttleSyncShape: (event: ShapeEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export type CanvasDragStart = {
    e: Konva.KonvaEventObject<DragEvent>;
    stage: Konva.Stage;
    contentLayer: Konva.Layer;
    sessionLayer: Konva.Layer;
    tr: Transformer;
    ar: Anchor;
    selectedShapesRef: React.RefObject<Array<Konva.Shape>>;
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    nodePointsRef: React.RefObject<NodePoints | null>;
    setSelectedNode: (node: Konva.Shape | null) => void;
};

export type CanvasDragMove = {
    e: Konva.KonvaEventObject<any>;
    stage: Konva.Stage;
    ar: Anchor;
    vL: Konva.Line;
    hL: Konva.Line;
    selectedShapesRef: React.RefObject<Array<Konva.Shape>>;
    nodePointsRef: React.RefObject<NodePoints | null>;
    speedTrackerRef: React.RefObject<SpeedTracker>;
    snappedPointRef: React.RefObject<SnappedPoint | null>;
    snappedShapeRef: React.RefObject<SnappedShape | null>;
    throttleSyncShape: (event: ShapeEvent) => void;
};

export type CanvasDragEnd = {
    tr: Transformer;
    ar: Anchor;
    vL: Konva.Line;
    hL: Konva.Line;
    selectedShapesRef: React.RefObject<Array<Konva.Shape>>;
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    nodePointsRef: React.RefObject<NodePoints | null>;
    speedTrackerRef: React.RefObject<SpeedTracker>;
    snappedPointRef: React.RefObject<SnappedPoint | null>;
    snappedShapeRef: React.RefObject<SnappedShape | null>;
    setSelectedNode: (node: Konva.Shape | null) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export type CanvasTransformStart = {
    tr: Transformer;
    ar: Anchor;
    selectedShapesRef: React.RefObject<Array<Konva.Shape>>;
    prevRecordRef: React.RefObject<Array<ShapeEvent>>;
    setSelectedNode: (node: Konva.Shape | null) => void;
};

export type CanvasTransform = {
    e: Konva.KonvaEventObject<any>;
    tr: Transformer;
    selectedShapesRef: React.RefObject<Array<Konva.Shape>>;
    throttleSyncShape: (event: ShapeEvent) => void;
};

export type RenderShape = {
    contentLayer: Konva.Layer;
    sessionLayer: Konva.Layer;
    event: ShapeEvent;
    nodes: Array<any>;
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
    shapeData: Record<string, unknown> | null;
};

export type BuildRecord =
    | { kind: "action"; type: Action; shapes: Array<Konva.Shape> }
    | { kind: "record"; prevRecord: Array<ShapeEvent>; nextRecord: Array<ShapeEvent> };
