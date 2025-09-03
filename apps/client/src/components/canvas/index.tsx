import { useCanvasState } from "@/stores/canvas/useCanvasState";
import type { CanvasProps } from "@/types";
import { Box, styled } from "@mui/joy";
import { useState } from "react";
import BottomToolbar from "./bottom-toolbar";
import Conference from "./conference/index";
import FloatingMenu from "./floating-menu";
import GuideModal from "./guide-modal";
import Menubar from "./menubar";
import RemoteCursor from "./remote-cursor";
import Toolbar from "./toolbar";

export default function Canvas({
    stageRef,
    selectedToolRef,
    room,
    device,
    handleDuplicate,
    handleDelete,
    handleZoom,
    handleUndo,
    handleRedo,
}: CanvasProps) {
    const { zoom } = useCanvasState();
    const [isOpen, setIsOpen] = useState(false);

    return (
        <CanvasContainer zoom={zoom}>
            <div id="canvas" />

            {stageRef.current ? (
                <>
                    <Menubar stage={stageRef.current} setIsOpen={setIsOpen} />
                    <FloatingMenu stage={stageRef.current} handleDuplicate={handleDuplicate} handleDelete={handleDelete} />
                    <Toolbar stage={stageRef.current} selectedToolRef={selectedToolRef} />
                    <BottomToolbar handleZoom={handleZoom} handleUndo={handleUndo} handleRedo={handleRedo} />
                    {room ? (
                        <>
                            <RemoteCursor room={room} />
                            {device ? <Conference room={room} device={device} /> : null}
                        </>
                    ) : null}
                </>
            ) : null}

            <GuideModal isOpen={isOpen} setIsOpen={setIsOpen} />
        </CanvasContainer>
    );
}

const CanvasContainer = styled(Box)<{ zoom: number }>(({ theme: { palette }, zoom }) => {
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

    return {
        width: "100%",
        height: "100dvh",
        backgroundColor: palette.background.body,
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='${getGridSize()}' height='${getGridSize()}' fill='none'%3E%3Ccircle fill='${palette.mode === "light" ? `rgb(0 0 0 / ${getGridOpacity()})` : `rgb(255 255 255 / ${getGridOpacity()})`}' cx='16' cy='16' r='1.6'%3E%3C/circle%3E%3C/svg%3E")`,
    };
});
