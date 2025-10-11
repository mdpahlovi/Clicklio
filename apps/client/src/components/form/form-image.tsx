import { UserEditIcon } from "@/components/icons";
import { Avatar, Box, IconButton } from "@mui/joy";
import { useFieldContext } from "./form-context";

export default function FormImage({ disabled }: { disabled?: boolean }) {
    const field = useFieldContext<string>();

    return (
        <Box sx={{ position: "relative" }}>
            <Avatar src={field.state.value} sx={{ width: 128, height: 128 }} />
            {!disabled ? (
                <Box sx={{ position: "absolute", bottom: 0, right: 0, zIndex: 2 }}>
                    <input
                        type="file"
                        accept="image/*"
                        onBlur={field.handleBlur}
                        onChange={(e) => {
                            const fileReader = new FileReader();
                            fileReader.onload = () => {
                                if (fileReader.readyState === 2) {
                                    field.handleChange(fileReader.result as string);
                                }
                            };
                            fileReader.readAsDataURL(e.target.files![0]);
                        }}
                        style={{ position: "absolute", zIndex: 3, width: 32, height: 32, opacity: 0 }}
                        disabled={disabled}
                    />
                    <IconButton size="sm" sx={{ bgcolor: "background.body", boxShadow: "sm" }}>
                        <UserEditIcon />
                    </IconButton>
                </Box>
            ) : null}
        </Box>
    );
}
