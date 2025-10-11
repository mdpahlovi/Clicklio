import * as React from "react";
import { cn } from "@/lib/utils";

type InputProps = {
    label: string;
    error?: string;
} & React.ComponentProps<"input">;

function Input({ type = "text", className, label, error, ...props }: InputProps) {
    return (
        <div className="relative">
            <input
                id={props.name}
                type={type}
                className={cn(
                    "peer w-full px-0 pt-3.75 pb-1 border-0 border-b-2 border-input focus:border-primary focus:outline-none",
                    className,
                )}
                {...props}
            />
            <label
                htmlFor={props.name}
                className={cn(
                    "absolute left-0 top-3.75 text-muted-foreground transition-all",
                    props.value ? "-top-1 text-primary" : "peer-focus:-top-1 peer-focus:text-primary",
                )}
            >
                {label}
            </label>
            {error ? <p className="mt-0.5 text-xs leading-none text-destructive">{error}</p> : null}
        </div>
    );
}

export { Input };
