import { Fragment, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Menubar, MenubarContent, MenubarMenu, MenubarTrigger } from "@/components/ui/menubar";
import { Tooltip } from "@/components/ui/tooltip";
import { circle, navElements } from "@/constants";
import { useCanvas } from "@/contexts/CanvasContext";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useVideoChatStore } from "@/stores/canvas/useVideoChatStore";
import { setTransformer } from "@/utils/utils";

export default function Toolbar() {
    const tool = useCanvasStore((state) => state.tool);
    const setTool = useCanvasStore((state) => state.setTool);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);

    const loading = useVideoChatStore((state) => state.loading);
    const localStream = useVideoChatStore((state) => state.localStream);

    const {
        stageRef,
        controlLayerRef,
        contentLayerRef,
        sessionLayerRef,
        trRef,
        arRef,
        selectedToolRef,
        handleImageUpload,
        openCamera,
        stopCamera,
    } = useCanvas();

    useEffect(() => {
        const stage = stageRef.current;
        const controlLayer = controlLayerRef.current;
        const contentLayer = contentLayerRef.current;
        const sessionLayer = sessionLayerRef.current;
        const tr = trRef.current;
        const ar = arRef.current;
        if (!stage || !controlLayer || !contentLayer || !sessionLayer || !tr || !ar) return;

        switch (tool) {
            case "panning":
                stage.container().style.cursor = "grab";
                controlLayer.listening(false);
                contentLayer.listening(false);
                sessionLayer.listening(false);
                setTransformer(tr, ar, [], setSelectedNode);
                selectedToolRef.current = tool;
                break;
            case "select":
                stage.container().style.cursor = "default";
                controlLayer.listening(true);
                contentLayer.listening(true);
                sessionLayer.listening(true);
                selectedToolRef.current = tool;
                break;
            case "image":
                handleImageUpload();
                break;
            case "eraser":
                stage.container().style.cursor = circle;
                controlLayer.listening(false);
                contentLayer.listening(true);
                sessionLayer.listening(true);
                setTransformer(tr, ar, [], setSelectedNode);
                selectedToolRef.current = tool;
                break;
            default:
                stage.container().style.cursor = "crosshair";
                controlLayer.listening(false);
                contentLayer.listening(false);
                sessionLayer.listening(false);
                setTransformer(tr, ar, [], setSelectedNode);
                selectedToolRef.current = tool;
                break;
        }
    }, [tool]);

    return (
        <ToolbarSheet>
            {navElements.map(({ name, value, values, icon, type, children }, index) => {
                if (value === "webcam") {
                    return (
                        <Tooltip key={index} content={name} side="right">
                            <Button
                                size="icon"
                                onClick={() => {
                                    if (localStream) {
                                        stopCamera();
                                    } else {
                                        openCamera();
                                    }
                                }}
                                variant={localStream ? "default" : "ghost"}
                                loading={loading}
                            >
                                {icon}
                            </Button>
                        </Tooltip>
                    );
                }

                switch (type) {
                    case "tool":
                        return (
                            <Tooltip key={index} content={name} side="right">
                                <Button size="icon" onClick={() => value && setTool(value)} variant={value === tool ? "default" : "ghost"}>
                                    {icon}
                                </Button>
                            </Tooltip>
                        );
                    case "dropdown":
                        return (
                            <MenubarMenu key={index}>
                                <Tooltip content={name} side="right">
                                    <MenubarTrigger asChild>
                                        <Button size="icon" variant={values?.includes(tool) ? "default" : "ghost"}>
                                            {icon}
                                        </Button>
                                    </MenubarTrigger>
                                </Tooltip>
                                <MenubarContent align="center" className="rounded-full flex gap-1" side="right">
                                    {children?.map((child, childIndex) => (
                                        <Tooltip key={childIndex} content={child.name} side="top">
                                            <Button
                                                size="icon"
                                                onClick={() => setTool(child.value)}
                                                variant={child.value === tool ? "default" : "ghost"}
                                            >
                                                {child.icon}
                                            </Button>
                                        </Tooltip>
                                    ))}
                                </MenubarContent>
                            </MenubarMenu>
                        );
                    case "divider":
                        return <Fragment key={index}>{icon}</Fragment>;
                }
            })}
        </ToolbarSheet>
    );
}

function ToolbarSheet({ children }: React.PropsWithChildren) {
    return (
        <Menubar className="bg-background border fixed top-1/2 left-4 z-10 grid gap-1 p-1 transform -translate-y-1/2 rounded-full">
            {children}
        </Menubar>
    );
}
