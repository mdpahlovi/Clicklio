import { Webcam } from "@/constants/konva";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useWebcamStore } from "@/stores/canvas/useWebcamStore";
import { socket } from "@/utils/socket";
import { getLayer, getOverlayNode, updateTransformer } from "@/utils/utils";
import type Konva from "konva";
import { useCallback, useRef } from "react";
import { toast } from "react-toastify";

type WebcamProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    animationRef: React.RefObject<Konva.Animation | null>;
};

type WebcamData = {
    stream: MediaStream;
    video: HTMLVideoElement;
    shape: Webcam;
};

export function useWebcamActions({ stageRef, animationRef }: WebcamProps) {
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);
    const setLoading = useWebcamStore((state) => state.setLoading);
    const setLocalStream = useWebcamStore((state) => state.setLocalStream);

    const webcamDataRef = useRef<WebcamData | null>(null);

    const openCamera = useCallback(async () => {
        const stage = stageRef.current;
        const animation = animationRef.current;
        if (!stage || !animation) return;
        const layer = getLayer(stage, "Animate");

        setLoading(true);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 320, height: 320 },
                audio: true,
            });

            const video = document.createElement("video");
            video.autoplay = true;
            video.muted = true;
            video.playsInline = true;
            video.srcObject = stream;

            await video.play();

            const shape = new Webcam({
                image: video,
                id: socket.id,
                draggable: true,
                perfectDrawEnabled: false,
            });

            layer.add(shape);
            shape.setDefaultAttrs();

            if (!animation.isRunning()) animation.start();

            webcamDataRef.current = { stream, video, shape };

            setLocalStream(true);
        } catch (error: any) {
            let message = "Could not access camera";

            if (error.name === "NotAllowedError") {
                message = "Camera permission denied";
            } else if (error.name === "NotFoundError") {
                message = "No camera found";
            } else if (error.name === "NotReadableError") {
                message = "Camera is already in use";
            } else if (error.message) {
                message = error.message;
            }

            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    const stopCamera = useCallback(() => {
        const stage = stageRef.current;
        const animation = animationRef.current;
        const webcamData = webcamDataRef.current;
        if (!stage || !animation || !webcamData) return;
        const layer = getLayer(stage, "Animate");
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        setLoading(true);

        updateTransformer(tr, ar, webcamData.shape, setSelectedNode);

        webcamData.stream.getTracks().forEach((track) => {
            track.stop();
            track.onended = null;
        });
        webcamData.video.remove();
        webcamData.shape.destroy();
        webcamDataRef.current = null;

        if (layer.getChildren().length === 0) animation.stop();

        setLoading(false);
        setLocalStream(false);
    }, []);

    return {
        openCamera,
        stopCamera,
    };
}
