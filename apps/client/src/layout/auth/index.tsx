import { Logo } from "@/components/ui/logo";

export default function AuthLayout({ children }: React.PropsWithChildren) {
    return (
        <div className="relative z-10 min-h-svh bg-background grid lg:grid-cols-2">
            <div className="flex flex-col gap-6 p-6 md:p-10">
                <Logo />
                {children}
            </div>
            <div className="bg-muted relative hidden lg:block">
                <img
                    src="/auth.webp"
                    alt="Image"
                    className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
                />
            </div>
        </div>
    );
}
