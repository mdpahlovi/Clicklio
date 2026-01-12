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
    const selectedNode = useCanvasStore((state) => state.selectedNode);
    const [render, setRender] = useState(false);

    const { handleEdit } = useCanvas();

    const menuElementRef = useRef<HTMLDivElement | null>(null);
    const menuMeasureRef = useRef({ width: 0, height: 0 });

    useEffect(() => {
        const menuElement = menuElementRef.current;
        if (!menuElement || !selectedNode) return;

        menuMeasureRef.current = {
            width: menuElement.offsetWidth,
            height: menuElement.offsetHeight,
        };

        if (!render) setRender(true);
    }, [selectedNode, render]);

    const menuPosition = useMemo(() => {
        if (!selectedNode || !render) {
            return { left: 0, top: 0, opacity: 0 };
        }

        const absoluteX = Number(selectedNode.x || 0) + Number(selectedNode.width || 0) / 2;
        const absoluteY = Number(selectedNode.y || 0) - 36 - 16;

        const menuHalfWidth = menuMeasureRef.current.width / 2 + 16;

        const adjustedX = Math.max(menuHalfWidth, Math.min(absoluteX, window.innerWidth - menuHalfWidth));
        const adjustedY = Math.max(16, absoluteY);

        return {
            left: adjustedX,
            top: adjustedY,
            opacity: 1,
        };
    }, [selectedNode?.x, selectedNode?.y, selectedNode?.width, selectedNode?.height, render]);

    if (!selectedNode) return null;

    return (
        <NavigationMenu
            ref={menuElementRef}
            style={menuPosition}
            viewport={isMobile}
            className="dark fixed z-20 -translate-x-1/2 transition-opacity"
        >
            <NavigationMenuList>
                {floatingMenu[selectedNode.type]?.has("text") ? (
                    <Text
                        selectedNode={selectedNode}
                        handleEdit={handleEdit}
                        fields={floatingMenu[selectedNode.type]!.get("text") || new Set()}
                    />
                ) : null}
                {floatingMenu[selectedNode.type]?.has("fill") ? (
                    <Colors
                        name="fill"
                        selectedNode={selectedNode}
                        handleEdit={handleEdit}
                        fields={floatingMenu[selectedNode.type]!.get("fill") || new Set()}
                    />
                ) : null}
                {floatingMenu[selectedNode.type]?.has("stroke") ? (
                    <Colors
                        name="stroke"
                        selectedNode={selectedNode}
                        handleEdit={handleEdit}
                        fields={floatingMenu[selectedNode.type]!.get("stroke") || new Set()}
                    />
                ) : null}
                {floatingMenu[selectedNode.type]?.has("table") ? (
                    <Table
                        selectedNode={selectedNode}
                        handleEdit={handleEdit}
                        fields={floatingMenu[selectedNode.type]!.get("table") || new Set()}
                    />
                ) : null}
                {floatingMenu[selectedNode.type]?.has("properties") ? (
                    <Properties
                        selectedNode={selectedNode}
                        handleEdit={handleEdit}
                        fields={floatingMenu[selectedNode.type]!.get("properties") || new Set()}
                    />
                ) : null}
                <Actions selectedNode={selectedNode} />
            </NavigationMenuList>
        </NavigationMenu>
    );
}
