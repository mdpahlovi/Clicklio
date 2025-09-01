import type { CanvasProps } from "@/types";
import { useState } from "react";
import BottomToolbar from "./bottom-toolbar";
import CanvasContainer from "./canvas-container";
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
    const [isOpen, setIsOpen] = useState(false);

    return (
        <CanvasContainer>
            <div id="canvas" />

            {stageRef.current ? (
                <>
                    <Menubar stage={stageRef.current} setIsOpen={setIsOpen} />
                    <FloatingMenu stage={stageRef.current} handleDuplicate={handleDuplicate} handleDelete={handleDelete} />
                    <Toolbar stage={stageRef.current} selectedToolRef={selectedToolRef} />
                    <BottomToolbar stage={stageRef.current} handleZoom={handleZoom} handleUndo={handleUndo} handleRedo={handleRedo} />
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
