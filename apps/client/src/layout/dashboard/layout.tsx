import { cn } from "@/utils/utils";

export function Root({ className, ...props }: React.ComponentProps<"div">) {
    return <div className={cn("relative z-10 bg-background flex h-[calc(100dvh-64px)]", className)} {...props} />;
}

export function Header({ className, ...props }: React.ComponentProps<"header">) {
    return (
        <header
            className={cn("relative z-20 bg-background flex items-center justify-between gap-4 px-4 h-16 border-b", className)}
            {...props}
        />
    );
}

export function SideNav({ className, ...props }: React.ComponentProps<"aside">) {
    return <aside className={cn("hidden lg:block p-4 border-r border-b w-72", className)} {...props} />;
}
