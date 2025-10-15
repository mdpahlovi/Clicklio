import { useLayoutEffect, useRef } from "react";
import BottomTooler from "./bottom-tooler";
import FloatingMenu from "./floating-menu";
import Menubar from "./menubar";
import RemoteCursor from "./remote-cursor";
import Toolbar from "./toolbar";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";

export default function Canvas() {
    return (
        <>
            <CanvasContainer />
            <Menubar />
            <FloatingMenu />
            <Toolbar />
            <BottomTooler />
            <RemoteCursor />
        </>
    );
}

function CanvasContainer() {
    const containerRef = useRef<HTMLDivElement>(null);
    const zoom = useCanvasStore((state) => state.zoom);

    useLayoutEffect(() => {
        if (!containerRef.current) return;

        const baseSize = 16;
        const gridSize = Math.max(4, Math.min(baseSize * (zoom / 100), 64));

        let gridOpacity = 0.25;
        if (zoom < 25) gridOpacity = 0.1;
        else if (zoom < 50) gridOpacity = 0.15;

        const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='${gridSize}' height='${gridSize}' fill='none'><circle fill='rgb(0 0 0 / ${gridOpacity})' cx='16' cy='16' r='1.6'></circle></svg>`;
        const encodeSvg = encodeURIComponent(svg);

        containerRef.current.style.backgroundImage = `url("data:image/svg+xml,${encodeSvg}")`;
    }, [zoom]);

    return <div ref={containerRef} className="flex-1" />;
}
