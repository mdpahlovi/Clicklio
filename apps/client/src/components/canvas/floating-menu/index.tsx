import Actions from "@/components/canvas/floating-menu/Actions";
import Colors from "@/components/canvas/floating-menu/Colors";
import Properties from "@/components/canvas/floating-menu/Properties";
import Text from "@/components/canvas/floating-menu/Text";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { FloatingMenuProps } from "@/types";
import { Divider, Sheet, styled } from "@mui/joy";
import { useCallback, useMemo, useRef, useState } from "react";

type Dropdown = "text" | "fill" | "stroke" | "opacity";

export default function FloatingMenu({ handleEdit, handleDuplicate, handleDelete }: FloatingMenuProps) {
    const { currentObject } = useCanvasStore();
    const [isOpen, setIsOpen] = useState<Dropdown | null>(null);
    const floatingMenuRef = useRef<HTMLDivElement | null>(null);

    const onOpenChange = useCallback((name: Dropdown) => {
        setIsOpen((prev) => (prev === name ? null : name));
    }, []);

    const menuPosition = useMemo(() => {
        const floatingMenu = floatingMenuRef?.current;
        if (!currentObject || !floatingMenu) return;

        const absoluteX = Number(currentObject.x || 0) + Number(currentObject.width || 0) / 2;
        const absoluteY = Number(currentObject.y || 0) - 48 - 37.6;

        const menuHalfWidth = floatingMenu.clientWidth / 2 + 16;

        const adjustedX = Math.max(menuHalfWidth, Math.min(absoluteX, window.innerWidth - menuHalfWidth));
        const adjustedY = Math.max(16, absoluteY);

        return { left: adjustedX, top: adjustedY };
    }, [currentObject?.x, currentObject?.y, currentObject?.width, currentObject?.height]);

    return (
        <FloatingMenuSheet ref={floatingMenuRef} sx={menuPosition || { display: "none" }} onClick={(e) => e.stopPropagation()}>
            {currentObject ? (
                <>
                    {currentObject?.type === "Text" ? (
                        <Text open={isOpen === "text"} onOpenChange={() => onOpenChange("text")} {...{ currentObject, handleEdit }} />
                    ) : null}
                    {!["Line", "Arrow"].includes(currentObject?.type) ? (
                        <Colors
                            name="fill"
                            open={isOpen === "fill"}
                            onOpenChange={() => onOpenChange("fill")}
                            {...{ currentObject, handleEdit }}
                        />
                    ) : null}
                    <Colors
                        name="stroke"
                        open={isOpen === "stroke"}
                        onOpenChange={() => onOpenChange("stroke")}
                        {...{ currentObject, handleEdit }}
                    />
                    <Properties
                        open={isOpen === "opacity"}
                        onOpenChange={() => onOpenChange("opacity")}
                        {...{ currentObject, handleEdit }}
                    />
                    <Divider orientation="vertical" sx={{ mx: 0.5 }} />
                    <Actions {...{ handleDuplicate, handleDelete }} />
                </>
            ) : null}
        </FloatingMenuSheet>
    );
}

const FloatingMenuSheet = styled(Sheet)(() => ({
    position: "fixed",
    overflow: "hidden",
    zIndex: 20,
    borderRadius: 99,
    display: "flex",
    transform: "translateX(-50%)",
    "& > button": { borderRadius: 0 },
}));
