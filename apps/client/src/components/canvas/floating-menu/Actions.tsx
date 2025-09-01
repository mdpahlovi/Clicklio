import { CopyIcon, DeleteIcon } from "@/components/icons";
import { useCanvasState } from "@/stores/canvas/useCanvasState";
import type { ActionsProps } from "@/types";
import { IconButton, Tooltip } from "@mui/joy";

export default function Actions({ currentObject, handleDuplicate, handleDelete }: ActionsProps) {
    const { userMedia, setUserMedia } = useCanvasState();

    return (
        <>
            {currentObject?.name !== "Webcam" ? (
                <Tooltip title="Duplicate">
                    <IconButton color="primary" variant="soft" onClick={() => handleDuplicate()}>
                        <CopyIcon />
                    </IconButton>
                </Tooltip>
            ) : null}
            <Tooltip title="Delete">
                <IconButton
                    color="danger"
                    variant="soft"
                    onClick={() => {
                        handleDelete();
                        if (currentObject?.name === "Webcam" && userMedia) {
                            userMedia.getTracks().forEach((track) => track.stop());
                        }
                        setUserMedia(null);
                    }}
                >
                    <DeleteIcon />
                </IconButton>
            </Tooltip>
        </>
    );
}
