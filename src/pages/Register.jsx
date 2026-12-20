import { useState } from 'react'
import AuthLayout from '../components/AuthLayout'
import apiRequest from '../api'
import { useNavigate } from 'react-router-dom'
import {
    generateVaultKey,
    generateSalt,
    deriveKey,
    wrapVaultKey,
    generateRecoveryKey,
    wrapVaultKeyWithRecovery
} from '../utils/encryption';


const Register = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [recoveryKey, setRecoveryKey] = useState('');
    const [recoverySaved, setRecoverySaved] = useState(false);
    const [copied, setCopied] = useState(false);

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError(''); //clears any previous errors

        if (!email || !password || !confirmPassword) {
            setError('Please fill in all fields.');
            return;
        }

        if (password.length < 8) {
            setError('Master password must be at least 8 characters long.');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        
    try {
        // 1. Generate the main vault key
        const vaultKey = await generateVaultKey();

        // 2. Generate salt and derive wrapping key
        const salt = generateSalt();
        const wrappingKey = await deriveKey(password, salt);

        // 3. Protect vault key using master password
        const wrappedVaultKey = await wrapVaultKey(
            vaultKey,
            wrappingKey
        );

        // 4. Generate recovery key and protect another copy
        const recoveryKey = generateRecoveryKey();

        const recoveryWrappedVaultKey = await wrapVaultKeyWithRecovery(
            vaultKey,
            recoveryKey
        );

        // 5. Register user and save encrypted key information
        const data = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                email,
                password,
                vaultKeySalt: salt,
                wrappedVaultKey,
                recoveryWrappedVaultKey
            })
        });

        console.log('Registration successful:', data);

        setRecoveryKey(recoveryKey);
    } catch (error) {
        setError(error.message);
    }

    };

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

    if (recoveryKey) {
        return (
            <AuthLayout>
                <div className="space-y-6">

                    <div>
                        <h2 className="text-3xl font-bold">
                            Save your recovery key
                        </h2>

                        <p className="text-gray-400 mt-2">
                            This key is your backup access to your password vault.
                            Store it somewhere safe.
                        </p>
                    </div>

                    <div className="rounded-lg border border-yellow-600/40 bg-yellow-500/10 p-4">
                        <p className="text-yellow-400 font-semibold text-sm">
                            Important: This key will only be shown once.
                        </p>
                        <p className="text-gray-400 text-sm mt-1">
                            If you lose your master password and this recovery
                            key, your vault cannot be recovered.
                        </p>
                    </div>

                    <div className="rounded-lg bg-[#1B2238] border border-gray-700 p-4">
                        <p className="text-sm text-gray-400 mb-3">
                            Your recovery key
                        </p>

                        <p className="break-all font-mono text-sm select-all">
                            {recoveryKey}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={async () => {
                            try {
                                await navigator.clipboard.writeText(recoveryKey);
                                setCopied(true);
                            } catch {
                                setCopied(false);
                            }
                        }}
                        className="w-full rounded-lg border border-violet-500 text-violet-400 py-3 hover:bg-violet-500/10 transition"
                    >
                        {copied ? 'Copied!' : 'Copy recovery key'}
                    </button>

                    <label className="flex items-start gap-3 text-sm text-gray-300">
                        <input
                            type="checkbox"
                            checked={recoverySaved}
                            onChange={(e) => setRecoverySaved(e.target.checked)}
                            className="mt-1 accent-violet-500"
                        />

                        I have saved my recovery key somewhere secure.
                    </label>

                    <button
                        type="button"
                        disabled={!recoverySaved}
                        onClick={() => navigate('/login')}
                        className="w-full rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed py-3 font-semibold transition"
                    >
                        Continue to Login
                    </button>

                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout>
            <div className="space-y-6">

                <div>
                    <h2 className="text-3xl font-bold">
                        Create an account
                    </h2>
                    <p className="text-gray-400 mt-2">
                        Get started with your secure password vault.
                    </p>
                </div>

                <form className="space-y-4" onSubmit={handleSubmit}>

                    <div>
                        <label className="block text-sm mb-2">
                            Email address
                        </label>
                        <input
                            type="email"
                            required
                            placeholder="you@example.com"
                            className="w-full rounded-lg bg-[#1B2238] border border-gray-700 px-4 py-3 outline-none focus:border-violet-500"
                            value={email} onChange={(e)=>setEmail(e.target.value)}
                        />
                    </div>

                    
                    <div>
                        <label className="block text-sm mb-2">
                            Master password
                        </label>

                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                required
                                placeholder="Enter your master password"
                                className="w-full rounded-lg bg-[#1B2238] border border-gray-700 px-4 py-3 pr-12 outline-none focus:border-violet-500"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2"
                            >
                                <img
                                    src={showPassword ? "/icons/eye-open.svg" : "/icons/eye-closed.svg"}
                                    alt={showPassword ? "Hide password" : "Show password"}
                                    className="w-5 h-5 invert"
                                />
                            </button>
                        </div>
                        {password && (
                        <div className="mt-3 space-y-2">
                            <div className="flex gap-1.5">
                                {[1, 2, 3, 4].map((level) => (
                                    <div
                                        key={level}
                                        className={`h-1.5 flex-1 rounded-full ${
                                            strength >= level
                                                ? strength === 1
                                                    ? 'bg-red-500'
                                                    : strength === 2
                                                    ? 'bg-yellow-500'
                                                    : strength === 3
                                                    ? 'bg-blue-500'
                                                    : 'bg-green-500'
                                                : 'bg-gray-700'
                                        }`}
                                    />
                                ))}
                            </div>

                            <p className="text-xs text-gray-500">
                                Use at least 8 characters, including an uppercase letter,
                                a number, and a special character.
                            </p>

                            <p className="text-xs text-gray-400">
                                Password strength: {
                                    ['','Weak','Fair','Good','Strong'][strength]
                                }
                            </p>
                        </div>
                    )}
                    </div>

                    <div>
                        <label className="block text-sm mb-2">
                            Confirm password
                        </label>

                        <div className="relative">
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                required
                                placeholder="Confirm your master password"
                                className="w-full rounded-lg bg-[#1B2238] border border-gray-700 px-4 py-3 pr-12 outline-none focus:border-violet-500"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                            />

                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2"
                            >
                                <img
                                    src={showConfirmPassword ? "/icons/eye-open.svg" : "/icons/eye-closed.svg"}
                                    alt={showConfirmPassword ? "Hide password" : "Show password"}
                                    className="w-5 h-5 invert"
                                />
                            </button>
                        </div>
                    </div>


                    {error && (
                        <p className='text-red-400 text-sm'>
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="w-full rounded-lg bg-violet-600 hover:bg-violet-700 py-3 font-semibold transition"
                    >
                        Create Account
                    </button>

                </form>

                <p className="text-center text-sm text-gray-400">
                    Already have an account?{' '}
                    <a href="/login" className="text-violet-400 hover:text-violet-300">
                        Sign in
                    </a>
                </p>

            </div>
        </AuthLayout>
    );
};

export default Register;
