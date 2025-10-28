import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "react-toastify";
import * as yup from "yup";
import { useAppForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { authClient } from "@/utils/auth";

const updateProfileSchema = yup.object().shape({
    first_name: yup.string().required("Please provide your first name."),
    last_name: yup.string().required("Please provide your last name."),
    email: yup.string().email("Please provide a valid email address.").required("Please provide your email address."),
    phone: yup.string().required("Please provide your phone number."),
    image: yup.string().required("Please provide your photo."),
    address: yup.string().required("Please provide your address."),
});

export const Route = createFileRoute("/__dashboard/setting")({
    component: RouteComponent,
});

function RouteComponent() {
    const { user } = Route.useRouteContext();
    const [editProfile, setEditProfile] = useState(false);

    const form = useAppForm({
        defaultValues: {
            first_name: user.name.split(" ")[0] ? user.name.split(" ")[0] : "",
            last_name: user.name.split(" ")[1] ? user.name.split(" ")[1] : "",
            image: user.image ? user.image : "",
            email: user.email ? user.email : "",
            phone: user.phone ? user.phone : "",
            address: user.address ? user.address : "",
        },
        validators: {
            onChangeAsyncDebounceMs: 500,
            onChangeAsync: updateProfileSchema,
        },
        onSubmit: async ({ value: { first_name, last_name, image, phone, address } }) => {
            await authClient.updateUser(
                {
                    name: `${first_name} ${last_name}`,
                    image,
                    phone,
                    address,
                },
                {
                    onSuccess: () => {
                        toast.success("Profile updated successfully!");
                        setEditProfile(false);
                    },
                    onError: ({ error }) => {
                        toast.error(error.message);
                    },
                }
            );
        },
    });

    return (
        <div className="flex-1">
            <Header title="Personal info" body="Customize your profile information." onClick={() => setEditProfile(true)} />
            <div className="p-4 max-w-3xl mx-auto">
                <form
                    className="grid gap-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.handleSubmit();
                    }}
                >
                    <form.AppField name="image" children={(field) => <field.FormImage disabled={!editProfile} />} />
                    <div className="grid grid-cols-2 gap-4">
                        <form.AppField
                            name="first_name"
                            children={(field) => <field.FormInput label="First Name" disabled={!editProfile} />}
                        />
                        <form.AppField
                            name="last_name"
                            children={(field) => <field.FormInput label="Last Name" disabled={!editProfile} />}
                        />
                    </div>
                    <form.AppField
                        name="email"
                        children={(field) => <field.FormInput type="email" label="Your Email" readOnly disabled={!editProfile} />}
                    />
                    <form.AppField name="phone" children={(field) => <field.FormInput label="Your Phone" disabled={!editProfile} />} />
                    <form.AppField
                        name="address"
                        children={(field) => <field.FormTextarea label="Your Address" disabled={!editProfile} />}
                    />
                    {editProfile ? (
                        <div className="flex justify-end gap-4">
                            <Button variant="outline" onClick={() => setEditProfile(false)}>
                                Cancel
                            </Button>
                            <form.AppForm>
                                <form.FormSubmit label="Save" />
                            </form.AppForm>
                        </div>
                    ) : null}
                </form>
            </div>
        </div>
    );
}

function Header({ title, body, onClick }: { title: string; body: string; onClick: () => void }) {
    return (
        <>
            <div className="flex justify-between items-center p-4">
                <div className="grid gap-1.5">
                    <h4>{title}</h4>
                    <p className="leading-none">{body}</p>
                </div>
                <Button onClick={onClick}>Edit Profile</Button>
            </div>
            <Separator />
        </>
    );
}
