import { CopyIcon, DeleteIcon } from "@/components/icons";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { ActionsProps } from "@/types";
import { IconButton, Tooltip } from "@mui/joy";

export default function Actions({ currentObject, handleDuplicate, handleDelete }: ActionsProps) {
    const { setWebcam } = useCanvasStore();

    return (
        <>
            {currentObject.name !== "Webcam" ? (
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
                        if (currentObject.name !== "Webcam") {
                            handleDelete();
                        } else {
                            setWebcam(false);
                        }
                    }}
                >
                    <DeleteIcon />
                </IconButton>
            </Tooltip>
        </>
    );
}
