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


Vault encryption and decryption are performed on the client. The backend handles authentication, session management, and storage of encrypted vault data.

## Encryption Workflow

1. The user provides their master password.
2. A cryptographic key is derived using the configured key derivation process.
3. Vault credentials are encrypted on the client using AES-256-GCM.
4. The encrypted data is sent to the backend and stored in MongoDB.
5. When retrieving credentials, the client decrypts the data locally.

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

