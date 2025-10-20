import type { Tool } from "@/types";
import type Konva from "konva";
import {
    ArrowToolIcon,
    CircleIcon,
    CursorIcon,
    DiamondIcon,
    EraserIcon,
    HandIcon,
    ImageAddIcon,
    MinusIcon,
    NoteIcon,
    PenIcon,
    ShapersIcon,
    SquareIcon,
    TextIcon,
    TriangleIcon,
    WebcamIcon,
} from "@/components/icons";
import { Separator } from "@/components/ui/separator";

export const navElements: Array<{
    value?: Tool;
    name?: string;
    values?: Array<Tool>;
    icon: React.ReactNode;
    type: "tool" | "divider" | "dropdown";
    children?: Array<{ value: Tool; name: string; icon: React.ReactNode }>;
}> = [
    { icon: <HandIcon />, name: "Panning - H", value: "panning", type: "tool" },
    { icon: <CursorIcon />, name: "Select - V", value: "select", type: "tool" },
    { icon: <Separator orientation="horizontal" />, type: "divider" },
    {
        icon: <ShapersIcon />,
        name: "Shapes",
        values: ["rect", "diamond", "triangle", "circle", "line", "arrow"],
        type: "dropdown",
        children: [
            { icon: <SquareIcon />, name: "Rectangle - R", value: "rect" },
            { icon: <DiamondIcon />, name: "Diamond - D", value: "diamond" },
            { icon: <TriangleIcon />, name: "Triangle - Y", value: "triangle" },
            { icon: <CircleIcon />, name: "Circle - O", value: "circle" },
            { icon: <MinusIcon />, name: "Line - L", value: "line" },
            { icon: <ArrowToolIcon />, name: "Arrow - A", value: "arrow" },
        ],
    },
    { icon: <PenIcon />, name: "Draw - P", value: "path", type: "tool" },
    {
        icon: <TextIcon />,
        name: "Text",
        values: ["text", "note"],
        type: "dropdown",
        children: [
            { icon: <TextIcon />, name: "Text - T", value: "text" },
            { icon: <NoteIcon />, name: "Note - N", value: "note" },
        ],
    },
    { icon: <ImageAddIcon />, name: "Image - I", value: "image", type: "tool" },
    { icon: <WebcamIcon />, name: "Webcam - W", value: "webcam", type: "tool" },
    { icon: <Separator orientation="horizontal" />, type: "divider" },
    { icon: <EraserIcon />, name: "Eraser - E", value: "eraser", type: "tool" },
];

export const fontFamilyOptions = [
    { value: "Poppins", label: "Poppins" },
    { value: "Inter", label: "Inter" },
    { value: "Lato", label: "Lato" },
    { value: "Roboto", label: "Roboto" },
    { value: "Helvetica", label: "Helvetica" },
];

export const circle = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='16' height='16' color='currentColor' fill='none'%3E%3Ccircle cx='12' cy='12' r='10' stroke='currentColor' stroke-width='1.5' stroke-linejoin='round' /%3E%3C/svg%3E"), auto`;

export const rotate = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='16' height='16' color='currentColor' fill='none'%3E%3Cpath d='M20.0092 2V5.13219C20.0092 5.42605 19.6418 5.55908 19.4537 5.33333C17.6226 3.2875 14.9617 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12' stroke='currentColor' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round' /%3E%3C/svg%3E") 11 11, auto`;

export const tools = [
    { name: "Hand Tool", key: "H" },
    { name: "Selection", key: "V" },
    { name: "Rectangle", key: "R" },
    { name: "Diamond", key: "D" },
    { name: "Triangle", key: "Y" },
    { name: "Circle", key: "O" },
    { name: "Line", key: "L" },
    { name: "Arrow", key: "A" },
    { name: "Draw", key: "P" },
    { name: "Text", key: "T" },
    { name: "Note", key: "N" },
    { name: "Image", key: "I" },
    { name: "Webcam", key: "W" },
    { name: "Eraser", key: "E" },
];

export const editors = [
    { name: "Pan Canvas", key: "Space + drag" },
    { name: "Zoom In", key: "Ctrl + +" },
    { name: "Zoom Out", key: "Ctrl + -" },
    { name: "Reset Zoom", key: "Ctrl + 0" },
    { name: "Delete", key: "Delete" },
    { name: "Cut", key: "Ctrl + X" },
    { name: "Copy", key: "Ctrl + C" },
    { name: "Paste", key: "Ctrl + V" },
    { name: "Duplicate", key: "Ctrl + D" },
    { name: "Undo", key: "Ctrl + Z" },
    { name: "Redo", key: "Ctrl + Y" },
];

export const defaultColors = {
    fill: ["#FFF6B6", "#F8D3AF", "#FFC6C6", "#ADF0C7", "#C6DCFF", "#DEDAFF", "#FFE0D6", "#D4D4D4"],
    stroke: ["#FFDC4A", "#FE9F4D", "#FF6464", "#2DC75C", "#659DF2", "#8F7FEE", "#FF9B85", "#737373"],
};

export const getRandomColor = () => {
    const index = (Math.random() * 8) | 0;

    return {
        fill: defaultColors.fill[index],
        stroke: defaultColors.stroke[index],
    };
};

export const transformerConfig: Konva.TransformerConfig = {
    nodes: [],
    anchorSize: 12,
    anchorStroke: "#6729FF",
    anchorStrokeWidth: 1,
    anchorCornerRadius: 6,
    borderStroke: "#6729FF",
    borderStrokeWidth: 1,
    rotateEnabled: false,
    anchorStyleFunc(anchor) {
        if (anchor.name().includes("middle-")) {
            anchor.x(anchor.x() + 3);
            anchor.y(anchor.y() - 3);
            anchor.width(6);
            anchor.height(18);
        }
        if (anchor.name().includes("-center")) {
            anchor.x(anchor.x() - 3);
            anchor.y(anchor.y() + 3);
            anchor.width(18);
            anchor.height(6);
        }
    },
    boundBoxFunc(oldBox, newBox) {
        if (newBox.width <= 10 || newBox.height <= 10) {
            return oldBox;
        }
        return newBox;
    },
};

export const selectRectConfig: Konva.RectConfig = {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    fill: "rgba(103, 41, 255, 0.1)",
    stroke: "rgba(103, 41, 255, 1)",
    strokeWidth: 1,
    visible: false,
    listening: false,
    perfectDrawEnabled: false,
};

export const guideLineConfig: Konva.LineConfig = {
    stroke: "#6729FF",
    strokeWidth: 1,
    dash: [4, 6],
    visible: false,
    listening: false,
    perfectDrawEnabled: false,
};
