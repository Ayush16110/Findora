import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorBanner, LoadingState, SuccessBanner } from '../components/FeedbackStates';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { userApi } from '../services/api';
import { mapApiFieldErrors, validateHttpUrl, validateName } from '../utils/validation';

export default function Dashboard() {
    const { user, setUser } = useAuth();
    const [profile, setProfile] = useState(user);
    const [counts, setCounts] = useState({ items: null, claims: null });
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({
        name: user?.name || '',
        profileImageUrl: user?.profileImageUrl || '',
    });
    const [imageError, setImageError] = useState(false);
    const [profileImgError, setProfileImgError] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let active = true;

        Promise.allSettled([
            userApi.getProfile(),
            userApi.getMyItems({ limit: 1 }),
            userApi.getMyClaims({ limit: 1 }),
        ])
            .then(([profileRes, itemsRes, claimsRes]) => {
                if (!active) return;

                if (profileRes.status === 'fulfilled') {
                    const fetched = profileRes.value.data?.user;
                    if (fetched) {
                        setProfile(fetched);
                        setProfileImgError(false);
                        setUser(fetched);
                        setForm({
                            name: fetched.name || '',
                            profileImageUrl: fetched.profileImageUrl || '',
                        });
                    }
                } else {
                    setErrorMessage(profileRes.reason?.message || 'Failed to load profile');
                }

                setCounts({
                    items:
                        itemsRes.status === 'fulfilled'
                            ? (itemsRes.value.data?.pagination?.total ?? 0)
                            : null,
                    claims:
                        claimsRes.status === 'fulfilled'
                            ? (claimsRes.value.data?.pagination?.total ?? 0)
                            : null,
                });
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [setUser]);

    function handleChange(e) {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        if (name === 'profileImageUrl') {
            setImageError(false);
        }
        setFieldErrors((prev) => ({ ...prev, [name]: '' }));
        setErrorMessage('');
        setSuccessMessage('');
    }

    function handleReset() {
        setForm({
            name: profile?.name || '',
            profileImageUrl: profile?.profileImageUrl || '',
        });
        setImageError(false);
        setFieldErrors({});
        setErrorMessage('');
        setSuccessMessage('');
    }

    async function handleSubmit(e) {
        e.preventDefault();

        const nextErrors = {
            name: validateName(form.name),
            profileImageUrl: validateHttpUrl(form.profileImageUrl),
        };
        if (nextErrors.name || nextErrors.profileImageUrl) {
            setFieldErrors(nextErrors);
            return;
        }

        setSaving(true);
        setErrorMessage('');
        setSuccessMessage('');
        try {
            const payload = {
                name: form.name.trim(),
                profileImageUrl: form.profileImageUrl.trim() || null,
            };
            const res = await userApi.updateProfile(payload);
            const updated = res.data?.user;
            if (updated) {
                setProfile(updated);
                setProfileImgError(false);
                setUser(updated);
                setForm({
                    name: updated.name || '',
                    profileImageUrl: updated.profileImageUrl || '',
                });
                setImageError(false);
            }
            setSuccessMessage('Profile updated successfully.');
        } catch (err) {
            setFieldErrors(mapApiFieldErrors(err));
            setErrorMessage(err.message || 'Failed to update profile');
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return <LoadingState message="Loading your dashboard..." />;
    }

    const previewUrl = form.profileImageUrl.trim();
    const showPreviewImg = Boolean(previewUrl) && !validateHttpUrl(previewUrl) && !imageError;

    return (
        <section className="dashboard-page">
            <div className="page-header">
                <div>
                    <h1>Dashboard</h1>
                    <p className="subtitle">
                        Manage your Findora account and review your reports &amp; claims.
                    </p>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <span className="stat-label">Account Status</span>
                    <div className="stat-value">
                        <StatusBadge status={profile?.accountStatus} />
                    </div>
                </div>
                <Link to="/my-items" className="stat-card stat-link">
                    <span className="stat-label">My Item Reports</span>
                    <strong className="stat-number">{counts.items ?? '—'}</strong>
                </Link>
                <Link to="/my-claims" className="stat-card stat-link">
                    <span className="stat-label">My Claims</span>
                    <strong className="stat-number">{counts.claims ?? '—'}</strong>
                </Link>
            </div>

            <div className="dashboard-grid">
                <article className="card">
                    <div className="profile-header">
                        {profile?.profileImageUrl && !profileImgError ? (
                            <img
                                src={profile.profileImageUrl}
                                alt={`${profile.name}'s profile`}
                                className="avatar-img"
                                onError={() => setProfileImgError(true)}
                            />
                        ) : (
                            <div className="avatar-fallback" aria-hidden="true">
                                {(profile?.name || 'U').charAt(0).toUpperCase()}
                            </div>
                        )}
                        <div>
                            <h2>{profile?.name}</h2>
                            <p className="muted">{profile?.email}</p>
                            <div className="badge-row">
                                <StatusBadge status={profile?.accountStatus} />
                                <span className="badge badge-neutral">Role: {profile?.role}</span>
                            </div>
                        </div>
                    </div>

                    {profile?.createdAt && (
                        <p className="member-since">
                            Member since {new Date(profile.createdAt).toLocaleDateString()}
                        </p>
                    )}

                    <div className="quick-links">
                        <Link to="/my-items" className="quick-link-card">
                            <strong>My Items</strong>
                            <span>View and filter your lost &amp; found reports</span>
                        </Link>
                        <Link to="/my-claims" className="quick-link-card">
                            <strong>My Claims</strong>
                            <span>Track submitted claims &amp; review incoming claims</span>
                        </Link>
                    </div>
                </article>

                <article className="card">
                    <h2>Edit Profile</h2>
                    <p className="card-subtitle">
                        Update your display name or external profile image URL.
                    </p>

                    <ErrorBanner message={errorMessage} />
                    <SuccessBanner message={successMessage} />

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="form-field">
                            <label htmlFor="profile-name">
                                Display Name <span className="required-text">(required)</span>
                            </label>
                            <input
                                id="profile-name"
                                name="name"
                                type="text"
                                value={form.name}
                                onChange={handleChange}
                                aria-invalid={Boolean(fieldErrors.name)}
                                aria-describedby={
                                    fieldErrors.name ? 'profile-name-error' : undefined
                                }
                            />
                            {fieldErrors.name && (
                                <p id="profile-name-error" className="field-error" role="alert">
                                    {fieldErrors.name}
                                </p>
                            )}
                        </div>

                        <div className="form-field">
                            <label htmlFor="profile-image-url">Profile Image URL</label>
                            <div className="url-preview-row">
                                <input
                                    id="profile-image-url"
                                    name="profileImageUrl"
                                    type="url"
                                    placeholder="https://example.com/avatar.png"
                                    value={form.profileImageUrl}
                                    onChange={handleChange}
                                    aria-invalid={Boolean(fieldErrors.profileImageUrl)}
                                    aria-describedby={
                                        fieldErrors.profileImageUrl
                                            ? 'profile-image-url-error'
                                            : 'profile-image-url-hint'
                                    }
                                />
                                {showPreviewImg && (
                                    <img
                                        src={previewUrl}
                                        alt="Avatar preview"
                                        className="avatar-preview-sm"
                                        onError={() => setImageError(true)}
                                    />
                                )}
                            </div>
                            <p id="profile-image-url-hint" className="field-hint">
                                Leave blank to remove your profile image.
                            </p>
                            {fieldErrors.profileImageUrl && (
                                <p
                                    id="profile-image-url-error"
                                    className="field-error"
                                    role="alert"
                                >
                                    {fieldErrors.profileImageUrl}
                                </p>
                            )}
                        </div>

                        <div className="form-actions">
                            <button type="submit" className="btn btn-primary" disabled={saving}>
                                {saving ? 'Saving...' : 'Save Changes'}
                            </button>
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={handleReset}
                                disabled={saving}
                            >
                                Reset
                            </button>
                        </div>
                    </form>
                </article>
            </div>
        </section>
    );
}
