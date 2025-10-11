import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { CanvasProps } from "@/types";
import React, { useState } from "react";
import BottomTooler from "./bottom-tooler";
import FloatingMenu from "./floating-menu";
import GuideModal from "./guide-modal";
import Menubar from "./menubar";
import RemoteCursor from "./remote-cursor";
import Toolbar from "./toolbar";

export default function Canvas({ room, stageRef, handleEdit, handleDuplicate, handleDelete, applyRecordAction }: CanvasProps) {
    const { zoom } = useCanvasStore();
    const [isOpen, setIsOpen] = useState(false);

    return (
        <CanvasContainer zoom={zoom}>
            <div id="canvas" />

            <Menubar stageRef={stageRef} setIsOpen={setIsOpen} />
            <FloatingMenu handleEdit={handleEdit} handleDuplicate={handleDuplicate} handleDelete={handleDelete} />
            <Toolbar />
            <BottomTooler stageRef={stageRef} applyRecordAction={applyRecordAction} />
            {room ? <RemoteCursor room={room} /> : null}

            <GuideModal isOpen={isOpen} setIsOpen={setIsOpen} />
        </CanvasContainer>
    );
}

function CanvasContainer({ zoom, children }: { zoom: number } & React.PropsWithChildren) {
    const getGridSize = () => {
        const baseSize = 16;
        const scaledSize = baseSize * (zoom / 100);
        return Math.max(4, Math.min(scaledSize, 64));
    };

    const getGridOpacity = () => {
        if (zoom < 25) return 0.1;
        if (zoom < 50) return 0.15;
        return 0.25;
    };

    return (
        <div
            style={{
                width: "100%",
                height: "100dvh",
                backgroundColor: "var(--background)",
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='${getGridSize()}' height='${getGridSize()}' fill='none'%3E%3Ccircle fill='${`rgb(0 0 0 / ${getGridOpacity()})`}' cx='16' cy='16' r='1.6'%3E%3C/circle%3E%3C/svg%3E")`,
            }}
        >
            {children}
        </div>
    );
}
