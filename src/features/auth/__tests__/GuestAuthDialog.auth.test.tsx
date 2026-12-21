import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/api';

// The live sign-in dialog with the REAL useWelcomeAuthController: only the
// network / auth-service / Google Identity boundaries are mocked (ported from
// the former WelcomeScreen test, which was the only coverage of these paths).

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params ? `${key}|${JSON.stringify(params)}` : key,
    locale: 'en',
  }),
}));

const bootstrapMock = vi.fn(async () => undefined);
vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (selector?: (state: { bootstrap: typeof bootstrapMock }) => unknown) =>
    selector ? selector({ bootstrap: bootstrapMock }) : { bootstrap: bootstrapMock },
}));

type RestoreOptions = { restorePendingDeletion?: boolean };
const loginMock = vi.fn<(email: string, password: string) => Promise<{ id: string }>>(async () => ({ id: 'u1' }));
const restorePendingDeletionWithLoginMock = vi.fn<(email: string, password: string) => Promise<{ id: string }>>(
  async () => ({ id: 'u1' }),
);
type RegisterPayload = { email: string; password: string; redirect_to?: string; locale?: string };
const registerMock = vi.fn<
  (payload: RegisterPayload) => Promise<{
    user: { id: string } | null;
    tokensSet: boolean;
    alreadyRegistered: boolean;
    pendingDeletion: boolean;
  }>
>(async () => ({ user: { id: 'u1' }, tokensSet: true, alreadyRegistered: false, pendingDeletion: false }));
const forgotPasswordMock = vi.fn<(email: string, redirectTo: string) => Promise<undefined>>(async () => undefined);
const socialLoginWithIdTokenMock = vi.fn<
  (provider: string, idToken: string, nonce?: string, options?: RestoreOptions) => Promise<undefined>
>(async () => undefined);
const startGeorgianPhoneOtpMock = vi.fn<(phone: string) => Promise<undefined>>(async () => undefined);
const verifyGeorgianPhoneOtpMock = vi.fn<(phone: string, code: string, options?: RestoreOptions) => Promise<{ id: string }>>(
  async () => ({ id: 'u1' }),
);
vi.mock('@/lib/auth/auth.service', () => ({
  login: (email: string, password: string) => loginMock(email, password),
  register: (payload: RegisterPayload) => registerMock(payload),
  restorePendingDeletionWithLogin: (email: string, password: string) =>
    restorePendingDeletionWithLoginMock(email, password),
  isPendingDeletionAuthError: (error: unknown) =>
    error instanceof ApiError &&
    Boolean(
      error.data &&
        typeof error.data === 'object' &&
        'details' in error.data &&
        (error.data as { details?: { reason?: string } }).details?.reason === 'pending_deletion',
    ),
  isBannedAuthError: () => false,
  forgotPassword: (email: string, redirectTo: string) => forgotPasswordMock(email, redirectTo),
  socialLogin: vi.fn(),
  socialLoginWithIdToken: (provider: string, idToken: string, nonce: string, options?: RestoreOptions) =>
    socialLoginWithIdTokenMock(provider, idToken, nonce, options),
  startGeorgianPhoneOtp: (phone: string) => startGeorgianPhoneOtpMock(phone),
  verifyGeorgianPhoneOtp: (phone: string, code: string, options?: RestoreOptions) =>
    verifyGeorgianPhoneOtpMock(phone, code, options),
}));

vi.mock('@/lib/auth/useGeorgianPhoneAuthAvailability', () => ({
  useGeorgianPhoneAuthAvailability: () => ({ country: 'GE', isAvailable: true, isLoading: false }),
}));

vi.mock('@/lib/auth/in-app-browser', () => ({
  getInAppBrowserApp: () => null,
  getPlatform: () => 'other',
  isPopupBlockedInAppBrowser: () => false,
}));

