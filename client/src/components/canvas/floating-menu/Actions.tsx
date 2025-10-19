import type { ActionsProps } from "@/types";
import { CopyIcon, DeleteIcon } from "@/components/icons";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/utils/utils";
import { useVideoChatStore } from "@/stores/canvas/useVideoChatStore";

export default function Actions({ currentObject, handleDuplicate, handleDelete }: ActionsProps) {
    const localStream = useVideoChatStore((state) => state.localStream);
    const setLocalStream = useVideoChatStore((state) => state.setLocalStream);

    if (currentObject.type === "Session") {
        if (localStream) {
            return (
                <Tooltip content="Delete">
                    <Button variant="destructive" onClick={() => setLocalStream(false)}>
                        <DeleteIcon />
                    </Button>
                </Tooltip>
            );
        }
    } else {
        return (
            <>
                <Tooltip content="Duplicate">
                    <Button onClick={() => handleDuplicate()}>
                        <CopyIcon />
                    </Button>
                </Tooltip>
                <Tooltip content="Delete">
                    <Button variant="destructive" onClick={() => handleDelete()}>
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
