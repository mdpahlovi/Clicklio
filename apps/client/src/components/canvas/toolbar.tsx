import { navElements } from "@/constants";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useVideoChatStore } from "@/stores/canvas/useVideoChatStore";
import { Dropdown, IconButton, Menu, MenuButton, Sheet, styled, Tooltip } from "@mui/joy";
import { Fragment } from "react";

export default function Toolbar() {
    const { tool, setTool } = useCanvasStore();
    const { loading, localStream, setLocalStream } = useVideoChatStore();

    return (
        <ToolbarSheet>
            {navElements.map(({ name, value, values, icon, type, children }, idx) => {
                if (value === "webcam") {
                    return (
                        <Tooltip key={idx} title={name} placement="right">
                            <IconButton
                                onClick={() => setLocalStream(!localStream)}
                                variant={localStream ? "solid" : "plain"}
                                color={localStream ? "primary" : "neutral"}
                                loading={loading}
                            >
                                {icon}
                            </IconButton>
                        </Tooltip>
                    );
                }

                switch (type) {
                    case "tool":
                        return (
                            <Tooltip key={idx} title={name} placement="right">
                                <IconButton
                                    onClick={() => value && setTool(value)}
                                    variant={value === tool ? "solid" : "plain"}
                                    color={value === tool ? "primary" : "neutral"}
                                >
                                    {icon}
                                </IconButton>
                            </Tooltip>
                        );
                    case "dropdown":
                        return (
                            <Dropdown key={idx}>
                                <Tooltip title={name} placement="right">
                                    <MenuButton
                                        slots={{ root: IconButton }}
                                        slotProps={{
                                            root: {
                                                variant: values?.includes(tool) ? "solid" : "plain",
                                                color: values?.includes(tool) ? "primary" : "neutral",
                                            },
                                        }}
                                    >
                                        {icon}
                                    </MenuButton>
                                </Tooltip>
                                <ToolbarMenu>
                                    {children?.length &&
                                        children.map(({ icon, name, value }, idx) => (
                                            <Tooltip key={idx} title={name}>
                                                <IconButton
                                                    onClick={() => setTool(value)}
                                                    variant={value === tool ? "solid" : "plain"}
                                                    color={value === tool ? "primary" : "neutral"}
                                                >
                                                    {icon}
                                                </IconButton>
                                            </Tooltip>
                                        ))}
                                </ToolbarMenu>
                            </Dropdown>
                        );

                    case "divider":
                        return <Fragment key={idx}>{icon}</Fragment>;
                }
            })}
        </ToolbarSheet>
    );
}

const ToolbarSheet = styled(Sheet)(() => ({
    position: "fixed",
    top: "50%",
    left: 16,
    zIndex: 10,
    padding: 4,
    borderRadius: 99,
    display: "grid",
    gap: 4,
    transform: "translateY(-50%)",
}));

const ToolbarMenu = styled(Menu)(() => ({
    padding: 4,
    margin: "0 0 0 16px !important",
    borderRadius: 99,
    flexDirection: "row",
    gap: 4,
}));
