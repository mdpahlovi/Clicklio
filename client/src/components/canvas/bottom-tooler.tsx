import { ClientOnly } from "@tanstack/react-router";
import { Suspense, lazy } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { MinusIcon, PlusIcon, RedoIcon, ScreenRecordStartIcon, UndoIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip } from "@/components/ui/tooltip";
import { useCanvas } from "@/contexts/CanvasContext";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { cn, setCanvasZoom } from "@/utils/utils";

const ScreenRecorder = lazy(() => import("./screen-recorder").then((module) => ({ default: module.default })));

export default function BottomTooler() {
    const zoom = useCanvasStore((state) => state.zoom);
    const { stageRef, applyRecordAction } = useCanvas();

    return (
        <>
            <BottomToolbarSheet className="left-4">
                <ClientOnly fallback={<ScreenRecordLoader />}>
                    <ErrorBoundary fallback={<ScreenRecordError />}>
                        <Suspense fallback={<ScreenRecordLoader />}>
                            <ScreenRecorder />
                        </Suspense>
                    </ErrorBoundary>
                </ClientOnly>
            </BottomToolbarSheet>
            <BottomToolbarSheet className="right-[180px]">
                <Tooltip content="Undo" side="top">
                    <Button variant="ghost" size="icon" onClick={() => applyRecordAction("undo")}>
                        <UndoIcon />
                    </Button>
                </Tooltip>
                <ButtonGroupSeparator />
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
                <ButtonGroupSeparator />
                <Tooltip content="Reset Zoom" side="top">
                    <Button
                        variant="ghost"
                        className="w-16"
                        onClick={() => {
                            if (stageRef.current) {
                                setCanvasZoom(stageRef.current, "resetZoom");
                            }
                        }}
                    >
                        {zoom}%
                    </Button>
                </Tooltip>
                <ButtonGroupSeparator />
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

function BottomToolbarSheet({ className, ...props }: React.ComponentProps<typeof ButtonGroup>) {
    return <ButtonGroup className={cn("bg-background border fixed bottom-4 z-10 p-1 flex rounded-full", className)} {...props} />;
}

function ScreenRecordLoader() {
    return (
        <Button variant="ghost" size="icon">
            <Spinner />
        </Button>
    );
}

function ScreenRecordError() {
    return (
        <Button variant="ghost" size="icon" disabled>
            <ScreenRecordStartIcon />
        </Button>
    );
}
