import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { editors, tools } from "@/constants";
import React from "react";

export default function GuideModal({ isOpen, setIsOpen }: { isOpen: boolean; setIsOpen: React.Dispatch<React.SetStateAction<boolean>> }) {
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Keyboard shortcuts</DialogTitle>
                </DialogHeader>
                <div className="grid lg:grid-cols-2 gap-4">
                    <KeyboardShortcuts title="Tool" shortcuts={tools} />
                    <KeyboardShortcuts title="Editor" shortcuts={editors} />
                </div>
            </DialogContent>
        </Dialog>
    );
}

function KeyboardShortcuts({ title, shortcuts }: { title: string; shortcuts: { name: string; key: string }[] }) {
    return (
        <div>
            <h5 className="mb-2">{title}</h5>
            <div className="border rounded-md flex flex-col">
                {shortcuts.map(({ name, key }, idx) => (
                    <React.Fragment key={idx}>
                        <div className="flex justify-between items-center px-2 py-1.5">
                            <span className="text-sm leading-tight">{name}</span>

                            <KbdGroup>
                                {key.split(" ").map((keyPart, keyIdx) => (
                                    <React.Fragment key={keyIdx}>
                                        {keyIdx % 2 === 0 ? <Kbd>{keyPart}</Kbd> : <span className="text-xs">{keyPart}</span>}
                                    </React.Fragment>
                                ))}
                            </KbdGroup>
                        </div>
                        {shortcuts.length !== idx + 1 && <Separator />}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
}
