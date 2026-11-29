import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { Card, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { ErrorBanner } from '../../../components/ui/FeedbackStates';
import Input from '../../../components/ui/Input';
import { CardSkeleton } from '../../../components/ui/Skeleton';
import { formatDate } from '../../../utils/formatDate';
import { applyServerFieldErrors, nameRules } from '../../../validation/authValidation';
import { isValidHttpUrl, profileImageUrlRules } from '../../../validation/userValidation';
import { useAuth } from '../../auth/hooks/useAuth';
import { useProfileQuery, useUpdateProfileMutation } from '../../users/hooks/useUserQueries';

export default function ProfilePage() {
    const { user } = useAuth();
    const profileQuery = useProfileQuery();
    const updateMutation = useUpdateProfileMutation();

    const profile = profileQuery.data || user;
    const [profileImgError, setProfileImgError] = useState(false);
    const [previewImgError, setPreviewImgError] = useState(false);
    const [serverError, setServerError] = useState('');

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setError,
        formState: { errors, isDirty },
    } = useForm({
        defaultValues: {
            name: profile?.name || '',
            profileImageUrl: profile?.profileImageUrl || '',
        },
    });

    useEffect(() => {
        if (profile) {
            reset({
                name: profile.name || '',
                profileImageUrl: profile.profileImageUrl || '',
            });
            setProfileImgError(false);
            setPreviewImgError(false);
        }
    }, [profile, reset]);

    const watchedImageUrl = watch('profileImageUrl') || '';
    const trimmedPreview = watchedImageUrl.trim();
    const showLivePreview =
        Boolean(trimmedPreview) && isValidHttpUrl(trimmedPreview) && !previewImgError;

    async function onSubmit(values) {
        setServerError('');
        try {
            await updateMutation.mutateAsync({
                name: values.name.trim(),
                profileImageUrl: values.profileImageUrl.trim() || null,
            });
        } catch (err) {
            applyServerFieldErrors(err, setError);
            setServerError(err.message || 'Failed to update profile');
        }
    }

    if (profileQuery.isLoading && !profile) {
        return <CardSkeleton lines={4} />;
    }

    return (
        <section className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                    Profile &amp; Account
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                    Review your account details and update your public display information.
                </p>
            </div>

            {profileQuery.isError && (
                <ErrorBanner
                    message={profileQuery.error?.message || 'Unable to fetch profile'}
                    onRetry={() => profileQuery.refetch()}
                />
            )}

            <div className="grid items-start gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-5">
                    <div className="flex items-center gap-4">
                        {profile?.profileImageUrl && !profileImgError ? (
                            <img
                                src={profile.profileImageUrl}
                                alt={`${profile.name}'s profile`}
                                className="h-16 w-16 shrink-0 rounded-full border border-[#E2E8F0] object-cover"
                                onError={() => setProfileImgError(true)}
                            />
                        ) : (
                            <div
                                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#E6F4F1] text-2xl font-bold text-[#0F766E]"
                                aria-hidden="true"
                            >
                                {(profile?.name || 'U').charAt(0).toUpperCase()}
                            </div>
                        )}
                        <div className="min-w-0">
                            <h2 className="truncate text-lg font-bold text-[#0F172A]">
                                {profile?.name}
                            </h2>
                            <p className="truncate text-sm text-[#475569]">{profile?.email}</p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {profile?.accountStatus && <Badge status={profile.accountStatus} />}
                                <Badge label={`Role: ${profile?.role || 'user'}`} />
                            </div>
                        </div>
                    </div>

                    <dl className="mt-6 space-y-3 border-t border-[#E2E8F0] pt-4 text-sm">
                        <div className="flex justify-between gap-4">
                            <dt className="text-[#64748B]">Email</dt>
                            <dd className="font-medium text-[#0F172A]">{profile?.email}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                            <dt className="text-[#64748B]">Member since</dt>
                            <dd className="font-medium text-[#0F172A]">
                                {formatDate(profile?.createdAt)}
                            </dd>
                        </div>
                    </dl>
                </Card>

                <Card className="lg:col-span-7">
                    <CardHeader>
                        <CardTitle>Edit Profile</CardTitle>
                        <CardDescription>
                            Update your display name or external profile image URL.
                        </CardDescription>
                    </CardHeader>

                    <ErrorBanner message={serverError} />

                    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                        <Input
                            id="profile-name"
                            label="Display Name"
                            type="text"
                            required
                            error={errors.name?.message}
                            {...register('name', nameRules)}
                        />

                        <div className="flex items-start gap-3">
                            <div className="flex-1">
                                <Input
                                    id="profile-image-url"
                                    label="Profile Image URL"
                                    type="url"
                                    placeholder="https://example.com/avatar.png"
                                    hint="Leave blank to remove your profile image."
                                    error={errors.profileImageUrl?.message}
                                    {...register('profileImageUrl', {
                                        ...profileImageUrlRules,
                                        onChange: () => setPreviewImgError(false),
                                    })}
                                />
                            </div>
                            {showLivePreview && (
                                <img
                                    src={trimmedPreview}
                                    alt="Avatar preview"
                                    className="mt-7 h-10 w-10 shrink-0 rounded-full border border-[#CBD5E1] object-cover"
                                    onError={() => setPreviewImgError(true)}
                                />
                            )}
                        </div>

                        <div className="flex flex-wrap gap-3 pt-2">
                            <Button
                                type="submit"
                                loading={updateMutation.isPending}
                                disabled={!isDirty && !updateMutation.isPending}
                            >
                                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    reset({
                                        name: profile?.name || '',
                                        profileImageUrl: profile?.profileImageUrl || '',
                                    });
                                    setPreviewImgError(false);
                                    setServerError('');
                                }}
                                disabled={updateMutation.isPending || !isDirty}
                            >
                                Reset
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </section>
    );
}
