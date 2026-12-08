import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import courseLogo from '../../assets/course-logo.png';
import { Button, InputField, MaterialIcon } from '../../components';
import { ApiError } from '../../services/apiClient';
import { useAuth } from './AuthContext';

interface LocationState {
  from?: { pathname?: string };
}

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;
  const destination =
    state?.from?.pathname && state.from.pathname !== '/login' ? state.from.pathname : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [authError, setAuthError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEmailError(undefined);
    setPasswordError(undefined);
    setAuthError(undefined);

    const trimmedEmail = email.trim();
    let hasValidationError = false;

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setEmailError('Please enter your registered Sales email address.');
      hasValidationError = true;
    }

    if (!password) {
      setPasswordError('Password is required.');
      hasValidationError = true;
    }

    if (hasValidationError) {
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email: trimmedEmail, password });
      navigate(destination, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setAuthError(err.message);
      } else {
        setAuthError('Invalid email or password. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center px-md py-xl bg-ice-blue">
      <main className="w-full max-w-[440px]">
        <div className="bg-surface rounded-md border border-border-gray shadow-sm p-xl flex flex-col gap-lg">
          <header className="flex flex-col items-center text-center gap-sm">
            <div className="h-12 flex items-center justify-center bg-surface">
              <img
                src={courseLogo}
                alt="Course official logo"
                className="h-full w-auto object-contain"
              />
            </div>
            <span className="font-label text-label-lg text-slate tracking-wide uppercase">
              Sales Portal
            </span>
          </header>

          <div className="text-center flex flex-col gap-xs">
            <h1 className="font-headline text-headline-md text-navy text-balance">
              Welcome to Course
            </h1>
            <p className="font-body text-body-md text-slate text-pretty">
              Sign in to your Sales Portal.
            </p>
          </div>

          {authError ? (
            <div
              role="alert"
              className="flex items-start gap-sm p-md rounded bg-error-surface border border-error text-on-error-surface"
            >
              <MaterialIcon name="error" size={20} className="mt-xs" />
              <p className="font-label text-label-lg">{authError}</p>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-md">
            <InputField
              label="Email address"
              name="email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              leadingIcon="mail"
              placeholder="sales@example.test"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={emailError}
            />

            <InputField
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              leadingIcon="lock"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={passwordError}
              trailingAction={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="inline-flex items-center justify-center w-8 h-8 rounded text-slate hover:text-navy hover:bg-ice-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                >
                  <MaterialIcon name={showPassword ? 'visibility_off' : 'visibility'} size={20} />
                </button>
              }
            />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              isLoading={isSubmitting}
              loadingLabel="Signing in..."
              className="mt-sm min-h-[44px]"
            >
              Sign In
            </Button>
          </form>

          <footer className="pt-md border-t border-border-gray flex items-center justify-center">
            <p className="font-label text-label-sm text-medium-gray">
              Authorized Sales personnel only.
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
