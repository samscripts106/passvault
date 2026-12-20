import { useState, useEffect } from 'react';
import AuthLayout from '../components/AuthLayout';
import {
    generateSalt,
    deriveKey,
    unwrapVaultKeyWithRecovery,
    wrapVaultKey
} from '../utils/encryption';

const ForgotPassword = () => {
    const [step, setStep] = useState(1);

    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [recoveryKey, setRecoveryKey] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const [recoveryToken, setRecoveryToken] = useState('');
    const [recoveryWrappedVaultKey, setRecoveryWrappedVaultKey] = useState(null);
    const [vaultKey, setVaultKey] = useState(null);
    const [loading, setLoading] = useState(false);
    const [resendSeconds, setResendSeconds] = useState(0);
    const [showDestroyConfirm, setShowDestroyConfirm] = useState(false);
    const [destroyConfirmation, setDestroyConfirmation] = useState('');

    useEffect(() => {
        if(resendSeconds <= 0) return;

        const timer = setInterval(() => {
            setResendSeconds((prev) => Math.max(0, prev-1));
        },1000);

        return () => clearInterval(timer);
    }, [resendSeconds])

    const API_URL = 'http://localhost:5001/api/auth';

    const handleEmailSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/recovery/request`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (!response.ok) throw new Error(data.message);

            setStep(2);
            setResendSeconds(60);
        } catch (error) {
            setError(error.message || 'Unable to send verification code.');
        } finally {
            setLoading(false);
        }
    };

    const handleResendOTP = async () => {
        setError('');
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/recovery/request`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 429 && data.retryAfter) {
                    setResendSeconds(data.retryAfter);
                }

                throw new Error(data.message);
            }

            setOtp('');
            setResendSeconds(60);
        } catch (error) {
            setError(error.message || 'Unable to resend OTP.');
        } finally {
            setLoading(false);
        }
    };

    const handleOtpSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/recovery/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, otp })
            });

            const data = await response.json();

            if (!response.ok) throw new Error(data.message);

            setRecoveryToken(data.recoveryToken);
            setRecoveryWrappedVaultKey(data.recoveryWrappedVaultKey);
            setStep(3);
        } catch (error) {
            setError(error.message || 'OTP verification failed.');
        } finally {
            setLoading(false);
        }
    };

    const handleRecoverySubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const key = await unwrapVaultKeyWithRecovery(
                recoveryWrappedVaultKey,
                recoveryKey.trim()
            );

            setVaultKey(key);
            setStep(4);
        } catch (error) {
            setError('Invalid recovery key. Please check your saved key.');
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (password.length < 8) {
            setError('Password must be at least 8 characters long.');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        setLoading(true);

        try {
            const salt = generateSalt();
            const wrappingKey = await deriveKey(password, salt);

            const wrappedKey = await wrapVaultKey(
                vaultKey,
                wrappingKey
            );

            const response = await fetch(`${API_URL}/recovery/reset`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    recoveryToken,
                    newPassword: password,
                    vaultKeySalt: salt,
                    wrappedVaultKey: wrappedKey
                })
            });

            const data = await response.json();

            if (!response.ok) throw new Error(data.message);

            setStep(5);
            setRecoveryKey('');
            setPassword('');
            setConfirmPassword('');
            setVaultKey(null);
        } catch (error) {
            setError(error.message || 'Password recovery failed.');
        } finally {
            setLoading(false);
        }
    };

    const handleDestroyVault = async (e) => {
        e.preventDefault();
        setError('');

        if (destroyConfirmation !== 'DESTROY') {
            setError('Please type DESTROY to confirm permanent deletion.');
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/recovery/destroy`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    recoveryToken,
                    confirmation: 'DESTROY'
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }

            setRecoveryToken('');
            setRecoveryWrappedVaultKey(null);
            setRecoveryKey('');
            setDestroyConfirmation('');
            setStep(6);

        } catch (error) {
            setError(error.message || 'Unable to destroy vault.');
        } finally {
            setLoading(false);
        }
    };

    const steps = [
        'Email',
        'OTP',
        'Recovery Key',
        'New Password'
    ];

    const getPasswordStrength = (password) => {
        if (!password) return 0;

        let score = 0;

        if (password.length >= 8) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;

        return score;
    };

    const strength = getPasswordStrength(password);

    const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];

    const strengthColors = [
        'bg-gray-700',
        'bg-red-500',
        'bg-yellow-500',
        'bg-blue-500',
        'bg-green-500'
    ];



    return (
        <AuthLayout>
            <div className="space-y-6">

                {/* Heading */}
                <div>
                    <h2 className="text-3xl font-bold">
                        {step === 5
                            ? 'Vault recovered!'
                            : step === 6
                                ? 'Start fresh'
                                : 'Recover your account'}
                    </h2>

                    <p className="text-gray-400 mt-2">
                        {step === 1 && 'Enter your registered email to begin recovery.'}
                        {step === 2 && 'Enter the verification code sent to your email.'}
                        {step === 3 && 'Enter your saved PassVault recovery key.'}
                        {step === 4 && 'Create a new master password for your account.'}
                        {step === 5 && 'Your recovery process is complete.'}
                        {step === 6 && 'Your old vault has been permanently deleted.'}
                    </p>
                </div>

                {/* Progress indicator */}
                {step < 5 && step !== 3 && (
                    <div className="space-y-3">
                        <div className="flex justify-between gap-1">
                            {steps.map((label, index) => (
                                <div
                                    key={label}
                                    className={`h-1.5 flex-1 rounded-full ${
                                        index + 1 <= step
                                            ? 'bg-violet-500'
                                            : 'bg-gray-700'
                                    }`}
                                />
                            ))}
                        </div>

                        <p className="text-xs text-gray-400">
                            Step {step} of 4 — {steps[step - 1]}
                        </p>
                    </div>
                )}

                {/* Step 1: Email */}
                {step === 1 && (
                    <form onSubmit={handleEmailSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm mb-2">
                                Email address
                            </label>

                            <input
                                type="email"
                                required
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full rounded-lg bg-[#1B2238] border border-gray-700 px-4 py-3 outline-none focus:border-violet-500"
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full rounded-lg bg-violet-600 hover:bg-violet-700 py-3 font-semibold transition"
                            disabled={loading}
                        >
                            {loading ? 'Sending OTP...' : 'Continue'}
                        </button>
                    </form>
                )}

                {/* Step 2: OTP */}
                {step === 2 && (
                    <form onSubmit={handleOtpSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm mb-2">
                                6-digit verification code
                            </label>

                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                required
                                placeholder="Enter OTP"
                                value={otp}
                                onChange={(e) =>
                                    setOtp(e.target.value.replace(/\D/g, ''))
                                }
                                className="w-full rounded-lg bg-[#1B2238] border border-gray-700 px-4 py-3 outline-none focus:border-violet-500 tracking-widest"
                            />
                        </div>

                        <div className="flex items-center justify-between text-sm">
                            <p className="text-gray-400">
                                Didn't receive the code?
                            </p>

                            <button
                                type="button"
                                onClick={handleResendOTP}
                                disabled={resendSeconds > 0 || loading}
                                className={`font-medium transition ${
                                    resendSeconds > 0 || loading
                                        ? 'text-gray-500 cursor-not-allowed'
                                        : 'text-violet-400 hover:text-violet-300'
                                }`}
                            >
                                {resendSeconds > 0
                                    ? `Resend in 00:${String(resendSeconds).padStart(2, '0')}`
                                    : 'Resend OTP'}
                            </button>
                        </div>

                        <button
                            type="submit"
                            className="w-full rounded-lg bg-violet-600 hover:bg-violet-700 py-3 font-semibold transition"
                            disabled={loading}
                        >
                            {loading ? 'Verifying...' : 'Verify OTP'}
                        </button>
                    </form>
                )}

                {/* Step 3: Recovery Key or Destroy Vault */}
                {step === 3 && (
                    <div className="space-y-5">

                        {!showDestroyConfirm ? (
                            <>
                                <form onSubmit={handleRecoverySubmit} className="space-y-4">
                                    <div>
                                        <label className="block text-sm mb-2">
                                            Recovery key
                                        </label>

                                        <input
                                            type="text"
                                            required
                                            placeholder="Enter your recovery key"
                                            value={recoveryKey}
                                            onChange={(e) => setRecoveryKey(e.target.value)}
                                            className="w-full rounded-lg bg-[#1B2238] border border-gray-700 px-4 py-3 outline-none focus:border-violet-500"
                                        />

                                        <p className="text-xs text-gray-400 mt-2">
                                            Find this key in the Emergency Kit you saved
                                            when creating your account.
                                        </p>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full rounded-lg bg-violet-600 hover:bg-violet-700 py-3 font-semibold transition"
                                    >
                                        {loading ? 'Verifying...' : 'Recover My Vault'}
                                    </button>
                                </form>

                                <div className="border-t border-gray-700 pt-5 space-y-3">
                                    <p className="text-sm text-gray-400">
                                        Lost your recovery key?
                                    </p>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setError('');
                                            setShowDestroyConfirm(true);
                                        }}
                                        className="w-full rounded-lg border border-red-500/50 text-red-400 hover:bg-red-500/10 py-3 font-semibold transition"
                                    >
                                        Destroy Vault & Start Fresh
                                    </button>
                                </div>
                            </>
                        ) : (
                            <form onSubmit={handleDestroyVault} className="space-y-4">
                                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 space-y-2">
                                    <h3 className="font-semibold text-red-400">
                                        Permanently destroy your vault?
                                    </h3>

                                    <p className="text-sm text-gray-300">
                                        This will permanently delete your account and all
                                        saved passwords. Your existing vault cannot be
                                        recovered afterwards.
                                    </p>

                                    <p className="text-sm font-semibold text-red-400">
                                        This action cannot be undone.
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm mb-2">
                                        Type DESTROY to confirm
                                    </label>

                                    <input
                                        type="text"
                                        required
                                        value={destroyConfirmation}
                                        onChange={(e) => setDestroyConfirmation(e.target.value)}
                                        placeholder="Type DESTROY"
                                        className="w-full rounded-lg bg-[#1B2238] border border-gray-700 px-4 py-3 outline-none focus:border-red-500"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading || destroyConfirmation !== 'DESTROY'}
                                    className="w-full rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 py-3 font-semibold transition"
                                >
                                    {loading ? 'Destroying Vault...' : 'Permanently Delete My Vault'}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowDestroyConfirm(false);
                                        setDestroyConfirmation('');
                                        setError('');
                                    }}
                                    className="w-full text-sm text-gray-400 hover:text-white"
                                >
                                    Cancel
                                </button>
                            </form>
                        )}
                    </div>
                )}

                {/* Step 4: New Password */}
                {step === 4 && (
                    <form onSubmit={handlePasswordSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm mb-2">
                                New master password
                            </label>

                            <input
                                type={showPassword ? 'text' : 'password'}
                                required
                                placeholder="Enter new master password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-lg bg-[#1B2238] border border-gray-700 px-4 py-3 outline-none focus:border-violet-500"
                            />
                        </div>

                        {/* Password strength indicator */}
                        {password && (
                            <div className="space-y-2 mt-2">
                                <div className="flex gap-1.5">
                                    {[1, 2, 3, 4].map((bar) => (
                                        <div
                                            key={bar}
                                            className={`h-1.5 flex-1 rounded-full ${
                                                bar <= strength
                                                    ? strengthColors[strength]
                                                    : 'bg-gray-700'
                                            }`}
                                        />
                                    ))}
                                </div>

                                <p className="text-xs text-gray-400">
                                    Password strength:{' '}
                                    <span className="font-medium text-white">
                                        {strengthLabels[strength]}
                                    </span>
                                </p>
                            </div>
                        )}

                        <p className="text-xs text-gray-400 mt-2">
                            Use at least 8 characters, including an uppercase letter,
                            a number, and a special character.
                        </p>

                        <div>
                            <label className="block text-sm mb-2">
                                Confirm new master password
                            </label>

                            <input
                                type={showPassword ? 'text' : 'password'}
                                required
                                placeholder="Confirm new master password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full rounded-lg bg-[#1B2238] border border-gray-700 px-4 py-3 outline-none focus:border-violet-500"
                            />
                        </div>

                        <label className="flex items-center gap-2 text-sm text-gray-400">
                            <input
                                type="checkbox"
                                checked={showPassword}
                                onChange={(e) => setShowPassword(e.target.checked)}
                                className="accent-violet-500"
                            />
                            Show passwords
                        </label>

                        <button
                            type="submit"
                            className="w-full rounded-lg bg-violet-600 hover:bg-violet-700 py-3 font-semibold transition"
                            disabled={loading}
                        >
                            {loading ? 'Resetting...' : 'Reset Master Password'}
                        </button>
                    </form>
                )}

                {/* Step 5: Success */}
                {step === 5 && (
                    <div className="space-y-4">
                        <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-5 text-center">
                            <div className="text-3xl mb-3">✓</div>
                            <p className="font-semibold text-green-400">
                                Recovery completed
                            </p>
                        </div>

                        <a
                            href="/login"
                            className="block text-center w-full rounded-lg bg-violet-600 hover:bg-violet-700 py-3 font-semibold transition"
                        >
                            Back to Sign In
                        </a>
                    </div>
                )}

                {/* Step 6: Vault Destroyed */}
                {step === 6 && (
                    <div className="space-y-4">
                        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-center">
                            <div className="text-3xl mb-3">✓</div>

                            <p className="font-semibold text-red-400">
                                Vault permanently destroyed
                            </p>

                            <p className="text-sm text-gray-400 mt-2">
                                Your old account and saved passwords have been deleted.
                                You can now create a new account using the same email.
                            </p>
                        </div>

                        <a
                            href="/register"
                            className="block text-center w-full rounded-lg bg-violet-600 hover:bg-violet-700 py-3 font-semibold transition"
                        >
                            Create New Account
                        </a>
                    </div>
                )}

                {/* Error */}
                {error && (
                    <p className="text-red-400 text-sm">
                        {error}
                    </p>
                )}

                {/* Back button */}
                {step > 1 && step < 5 && step !== 3 && (
                    <button
                        type="button"
                        onClick={() => {
                            setError('');
                            setStep(step - 1);
                        }}
                        className="text-sm text-gray-400 hover:text-white transition"
                    >
                        ← Go back
                    </button>
                )}

                {step === 1 && (
                    <p className="text-center text-sm text-gray-400">
                        Remember your password?{' '}
                        <a
                            href="/login"
                            className="text-violet-400 hover:text-violet-300"
                        >
                            Sign in
                        </a>
                    </p>
                )}

            </div>
        </AuthLayout>
    );
};

export default ForgotPassword;
