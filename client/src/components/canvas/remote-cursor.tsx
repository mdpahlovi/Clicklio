import { useCallback, useEffect, useRef } from "react";
import { useThrottledCallback } from "use-debounce";
import type { Pointer } from "@/stores/room/usePointerStore";
import { CursorIcon } from "@/components/icons";
import { useCanvas } from "@/contexts/CanvasContext";
import { usePointerStore } from "@/stores/room/usePointerStore";
import { useUserStore } from "@/stores/room/useUserStore";
import { socket } from "@/utils/socket";

const CURSOR_COLORS = [
    { primary: "#FF5E5B", contrast: "#FFFFFF" },
    { primary: "#FFDC5E", contrast: "#000000" },
    { primary: "#06FFA5", contrast: "#000000" },
    { primary: "#5E72EB", contrast: "#FFFFFF" },
    { primary: "#FF8CC8", contrast: "#000000" },
    { primary: "#00D4FF", contrast: "#000000" },
    { primary: "#FFB347", contrast: "#000000" },
    { primary: "#B47BFF", contrast: "#FFFFFF" },
];

const getUserColor = (userKey: string) => {
    let hash = 0;
    for (let i = 0; i < userKey.length; i++) {
        const char = userKey.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash = hash & hash;
    }

    const index = Math.abs(hash) % CURSOR_COLORS.length;
    return CURSOR_COLORS[index];
};

export default function RemoteCursor() {
    const { roomRef } = useCanvas();
    const roomUser = useUserStore((state) => state.roomUser);
    const pointers = usePointerStore((state) => state.pointers);
    const setPointer = usePointerStore((state) => state.setPointer);
    const deletePointer = usePointerStore((state) => state.deletePointer);

    const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

    const throttledEmitCursor = useThrottledCallback((e: MouseEvent) => {
        if (typeof e.clientX !== "number" || typeof e.clientY !== "number") return;

        const room = roomRef.current;
        if (socket.connected && room) {
            socket.emit("cursor", { room, cursor: { x: e.clientX, y: e.clientY } });
        }
    }, 50);

    const handleCursorUpdate = useCallback(({ key, value }: { key: string; value: Pointer }) => {
        if (!key || typeof value.x !== "number" || typeof value.y !== "number") return;

        setPointer(key, value);

        const existingTimer = timersRef.current.get(key);
        if (existingTimer) {
            clearTimeout(existingTimer);
        }

        const newTimer = setTimeout(() => {
            deletePointer(key);
            timersRef.current.delete(key);
        }, 500);

        timersRef.current.set(key, newTimer);
    }, []);

    useEffect(() => {
        window.addEventListener("mousemove", throttledEmitCursor);
        return () => {
            window.removeEventListener("mousemove", throttledEmitCursor);
        };
    }, [throttledEmitCursor]);

    useEffect(() => {
        socket.on("cursor", handleCursorUpdate);
        return () => {
            socket.off("cursor", handleCursorUpdate);
        };
    }, []);

    useEffect(() => {
        return () => {
            timersRef.current.forEach((timer) => clearTimeout(timer));
            timersRef.current.clear();
        };
    }, []);

    return Array.from(pointers.entries()).map(([key, pointer]) => {
        const user = roomUser.get(key);
        const color = getUserColor(key);

        return (
            <div
                key={key}
                style={{
                    position: "fixed",
                    left: pointer.x,
                    top: pointer.y,
                    zIndex: 1000,
                    pointerEvents: "none",
                    transition: "all 0.1s ease-out",
                }}
            >
                <CursorIcon color={color.primary} />
                {user?.name ? (
                    <div
                        style={{
                            borderRadius: 99,
                            margin: "-10px 10px",
                            padding: "1px 8px 0",
                            backgroundColor: color.primary,
                            color: color.contrast,
                            border: "none",
                        }}
                    >
                        <div className="text-xs whitespace-nowrap">{user.name}</div>
                    </div>
                ) : null}
            </div>
        );
    });
}
