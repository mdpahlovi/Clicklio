import { useFieldContext } from "./form-context";
import { Input } from "@/components/ui/input";

type FormInputProps = {
    type?: React.HTMLInputTypeAttribute;
    label: string;
    readOnly?: boolean;
    disabled?: boolean;
};

export default function FormInput({ type = "text", label, readOnly, disabled }: FormInputProps) {
    const field = useFieldContext<string>();

    return (
        <Input
            type={type}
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
            readOnly={readOnly}
            disabled={disabled}
        />
    );
}
