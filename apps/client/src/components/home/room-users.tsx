import { ArrowDownIcon } from "@/components/icons";
import { useUserStore } from "@/stores/room/useUserStore";
import { Avatar, AvatarGroup, Dropdown, ListDivider, Menu, MenuButton, MenuItem, Typography } from "@mui/joy";

export default function RoomUsers() {
    const { currUser, roomUser } = useUserStore();

    if (currUser) {
        const users = Array.from(roomUser.entries());

        return (
            <Dropdown>
                <MenuButton sx={{ p: 0, border: "none" }}>
                    <AvatarGroup>
                        <Avatar alt={currUser.name} />
                        {users?.length ? <Avatar>+{`${users.length}`.padStart(2, "0")}</Avatar> : null}
                        <div style={{ marginLeft: 4 }}>
                            <ArrowDownIcon />
                        </div>
                    </AvatarGroup>
                </MenuButton>
                <Menu placement="bottom-end" sx={{ width: 256 }}>
                    <MenuItem>
                        <Typography fontSize={14}>{currUser.name}</Typography>
                    </MenuItem>
                    {users?.length ? (
                        <>
                            <ListDivider />
                            {users.map(([key, value]) => (
                                <MenuItem key={key}>
                                    <Typography fontSize={14}>{value.name}</Typography>
                                </MenuItem>
                            ))}
                        </>
                    ) : null}
                </Menu>
            </Dropdown>
        );
    }
}
