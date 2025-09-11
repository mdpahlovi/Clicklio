import { Button } from "@mui/joy";
import { useFormContext } from "./form-context";

export default function FormSubmit({ label }: { label: string }) {
    const form = useFormContext();

    return (
        <form.Subscribe
            selector={(state) => [state.canSubmit, state.isSubmitting]}
            children={([canSubmit, isSubmitting]) => (
                <Button type="submit" sx={{ mt: 1 }} loading={isSubmitting} disabled={!canSubmit}>
                    {label}
                </Button>
            )}
        />
    );
}
