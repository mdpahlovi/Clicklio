import { setCanvasZoom } from "./utils";
import type { WindowKeyDown } from "@/types";

export const handleKeyDown = ({
    e,
    stage,
    isEditing,
    setTool,
    handleCopy,
    handleCut,
    handlePaste,
    handleDuplicate,
    handleDelete,
    applyRecordAction,
}: WindowKeyDown) => {
    if (!stage || isEditing.current) return;

    e.preventDefault();

    const key = e.key.toLowerCase();
    const ctrlKey = e.ctrlKey || e.metaKey;

    if (ctrlKey && !e.shiftKey && !e.altKey) {
        switch (key) {
            case "+":
                setCanvasZoom(stage, "zoomIn");
                break;
            case "-":
                setCanvasZoom(stage, "zoomOut");
                break;
            case "0":
                setCanvasZoom(stage, "resetZoom");
                break;
            case "c":
                handleCopy();
                break;
            case "v":
                handlePaste();
                break;
            case "d":
                handleDuplicate();
                break;
            case "x":
                handleCut();
                break;
            case "y":
                applyRecordAction("redo");
                break;
            case "z":
                applyRecordAction("undo");
                break;
        }
        return;
    }

    if (!ctrlKey && !e.altKey && !e.shiftKey) {
        switch (key) {
            case "delete":
                handleDelete();
                break;
            case " ":
                setTool("panning");
                break;
            case "h":
                setTool("panning");
                break;
            case "v":
                setTool("select");
                break;
            case "r":
                setTool("rect");
                break;
            case "d":
                setTool("diamond");
                break;
            case "y":
                setTool("triangle");
                break;
            case "o":
                setTool("circle");
                break;
            case "l":
                setTool("line");
                break;
            case "a":
                setTool("arrow");
                break;
            case "p":
                setTool("path");
                break;
            case "t":
                setTool("text");
                break;
            case "n":
                setTool("note");
                break;
            case "i":
                setTool("image");
                break;
            case "w":
                setTool("webcam");
                break;
            case "e":
                setTool("eraser");
                break;
        }
    }
};
