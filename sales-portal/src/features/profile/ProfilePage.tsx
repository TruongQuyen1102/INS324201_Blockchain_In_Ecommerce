import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Button,
  Card,
  CardHeader,
  ErrorState,
  InputField,
  LoadingState,
  MaterialIcon,
  useToast,
} from '../../components';
import { ApiError } from '../../services/apiClient';
import { PROVISIONAL_PASSWORD_REGEX } from '../../services/mock/mockProfileRepository';
import { profileRepository } from '../../services/repositories';
import { useAuth } from '../auth/AuthContext';

const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB provisional mock limit

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfilePage() {
  const { updateSessionUser } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const profileQuery = useQuery({
    queryKey: ['sales-profile'],
    queryFn: () => profileRepository.getProfile(),
  });

  // Personal Information (FR_C_019)
  const [fullName, setFullName] = useState('');
  const [nameError, setNameError] = useState<string | undefined>();
  const [infoFeedback, setInfoFeedback] = useState<{ message: string; isError: boolean } | null>(
    null,
  );

  // Avatar Upload (FR_C_020)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | undefined>();
  const [avatarFeedback, setAvatarFeedback] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);

  // Change Password (FR_C_021)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwErrors, setPwErrors] = useState<{
    current?: string;
    next?: string;
    confirm?: string;
  }>({});
  const [pwFeedback, setPwFeedback] = useState<{ message: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (profileQuery.data) {
      setFullName(profileQuery.data.fullName);
    }
  }, [profileQuery.data]);

  const updateNameMutation = useMutation({
    mutationFn: (nextName: string) => profileRepository.updateFullName(nextName),
    onSuccess: (updated) => {
      queryClient.setQueryData(['sales-profile'], updated);
      updateSessionUser(updated);
      const msg = 'Personal information updated successfully.';
      setInfoFeedback({ message: msg, isError: false });
      showToast(msg, 'success');
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Unable to update personal information.';
      setInfoFeedback({ message: msg, isError: true });
    },
  });

  const updateAvatarMutation = useMutation({
    mutationFn: (nextAvatar: string | null) => profileRepository.updateAvatar(nextAvatar),
    onSuccess: (updated) => {
      queryClient.setQueryData(['sales-profile'], updated);
      updateSessionUser(updated);
      setAvatarPreview(null);
      const msg = 'Profile picture updated successfully.';
      setAvatarFeedback({ message: msg, isError: false });
      showToast(msg, 'success');
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Unable to save profile picture.';
      setAvatarFeedback({ message: msg, isError: true });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: () =>
      profileRepository.changePassword({
        currentPassword,
        newPassword,
      }),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwErrors({});
      const msg = 'Password changed successfully. Use your new password on your next sign-in.';
      setPwFeedback({ message: msg, isError: false });
      showToast('Password updated.', 'success');
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Unable to change password.';
      setPwFeedback({ message: msg, isError: true });
    },
  });

  if (profileQuery.isLoading) {
    return <LoadingState label="Loading Sales profile..." />;
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <ErrorState
        title="Unable to load profile"
        message={
          profileQuery.error instanceof ApiError
            ? profileQuery.error.message
            : 'Could not retrieve your Sales profile.'
        }
        onRetry={() => void profileQuery.refetch()}
      />
    );
  }

  const profile = profileQuery.data;
  const displayedAvatar = avatarPreview ?? profile.avatarUrl;
  const initials = getInitials(profile.fullName);

  const handleSaveInfo = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setInfoFeedback(null);
    const trimmed = fullName.trim();
    if (!trimmed) {
      setNameError('Full name is required.');
      return;
    }
    setNameError(undefined);
    try {
      await updateNameMutation.mutateAsync(trimmed);
    } catch {
      // Handled via updateNameMutation.onError
    }
  };

  const handleAvatarFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    setAvatarError(undefined);
    setAvatarFeedback(null);
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      setAvatarError('Unsupported image format. Please choose a JPEG, PNG, or WebP image.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError('Image exceeds the 2 MB provisional mock upload limit.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarPreview(reader.result);
      }
    };
    reader.onerror = () => {
      setAvatarError('Unable to read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleChangePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPwFeedback(null);
    const nextErrs: { current?: string; next?: string; confirm?: string } = {};

    if (!currentPassword) {
      nextErrs.current = 'Current password is required.';
    }
    if (!newPassword) {
      nextErrs.next = 'New password is required.';
    } else if (!PROVISIONAL_PASSWORD_REGEX.test(newPassword)) {
      nextErrs.next = 'New password must be at least 8 characters and include letters and digits.';
    } else if (newPassword === currentPassword) {
      nextErrs.next = 'New password must differ from your current password.';
    }
    if (!confirmPassword) {
      nextErrs.confirm = 'Please confirm your new password.';
    } else if (confirmPassword !== newPassword) {
      nextErrs.confirm = 'New password and confirmation do not match.';
    }

    setPwErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0 || changePasswordMutation.isPending) {
      return;
    }

    try {
      await changePasswordMutation.mutateAsync();
    } catch {
      // Handled via changePasswordMutation.onError
    }
  };

  return (
    <div className="flex flex-col gap-lg">
      <section className="flex flex-wrap items-end justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
            Profile Management
          </h1>
          <p className="font-body text-body-md text-slate">
            Manage your personal Sales account information, avatar, and password.
          </p>
        </div>
        <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-ice-blue border border-border-gray font-label text-label-sm text-slate">
          <MaterialIcon name="badge" size={16} className="text-primary" />
          <span>Role: {profile.role}</span>
        </span>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-lg items-start">
        <div className="xl:col-span-7 flex flex-col gap-lg">
          {/* FR_C_019: Personal Information */}
          <Card>
            <CardHeader
              title="Personal Information"
              subtitle="Update your display name. Email address and role are read-only."
            />
            <form onSubmit={handleSaveInfo} noValidate className="p-lg flex flex-col gap-md">
              {infoFeedback ? (
                <div
                  role={infoFeedback.isError ? 'alert' : 'status'}
                  className={`flex items-center gap-sm p-md rounded border ${
                    infoFeedback.isError
                      ? 'bg-error-surface border-error text-on-error-surface'
                      : 'bg-success-surface border-success text-on-success-surface'
                  }`}
                >
                  <MaterialIcon name={infoFeedback.isError ? 'error' : 'check_circle'} size={18} />
                  <span className="font-label text-label-lg">{infoFeedback.message}</span>
                </div>
              ) : null}

              <InputField
                label="Full Name"
                name="fullName"
                required
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (nameError) setNameError(undefined);
                }}
                error={nameError}
                placeholder="Enter your full name"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <InputField
                  label="Email Address"
                  name="email"
                  value={profile.email}
                  readOnly
                  disabled
                  helperText="Managed by system administration."
                />
                <InputField
                  label="Account Role"
                  name="role"
                  value={profile.role}
                  readOnly
                  disabled
                  helperText="Role permissions are server-enforced."
                />
              </div>

              <div className="flex items-center justify-end gap-sm pt-sm border-t border-border-gray">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={
                    updateNameMutation.isPending || fullName.trim() === profile.fullName.trim()
                  }
                  onClick={() => {
                    setFullName(profile.fullName);
                    setNameError(undefined);
                    setInfoFeedback(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={updateNameMutation.isPending}
                  loadingLabel="Saving..."
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </Card>

          {/* FR_C_021: Change Password */}
          <Card>
            <CardHeader
              title="Change Password"
              subtitle="Verify your current password before setting a new password."
            />
            <form
              onSubmit={handleChangePasswordSubmit}
              noValidate
              className="p-lg flex flex-col gap-md"
            >
              {pwFeedback ? (
                <div
                  role={pwFeedback.isError ? 'alert' : 'status'}
                  className={`flex items-center gap-sm p-md rounded border ${
                    pwFeedback.isError
                      ? 'bg-error-surface border-error text-on-error-surface'
                      : 'bg-success-surface border-success text-on-success-surface'
                  }`}
                >
                  <MaterialIcon name={pwFeedback.isError ? 'error' : 'check_circle'} size={18} />
                  <span className="font-label text-label-lg">{pwFeedback.message}</span>
                </div>
              ) : null}

              <InputField
                label="Current Password"
                name="currentPassword"
                type={showCurrent ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  if (pwErrors.current) setPwErrors((p) => ({ ...p, current: undefined }));
                }}
                error={pwErrors.current}
                trailingAction={
                  <button
                    type="button"
                    onClick={() => setShowCurrent((p) => !p)}
                    aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                    aria-pressed={showCurrent}
                    className="inline-flex items-center justify-center w-8 h-8 rounded text-slate hover:text-navy hover:bg-ice-blue"
                  >
                    <MaterialIcon name={showCurrent ? 'visibility_off' : 'visibility'} size={18} />
                  </button>
                }
              />

              <InputField
                label="New Password"
                name="newPassword"
                type={showNew ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (pwErrors.next) setPwErrors((p) => ({ ...p, next: undefined }));
                }}
                error={pwErrors.next}
                helperText="Provisional policy: at least 8 characters including letters and digits."
                trailingAction={
                  <button
                    type="button"
                    onClick={() => setShowNew((p) => !p)}
                    aria-label={showNew ? 'Hide new password' : 'Show new password'}
                    aria-pressed={showNew}
                    className="inline-flex items-center justify-center w-8 h-8 rounded text-slate hover:text-navy hover:bg-ice-blue"
                  >
                    <MaterialIcon name={showNew ? 'visibility_off' : 'visibility'} size={18} />
                  </button>
                }
              />

              <InputField
                label="Confirm New Password"
                name="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (pwErrors.confirm) setPwErrors((p) => ({ ...p, confirm: undefined }));
                }}
                error={pwErrors.confirm}
                trailingAction={
                  <button
                    type="button"
                    onClick={() => setShowConfirm((p) => !p)}
                    aria-label={
                      showConfirm ? 'Hide confirm new password' : 'Show confirm new password'
                    }
                    aria-pressed={showConfirm}
                    className="inline-flex items-center justify-center w-8 h-8 rounded text-slate hover:text-navy hover:bg-ice-blue"
                  >
                    <MaterialIcon name={showConfirm ? 'visibility_off' : 'visibility'} size={18} />
                  </button>
                }
              />

              <p className="font-label text-label-sm text-medium-gray">
                Mock mode note: Password changes update the in-memory mock verifier only and are
                never persisted in plaintext browser storage. Production security requires backend
                hashing and verification.
              </p>

              <div className="flex items-center justify-end pt-sm border-t border-border-gray">
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={changePasswordMutation.isPending}
                  loadingLabel="Updating password..."
                >
                  Change Password
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* FR_C_020: Profile Picture (Avatar) */}
        <div className="xl:col-span-5">
          <Card>
            <CardHeader
              title="Profile Picture"
              subtitle="Upload a JPEG, PNG, or WebP avatar (max 2 MB mock limit)."
            />
            <div className="p-lg flex flex-col gap-md">
              {avatarFeedback ? (
                <div
                  role={avatarFeedback.isError ? 'alert' : 'status'}
                  className={`flex items-center gap-sm p-md rounded border ${
                    avatarFeedback.isError
                      ? 'bg-error-surface border-error text-on-error-surface'
                      : 'bg-success-surface border-success text-on-success-surface'
                  }`}
                >
                  <MaterialIcon
                    name={avatarFeedback.isError ? 'error' : 'check_circle'}
                    size={18}
                  />
                  <span className="font-label text-label-lg">{avatarFeedback.message}</span>
                </div>
              ) : null}

              {avatarError ? (
                <div
                  role="alert"
                  className="flex items-center gap-sm p-md rounded border bg-error-surface border-error text-on-error-surface"
                >
                  <MaterialIcon name="error" size={18} />
                  <span className="font-label text-label-lg">{avatarError}</span>
                </div>
              ) : null}

              <div className="flex items-center gap-md">
                <div className="w-20 h-20 rounded-full bg-primary-light text-navy flex items-center justify-center font-headline text-headline-sm overflow-hidden border border-border-gray shrink-0">
                  {displayedAvatar ? (
                    <img
                      src={displayedAvatar}
                      alt={`${profile.fullName} avatar preview`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
                <div className="flex flex-col gap-xs">
                  <p className="font-label text-label-lg text-navy">{profile.fullName}</p>
                  <p className="font-label text-label-sm text-medium-gray">
                    {avatarPreview
                      ? 'Preview ready. Click Save Avatar to apply.'
                      : profile.avatarUrl
                        ? 'Custom avatar active.'
                        : 'Using default initials avatar.'}
                  </p>
                </div>
              </div>

              <label className="inline-flex items-center justify-center gap-xs px-md py-sm rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue cursor-pointer font-label text-label-lg transition-colors duration-state-change">
                <MaterialIcon name="upload" size={18} />
                <span>Choose Avatar Image</span>
                <input
                  type="file"
                  aria-label="Choose avatar image"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarFileSelect}
                  className="sr-only"
                />
              </label>

              <div className="flex flex-wrap items-center justify-end gap-sm pt-sm border-t border-border-gray">
                {avatarPreview ? (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={updateAvatarMutation.isPending}
                      onClick={() => {
                        setAvatarPreview(null);
                        setAvatarError(undefined);
                      }}
                    >
                      Cancel Upload
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      isLoading={updateAvatarMutation.isPending}
                      loadingLabel="Saving..."
                      onClick={() => updateAvatarMutation.mutate(avatarPreview)}
                    >
                      Save Avatar
                    </Button>
                  </>
                ) : profile.avatarUrl ? (
                  <Button
                    type="button"
                    variant="secondary"
                    isLoading={updateAvatarMutation.isPending}
                    onClick={() => updateAvatarMutation.mutate(null)}
                  >
                    Remove Avatar
                  </Button>
                ) : null}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
