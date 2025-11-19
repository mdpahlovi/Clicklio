import { useEffect, useMemo, useRef, useState } from "react";
import Actions from "@/components/canvas/floating-menu/Actions";
import Colors from "@/components/canvas/floating-menu/Colors";
import Properties from "@/components/canvas/floating-menu/Properties";
import Table from "@/components/canvas/floating-menu/Table";
import Text from "@/components/canvas/floating-menu/Text";
import { NavigationMenu, NavigationMenuList } from "@/components/ui/navigation-menu";
import { floatingMenu } from "@/constants/config";
import { useCanvas } from "@/contexts/CanvasContext";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";

export default function FloatingMenu() {
    const isMobile = useIsMobile();
    const currentObject = useCanvasStore((state) => state.currentObject);
    const [render, setRender] = useState(false);

    const { handleEdit } = useCanvas();

    const menuElementRef = useRef<HTMLDivElement | null>(null);
    const menuMeasureRef = useRef({ width: 0, height: 0 });

    useEffect(() => {
        const menuElement = menuElementRef.current;
        if (!menuElement || !currentObject) return;

        menuMeasureRef.current = {
            width: menuElement.offsetWidth,
            height: menuElement.offsetHeight,
        };

        if (!render) setRender(true);
    }, [currentObject, render]);

    const menuPosition = useMemo(() => {
        if (!currentObject || !render) {
            return { left: 0, top: 0, opacity: 0 };
        }

        const absoluteX = Number(currentObject.x || 0) + Number(currentObject.width || 0) / 2;
        const absoluteY = Number(currentObject.y || 0) - 36 - 16;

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
        <NavigationMenu
            ref={menuElementRef}
            style={menuPosition}
            viewport={isMobile}
            className="dark fixed z-20 -translate-x-1/2 transition-opacity"
        >
            <NavigationMenuList>
                {floatingMenu[currentObject.type]?.has("text") ? (
                    <Text
                        currentObject={currentObject}
                        handleEdit={handleEdit}
                        fields={floatingMenu[currentObject.type]!.get("text") || new Set()}
                    />
                ) : null}
                {floatingMenu[currentObject.type]?.has("fill") ? (
                    <Colors
                        name="fill"
                        currentObject={currentObject}
                        handleEdit={handleEdit}
                        fields={floatingMenu[currentObject.type]!.get("fill") || new Set()}
                    />
                ) : null}
                {floatingMenu[currentObject.type]?.has("stroke") ? (
                    <Colors
                        name="stroke"
                        currentObject={currentObject}
                        handleEdit={handleEdit}
                        fields={floatingMenu[currentObject.type]!.get("stroke") || new Set()}
                    />
                ) : null}
                {floatingMenu[currentObject.type]?.has("table") ? (
                    <Table
                        currentObject={currentObject}
                        handleEdit={handleEdit}
                        fields={floatingMenu[currentObject.type]!.get("table") || new Set()}
                    />
                ) : null}
                {floatingMenu[currentObject.type]?.has("properties") ? (
                    <Properties
                        currentObject={currentObject}
                        handleEdit={handleEdit}
                        fields={floatingMenu[currentObject.type]!.get("properties") || new Set()}
                    />
                ) : null}
                <Actions currentObject={currentObject} />
            </NavigationMenuList>
        </NavigationMenu>
    );
}
