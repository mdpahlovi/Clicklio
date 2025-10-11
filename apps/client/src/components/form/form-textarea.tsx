import { ErrorIcon } from "@/components/icons";
import { Box, Textarea, Typography } from "@mui/joy";
import { useId } from "react";
import { useFieldContext } from "./form-context";

type FormTextareaProps = {
    label: string;
    minRows?: number;
    maxRows?: number;
    disabled?: boolean;
};

export default function FormTextarea({ label, minRows = 3, maxRows = 6, disabled }: FormTextareaProps) {
    const fldId = useId();
    const field = useFieldContext<string>();

    return (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
            <Typography component="label" htmlFor={fldId} level="title-sm">
                {label}
            </Typography>
            <Textarea
                placeholder={`Enter ${label}`}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                minRows={minRows}
                maxRows={maxRows}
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
