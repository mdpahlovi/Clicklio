import { useFieldContext } from "./form-context";
import { UserEditIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

export default function FormImage({ disabled }: { disabled?: boolean }) {
    const field = useFieldContext<string>();

    return (
        <div className="relative w-max">
            <Avatar size={128} src={field.state.value} />
            {!disabled ? (
                <div className="absolute right-0 bottom-0">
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
                        className="absolute size-9 opacity-0"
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