// The overlaid GIS button is the primary Google path; capture its onCredential
// callback so a test can drive it directly.
let lastGoogleButtonCredentialCb: ((c: { idToken: string; nonce: string }) => void) | null = null;
const renderGoogleButtonMock = vi.fn(
  async (
    _clientId: string,
    _container: HTMLElement,
    _width: number,
    onCredential: (c: { idToken: string; nonce: string }) => void,
  ) => {
    lastGoogleButtonCredentialCb = onCredential;
    return true;
  },
);
vi.mock('@/lib/auth/google-identity', () => ({
  signInWithGoogleIdentity: vi.fn(async () => ({ idToken: 'tok', nonce: 'nonce' })),
  renderGoogleButton: (
    clientId: string,
    container: HTMLElement,
    width: number,
    onCredential: (c: { idToken: string; nonce: string }) => void,
  ) => renderGoogleButtonMock(clientId, container, width, onCredential),
}));

const trackLoginCompletedMock = vi.fn();
const trackAuthStartedMock = vi.fn();
const trackAuthPanelShownMock = vi.fn();
const trackSignupPageViewMock = vi.fn();
vi.mock('@/lib/analytics/game-events', () => ({
  trackInAppBrowserBlocked: vi.fn(),
  trackLoginCompleted: (method: string) => trackLoginCompletedMock(method),
  trackSignupPageView: () => trackSignupPageViewMock(),
  trackAuthPanelShown: (mode: string) => trackAuthPanelShownMock(mode),
  trackAuthStarted: (method: string, mode: string) => trackAuthStartedMock(method, mode),
}));

vi.mock('@/components/ui/dialog', () => {
  const Frag = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  return {
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
      open ? <div role="dialog">{children}</div> : null,
    DialogContent: Frag,
    DialogDescription: Frag,
    DialogHeader: Frag,
    DialogTitle: Frag,
  };
});
vi.mock('@/components/shared/ModalCloseButton', () => ({
  ModalCloseButton: ({ onClose }: { onClose: () => void }) => (
    <button type="button" data-testid="modal-close" onClick={onClose} />
  ),
}));

process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'test-google-client';

const { GuestAuthDialog } = await import('../GuestAuthDialog');
const { useAuthPromptStore } = await import('@/stores/authPrompt.store');

function openLoginDialog() {
  act(() => useAuthPromptStore.getState().open());
}

function openAuthOptions() {
  fireEvent.click(screen.getByText(/welcome\.moreSignInOptions/));
}

function setEmailFields(email: string, password: string, confirm?: string) {
  fireEvent.change(screen.getByPlaceholderText(/welcome\.emailPlaceholder/), { target: { value: email } });
  fireEvent.change(screen.getByPlaceholderText(/welcome\.passwordPlaceholder/), { target: { value: password } });
  if (confirm !== undefined) {
    fireEvent.change(screen.getByPlaceholderText(/welcome\.confirmPasswordPlaceholder/), { target: { value: confirm } });
  }
}

beforeEach(() => {
  act(() => useAuthPromptStore.getState().close());
  bootstrapMock.mockClear();
  loginMock.mockReset();
  loginMock.mockResolvedValue({ id: 'u1' });
  registerMock.mockReset();
  registerMock.mockResolvedValue({ user: { id: 'u1' }, tokensSet: true, alreadyRegistered: false, pendingDeletion: false });
  forgotPasswordMock.mockReset();
  forgotPasswordMock.mockResolvedValue(undefined);
  restorePendingDeletionWithLoginMock.mockReset();
  restorePendingDeletionWithLoginMock.mockResolvedValue({ id: 'u1' });
  socialLoginWithIdTokenMock.mockReset();
  socialLoginWithIdTokenMock.mockResolvedValue(undefined);
  startGeorgianPhoneOtpMock.mockReset();
  startGeorgianPhoneOtpMock.mockResolvedValue(undefined);
  verifyGeorgianPhoneOtpMock.mockReset();
  verifyGeorgianPhoneOtpMock.mockResolvedValue({ id: 'u1' });
  renderGoogleButtonMock.mockClear();
  lastGoogleButtonCredentialCb = null;
  trackLoginCompletedMock.mockClear();
  trackAuthStartedMock.mockClear();
  trackAuthPanelShownMock.mockClear();
  trackSignupPageViewMock.mockClear();
});

