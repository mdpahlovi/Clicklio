import { CopyIcon, DeleteIcon } from "@/components/icons";
import { useVideoChatStore } from "@/stores/canvas/useVideoChatStore";
import type { ActionsProps } from "@/types";
import { IconButton, Tooltip } from "@mui/joy";

export default function Actions({ currentObject, handleDuplicate, handleDelete }: ActionsProps) {
    const { setLocalStream } = useVideoChatStore();

    if (currentObject.type === "Video") {
        return (
            <Tooltip title="Delete">
                <IconButton color="danger" variant="soft" onClick={() => setLocalStream(false)}>
                    <DeleteIcon />
                </IconButton>
            </Tooltip>
        );
    } else {
        return (
            <>
                <Tooltip title="Duplicate">
                    <IconButton color="primary" variant="soft" onClick={() => handleDuplicate()}>
                        <CopyIcon />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                    <IconButton color="danger" variant="soft" onClick={() => handleDelete()}>
                        <DeleteIcon />
                    </IconButton>
                </Tooltip>
            </>
        );
    }
}
