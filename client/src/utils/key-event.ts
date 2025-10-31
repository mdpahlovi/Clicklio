import { setCanvasZoom } from "./utils";
import type { WindowKeyDown } from "@/types";

export const handleKeyDown = ({
    e,
    stage,
    isEditing,
    setTool,
    handleSelect,
    handleCopy,
    handleCut,
    handlePaste,
    handleDuplicate,
    handleDelete,
    applyRecordAction,
}: WindowKeyDown) => {
    if (!stage || isEditing.current) return;

    const key = e.key.toLowerCase();
    const ctrlKey = e.ctrlKey || e.metaKey;
    const shiftKey = e.shiftKey;
    const altKey = e.altKey;

    let handled = true;

    if (ctrlKey && !shiftKey && !altKey) {
        switch (key) {
            case "+":
            case "=":
                setCanvasZoom(stage, "zoomIn");
                break;
            case "-":
                setCanvasZoom(stage, "zoomOut");
                break;
            case "0":
                setCanvasZoom(stage, "resetZoom");
                break;
            case "a":
                handleSelect();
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
            default:
                handled = false;
        }
    } else if (ctrlKey && shiftKey && !altKey) {
        switch (key) {
            case "z":
                applyRecordAction("redo");
                break;
            default:
                handled = false;
        }
    } else if (!ctrlKey && !altKey && !shiftKey) {
        switch (key) {
            case "delete":
            case "backspace":
                handleDelete();
                break;
            case " ":
                setTool("panning");
                break;
            case "escape":
                setTool("select");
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
            default:
                handled = false;
        }
    } else {
        handled = false;
    }

    if (handled) e.preventDefault();
};
