import { circle } from "@/constants";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { BuildRecord, ShapeEvent } from "@/types";
import { getVisibleCenter } from "@/utils/utils";
import Konva from "konva";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "react-hot-toast";
import { v4 as uuid } from "uuid";

type ToolActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    sessionLayerRef: React.RefObject<Konva.Layer | null>;
    selectedToolRef: React.RefObject<string | null>;
    throttleSyncShape: (event: ShapeEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export function useToolActions({
    stageRef,
    contentLayerRef,
    sessionLayerRef,
    selectedToolRef,
    throttleSyncShape,
    handleBuildRecord,
}: ToolActionsProps) {
    const { tool, webcam, setTool, setWebcam } = useCanvasStore();

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const webcamRef = useRef<Konva.Image | null>(null);
    const animRef = useRef<Konva.Animation | null>(null);

    const handleImageUpload = useCallback(() => {
        const stage = stageRef.current;
        const layer = contentLayerRef.current;
        if (!stage || !layer) return;

        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.style.display = "none";

        fileInput.onchange = (event) => {
            const file = (event.target as HTMLInputElement).files?.[0];
            if (!file) return;

            if (!file.type.startsWith("image/")) {
                toast.error("Please select a valid image file");
                return;
            }

            const maxSize = 100 * 1024;
            if (file.size > maxSize) {
                toast.error("Please select a image under 100KB");
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                Konva.Image.fromURL(reader.result as string, (image) => {
                    const canvasCenter = getVisibleCenter(stage);
                    const height = 192 * (image.height() / image.width());

                    image.setAttrs({
                        x: canvasCenter.x - 192 / 2,
                        y: canvasCenter.y - height / 2,
                        imageSrc: reader.result as string,
                        width: 192,
                        height: height,
                        id: uuid(),
                        draggable: true,
                        perfectDrawEnabled: false,
                    });

                    layer.add(image);

                    throttleSyncShape({
                        type: "CREATE",
                        shapeId: image.id(),
                        shapeData: image.toObject(),
                    });
                    handleBuildRecord({ type: "CREATE", shapes: [image] });
                });
            };

            reader.onerror = () => {
                toast.error("Failed to read file. Please try again.");
            };

            reader.readAsDataURL(file);
        };

        const cleanup = () => {
            document.body.removeChild(fileInput);
            setTool("select");
        };

        fileInput.oncancel = cleanup;

        document.body.appendChild(fileInput);
        fileInput.click();

        setTimeout(cleanup, 1000);
    }, []);

    const handleSwitchWebcam = useCallback(() => {
        const stage = stageRef.current;
        const layer = sessionLayerRef.current;
        if (!stage || !layer) return;

        if (!webcam) {
            setWebcam(true);
        } else {
            setWebcam(false);
        }
        setTool("select");
    }, [webcam]);

    useEffect(() => {
        const stage = stageRef.current;
        const layer = sessionLayerRef.current;
        if (!stage || !layer) return;

        let unmount = false;

        async function startWebcam(stage: Konva.Stage, layer: Konva.Layer) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: "user" },
                    audio: false,
                });

                if (unmount) {
                    stream.getTracks().forEach((t) => t.stop());
                    return;
                }

                streamRef.current = stream;

                const video = document.createElement("video");
                video.autoplay = true;
                video.muted = true;
                video.playsInline = true;
                video.srcObject = stream;
                videoRef.current = video;

                await video.play().catch(() => null);
                await new Promise<void>((res) => {
                    if (video.readyState >= 1) return res();
                    const onLoaded = () => {
                        video.removeEventListener("loadedmetadata", onLoaded);
                        res();
                    };
                    video.addEventListener("loadedmetadata", onLoaded);
                });

                const canvasCenter = getVisibleCenter(stage);
                const height = 192 * (video.videoHeight / video.videoWidth);

                const webcam = new Konva.Image({
                    image: video,
                    x: canvasCenter.x - 192 / 2,
                    y: canvasCenter.y - height / 2,
                    width: 192,
                    height,
                    name: "webcam",
                    draggable: true,
                    perfectDrawEnabled: false,
                });

                webcamRef.current = webcam;
                layer.add(webcam);

                const anim = new Konva.Animation(() => {}, layer);
                animRef.current = anim;
                anim.start();
            } catch (err: any) {
                toast.error(err?.message || "Could not start camera");
                setWebcam(false);
            }
        }

        function stopWebcam() {
            if (animRef.current) {
                animRef.current.stop();
                animRef.current = null;
            }
            if (webcamRef.current) {
                webcamRef.current.destroy();
                webcamRef.current = null;
            }
            if (streamRef.current) {
                streamRef.current.getTracks().forEach((t) => t.stop());
                streamRef.current = null;
            }
            if (videoRef.current) {
                videoRef.current.srcObject = null;
                videoRef.current = null;
            }
        }

        if (!webcam) {
            stopWebcam();
        } else {
            startWebcam(stage, layer);
        }

        return () => {
            unmount = true;
            stopWebcam();
        };
    }, [webcam]);

    useEffect(() => {
        const stage = stageRef.current;
        if (!stage) return;

        switch (tool) {
            case "panning":
                stage.container().style.cursor = "grab";
                selectedToolRef.current = tool;
                break;
            case "select":
                stage.container().style.cursor = "default";
                selectedToolRef.current = tool;
                break;
            case "image":
                handleImageUpload();
                break;
            case "webcam":
                handleSwitchWebcam();
                break;
            case "eraser":
                stage.container().style.cursor = circle;
                selectedToolRef.current = tool;
                break;
            default:
                stage.container().style.cursor = "crosshair";
                selectedToolRef.current = tool;
                break;
        }
    }, [tool]);

    return null;
}
