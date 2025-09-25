import { MicIcon, VideoOffIcon } from "@/components/icons";
import { Divider, Stack, Typography } from "@mui/joy";
import { memo, useEffect, useMemo, useRef } from "react";
import type { ClientTracks, RemoteClientData } from "./useVideoChat";

type VideoPlayerProps = {
    stream: MediaStream;
    isLocal?: boolean;
    onlyAudio?: boolean;
};

const VideoPlayer = memo(({ stream, isLocal = false, onlyAudio }: VideoPlayerProps) => {
    const audioERef = useRef<HTMLAudioElement>(null);
    const videoERef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (audioERef.current && onlyAudio) {
            audioERef.current.srcObject = stream;
        }

        if (videoERef.current && !onlyAudio) {
            videoERef.current.srcObject = stream;
        }

        return () => {
            if (audioERef.current) {
                audioERef.current.srcObject = null;
            }

            if (videoERef.current) {
                videoERef.current.srcObject = null;
            }
        };
    }, [stream, onlyAudio]);

    if (onlyAudio) {
        return (
            <Stack
                sx={{
                    width: "100%",
                    aspectRatio: "16 / 9",
                    borderRadius: "16px",
                    border: "2px solid var(--joy-palette-neutral-outlinedBorder)",
                    justifyContent: "center",
                    alignItems: "center",
                }}
            >
                <audio autoPlay muted={isLocal} ref={audioERef} />
                <MicIcon size={36} />
            </Stack>
        );
    }

    return (
        <video
            ref={videoERef}
            autoPlay
            playsInline
            muted={isLocal}
            style={{
                width: "100%",
                aspectRatio: "16 / 9",
                borderRadius: "16px",
                border: "2px solid var(--joy-palette-neutral-outlinedBorder)",
            }}
        />
    );
});

export default function VideoChatUI({
    isStarted,
    remoteTracksCount,
    clientTracksState,
    clientStreamRef,
    remoteClientRef,
}: {
    isStarted: boolean;
    remoteTracksCount: number;
    clientTracksState: ClientTracks<boolean>;
    clientStreamRef: React.RefObject<MediaStream>;
    remoteClientRef: React.RefObject<Map<string, RemoteClientData>>;
}) {
    const clientVideoElement = useMemo(() => {
        const stream = clientStreamRef.current;

        if (stream.getTracks().length > 0) {
            const onlyAudio = stream.getVideoTracks().length === 0;
            return <VideoPlayer stream={stream} isLocal={true} onlyAudio={onlyAudio} />;
        }

        return null;
    }, [clientTracksState]);

    const remoteVideoElement = useMemo(() => {
        if (remoteClientRef.current.size === 0) {
            return (
                <Typography my="auto" level="body-sm" textAlign="center">
                    Waiting for other participants to join...
                </Typography>
            );
        } else {
            return Array.from(remoteClientRef.current).map(([clientId, clientData]) => {
                const onlyAudio = clientData.stream.getVideoTracks().length === 0;
                return <VideoPlayer key={clientId} stream={clientData.stream} onlyAudio={onlyAudio} />;
            });
        }
    }, [remoteTracksCount]);

    return (
        <Stack flex={1} p={1} overflow="auto">
            {isStarted ? (
                <Stack flex={1} gap={1}>
                    {clientVideoElement}
                    <Divider />
                    {remoteVideoElement}
                </Stack>
            ) : (
                <Stack flex={1} justifyContent="center" alignItems="center" gap={2}>
                    <VideoOffIcon size={48} />
                    <Typography level="body-sm" textAlign="center">
                        No video available!...
                    </Typography>
                </Stack>
            )}
        </Stack>
    );
}
