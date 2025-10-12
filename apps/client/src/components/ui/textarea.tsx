import * as React from "react";
import { cn } from "@/utils/utils";

type TextareaProps = {
    label: string;
    error?: string;
} & React.ComponentProps<"textarea">;

function Textarea({ className, rows = 4, label, error, ...props }: TextareaProps) {
    return (
        <div className="relative">
            <textarea
                id={props.name}
                placeholder=" "
                className={cn(
                    "peer w-full px-0 pt-3.75 pb-1 border-0 border-b-2 transition-all focus:outline-none",
                    error ? "border-destructive" : " border-input focus:border-primary",
                    className,
                )}
                rows={rows}
                {...props}
            />
            <label
                htmlFor={props.name}
                className={cn(
                    "absolute left-0 top-3.75 transition-all pointer-events-none",
                    "peer-focus:-top-1 peer-not-placeholder-shown:-top-1",
                    error ? "text-destructive" : "text-muted-foreground peer-focus:text-primary",
                )}
            >
                {label}
            </label>
            {error ? <p className="mt-0.5 text-xs leading-none text-destructive">{error}</p> : null}
        </div>
    );
}

export { Textarea };
