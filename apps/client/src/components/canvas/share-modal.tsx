import { CopyIcon, PlayFillIcon, SquareFillIcon } from "@/components/icons";
import Modal from "@/components/ui/modal";
import { useUserStore, type RoomUser } from "@/stores/room/useUserStore";
import { socket, socketResponse } from "@/utils/socket";
import { Button, Divider, Input, Stack, Typography } from "@mui/joy";
import Konva from "konva";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import { useDebouncedCallback } from "use-debounce";
import { v4 as uuid } from "uuid";

type ShareModalProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    isOpen: boolean;
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

export default function ShareModal({ stageRef, isOpen, setIsOpen }: ShareModalProps) {
    const { currUser, createCurrUser, updateCurrUser, deleteCurrUser } = useUserStore();

    const [searchParam, setSearchParam] = useSearchParams();
    const room = searchParam.get("room");

    const debouncedUpdate = useDebouncedCallback((user: RoomUser) => {
        updateCurrUser(user);
        socket.emit("create:user", { room, user });
    }, 500);

    return (
        <Modal open={isOpen} onClose={() => setIsOpen(false)} title="Live collaboration">
            {room && currUser ? (
                <>
                    <Input
                        placeholder="Type Your Name!..."
                        sx={{ mt: 1.75, mb: 1.5 }}
                        defaultValue={currUser?.name}
                        onChange={(e) => debouncedUpdate({ ...currUser, name: e.target.value })}
                        onKeyDown={(e) => e.stopPropagation()}
                    />
                    <Stack flexDirection="row" gap={1.5}>
                        <Input value={window.location.href} sx={{ width: "100%", pointerEvents: "none" }} />
                        <Button
                            startDecorator={<CopyIcon />}
                            onClick={() => navigator.clipboard.writeText(window.location.href)}
                            sx={{ whiteSpace: "nowrap" }}
                        >
                            Copy Link
                        </Button>
                    </Stack>
                    <Divider sx={{ mt: 2, mb: 1.25 }} />
                    <Typography level="body-sm">
                        Stopping the session will disconnect you from the room, but you'll be able to continue working with the scene,
                        locally. Note that this won't affect other people, and they'll still be able to collaborate on their version.
                    </Typography>
                    <Stack mt={1} flexDirection="row" justifyContent="center">
                        <Button
                            startDecorator={<SquareFillIcon />}
                            color="danger"
                            onClick={async () => {
                                setIsOpen(false);

                                try {
                                    await socketResponse("leave:room", {});
                                    deleteCurrUser();
                                    setSearchParam({});
                                } catch (error) {
                                    toast.error("Failed to leave room");
                                }
                            }}
                        >
                            Stop Session
                        </Button>
                    </Stack>
                </>
            ) : (
                <>
                    <Typography level="body-sm">
                        Invite People to Collaborate on Your Drawing! 🎨 Create something amazing together! Collaborate on a shared canvas
                        in real time. The session is public anyone by like can join the room.
                    </Typography>
                    <Stack mt={1.75} flexDirection="row" justifyContent="center">
                        <Button
                            onClick={async () => {
                                const room = uuid();

                                try {
                                    const user = createCurrUser(room, "ADMIN");
                                    await socketResponse("create:room", {
                                        room,
                                        user,
                                        shapes: stageRef.current
                                            ?.find("Shape")
                                            ?.filter((shape) => !!shape.id())
                                            ?.map((shape) => {
                                                return {
                                                    shapeId: shape.id(),
                                                    shapeData: shape.toObject(),
                                                };
                                            }),
                                    });
                                    setSearchParam({ room });
                                } catch (error) {
                                    deleteCurrUser();
                                    toast.error("Failed to create room");
                                }
                            }}
                            startDecorator={<PlayFillIcon />}
                        >
                            Start Session
                        </Button>
                    </Stack>
                </>
            )}
        </Modal>
    );
}
