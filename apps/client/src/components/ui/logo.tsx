export function Logo({ size = 36, ...props }: { size?: number } & React.ComponentProps<"img">) {
    return <img src="/logo.png" alt="Logo" width={size} height={size} {...props} />;
}
