import { IconButton, Sheet, styled, Tab, TabList, Tabs } from "@mui/joy";
import type { Device } from "mediasoup-client";
import { useState } from "react";
import TextChatInput from "./text-chat/text-chat-input";
import TextChatUI from "./text-chat/text-chat-ui";
import { useTextChat } from "./text-chat/useTextChat";
import { useVideoChat } from "./video-chat/useVideoChat";
import VideoChatUI from "./video-chat/video-chat-ui";
import VideoControllers from "./video-chat/video-controllers";

type ConferenceType = {
    room: string;
    device: Device;
    isEditing: React.RefObject<boolean>;
};

export default function Conference({ room, device, isEditing }: ConferenceType) {
    const [tab, setTab] = useState(0);
    const [isShow, setIsShow] = useState(true);
    const {
        isStarted,
        isLoading,
        remoteTracksCount,
        clientTracksState,
        remoteClientRef,
        clientStreamRef,
        handleStartVideoChat,
        handleStopVideoChat,
        handleSwitchAudio,
        handleSwitchCamera,
        handleSwitchScreen,
    } = useVideoChat({ room, device });

    const { messages, handleSend } = useTextChat();

    return (
        <ConferenceContainer sx={{ transform: isShow ? "translateX(0)" : "translateX(calc(100% - 22px))" }}>
            <ButtonSheet onClick={() => setIsShow(!isShow)}>
                <IconButton>
                    {isShow ? (
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none">
                            <path
                                d="M12.5 18C12.5 18 18.5 13.5811 18.5 12C18.5 10.4188 12.5 6 12.5 6"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            ></path>
                            <path
                                d="M5.50005 18C5.50005 18 11.5 13.5811 11.5 12C11.5 10.4188 5.5 6 5.5 6"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            ></path>
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none">
                            <path
                                d="M11.5 18C11.5 18 5.50001 13.5811 5.5 12C5.49999 10.4188 11.5 6 11.5 6"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            ></path>
                            <path
                                d="M18.5 18C18.5 18 12.5 13.5811 12.5 12C12.5 10.4188 18.5 6 18.5 6"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            ></path>
                        </svg>
                    )}
                </IconButton>
            </ButtonSheet>
            <ConferenceSheet>
                <Tabs value={tab} onChange={(_, value) => setTab(value as number)} sx={{ width: 320 }}>
                    <TabList sx={{ position: "sticky", top: 0, bgcolor: "background.surface" }}>
                        <StyledTab sx={{ flexGrow: 1 }}>Video Chat</StyledTab>
                        <StyledTab sx={{ flexGrow: 1 }}>Text Chat</StyledTab>
                    </TabList>
                    {tab === 0 ? (
                        <>
                            <VideoChatUI
                                isStarted={isStarted}
                                remoteTracksCount={remoteTracksCount}
                                clientTracksState={clientTracksState}
                                clientStreamRef={clientStreamRef}
                                remoteClientRef={remoteClientRef}
                            />
                            <VideoControllers
                                isStarted={isStarted}
                                isLoading={isLoading}
                                clientTracksState={clientTracksState}
                                onToggleAudio={handleSwitchAudio}
                                onToggleCamera={handleSwitchCamera}
                                onToggleScreen={handleSwitchScreen}
                                onStop={handleStopVideoChat}
                                onStart={handleStartVideoChat}
                            />
                        </>
                    ) : null}
                    {tab === 1 ? (
                        <>
                            <TextChatUI messages={messages} />
                            <TextChatInput
                                onFocus={() => (isEditing.current = true)}
                                onBlur={() => (isEditing.current = false)}
                                onSend={(message) => {
                                    handleSend(message);
                                }}
                            />
                        </>
                    ) : null}
                </Tabs>
            </ConferenceSheet>
        </ConferenceContainer>
    );
}

const ConferenceContainer = styled("div")(() => ({
    position: "fixed",
    top: 78,
    bottom: 78,
    right: 16,
    zIndex: 10,
    display: "flex",
    alignItems: "flex-start",
    transition: "transform 0.3s ease-in-out",
}));

const ButtonSheet = styled(Sheet)(() => ({
    position: "relative",
    top: 38,
    borderTopLeftRadius: 99,
    borderBottomLeftRadius: 99,
    borderRightWidth: 0,
}));

const ConferenceSheet = styled(Sheet)(() => ({
    overflow: "auto",
    borderRadius: 16,
    display: "grid",
    gap: 4,
    height: "100%",
}));

const StyledTab = styled(Tab)(() => ({
    backgroundColor: "transparent !important",
    "&:hover": {
        backgroundColor: "var(--joy-palette-neutral-softBg) !important",
    },
}));
