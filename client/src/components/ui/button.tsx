import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { CheckIcon, CopyIcon } from "lucide-react";
import * as React from "react";
import type { VariantProps } from "class-variance-authority";
import { Spinner } from "@/components/ui/spinner";

import { cn } from "@/utils/utils";

const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all cursor-pointer disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none",
    {
        variants: {
            variant: {
                default: "bg-primary text-primary-foreground hover:bg-primary/90",
                destructive: "bg-destructive text-white hover:bg-destructive/90 dark:bg-destructive/60",
                success: "bg-success text-white hover:bg-success/90 dark:bg-success/60",
                outline: "border bg-background text-foreground hover:bg-border/50 dark:hover:bg-border/75",
                secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
                ghost: "bg-background text-foreground hover:bg-border/50 dark:hover:bg-border/75",
                link: "text-primary underline-offset-4 hover:underline",
            },
            size: {
                default: "h-9 px-4 py-2 has-[>svg]:px-3",
                sm: "h-8 gap-1.5 px-3 has-[>svg]:px-2.5",
                lg: "h-10 px-6 has-[>svg]:px-4",
                icon: "size-9",
                "icon-sm": "size-8",
                "icon-lg": "size-10",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    }
);

function Button({
    className,
    variant,
    size,
    asChild = false,
    loading = false,
    children,
    ...props
}: React.ComponentProps<"button"> &
    VariantProps<typeof buttonVariants> & {
        asChild?: boolean;
        loading?: boolean;
    }) {
    const Comp = asChild ? Slot : "button";

    return (
        <Comp
            data-slot="button"
            className={cn(buttonVariants({ variant, size, className }), loading ? "pointer-events-none" : "")}
            {...props}
        >
            {loading ? <Spinner /> : children}
        </Comp>
    );
}

function CopyButton({ value }: { value: string }) {
    const [copied, setCopied] = React.useState(false);

    return (
        <Button
            variant={copied ? "success" : "default"}
            onClick={() => {
                navigator.clipboard.writeText(value);
                setCopied(true);
                setTimeout(() => {
                    setCopied(false);
                }, 2000);
            }}
        >
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? "Copied" : "Copy Link"}
        </Button>
    );
}

export { Button, buttonVariants, CopyButton };