afterEach(() => {
  act(() => useAuthPromptStore.getState().close());
});

describe('GuestAuthDialog — analytics', () => {
  it('records the panel each button asked for, from its first frame', () => {
    render(<GuestAuthDialog />);
    act(() => useAuthPromptStore.getState().open('signup'));
    expect(trackAuthPanelShownMock.mock.calls).toEqual([['signup']]);
    expect(trackSignupPageViewMock).toHaveBeenCalledTimes(1);
    act(() => useAuthPromptStore.getState().close());
    act(() => useAuthPromptStore.getState().open('signin'));
    expect(trackAuthPanelShownMock.mock.calls).toEqual([['signup'], ['signin']]);
    expect(trackSignupPageViewMock).toHaveBeenCalledTimes(1);
  });
});

describe('GuestAuthDialog — Google', () => {
  it('renders the overlaid GIS button and exchanges its credential for a session', async () => {
    render(<GuestAuthDialog />);
    openLoginDialog();
    // The overlaid Google button is rendered with the configured client id.
    await waitFor(() => expect(renderGoogleButtonMock).toHaveBeenCalled());
    expect(renderGoogleButtonMock.mock.calls[0]?.[0]).toBe('test-google-client');
    // Drive the primary path: Google returns a credential via the rendered button.
    expect(lastGoogleButtonCredentialCb).toBeTruthy();
    act(() => {
      lastGoogleButtonCredentialCb?.({ idToken: 'btn-tok', nonce: 'btn-nonce' });
    });
    expect(trackAuthStartedMock).toHaveBeenCalledWith('google', 'signin');
    await waitFor(() =>
      expect(socialLoginWithIdTokenMock).toHaveBeenCalledWith('google', 'btn-tok', 'btn-nonce', undefined),
    );
    expect(bootstrapMock).toHaveBeenCalledWith({ force: true });
  });
});

