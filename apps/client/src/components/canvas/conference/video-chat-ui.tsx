import { VideoOffIcon } from "@/components/icons";
import { socket, socketResponse } from "@/utils/socket";
import { Divider, Stack, Typography } from "@mui/joy";
import { Device, type types } from "mediasoup-client";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import VideoControllers from "./video-controllers";

type ClientStreams = {
    audio: MediaStreamTrack | null;
    camera: MediaStreamTrack | null;
    screen: MediaStreamTrack | null;
};

type ClientTracksStates = {
    audio: boolean;
    camera: boolean;
    screen: boolean;
};

type CreateTransportResponse = {
    id: string;
    iceParameters: types.IceParameters;
    iceCandidates: types.IceCandidate[];
    dtlsParameters: types.DtlsParameters;
    sctpParameters: types.SctpParameters;
    producers: { id: string; kind: types.MediaKind }[];
};

type CreateProducerResponse = {
    id: string;
};

type CreateConsumerResponse = {
    id: string;
    producerId: string;
    kind: types.MediaKind;
    rtpParameters: types.RtpParameters;
};

type RemoteStream = {
    id: string;
    stream: MediaStream;
    kind: types.MediaKind;
    consumer: types.Consumer;
};

type ProducerData = { id: string };

const RemoteVideo = memo(({ streamId, getStream }: { streamId: string; getStream: (id: string) => RemoteStream | undefined }) => {
    const videoERef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        const remoteStream = getStream(streamId);
        if (videoERef.current && remoteStream?.kind === "video") {
            videoERef.current.srcObject = remoteStream.stream;
        }

        return () => {
            if (videoERef.current) {
                videoERef.current.srcObject = null;
            }
        };
    }, [streamId, getStream]);

    return (
        <video
            ref={videoERef}
            autoPlay
            playsInline
            muted={false}
            style={{
                width: "100%",
                aspectRatio: "16 / 9",
                borderRadius: "16px",
                border: "2px solid var(--joy-palette-neutral-outlinedBorder)",
            }}
        />
    );
});

const ClientVideo = memo(({ tracks, states }: { tracks: ClientStreams; states: ClientTracksStates }) => {
    const videoERef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream>(new MediaStream());

    useEffect(() => {
        const stream = streamRef.current;

        stream.getTracks().forEach((track) => stream.removeTrack(track));

        Object.entries(tracks).forEach(([type, track]) => {
            if (track && states[type as keyof ClientTracksStates]) {
                stream.addTrack(track);
            }
        });

        if (videoERef.current) {
            videoERef.current.srcObject = stream;
        }
    }, [states, tracks]);

    return (
        <video
            ref={videoERef}
            autoPlay
            playsInline
            muted={false}
            style={{
                width: "100%",
                aspectRatio: 16 / 9,
                borderRadius: 16,
                border: "2px solid var(--joy-palette-primary-outlinedBorder)",
            }}
        />
    );
});

const AudioManager = memo(({ streamIds, getStream }: { streamIds: Set<string>; getStream: (id: string) => RemoteStream | undefined }) => {
    const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map());

    useEffect(() => {
        const audioIds = Array.from(streamIds).filter((id) => {
            const stream = getStream(id);
            return stream?.kind === "audio";
        });

        audioIds.forEach((id) => {
            if (!audioRefs.current.has(id)) {
                const stream = getStream(id);
                if (stream?.kind === "audio") {
                    const audio = new Audio();
                    audio.srcObject = stream.stream;
                    audio.autoplay = true;
                    audioRefs.current.set(id, audio);
                }
            }
        });

        Array.from(audioRefs.current.keys()).forEach((id) => {
            if (!audioIds.includes(id)) {
                const audio = audioRefs.current.get(id);
                if (audio) {
                    audio.srcObject = null;
                    audioRefs.current.delete(id);
                }
            }
        });

        return () => {
            audioRefs.current.forEach((audio) => {
                audio.srcObject = null;
            });
            audioRefs.current.clear();
        };
    }, [streamIds, getStream]);

    return null;
});

