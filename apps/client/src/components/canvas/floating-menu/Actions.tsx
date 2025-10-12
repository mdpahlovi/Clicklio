import { CopyIcon, DeleteIcon } from "@/components/icons";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/utils/utils";
import { useVideoChatStore } from "@/stores/canvas/useVideoChatStore";
import type { ActionsProps } from "@/types";

export default function Actions({ currentObject, handleDuplicate, handleDelete }: ActionsProps) {
    const { setLocalStream } = useVideoChatStore();

    if (currentObject.type === "Video") {
        return (
            <Tooltip content="Delete">
                <Button variant="destructive" onClick={() => setLocalStream(false)}>
                    <DeleteIcon />
                </Button>
            </Tooltip>
        );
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
            <button className={cn("size-9 bg-foreground overflow-hidden", className)} {...props}>
                <span
                    className={cn(
                        "w-full h-full flex justify-center items-center",
                        variant === "default" ? "bg-primary/25 text-primary" : "bg-[#FF6467]/25 text-[#FF6467]",
                    )}
                >
                    {children}
                </span>
            </button>
        </li>
    );
}
