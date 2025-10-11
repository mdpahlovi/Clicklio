import { UserEditIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useFieldContext } from "./form-context";

export default function FormImage({ disabled }: { disabled?: boolean }) {
    const field = useFieldContext<string>();

    return (
        <div className="relative w-max">
            <Avatar size={128} src={field.state.value} />
            {!disabled ? (
                <div className="absolute bottom-0 right-0 z-2">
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
                    <Button variant="outline" size="icon">
                        <UserEditIcon />
                    </Button>
                </div>
            ) : null}
        </div>
    );
}
