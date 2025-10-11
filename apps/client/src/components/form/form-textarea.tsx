import { Textarea } from "@/components/ui/textarea";
import { useFieldContext } from "./form-context";

type FormTextareaProps = {
    label: string;
    disabled?: boolean;
};

export default function FormTextarea({ label, disabled }: FormTextareaProps) {
    const field = useFieldContext<string>();

    return (
        <Textarea
            name={field.name}
            label={label}
            error={
                field.state.meta.isTouched && !field.state.meta.isValid
                    ? field.state.meta.errors.map((error) => error.message).join("\n")
                    : undefined
            }
            value={field.state.value}
            onBlur={field.handleBlur}
            onChange={(e) => field.handleChange(e.target.value)}
            disabled={disabled}
        />
    );
}
