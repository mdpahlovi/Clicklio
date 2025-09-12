import { DeleteIcon, MenuDotIcon, RenameIcon } from "@/components/icons";
import type { Room } from "@/types/room";
import { Avatar, AvatarGroup, Box, Card, CardContent, Dropdown, IconButton, Menu, MenuButton, MenuItem, Stack, Typography } from "@mui/joy";
import { useNavigate } from "react-router-dom";

type RoomCardProps = {
    room: Room;
    handleRename: () => void;
    handleDelete: () => void;
};

export default function RoomCard({ room, handleRename, handleDelete }: RoomCardProps) {
    const navigate = useNavigate();

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    };

    return (
        <Card
            variant="outlined"
            onClick={() => navigate(`/room/${room.id}`)}
            sx={{
                position: "relative",
                overflow: "hidden",
                cursor: "pointer",
                transition: "all 0.3s ease-in-out",
                transform: "translateY(0)",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
                "&:hover": {
                    borderColor: "primary.500",
                    transform: "translateY(-4px)",
                    boxShadow: "0 10px 25px rgba(0, 0, 0, 0.15)",
                    "& .hover-overlay": {
                        opacity: 1,
                    },
                    "& .hover-button": {
                        opacity: 1,
                    },
                },
            }}
        >
            <Box
                sx={({ palette: { mode, background } }) => ({
                    aspectRatio: "16/9",
                    backgroundColor: background.body,
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='8' height='8' fill='none'%3E%3Ccircle fill='${mode === "light" ? "rgb(0 0 0 / 0.25)" : "rgb(255 255 255 / 0.25)"}' cx='10' cy='10' r='1.6257413380501518'%3E%3C/circle%3E%3C/svg%3E")`,
                })}
            >
                {room?.photo ? (
                    <img
                        src={room.photo}
                        alt={room.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center" }}
                    />
                ) : null}
            </Box>
            <CardContent sx={{ p: 1.5, pt: 0.75 }}>
                <Stack gap={0.75}>
                    <Typography
                        level="title-md"
                        fontWeight="bold"
                        sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    >
                        {room.name}
                    </Typography>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Stack direction="row" alignItems="center" gap={1}>
                            <div>
                                <AvatarGroup>
                                    {room.roomUsers.map(({ userInfo: user }) => (
                                        <Avatar key={user.id} src={user.photo || undefined} alt={user.name} sx={{ width: 32, height: 32 }}>
                                            {user.name.charAt(0).toUpperCase()}
                                        </Avatar>
                                    ))}
                                    {room.roomUsers.length > 3 ? (
                                        <Avatar sx={{ width: 32, height: 32 }}>+{room.roomUsers.length - 3}</Avatar>
                                    ) : null}
                                </AvatarGroup>
                            </div>
                            <Typography level="body-xs">{formatDate(room.createdAt)}</Typography>
                        </Stack>
                        <Dropdown>
                            <MenuButton
                                slots={{ root: IconButton }}
                                slotProps={{
                                    root: {
                                        size: "sm",
                                        variant: "outlined",
                                        color: "primary",
                                        onClick: (e) => {
                                            e.stopPropagation();
                                        },
                                    },
                                }}
                            >
                                <MenuDotIcon />
                            </MenuButton>
                            <Menu placement="left-end">
                                <MenuItem
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleRename();
                                    }}
                                >
                                    <RenameIcon />
                                    Rename
                                </MenuItem>
                                <MenuItem
                                    color="danger"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete();
                                    }}
                                >
                                    <DeleteIcon />
                                    Delete
                                </MenuItem>
                            </Menu>
                        </Dropdown>
                    </Stack>
                </Stack>
            </CardContent>

            <Box
                className="hover-overlay"
                sx={({ palette: { mode } }) => ({
                    position: "absolute",
                    inset: 0,
                    background: mode === "light" ? "rgba(0, 0, 0, 0.05)" : "rgba(255, 255, 255, 0.05)",
                    opacity: 0,
                    transition: "opacity 0.3s ease-in-out",
                })}
            />

            <Box
                className="hover-button"
                sx={{
                    position: "absolute",
                    top: 12,
                    right: 12,
                    opacity: 0,
                    transition: "opacity 0.3s ease-in-out",
                }}
            >
                <IconButton
                    size="sm"
                    variant="outlined"
                    color="primary"
                    onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/room/${room.id}`);
                    }}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" color="currentColor" fill="none">
                        <path
                            d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        ></path>
                    </svg>
                </IconButton>
            </Box>
        </Card>
    );
}
