import Actions from "@/components/canvas/floating-menu/Actions";
import Colors from "@/components/canvas/floating-menu/Colors";
import Properties from "@/components/canvas/floating-menu/Properties";
import Text from "@/components/canvas/floating-menu/Text";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { FloatingMenuProps } from "@/types";
import { Divider, Sheet, styled } from "@mui/joy";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

type Dropdown = "text" | "fill" | "stroke" | "opacity";

export default function FloatingMenu({ handleEdit, handleDuplicate, handleDelete }: FloatingMenuProps) {
    const { currentObject } = useCanvasStore();
    const [isOpen, setIsOpen] = useState<Dropdown | null>(null);
    const [render, setRender] = useState(false);

    const menuElementRef = useRef<HTMLDivElement | null>(null);
    const menuMeasureRef = useRef({ width: 0, height: 0 });

    useLayoutEffect(() => {
        const menuElement = menuElementRef.current;
        if (!menuElement || !currentObject) return;

        const updateDimensions = () => {
            menuMeasureRef.current = {
                width: menuElement.offsetWidth,
                height: menuElement.offsetHeight,
            };

            if (!render) setRender(true);
        };

        requestAnimationFrame(updateDimensions);
    }, [currentObject, render]);

    const onOpenChange = useCallback((name: Dropdown) => {
        setIsOpen((prev) => (prev === name ? null : name));
    }, []);

    const menuPosition = useMemo(() => {
        if (!currentObject || !render) {
            return { left: -9999, top: -9999, opacity: 0 };
        }

        const absoluteX = Number(currentObject.x || 0) + Number(currentObject.width || 0) / 2;
        const absoluteY = Number(currentObject.y || 0) - 37.6 - 16;

        const menuHalfWidth = menuMeasureRef.current.width / 2 + 16;

        const adjustedX = Math.max(menuHalfWidth, Math.min(absoluteX, window.innerWidth - menuHalfWidth));
        const adjustedY = Math.max(16, absoluteY);

        return {
            left: adjustedX,
            top: adjustedY,
            opacity: 1,
        };
    }, [currentObject?.x, currentObject?.y, currentObject?.width, currentObject?.height, render]);

    if (!currentObject) return null;

    return (
        <FloatingMenuSheet ref={menuElementRef} sx={menuPosition} onClick={(e) => e.stopPropagation()}>
            {currentObject.type === "Text" && (
                <Text
                    open={isOpen === "text"}
                    onOpenChange={() => onOpenChange("text")}
                    currentObject={currentObject}
                    handleEdit={handleEdit}
                />
            )}
            {!["Line", "Arrow", "Image", "Video"].includes(currentObject.type) && (
                <Colors
                    name="fill"
                    open={isOpen === "fill"}
                    onOpenChange={() => onOpenChange("fill")}
                    currentObject={currentObject}
                    handleEdit={handleEdit}
                />
            )}
            {!["Freehand", "Text"].includes(currentObject.type) && (
                <Colors
                    name="stroke"
                    open={isOpen === "stroke"}
                    onOpenChange={() => onOpenChange("stroke")}
                    currentObject={currentObject}
                    handleEdit={handleEdit}
                />
            )}
            <Properties
                open={isOpen === "opacity"}
                onOpenChange={() => onOpenChange("opacity")}
                currentObject={currentObject}
                handleEdit={handleEdit}
            />
            <Divider orientation="vertical" sx={{ mx: 0.5 }} />
            <Actions currentObject={currentObject} handleDuplicate={handleDuplicate} handleDelete={handleDelete} />
        </FloatingMenuSheet>
    );
}

const FloatingMenuSheet = styled(Sheet)(() => ({
    position: "fixed",
    overflow: "hidden",
    zIndex: 20,
    borderRadius: 12,
    display: "flex",
    transform: "translateX(-50%)",
    transition: "opacity 0.1s ease-in-out",
    "& > button": {
        borderRadius: 0,
        "&:first-of-type": {
            borderTopLeftRadius: 12,
            borderBottomLeftRadius: 12,
        },
        "&:last-of-type": {
            borderTopRightRadius: 12,
            borderBottomRightRadius: 12,
        },
    },
}));
