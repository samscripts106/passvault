<p align="center">
  <img src="frontend/public/passvault-fox.svg" width="100" alt="PassVault logo" />
</p>

<h1 align="center">PassVault</h1>

<p align="center">
  A full-stack password manager built with React, Node.js, Express, and MongoDB.<br />
  It uses client-side encryption to protect stored credentials.
</p>

<p align="center">
  <strong>Live Application:</strong> <a href="https://passvault-drab.vercel.app">passvault-drab.vercel.app</a>
</p>

## Preview

| Saved Passwords | Password Generator |
|:---:|:---:|
| <img src="frontend/src/assets/savedpwcards.png" width="420" alt="Saved passwords"> | <img src="frontend/src/assets/pwform.png" width="420" alt="Password generator"> |
| **OTP verification (Restore/Destroy account)** | **Recovery Key** |
| <img src="frontend/src/assets/otp.png" width="420" alt="Vault locked screen"> | <img src="frontend/src/assets/recoverykey.png" width="420" alt="Recovery key setup"> |
| **Active Sessions** | **Login History** |
| <img src="frontend/src/assets/activesessions.png" width="420" alt="Active sessions"> | <img src="frontend/src/assets/loginhistory.png" width="420" alt="Login history"> |

## Features

- **Authentication:** User registration, login, and logout with session-based authentication.
- **Password Management:** Add, view, edit, and delete saved credentials.
- **Client-Side Encryption:** Vault entries are encrypted using AES-256-GCM before being sent to the backend.
- **Key Management:** Separate encryption and key-wrapping keys managed using the Web Crypto API.
- **Password Hashing:** Argon2 is used for authentication password hashing.
- **Account Recovery:** OTP-based verification and recovery-key-assisted vault access.
- **Session Management:** HTTP-only cookies with MongoDB-backed session storage.
- **Protected Routes:** Restricts access to authenticated application routes.
- **Active Session Management:** View active sessions and remotely revoke individual sessions.
- **Login History:** View previous login activity and associated session information.

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | express-session, Argon2 |
| Encryption | Web Crypto API, AES-256-GCM |
| Key Derivation | PBKDF2, SHA-256 |
| Email Service | Brevo API |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |

## Application Architecture

<img width="900" alt="PassVault Application Architecture" src="https://github.com/user-attachments/assets/77b8205f-e1f1-4a6b-a0f4-da5b6db57c36" />

## Vault Encryption Workflow

1. The user provides their master password.
2. PBKDF2 derives a key-encryption key from the master password and a stored salt.
3. The derived key unwraps the randomly generated vault key.
4. Vault credentials are encrypted locally using AES-256-GCM.
5. Encrypted credentials are sent to the backend and stored in MongoDB.
6. When retrieving credentials, the browser decrypts the data locally using the vault key.

## Security Architecture

PassVault separates authentication from vault encryption. The backend manages user authentication and sessions, while cryptographic operations for vault data are performed in the browser.

<img width="900" alt="PassVault Security Architecture" src="frontend/src/assets/security-architecture.svg" />

### Key Management

| Key | Purpose |
|---|---|
| Master Password | User-provided secret used to derive the key-encryption key |
| Key-Encryption Key | Derived using PBKDF2 and used to wrap and unwrap the vault key |
| Vault Key | Randomly generated 256-bit key used to encrypt and decrypt vault entries |
| Recovery Key | Randomly generated 32-byte key used to wrap a second copy of the vault key for recovery |

**Key derivation parameters:**

| Parameter | Value |
|---|---|
| Algorithm | PBKDF2 |
| Hash | SHA-256 |
| Iterations | 600,000 |
| Salt Length | 16 bytes |
| Vault Encryption | AES-256-GCM |
| Vault Key Size | 256 bits |

The raw vault key is kept in application memory while the vault is unlocked rather than persisted in localStorage.

### Account Recovery

PassVault uses OTP verification and a separate recovery-key mechanism to support account recovery.

1. The user initiates an account recovery request.
2. An OTP is generated and sent to the registered email address through Brevo.
3. The OTP is verified before the recovery process proceeds.
4. The recovery key is used to unwrap the recovery-wrapped vault key.
5. The vault key can then be wrapped using the new master-password-derived key.

This separates account authentication and recovery verification from the encryption of stored vault credentials.

## Project Structure

```text
password-manager/
├── backend/
│   └── src/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       └── utils/
│
└── frontend/
    └── src/
        ├── components/
        ├── context/
        ├── pages/
        └── utils/
```

## Deployment

| Service | URL |
|---|---|
| Frontend | https://passvault-drab.vercel.app |
| Backend | https://passvault-w2d4.onrender.com |

## Security Notes

- Vault credentials are encrypted in the browser before transmission to the backend.
- Authentication passwords are hashed using Argon2.
- AES-GCM encryption uses initialization vectors for authenticated encryption.
- Cryptographic keys are generated and handled using the Web Crypto API.
- Session cookies are configured as HTTP-only.
- Recovery OTPs are hashed and have an expiration period.
- Vault access is locked after the configured inactivity period.
- The application has not undergone an independent security audit.
