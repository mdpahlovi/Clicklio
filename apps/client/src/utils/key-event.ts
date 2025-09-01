import type { WindowKeyDown } from "@/types";
import { handleCreateEvent } from "@/utils/event";

export const handleKeyDown = ({
    e,
    stage,
    isEditing,
    createEvent,
    setTool,
    setZoom,
    handleCopy,
    handleCut,
    handlePaste,
    handleDuplicate,
    handleDelete,
}: WindowKeyDown) => {
    if (!stage || isEditing.current) return;

    const zoom = stage.scaleX();
    const key = e.key.toLowerCase();

    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        e.preventDefault();

        switch (key) {
            case "+":
            case "add":
                {
                    const newZoom = Math.min(10, zoom + 0.1);
                    setZoom(newZoom);
                    stage.scale({ x: newZoom, y: newZoom });
                }
                break;
            case "-":
            case "subtract":
                {
                    const newZoom = Math.max(0.1, zoom - 0.1);
                    setZoom(newZoom);
                    stage.scale({ x: newZoom, y: newZoom });
                }
                break;
            case "0":
                setZoom(1);
                stage.scale({ x: 1, y: 1 });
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
                    handleCreateEvent({ action: "REDO", object: null, createEvent });
                } else {
                    handleCreateEvent({ action: "UNDO", object: null, createEvent });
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
