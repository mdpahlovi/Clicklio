import { ReactMediaRecorder } from "react-media-recorder";
import { PreviewIcon, ScreenRecordStartIcon, ScreenRecordStopIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tooltip } from "@/components/ui/tooltip";
import { downloadMedia } from "@/utils/download";

export default function ScreenRecorder() {
    return (
        <Dialog>
            <ReactMediaRecorder
                audio
                screen
                render={({ status, startRecording, stopRecording, mediaBlobUrl }) => (
                    <>
                        {status !== "recording" ? (
                            <Tooltip content="Record" side="top">
                                <Button variant="ghost" size="icon" onClick={startRecording}>
                                    <ScreenRecordStartIcon />
                                </Button>
                            </Tooltip>
                        ) : (
                            <Tooltip content="Stop Recording" side="top">
                                <DialogTrigger asChild>
                                    <Button variant="ghost" size="icon" onClick={stopRecording}>
                                        <ScreenRecordStopIcon />
                                    </Button>
                                </DialogTrigger>
                            </Tooltip>
                        )}
                        {mediaBlobUrl ? (
                            <Tooltip content="Preview" side="top">
                                <DialogTrigger asChild>
                                    <Button variant="ghost" size="icon">
                                        <PreviewIcon />
                                    </Button>
                                </DialogTrigger>
                            </Tooltip>
                        ) : null}

                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Recorded Media</DialogTitle>
                            </DialogHeader>
                            <video className="w-full aspect-video rounded-lg" controls src={mediaBlobUrl} />
                            <div className="grid grid-cols-2 gap-4">
                                <DialogClose asChild>
                                    <Button variant="outline" onClick={startRecording}>
                                        Rerecord
                                    </Button>
                                </DialogClose>
                                <Button
                                    onClick={() => {
                                        if (mediaBlobUrl) {
                                            downloadMedia(mediaBlobUrl);
                                        }
                                    }}
                                    disabled={!mediaBlobUrl}
                                >
                                    Download
                                </Button>
                            </div>
                        </DialogContent>
                    </>
                )}
            />
        </Dialog>
    );
}
