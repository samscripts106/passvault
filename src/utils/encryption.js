export const generateVaultKey = async() => {
    const vaultKey = await crypto.subtle.generateKey( //generates the random vault key
        {
            name: 'AES-GCM',
            length: 256
        },
        true,
        ['encrypt', 'decrypt']
    );
    return vaultKey;
};

export const encryptData = async(data, vaultKey) => {
    const encoder = new TextEncoder(); //TextEncoder() converts that string into bytes

    const encodedData = encoder.encode(JSON.stringify(data)); // converts the password card obj into a string

    const iv = crypto.getRandomValues(new Uint8Array(12)); //IV: Initialisation vector is a unique random value used for each encryption operation

    const ciphertext = await crypto.subtle.encrypt( //encrypts the bytes using AES-256-GCM
        {
            name: 'AES-GCM',
            iv: iv
        },
        vaultKey,
        encodedData
    );

    return{
        ciphertext: Array.from(new Uint8Array(ciphertext)),
        iv: Array.from(iv)
    };
};

export const decryptData = async (encryptedData, vaultKey) => {
    const iv = new Uint8Array(encryptedData.iv);
    const ciphertext = new Uint8Array(encryptedData.ciphertext);

    const decryptedData = await crypto.subtle.decrypt(
        {
            name: 'AES-GCM',
            iv: iv
        },
        vaultKey,
        ciphertext
    );

    const decoder = new TextDecoder();

    const decryptedText = decoder.decode(decryptedData);

    return JSON.parse(decryptedText);
}

// Geneartes a random 16 byte salt which is stored in MongoDB alongside wrapped vault key 
export const generateSalt = () => {
    return Array.from(
        crypto.getRandomValues(new Uint8Array(16))
    );
};

// Produces a 256-bit AES-GCM key 
// PBKDF2 makes deriving the key computationally expensive, making the password guesing attacks harder 
export const deriveKey = async (password, salt) => {
    const encoder = new TextEncoder();

    const passwordKey = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        'PBKDF2',
        false,
        ['deriveKey']
    );

    const derivedKey = await crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: new Uint8Array(salt),
            iterations: 600000,
            hash: 'SHA-256'
        },
        passwordKey,
        {
            name: 'AES-GCM',
            length: 256
        },
        false,
        ['encrypt', 'decrypt']
    );

    return derivedKey;
};

// Wrapping the vault key with the master password
export const wrapVaultKey = async (vaultKey, wrappingKey) => {
    const rawVaultKey = await crypto.subtle.exportKey(
        'raw',
        vaultKey
    );

    const iv = crypto.getRandomValues(new Uint8Array(12));

    const wrappedKey = await crypto.subtle.encrypt(
        {
            name: 'AES-GCM',
            iv: iv
        },
        wrappingKey,
        rawVaultKey
    );

    return {
        wrappedKey: Array.from(new Uint8Array(wrappedKey)),
        iv: Array.from(iv)
    };
};

// When the user logs in, we retrieve the wrapped vault key from mongoDB and use the master password derived wrapping key to recover the original vault key
export const unwrapVaultKey = async (wrappedData, wrappingKey) => {
    const wrappedKey = new Uint8Array(wrappedData.wrappedKey);
    const iv = new Uint8Array(wrappedData.iv);

    const rawVaultKey = await crypto.subtle.decrypt(
        {
            name: 'AES-GCM',
            iv: iv
        },
        wrappingKey,
        wrappedKey
    );

    const vaultKey = await crypto.subtle.importKey(
        'raw',
        rawVaultKey,
        {
            name: 'AES-GCM'
        },
        false,
        ['encrypt', 'decrypt']
    );

    return vaultKey;
};

// recovery key is the backup route to access the same vault encryption key if the user forgets their master password 
export const generateRecoveryKey = () => {
    const randomBytes = crypto.getRandomValues(
        new Uint8Array(32)
    );

    const binaryString = Array.from(randomBytes)
        .map(byte => String.fromCharCode(byte))
        .join('');

    return btoa(binaryString)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
};

// Convert the recovery key into an encryption key
export const importRecoveryKey = async (recoveryKey) => {
    const base64 = recoveryKey
        .replace(/-/g, '+')
        .replace(/_/g, '/');

    const binaryString = atob(
        base64 + '='.repeat((4 - base64.length % 4) % 4)
    );

    const keyBytes = Uint8Array.from(
        binaryString,
        char => char.charCodeAt(0)
    );

    return await crypto.subtle.importKey(
        'raw',
        keyBytes,
        {
            name: 'AES-GCM'
        },
        false,
        ['encrypt', 'decrypt']
    );
};

export const wrapVaultKeyWithRecovery = async (vaultKey, recoveryKey) => {
    const recoveryWrappingKey = await importRecoveryKey(recoveryKey);

    const wrappedData = await wrapVaultKey(
        vaultKey,
        recoveryWrappingKey
    );

    return wrappedData;
};


export const unwrapVaultKeyWithRecovery = async (wrappedData, recoveryKey) => {
    const recoveryWrappingKey = await importRecoveryKey(recoveryKey);

    return await unwrapVaultKey(
        wrappedData,
        recoveryWrappingKey
    );
};
