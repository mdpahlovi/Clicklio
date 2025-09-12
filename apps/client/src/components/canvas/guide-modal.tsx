import Modal from "@/components/ui/modal";
import { editors, tools } from "@/constants";
import { Box, Divider, Sheet, Stack, Typography } from "@mui/joy";
import React from "react";

export default function GuideModal({ isOpen, setIsOpen }: { isOpen: boolean; setIsOpen: React.Dispatch<React.SetStateAction<boolean>> }) {
    return (
        <Modal
            open={isOpen}
            onClose={() => setIsOpen(false)}
            title="Keyboard shortcuts"
            sx={{ maxWidth: 768, maxHeight: "80vh", overflowY: "scroll" }}
        >
            <Box sx={{ display: "grid", gridTemplateColumns: { lg: "1fr 1fr" }, gap: 2 }}>
                <KeyboardShortcuts title="Tool" shortcuts={tools} />
                <KeyboardShortcuts title="Editor" shortcuts={editors} />
            </Box>
        </Modal>
    );
}

function KeyboardShortcuts({ title, shortcuts }: { title: string; shortcuts: { name: string; key: string }[] }) {
    return (
        <div>
            <Typography level="title-md" fontWeight="bold" mb={1}>
                {title}
            </Typography>
            <Sheet>
                {shortcuts.map(({ name, key }, idx) => (
                    <React.Fragment key={idx}>
                        <Stack pl={1} pr={1.25} py={0.75} direction="row" justifyContent="space-between" alignItems="center">
                            <Typography fontSize={14} lineHeight={1.25}>
                                {name}
                            </Typography>

                            <Stack direction="row" alignItems="center" gap={0.5}>
                                {key.split(" ").map((key, idx) => (
                                    <Typography
                                        key={idx}
                                        variant={idx % 2 !== 0 ? undefined : "soft"}
                                        color={idx % 2 !== 0 ? undefined : "neutral"}
                                        fontSize={12}
                                    >
                                        {key}
                                    </Typography>
                                ))}
                            </Stack>
                        </Stack>
                        {shortcuts.length !== idx + 1 ? <Divider /> : null}
                    </React.Fragment>
                ))}
            </Sheet>
        </div>
    );
}
