import { useState } from 'react'

const PasswordForm = ({
    website,
    setWebsite,
    username,
    setUsername,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    editId,
    savePassword,
    setEditId,
    saving
}) => {
    const [length, setLength] = useState(16);
    const [uppercase, setUppercase] = useState(true);
    const [lowercase, setLowercase] = useState(true);
    const [numbers, setNumbers] = useState(true);
    const [symbols, setSymbols] = useState(true);

    const generatePassword = () => {
        const characterSets = [];

        if (uppercase) characterSets.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
        if (lowercase) characterSets.push('abcdefghijklmnopqrstuvwxyz');
        if (numbers) characterSets.push('0123456789');
        if (symbols) characterSets.push('!@#$%^&*()_+-=[]{}?');

        if (characterSets.length === 0) {
            alert('Select at least one character type.');
            return;
        }

        if (length < characterSets.length) {
            alert('Increase the length to include all selected character types.');
            return;
        }

        const allCharacters = characterSets.join('');

        const randomIndex = (max) => {
            const limit = Math.floor(256 / max) * max;
            const random = new Uint8Array(1);

            do {
                crypto.getRandomValues(random);
            } while (random[0] >= limit);

            return random[0] % max;
        };

        const generatedCharacters = characterSets.map(
            set => set[randomIndex(set.length)]
        );

        while (generatedCharacters.length < length) {
            generatedCharacters.push(
                allCharacters[randomIndex(allCharacters.length)]
            );
        }

        // Shuffle the generated characters
        for (let i = generatedCharacters.length - 1; i > 0; i--) {
            const j = randomIndex(i + 1);
            [generatedCharacters[i], generatedCharacters[j]] =
                [generatedCharacters[j], generatedCharacters[i]];
        }

        setPassword(generatedCharacters.join(''));
        setShowPassword(true);
    };

    const copyGeneratedPassword = async () => {
        try {
            await navigator.clipboard.writeText(password);
        } catch (error) {
            console.error('Failed to copy password:', error);
        }
    };

    return (
        <div>
            <section className="mt-10 mx-auto max-w-2xl rounded-xl border border-white/10 bg-white/5 p-6">
                <h2 className="text-xl font-semibold text-white mb-5">
                    {editId === null ? "Add a Password" : "Edit Password"}
                </h2>

                <div className="flex flex-col gap-4">
                    <input
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                        type="text"
                        placeholder="Website"
                        className="w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 text-white outline-none"
                    />

                    <input
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        type="text"
                        placeholder="Username / Email"
                        className="w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 text-white outline-none"
                    />

                    <div className="relative">
                        <input
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            type={showPassword ? "text" : "password"}
                            placeholder="Password"
                            className="w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 pr-12 text-white outline-none"
                        />

                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 top-1/2 -translate-y-1/2"
                        >
                            <img
                                src={showPassword ? "/icons/eye-open.svg" : "/icons/eye-closed.svg"}
                                alt="Toggle password visibility"
                                className="w-5 h-5 invert"
                            />
                        </button>
                    </div>

                    {/* Password Generator */}
                    <div className="rounded-lg border border-white/10 bg-black/20 p-4">
                        <h3 className="text-white font-medium mb-3">
                            Password Generator
                        </h3>

                        <label className="text-sm text-gray-300">
                            Length: {length}
                        </label>

                        <input
                            type="range"
                            min="8"
                            max="64"
                            value={length}
                            onChange={(e) => setLength(Number(e.target.value))}
                            className="w-full mt-2 accent-purple-500"
                        />

                        <div className="grid grid-cols-2 gap-3 mt-4 text-sm text-gray-300">
                            <label className="flex items-center gap-2">
                                <input type="checkbox" checked={uppercase}
                                    onChange={(e) => setUppercase(e.target.checked)} />
                                Uppercase
                            </label>

                            <label className="flex items-center gap-2">
                                <input type="checkbox" checked={lowercase}
                                    onChange={(e) => setLowercase(e.target.checked)} />
                                Lowercase
                            </label>

                            <label className="flex items-center gap-2">
                                <input type="checkbox" checked={numbers}
                                    onChange={(e) => setNumbers(e.target.checked)} />
                                Numbers
                            </label>

                            <label className="flex items-center gap-2">
                                <input type="checkbox" checked={symbols}
                                    onChange={(e) => setSymbols(e.target.checked)} />
                                Symbols
                            </label>
                        </div>

                        <div className="flex gap-3 mt-4">
                            <button
                                type="button"
                                onClick={generatePassword}
                                className="flex-1 rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-500"
                            >
                                Generate Password
                            </button>

                            <button
                                type="button"
                                onClick={copyGeneratedPassword}
                                disabled={!password}
                                className="rounded-lg border border-white/20 px-4 py-2 text-gray-300 hover:bg-white/10 disabled:opacity-50"
                            >
                                Copy
                            </button>
                        </div>
                    </div>

                    <button
                        onClick={savePassword}
                        disabled={saving}
                        className="rounded-lg bg-purple-600 px-5 py-3 font-medium text-white hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {saving
                            ? (editId === null ? "Saving..." : "Updating...")
                            : (editId === null ? "Save Password" : "Update Password")}
                    </button>

                    {editId !== null && (
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => {
                                setEditId(null);
                                setWebsite("");
                                setUsername("");
                                setPassword("");
                            }}
                            className="rounded-lg border border-white/20 px-5 py-3 text-gray-300 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </section>
        </div>
    );
};

export default PasswordForm;
