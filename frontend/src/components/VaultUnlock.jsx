
import { useState } from 'react';
import { deriveKey, unwrapVaultKey } from '../utils/encryption';

const VaultUnlock = ({ user, onUnlock }) => {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleUnlock = async (e) => {
        e.preventDefault();

        if (!password) {
            setError('Please enter your master password.');
            return;
        }

        setError('');
        setLoading(true);

        try {
            const wrappingKey = await deriveKey(
                password,
                user.vaultKeySalt
            );

            const vaultKey = await unwrapVaultKey(
                user.wrappedVaultKey,
                wrappingKey
            );

            onUnlock(vaultKey);
        } catch (error) {
            setError('Incorrect master password. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <div className="fixed inset-0 -z-10 [background:radial-gradient(125%_125%_at_50%_10%,#000_40%,#63e_100%)]"></div>

            <main className="min-h-screen flex items-center justify-center px-4 py-8">

                <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#1B2238]/90 backdrop-blur-xl p-7 sm:p-9 shadow-[0_0_50px_rgba(139,92,246,0.12)]">

                    <div className="flex flex-col items-center text-center mb-8">

                        <div className="w-16 h-16 rounded-2xl bg-violet-500/10 border border-violet-400/20 flex items-center justify-center mb-5 shadow-[0_0_25px_rgba(139,92,246,0.12)]">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="30"
                                height="30"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="text-violet-400"
                            >
                                <rect x="3" y="11" width="18" height="11" rx="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                <path d="M12 15v3" />
                            </svg>
                        </div>

                        <h1 className="text-3xl font-bold text-gray-100">
                            Vault Locked
                        </h1>

                        <p className="text-gray-400 text-sm mt-3 leading-relaxed">
                            Your vault is currently locked.
                            Enter your master password to regain access.
                        </p>
                    </div>

                    <form onSubmit={handleUnlock} className="space-y-5">

                        <div>
                            <label className="block text-sm text-gray-300 mb-2">
                                Master Password
                            </label>

                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your master password"
                                    className="w-full rounded-lg bg-[#111827] border border-gray-700 px-4 py-3 pr-12 text-white placeholder:text-gray-500 outline-none transition focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30"
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2"
                                >
                                    <img
                                        src={showPassword
                                            ? '/icons/eye-open.svg'
                                            : '/icons/eye-closed.svg'}
                                        alt={showPassword ? 'Hide password' : 'Show password'}
                                        className="w-5 h-5 invert opacity-60 hover:opacity-100 transition"
                                    />
                                </button>
                            </div>
                        </div>

                        {error && (
                            <p className="text-sm text-red-400">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-lg bg-violet-600 hover:bg-violet-700 py-3 font-semibold text-white transition duration-200 shadow-lg shadow-violet-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Unlocking Vault...' : 'Unlock Vault'}
                        </button>

                    </form>

                    <div className="mt-7 pt-5 border-t border-white/10">
                        <p className="text-center text-xs text-gray-500">
                            Your account session is still active.
                            Your vault data remains encrypted.
                        </p>
                    </div>

                </div>
            </main>
        </>
    );
};

export default VaultUnlock;
