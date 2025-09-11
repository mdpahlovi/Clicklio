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
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as yup from "yup";

const createRoomSchema = yup.object().shape({
    name: yup
        .string()
        .required("Please provide your room name.")
        .min(3, "Room name must be at least 3 characters.")
        .max(50, "Room name must not exceed 50 characters."),
    description: yup.string().default(""),
});

type Response = ApiResponse<{ rooms: Room[]; total: number }>;

export default function RoomsPage() {
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);

    const { data, isLoading, error, refetch } = useQuery<Response>({
        queryKey: ["rooms"],
        queryFn: async () => await axios.get("/room"),
    });

    const { mutate: createRoom } = useMutation({
        mutationFn: async (data: { name: string; description?: string }) => await axios.post("/room", data),
        onSuccess: (response) => {
            refetch();
            navigate(`/room/${response.data.id}`);
            setIsOpen(false);
        },
    });

    const form = useAppForm({
        defaultValues: { name: "", description: "" },
        validators: {
            onChangeAsync: createRoomSchema,
        },
        onSubmit: ({ value }) => createRoom(value),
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
                            <RoomCard key={index} room={room} />
                        ))}
                    </Box>
                </>
            ) : (
                <NotFound onClick={() => setIsOpen(true)} />
            )}

            <Modal open={isOpen} onClose={() => setIsOpen(false)} title="Create Room">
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
