import { Button } from "@/components/ui/button";
import { Menubar, MenubarContent, MenubarMenu, MenubarTrigger } from "@/components/ui/menubar";
import { Tooltip } from "@/components/ui/tooltip";
import { navElements } from "@/constants";
import { cn } from "@/lib/utils";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useVideoChatStore } from "@/stores/canvas/useVideoChatStore";
import { Fragment } from "react";

export default function Toolbar() {
    const { tool, setTool } = useCanvasStore();
    const { loading, localStream, setLocalStream } = useVideoChatStore();

    return (
        <ToolbarSheet>
            {navElements.map(({ name, value, values, icon, type, children }, idx) => {
                if (value === "webcam") {
                    return (
                        <Tooltip key={idx} content={name} side="right">
                            <Button
                                size="icon"
                                onClick={() => setLocalStream(!localStream)}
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
                            <Tooltip key={idx} content={name} side="right">
                                <Button size="icon" onClick={() => value && setTool(value)} variant={value === tool ? "default" : "ghost"}>
                                    {icon}
                                </Button>
                            </Tooltip>
                        );
                    case "dropdown":
                        return (
                            <Menubar key={idx}>
                                <MenubarMenu>
                                    <Tooltip content={name} side="right">
                                        <MenubarTrigger asChild>
                                            <Button size="icon" variant={values?.includes(tool) ? "default" : "ghost"}>
                                                {icon}
                                            </Button>
                                        </MenubarTrigger>
                                    </Tooltip>
                                    <MenubarContent className="rounded-full flex gap-1" side="right">
                                        {children?.map(({ icon, name, value }, idx) => (
                                            <Tooltip key={idx} content={name} side="top">
                                                <Button
                                                    size="icon"
                                                    onClick={() => value && setTool(value)}
                                                    variant={value === tool ? "default" : "ghost"}
                                                >
                                                    {icon}
                                                </Button>
                                            </Tooltip>
                                        ))}
                                    </MenubarContent>
                                </MenubarMenu>
                            </Menubar>
                        );

                    case "divider":
                        return <Fragment key={idx}>{icon}</Fragment>;
                }
            })}
        </ToolbarSheet>
    );
}

function ToolbarSheet({ className, ...props }: React.ComponentProps<"div">) {
    return (
        <div
            className={cn(
                "bg-background border fixed top-1/2 left-4 z-10 grid gap-1 p-1 transform -translate-y-1/2 rounded-full",
                className,
            )}
            {...props}
        />
    );
}
