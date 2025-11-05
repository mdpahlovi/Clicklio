import type { ActionsProps } from "@/types";
import { CopyIcon, DeleteIcon } from "@/components/icons";
import { Tooltip } from "@/components/ui/tooltip";
import { useCanvas } from "@/contexts/CanvasContext";
import { useSessionStore } from "@/stores/canvas/useSessionStore";
import { cn } from "@/utils/utils";

export default function Actions({ currentObject }: ActionsProps) {
    const localStream = useSessionStore((state) => state.localStream);
    const { handleDuplicate, handleDelete, stopCamera } = useCanvas();

    if (currentObject.type === "Session") {
        if (localStream) {
            return (
                <Tooltip content="Delete">
                    <Button variant="destructive" onClick={stopCamera}>
                        <DeleteIcon />
                    </Button>
                </Tooltip>
            );
        }
    } else {
        return (
            <>
                <Tooltip content="Duplicate">
                    <Button onClick={handleDuplicate}>
                        <CopyIcon />
                    </Button>
                </Tooltip>
                <Tooltip content="Delete">
                    <Button variant="destructive" onClick={handleDelete}>
                        <DeleteIcon />
                    </Button>
                </Tooltip>
            </>
        );
    }
}

function Button({
    variant = "default",
    className,
    children,
    ...props
}: { variant?: "default" | "destructive" } & React.ComponentProps<"button">) {
    return (
        <li>
            <button className={cn("size-9 bg-background overflow-hidden", className)} {...props}>
                <span
                    className={cn(
                        "w-full h-full flex justify-center items-center",
                        variant === "default" ? "bg-primary/25 text-primary" : "bg-destructive/25 text-destructive"
                    )}
                >
                    {children}
                </span>
            </button>
        </li>
    );
}
