import { MinusIcon, PlusIcon, PreviewIcon, RedoIcon, ScreenRecordStartIcon, ScreenRecordStopIcon, UndoIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/utils/utils";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { BottomToolerProps } from "@/types";
import { downloadMedia } from "@/utils/download";
import { setCanvasZoom } from "@/utils/utils";
import { useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { ReactMediaRecorder } from "react-media-recorder";

export default function BottomTooler({ stageRef, applyRecordAction }: BottomToolerProps) {
    const { zoom } = useCanvasStore();

    return (
        <>
            <BottomToolbarSheet className="left-4">
                <ErrorBoundary
                    fallback={
                        <Tooltip content="Not supported" side="top">
                            <Button size="icon" disabled>
                                <ScreenRecordStartIcon />
                            </Button>
                        </Tooltip>
                    }
                >
                    <ScreenRecorder />
                </ErrorBoundary>
            </BottomToolbarSheet>
            <BottomToolbarSheet className="right-[178px]">
                <Tooltip content="Undo" side="top">
                    <Button variant="ghost" size="icon" onClick={() => applyRecordAction("undo")}>
                        <UndoIcon />
                    </Button>
                </Tooltip>
                <Tooltip content="Redo" side="top">
                    <Button variant="ghost" size="icon" onClick={() => applyRecordAction("redo")}>
                        <RedoIcon />
                    </Button>
                </Tooltip>
            </BottomToolbarSheet>
            <BottomToolbarSheet className="right-4">
                <Tooltip content="Zoom In" side="top">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                            if (stageRef.current) {
                                setCanvasZoom(stageRef.current, "zoomIn");
                            }
                        }}
                        disabled={zoom === 1000}
                    >
                        <PlusIcon />
                    </Button>
                </Tooltip>
                <Tooltip content="Reset Zoom" side="top">
                    <Button
                        variant="ghost"
                        onClick={() => {
                            if (stageRef.current) {
                                setCanvasZoom(stageRef.current, "resetZoom");
                            }
                        }}
                    >
                        {zoom}%
                    </Button>
                </Tooltip>
                <Tooltip content="Zoom Out" side="top">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                            if (stageRef.current) {
                                setCanvasZoom(stageRef.current, "zoomOut");
                            }
                        }}
                        disabled={zoom === 10}
                    >
                        <MinusIcon />
                    </Button>
                </Tooltip>
            </BottomToolbarSheet>
        </>
    );
}

const ScreenRecorder = () => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div>
            <ReactMediaRecorder
                audio
                screen
                render={({ status, startRecording, stopRecording, mediaBlobUrl }) => (
                    <>
                        {status !== "recording" ? (
                            <Tooltip content="Record" side="top">
                                <Button variant="ghost" size="icon" onClick={() => startRecording()}>
                                    <ScreenRecordStartIcon />
                                </Button>
                            </Tooltip>
                        ) : (
                            <Tooltip content="Stop Recording" side="top">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => {
                                        stopRecording();
                                        setIsOpen(true);
                                    }}
                                >
                                    <ScreenRecordStopIcon />
                                </Button>
                            </Tooltip>
                        )}
                        {mediaBlobUrl ? (
                            <Tooltip content="Preview" side="top">
                                <Button variant="ghost" size="icon" onClick={() => setIsOpen(true)}>
                                    <PreviewIcon />
                                </Button>
                            </Tooltip>
                        ) : null}

                        <Dialog open={isOpen} onOpenChange={() => setIsOpen(false)}>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Recorded Media</DialogTitle>
                                </DialogHeader>
                                <video className="w-full aspect-video rounded-lg" controls src={mediaBlobUrl} />
                                <div className="grid grid-cols-2 gap-4">
                                    <Button
                                        variant="outline"
                                        onClick={() => {
                                            startRecording();
                                            setIsOpen(false);
                                        }}
                                    >
                                        Rerecord
                                    </Button>
                                    <Button
                                        onClick={() => {
                                            if (mediaBlobUrl) {
                                                downloadMedia(mediaBlobUrl);
                                            }
                                        }}
                                        disabled={!mediaBlobUrl}
                                    >
                                        Download
                                    </Button>
                                </div>
                            </DialogContent>
                        </Dialog>
                    </>
                )}
            />
        </div>
    );
};

function BottomToolbarSheet({ className, ...props }: React.ComponentProps<"div">) {
    return <div className={cn("bg-background border fixed bottom-4 z-10 p-1 flex rounded-full", className)} {...props} />;
}
