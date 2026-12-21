# PassVault

A full-stack password manager built with React, Node.js, Express, and MongoDB. It uses client-side encryption to protect stored credentials.

**Live Application:** https://passvault-drab.vercel.app

## Features

- **Authentication:** User registration, login, and logout with session-based authentication.
- **Password Management:** Add, view, edit, and delete saved credentials.
- **Client-Side Encryption:** Vault entries are encrypted using AES-256-GCM before being sent to the backend.
- **Key Management:** Encryption keys are derived and managed using the Web Crypto API.
- **Password Hashing:** Argon2 is used for master password hashing.
- **Account Recovery:** OTP-based verification and master password reset.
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
| Email Service | Brevo API |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |

## Application Architecture

<img width="900" alt="PassVault Application Architecture" src="https://github.com/user-attachments/assets/77b8205f-e1f1-4a6b-a0f4-da5b6db57c36" />

## Encryption Workflow

1. The user provides their master password.
2. A cryptographic key is derived using the configured key derivation process.
3. Vault credentials are encrypted on the client using AES-256-GCM.
4. The encrypted data is sent to the backend and stored in MongoDB.
5. When retrieving credentials, the client decrypts the data locally.

## Security Architecture

```mermaid
flowchart TB
    subgraph Browser["Browser (Web Crypto API)"]
        MP["Master password + 16-byte salt"] -->|"PBKDF2-SHA-256, 600,000 iterations"| WK["Wrapping key"]
        RK["Recovery key (32 random bytes)"] -->|"Imported as AES key"| RWK["Recovery wrapping key"]
        VK["Random vault key (AES-256-GCM)"]
        WK --> W1["Wrap vault key"]
        VK --> W1
        VK --> W2["Wrap vault key"]
        RWK --> W2
        VK --> ENC["Encrypt vault entries"]
    end

    subgraph Server["Server (MongoDB)"]
        DB1[("Salt + wrapped vault key + IV")]
        DB2[("Encrypted entries + IV")]
        DB3[("Recovery-wrapped key + IV")]
    end

    W1 --> DB1
    ENC --> DB2
    W2 --> DB3
```

1. A random vault key encrypts all vault entries using AES-256-GCM.
2. A key derived from the master password wraps (encrypts) the vault key.
3. A recovery key wraps a second copy of the vault key.
4. On unlock, the browser unwraps the vault key and decrypts entries locally.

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

- Vault credentials are encrypted before transmission to the backend.
- Authentication passwords are hashed using Argon2.
- Session cookies are configured as HTTP-only.
- Recovery OTPs are hashed and have an expiration period.
- The application has not undergone an independent security audit.