export default function VideoChatUI({ room, device }: { room: string; device: Device }) {
    const [isStarted, setIsStarted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [remoteStreamIds, setRemoteStreamIds] = useState<Set<string>>(new Set());
    const [clientTracksStates, setClientTracksStates] = useState<ClientTracksStates>({
        audio: false,
        camera: false,
        screen: false,
    });

    const sendTransportRef = useRef<types.Transport | null>(null);
    const recvTransportRef = useRef<types.Transport | null>(null);
    const producersRef = useRef<Map<keyof ClientStreams, ProducerData>>(new Map());
    const remoteStreamRef = useRef<Map<string, RemoteStream>>(new Map());
    const clientTracksRef = useRef<ClientStreams>({
        audio: null,
        camera: null,
        screen: null,
    });

    const getRemoteStream = useCallback((id: string) => {
        return remoteStreamRef.current.get(id);
    }, []);

    const createRemoteStream = useCallback((producerId: string, stream: MediaStream, kind: types.MediaKind, consumer: types.Consumer) => {
        const existing = remoteStreamRef.current.get(producerId);
        if (existing) {
            existing.stream.getTracks().forEach((track) => track.stop());
            existing.consumer.close();
        }

        remoteStreamRef.current.set(producerId, {
            id: producerId,
            stream,
            kind,
            consumer,
        });

        setRemoteStreamIds((prev) => new Set([...prev, producerId]));
    }, []);

    const removeRemoteStream = useCallback((producerIds: string[]) => {
        producerIds.forEach((producerId) => {
            const remoteStream = remoteStreamRef.current.get(producerId);
            if (remoteStream) {
                remoteStream.stream.getTracks().forEach((track) => track.stop());
                remoteStream.consumer.close();
                remoteStreamRef.current.delete(producerId);
            }
        });

        setRemoteStreamIds((prev) => {
            const newSet = new Set(prev);
            producerIds.forEach((id) => newSet.delete(id));
            return newSet;
        });
    }, []);

    const createReceiveTransport = useCallback(async (): Promise<types.Transport> => {
        if (recvTransportRef.current) return recvTransportRef.current;

        try {
            const response = await socketResponse<CreateTransportResponse>("create:receive:transport", { room });

            const recvTransport = device.createRecvTransport({
                id: response.data.id,
                iceParameters: response.data.iceParameters,
                iceCandidates: response.data.iceCandidates,
                dtlsParameters: response.data.dtlsParameters,
                sctpParameters: response.data.sctpParameters,
            });

            recvTransport.on("connect", async ({ dtlsParameters }, callback, errBack) => {
                try {
                    await socketResponse("connect:receive:transport", {
                        room,
                        transportId: recvTransport.id,
                        dtlsParameters,
                    });
                    callback();
                } catch (error) {
                    errBack(error as Error);
                }
            });

            recvTransportRef.current = recvTransport;
            return recvTransport;
        } catch (error) {
            throw new Error("Failed to create receive transport");
        }
    }, [device, room]);

    const createConsumer = useCallback(
        async (producerId: string, kind: types.MediaKind) => {
            try {
                const recvTransport = await createReceiveTransport();
                if (!recvTransport) return;

                const response = await socketResponse<CreateConsumerResponse>("create:consumer", {
                    room,
                    transportId: recvTransport.id,
                    producerId,
                    rtpCapabilities: device.rtpCapabilities,
                });

                const consumer = await recvTransport.consume({
                    id: response.data.id,
                    producerId: response.data.producerId,
                    kind: response.data.kind,
                    rtpParameters: response.data.rtpParameters,
                });

                const stream = new MediaStream([consumer.track]);
                createRemoteStream(producerId, stream, kind, consumer);
            } catch (error) {
                toast.error((error as Error)?.message || "Failed to create consumer");
            }
        },
        [device, room, createReceiveTransport, createRemoteStream],
    );

    const createProducer = useCallback(async (sendTransport: types.Transport, track: MediaStreamTrack, mediaType: keyof ClientStreams) => {
        const producerOptions = {
            track,
            ...(mediaType !== "audio" && { encodings: [{ maxBitrate: 500000 }] }),
        };

        const producer = await sendTransport.produce(producerOptions);

        producersRef.current.set(mediaType, { id: producer.id });
        clientTracksRef.current[mediaType] = track;
        setClientTracksStates((prev) => ({ ...prev, [mediaType]: true }));
    }, []);

    const deleteProducer = useCallback(
        (mediaType: keyof ClientStreams) => {
            const producer = producersRef.current.get(mediaType);

            if (producer) {
                const track = clientTracksRef.current[mediaType];
                track?.stop();

                producersRef.current.delete(mediaType);
                clientTracksRef.current[mediaType] = null;
                setClientTracksStates((prev) => ({ ...prev, [mediaType]: false }));

                socket.emit("delete:producer", { room, producers: [producer.id] });
            }
        },
        [room],
    );

    const handleCreateProducer = useCallback(
        async ({ id, kind }: { id: string; kind: types.MediaKind }) => {
            await createConsumer(id, kind);
        },
        [createConsumer],
    );

    const handleDeleteProducer = useCallback(
        ({ producers }: { producers: string[] }) => {
            removeRemoteStream(producers);
        },
        [removeRemoteStream],
    );

    const handleSwitchAudio = useCallback(async () => {
        const sendTransport = sendTransportRef.current;
        if (!sendTransport) return;

        if (clientTracksStates.audio) {
            deleteProducer("audio");
        } else {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                await createProducer(sendTransport, stream.getAudioTracks()[0], "audio");
            } catch (error) {
                toast.error("Failed to access microphone");
            }
        }
    }, [clientTracksStates.audio, createProducer, deleteProducer]);

    const handleSwitchCamera = useCallback(async () => {
        const sendTransport = sendTransportRef.current;
        if (!sendTransport) return;

        if (clientTracksStates.camera) {
            deleteProducer("camera");
        } else {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (clientTracksStates.screen) deleteProducer("screen");
                await createProducer(sendTransport, stream.getVideoTracks()[0], "camera");
            } catch (error) {
                toast.error("Failed to access camera");
            }
        }
    }, [clientTracksStates.camera, clientTracksStates.screen, createProducer, deleteProducer]);

    const handleSwitchScreen = useCallback(async () => {
        const sendTransport = sendTransportRef.current;
        if (!sendTransport) return;

        if (clientTracksStates.screen) {
            deleteProducer("screen");
        } else {
            try {
                const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                if (clientTracksStates.camera) deleteProducer("camera");
                await createProducer(sendTransport, stream.getVideoTracks()[0], "screen");
            } catch (error) {
                toast.error("Failed to share screen");
            }
        }
    }, [clientTracksStates.screen, clientTracksStates.camera, createProducer, deleteProducer]);

    const handleStartVideoChat = useCallback(async () => {
        setIsLoading(true);
        let stream: MediaStream | null = null;

        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true,
            });

            const transportResponse = await socketResponse<CreateTransportResponse>("create:send:transport", { room });

            if (transportResponse.data.producers.length > 0) {
                await Promise.all(transportResponse.data.producers.map((producer) => createConsumer(producer.id, producer.kind)));
            }

            const sendTransport = device.createSendTransport({
                id: transportResponse.data.id,
                iceParameters: transportResponse.data.iceParameters,
                iceCandidates: transportResponse.data.iceCandidates,
                dtlsParameters: transportResponse.data.dtlsParameters,
                sctpParameters: transportResponse.data.sctpParameters,
            });

            sendTransport.on("connect", async ({ dtlsParameters }, callback, errBack) => {
                try {
                    await socketResponse("connect:send:transport", {
                        room,
                        transportId: sendTransport.id,
                        dtlsParameters,
                    });
                    callback();
                } catch (error) {
                    errBack(error as Error);
                }
            });

            sendTransport.on("produce", async (parameters, callback, errBack) => {
                try {
                    const producerResponse = await socketResponse<CreateProducerResponse>("create:producer", {
                        room,
                        transportId: sendTransport.id,
                        kind: parameters.kind,
                        rtpParameters: parameters.rtpParameters,
                    });
                    callback({ id: producerResponse.data.id });
                } catch (error) {
                    errBack(error as Error);
                }
            });

            await createProducer(sendTransport, stream.getVideoTracks()[0], "camera");
            await createProducer(sendTransport, stream.getAudioTracks()[0], "audio");

            sendTransportRef.current = sendTransport;
            setIsStarted(true);
        } catch (error) {
            if (stream) {
                stream.getTracks().forEach((track) => track.stop());
            }
            toast.error((error as Error)?.message || "Failed to join conference");
        } finally {
            setIsLoading(false);
        }
    }, [device, room, createConsumer, createProducer]);

    const handleStopVideoChat = useCallback(() => {
        Object.values(clientTracksRef.current).forEach((track) => {
            if (track) track.stop();
        });

        remoteStreamRef.current.forEach(({ stream, consumer }) => {
            stream.getTracks().forEach((track) => track.stop());
            consumer.close();
        });

        if (sendTransportRef.current) {
            sendTransportRef.current.close();
            sendTransportRef.current = null;
        }

        if (recvTransportRef.current) {
            recvTransportRef.current.close();
            recvTransportRef.current = null;
        }

        producersRef.current.clear();
        remoteStreamRef.current.clear();
        clientTracksRef.current = { audio: null, camera: null, screen: null };

        setRemoteStreamIds(new Set());
        setClientTracksStates({ audio: false, camera: false, screen: false });
        setIsStarted(false);

        socket.emit("remove:client", { room });
    }, [room]);

    useEffect(() => {
        if (!isStarted) return;

        socket.on("create:producer", handleCreateProducer);
        socket.on("delete:producer", handleDeleteProducer);

        return () => {
            socket.off("create:producer", handleCreateProducer);
            socket.off("delete:producer", handleDeleteProducer);
        };
    }, [isStarted, handleCreateProducer, handleDeleteProducer]);

    useEffect(() => {
        return () => {
            if (isStarted) {
                handleStopVideoChat();
            }
        };
    }, []);

    const remoteVideoComponents = useMemo(() => {
        const videoIds = Array.from(remoteStreamIds).filter((id) => {
            const stream = remoteStreamRef.current.get(id);
            return stream?.kind === "video";
        });

        return videoIds.map((id) => <RemoteVideo key={id} streamId={id} getStream={getRemoteStream} />);
    }, [remoteStreamIds, getRemoteStream]);

    return (
        <>
            <Stack flex={1} p={1} overflow="auto">
                {isStarted ? (
                    <Stack flex={1} width="100%" gap={1}>
                        <Stack position="sticky" top={0} bgcolor="background.surface" gap={1}>
                            <ClientVideo tracks={clientTracksRef.current} states={clientTracksStates} />
                            <Divider />
                        </Stack>
                        {/* Remote Videos */}
                        <Stack flex={1} gap={1}>
                            {remoteVideoComponents.length === 0 ? (
                                <Typography my="auto" level="body-sm" textAlign="center">
                                    Waiting for other participants to join...
                                </Typography>
                            ) : (
                                remoteVideoComponents
                            )}
                        </Stack>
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
            <AudioManager streamIds={remoteStreamIds} getStream={getRemoteStream} />
            <VideoControllers
                isStarted={isStarted}
                isLoading={isLoading}
                clientTracksStates={clientTracksStates}
                onToggleAudio={handleSwitchAudio}
                onToggleCamera={handleSwitchCamera}
                onToggleScreen={handleSwitchScreen}
                onStop={handleStopVideoChat}
                onStart={handleStartVideoChat}
            />
        </>
    );
}
