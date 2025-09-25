import { MinusIcon, PlusIcon, PreviewIcon, RedoIcon, ScreenRecordStartIcon, ScreenRecordStopIcon, UndoIcon } from "@/components/icons";
import Modal from "@/components/ui/modal";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useRecordStore } from "@/stores/canvas/useRecordStore";
import type { BottomToolbarProps } from "@/types";
import { downloadMedia } from "@/utils/download";
import { Button, IconButton, Sheet, styled, Tooltip } from "@mui/joy";
import { useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { ReactMediaRecorder } from "react-media-recorder";

export default function BottomToolbar({ handleZoom, handleUndoRedo }: BottomToolbarProps) {
    const { zoom } = useCanvasStore();
    const { canUndo, canRedo } = useRecordStore();

    return (
        <>
            <BottomToolbarSheet sx={{ left: 16 }}>
                <ErrorBoundary
                    fallback={
                        <Tooltip title="Not supported" placement="top">
                            <IconButton disabled>
                                <ScreenRecordStartIcon />
                            </IconButton>
                        </Tooltip>
                    }
                >
                    <ScreenRecorder />
                </ErrorBoundary>
            </BottomToolbarSheet>
            <BottomToolbarSheet sx={{ right: 178 }}>
                <IconButton onClick={() => handleUndoRedo("undo")} disabled={!canUndo()}>
                    <UndoIcon />
                </IconButton>
                <IconButton onClick={() => handleUndoRedo("redo")} disabled={!canRedo()}>
                    <RedoIcon />
                </IconButton>
            </BottomToolbarSheet>
            <BottomToolbarSheet sx={{ right: 16 }}>
                <IconButton onClick={() => handleZoom("zoomIn")} disabled={zoom === 1000}>
                    <PlusIcon />
                </IconButton>
                <Button
                    color="neutral"
                    variant="plain"
                    sx={{ display: { xs: "none", sm: "block" }, p: 0.75, width: 64 }}
                    onClick={() => handleZoom("resetZoom")}
                >
                    {zoom}%
                </Button>
                <IconButton onClick={() => handleZoom("zoomOut")} disabled={zoom === 10}>
                    <MinusIcon />
                </IconButton>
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
                            <Tooltip title="Record" placement="top">
                                <IconButton onClick={() => startRecording()}>
                                    <ScreenRecordStartIcon />
                                </IconButton>
                            </Tooltip>
                        ) : (
                            <Tooltip title="Stop Recording" placement="top">
                                <IconButton
                                    onClick={() => {
                                        stopRecording();
                                        setIsOpen(true);
                                    }}
                                >
                                    <ScreenRecordStopIcon />
                                </IconButton>
                            </Tooltip>
                        )}
                        {mediaBlobUrl ? (
                            <Tooltip title="Preview" placement="top">
                                <IconButton onClick={() => setIsOpen(true)}>
                                    <PreviewIcon />
                                </IconButton>
                            </Tooltip>
                        ) : null}

                        {/* Preview Modal */}
                        <Modal open={isOpen} onClose={() => setIsOpen(false)} title="Recorded Media" sx={{ maxWidth: 768 }}>
                            <video style={{ aspectRatio: "16 / 9", width: "100%", borderRadius: 12 }} controls src={mediaBlobUrl} />
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 12 }}>
                                <Button
                                    color="warning"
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
                        </Modal>
                    </>
                )}
            />
        </div>
    );
};

const BottomToolbarSheet = styled(Sheet)(() => ({
    position: "fixed",
    bottom: 16,
    zIndex: 10,
    padding: 4,
    borderRadius: 99,
    display: "flex",
}));
