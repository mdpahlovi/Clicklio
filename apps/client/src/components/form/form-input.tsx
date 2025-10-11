import { ErrorIcon } from "@/components/icons";
import { Box, Input, Typography } from "@mui/joy";
import { useId } from "react";
import { useFieldContext } from "./form-context";

type FormInputProps = {
    type?: React.HTMLInputTypeAttribute;
    label: string;
    disabled?: boolean;
};

export default function FormInput({ type = "text", label, disabled }: FormInputProps) {
    const fldId = useId();
    const field = useFieldContext<string>();

    return (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
            <Typography component="label" htmlFor={fldId} level="title-sm">
                {label}
            </Typography>
            <Input
                type={type}
                placeholder={`Enter ${label}`}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                disabled={disabled}
            />

            {field.state.meta.isTouched && !field.state.meta.isValid ? (
                <Typography startDecorator={<ErrorIcon size={14} />} level="body-xs" color="danger">
                    {field.state.meta.errors.map((error) => error.message).join(", ")}
                </Typography>
            ) : null}
        </Box>
    );
}
