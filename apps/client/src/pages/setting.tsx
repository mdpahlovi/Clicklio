import { useAppForm } from "@/components/form";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { Box, Button, Divider, Stack, Typography } from "@mui/joy";
import { useState } from "react";
import * as yup from "yup";

const updateProfileSchema = yup.object().shape({
    first_name: yup.string().required("Please provide your first name."),
    last_name: yup.string().required("Please provide your last name."),
    email: yup.string().email("Please provide a valid email address.").required("Please provide your email address."),
    phone: yup.string().required("Please provide your phone number."),
    photo: yup.string().required("Please provide your photo."),
    address: yup.string().required("Please provide your address."),
});

export default function MyProfile() {
    const [editProfile, setEditProfile] = useState(false);
    const { user, updateProfile } = useAuthState();

    const form = useAppForm({
        defaultValues: {
            first_name: user?.name?.split(" ")[0] ? user?.name?.split(" ")[0] : "",
            last_name: user?.name?.split(" ")[1] ? user?.name?.split(" ")[1] : "",
            email: user?.email ? user?.email : "",
            phone: user?.phone ? user?.phone : "",
            photo: user?.photo ? user?.photo : "",
            address: user?.otherInfo?.address ? user?.otherInfo?.address : "",
        },
        validators: {
            onChangeAsync: updateProfileSchema,
        },
        onSubmit: ({ value: { first_name, last_name, email, phone, photo, address } }) =>
            updateProfile({ name: `${first_name} ${last_name}`, email, phone, photo, otherInfo: { address } }),
    });

    return (
        <>
            <Header title="Personal info" body="Customize your profile information." onClick={() => setEditProfile(true)} />
            <Box sx={{ p: 2, maxWidth: 800, mx: "auto" }}>
                <form
                    style={{ display: "grid", gap: 12 }}
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.handleSubmit();
                    }}
                >
                    <Stack direction={{ md: "row" }}>
                        <form.AppField name="photo" children={(field) => <field.FormImage disabled={!editProfile} />} />
                        <Stack gap={1.5} sx={{ flexGrow: 1, pt: { xs: 1.5, md: 0 }, pl: { md: 2 } }}>
                            <form.AppField
                                name="first_name"
                                children={(field) => <field.FormInput label="First Name" disabled={!editProfile} />}
                            />
                            <form.AppField
                                name="last_name"
                                children={(field) => <field.FormInput label="Last Name" disabled={!editProfile} />}
                            />
                        </Stack>
                    </Stack>
                    <Stack gap={1.5}>
                        <form.AppField
                            name="email"
                            children={(field) => <field.FormInput type="email" label="Your Email" disabled={!editProfile} />}
                        />
                        <form.AppField name="phone" children={(field) => <field.FormInput label="Your Phone" disabled={!editProfile} />} />
                        <form.AppField
                            name="address"
                            children={(field) => <field.FormTextarea label="Your Address" disabled={!editProfile} />}
                        />
                    </Stack>
                    {editProfile ? (
                        <Stack mt={1} direction="row" justifyContent="end" gap={2}>
                            <Button variant="outlined" color="neutral" onClick={() => setEditProfile(false)}>
                                Cancel
                            </Button>
                            <form.Subscribe
                                selector={(state) => [state.canSubmit, state.isSubmitting]}
                                children={([canSubmit, isSubmitting]) => (
                                    <Button type="submit" loading={isSubmitting} disabled={!canSubmit}>
                                        Save
                                    </Button>
                                )}
                            />
                        </Stack>
                    ) : null}
                </form>
            </Box>
        </>
    );
}

function Header({ title, body, onClick }: { title: string; body: string; onClick: () => void }) {
    return (
        <>
            <Stack p={2} direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                <Stack spacing={1}>
                    <Typography level="title-md" fontWeight="bold" lineHeight={1}>
                        {title}
                    </Typography>
                    <Typography level="body-sm" lineHeight={1}>
                        {body}
                    </Typography>
                </Stack>
                <Button onClick={onClick}>Edit Profile</Button>
            </Stack>
            <Divider />
        </>
    );
}
