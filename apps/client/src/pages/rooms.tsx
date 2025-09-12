import { useAppForm } from "@/components/form";
import { PlusIcon } from "@/components/icons";
import RoomCard from "@/components/rooms/room-card";
import RoomSkeletonGrid from "@/components/rooms/room-skeleton";
import ApiError from "@/components/ui/api-error";
import Modal from "@/components/ui/modal";
import NotFound from "@/components/ui/not-found";
import type { ApiResponse, Room } from "@/types/room";
import axios from "@/utils/axios";
import { Box, Button, Stack, Typography } from "@mui/joy";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import toast from "react-hot-toast";
import * as yup from "yup";

const createRoomSchema = yup.object().shape({
    id: yup.string().default(""),
    name: yup
        .string()
        .required("Please provide your room name.")
        .min(3, "Room name must be at least 3 characters.")
        .max(50, "Room name must not exceed 50 characters."),
    description: yup.string().default(""),
});

type Response = ApiResponse<{ rooms: Room[]; total: number }>;

export default function RoomsPage() {
    const [isOpen, setIsOpen] = useState(false);

    const { data, isLoading, error, refetch } = useQuery<Response>({
        queryKey: ["rooms"],
        queryFn: async () => await axios.get("/room"),
    });

    const form = useAppForm({
        defaultValues: { id: "", name: "", description: "" },
        validators: {
            onChangeAsync: createRoomSchema,
        },
        onSubmit: async ({ value: { id, ...value } }) => {
            try {
                if (id) {
                    await axios.patch(`/room/${id}`, value);
                } else {
                    await axios.post("/room", value);
                }
                refetch();
                setIsOpen(false);
                form.reset();
            } catch (error: any) {
                toast.error(error?.message || "Something went wrong");
            }
        },
    });

    if (isLoading) return <RoomSkeletonGrid />;
    if (error) return <ApiError onRetry={() => refetch()} />;

    const { rooms, total } = data?.data || {};

    return (
        <Box sx={{ height: "100%" }}>
            {rooms?.length ? (
                <>
                    <Stack p={2} direction="row" alignItems="center" justifyContent="space-between">
                        <Typography level="title-md" fontWeight="bold">
                            Total Room ({total})
                        </Typography>
                        <Button startDecorator={<PlusIcon />} onClick={() => setIsOpen(true)}>
                            Create Room
                        </Button>
                    </Stack>
                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                            gap: 2,
                            px: 2,
                            pb: 0,
                        }}
                    >
                        {rooms?.map((room, index) => (
                            <RoomCard
                                key={index}
                                room={room}
                                handleRename={() => {
                                    form.setFieldValue("id", room.id);
                                    form.setFieldValue("name", room.name);
                                    form.setFieldValue("description", room.description || "");
                                    setIsOpen(true);
                                }}
                            />
                        ))}
                    </Box>
                </>
            ) : (
                <NotFound onClick={() => setIsOpen(true)} />
            )}

            <Modal
                open={isOpen}
                onClose={() => {
                    setIsOpen(false);
                    form.reset();
                }}
                title="Create Room"
            >
                <form
                    style={{ display: "grid", gap: 12 }}
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.handleSubmit();
                    }}
                >
                    <form.AppField name="name" children={(field) => <field.FormInput label="Room Name" />} />
                    <form.AppField name="description" children={(field) => <field.FormTextarea label="Description" />} />
                    <form.AppForm>
                        <form.FormSubmit label="Create Room" />
                    </form.AppForm>
                </form>
            </Modal>
        </Box>
    );
}