describe('GuestAuthDialog — email signin / signup', () => {
  it('switches to signup tab and submits register with the auth callback URL', async () => {
    render(<GuestAuthDialog />);
    openLoginDialog();
    openAuthOptions();
    fireEvent.click(screen.getByText(/welcome\.signUpTab/));
    setEmailFields('new@example.com', 'secret12', 'secret12');
    fireEvent.click(screen.getByText(/welcome\.createAccount/));
    await waitFor(() => expect(registerMock).toHaveBeenCalledWith({
      email: 'new@example.com',
      password: 'secret12',
      redirect_to: `${window.location.origin}/auth/callback`,
      locale: 'en',
    }));
    expect(trackAuthStartedMock).toHaveBeenCalledWith('email', 'signup');
    await waitFor(() => expect(bootstrapMock).toHaveBeenCalled());
  });

  it('opens the in-modal forgot panel and submits with the reset-password URL, showing generic success', async () => {
    render(<GuestAuthDialog />);
    openLoginDialog();
    openAuthOptions();
    fireEvent.change(screen.getByPlaceholderText(/welcome\.emailPlaceholder/), { target: { value: 'user@example.com' } });
    fireEvent.click(screen.getByText(/welcome\.forgotPassword/));

    expect(screen.getByText(/forgotPassword\.title/)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/forgotPassword\.sendResetLink/));

    await waitFor(() =>
      expect(forgotPasswordMock).toHaveBeenCalledWith(
        'user@example.com',
        `${window.location.origin}/auth/reset-password`,
      ),
    );
    await waitFor(() => expect(screen.getByText(/forgotPassword\.genericSuccess/)).toBeInTheDocument());
  });

  it('shows a generic error on a failed login (no account enumeration)', async () => {
    loginMock.mockRejectedValueOnce(new Error('Bad credentials, bro'));
    render(<GuestAuthDialog />);
    openLoginDialog();
    openAuthOptions();
    setEmailFields('user@example.com', 'wrongpass');
    fireEvent.click(screen.getByText(/welcome\.signInWithEmail/));
    // Always the generic message — never the raw upstream error.
    await waitFor(() => expect(screen.getByText(/welcome\.loginError/)).toBeInTheDocument());
    expect(screen.queryByText('Bad credentials, bro')).not.toBeInTheDocument();
    expect(bootstrapMock).not.toHaveBeenCalled();
  });

  it('shows restore modal for pending-deletion email login and disables restore while submitting', async () => {
    loginMock.mockRejectedValueOnce(new ApiError('Request failed', 401, {
      code: 'AUTHENTICATION_ERROR',
      details: { reason: 'pending_deletion' },
    }));
    let resolveRestore: (() => void) | null = null;
    restorePendingDeletionWithLoginMock.mockImplementationOnce(
      () => new Promise<{ id: string }>((resolve) => {
        resolveRestore = () => resolve({ id: 'u1' });
      }),
    );

    render(<GuestAuthDialog />);
    openLoginDialog();
    openAuthOptions();
    setEmailFields('user@example.com', 'secret');
    fireEvent.click(screen.getByText(/welcome\.signInWithEmail/));

    await waitFor(() => expect(screen.getByText(/welcome\.restoreAccountTitle/)).toBeInTheDocument());
    const restoreButton = screen.getByRole('button', { name: 'welcome.restoreAccount' }) as HTMLButtonElement;
    fireEvent.click(restoreButton);
    fireEvent.click(restoreButton);

    await waitFor(() => expect(restorePendingDeletionWithLoginMock).toHaveBeenCalledTimes(1));
    expect(restorePendingDeletionWithLoginMock).toHaveBeenCalledWith('user@example.com', 'secret');
    await waitFor(() => expect(restoreButton.disabled).toBe(true));
    act(() => resolveRestore?.());
    await waitFor(() => expect(bootstrapMock).toHaveBeenCalledWith({ force: true }));
  });
});

describe('GuestAuthDialog — phone OTP', () => {
  it('shows the phone form under Sign In via the Email|Phone toggle and runs the OTP flow', async () => {
    render(<GuestAuthDialog />);
    openLoginDialog();
    openAuthOptions();
    // Sign In defaults to the Email method; switch the toggle to Phone.
    fireEvent.click(screen.getByText(/welcome\.phoneMethod/));
    // The +995 prefix is fixed; the user types only the 9 local digits.
    const phoneInput = screen.getByPlaceholderText(/welcome\.phoneLocalPlaceholder/);
    fireEvent.change(phoneInput, { target: { value: '555000111' } });
    const sendButton = screen.getByText(/welcome\.sendCode/);
    fireEvent.click(sendButton);
    expect(trackAuthStartedMock).not.toHaveBeenCalledWith('phone', 'signin');
    await waitFor(() => expect(startGeorgianPhoneOtpMock).toHaveBeenCalledWith('+995555000111'));
    // After the code is sent the modal collapses to a focused step showing the
    // persistent inline "code sent" hint + a change-number affordance.
    await waitFor(() => expect(screen.getByText(/welcome\.otpSentHint/)).toBeInTheDocument());
    expect(screen.getByText(/welcome\.changeNumber/)).toBeInTheDocument();

    // OTP input is now visible. Type 6 digits + verify.
    const otpInput = screen.getByPlaceholderText(/welcome\.otpPlaceholder/);
    fireEvent.change(otpInput, { target: { value: '123456' } });
    const verifyButton = screen.getByText(/welcome\.verifyCode/);
    fireEvent.click(verifyButton);
    await waitFor(() => expect(verifyGeorgianPhoneOtpMock).toHaveBeenCalledWith('+995555000111', '123456', undefined));
    expect(trackLoginCompletedMock).toHaveBeenCalledWith('phone');
    await waitFor(() => expect(bootstrapMock).toHaveBeenCalledWith({ force: true }));
  });
});
