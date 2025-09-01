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
    handleZoom,
    handleUndo,
    handleRedo,
}: WindowKeyDown) => {
    if (!stage || isEditing.current) return;

    const key = e.key.toLowerCase();

    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        e.preventDefault();

        switch (key) {
            case "+":
            case "add":
                handleZoom("zoomIn");
                break;
            case "-":
            case "subtract":
                handleZoom("zoomOut");
                break;
            case "0":
                handleZoom("resetZoom");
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
            case "z":
                if (e.shiftKey) {
                    handleRedo();
                } else {
                    handleUndo();
                }
                break;
        }
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        switch (key) {
            case "delete":
                e.preventDefault();
                handleDelete();
                break;
            case " ":
                e.preventDefault();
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
            case "t":
                setTool("triangle");
                break;
            case "c":
                setTool("circle");
                break;
            case "l":
                if (e.shiftKey) {
                    setTool("arrow");
                } else {
                    setTool("line");
                }
                break;
            case "p":
                setTool("path");
                break;
            case "a":
                setTool("text");
                break;
            case "i":
                setTool("image");
                break;
            case "e":
                setTool("eraser");
                break;
        }
    }
};
