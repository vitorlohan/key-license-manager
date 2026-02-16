<div align="center">

# 🔑 Key License Manager

**Reusable offline-first license key management system for Node.js applications.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://typescriptlang.org/)

Generate, activate, validate, and revoke license keys with machine fingerprinting.  
Works **offline after activation** — no internet required for daily use.

</div>

---

## Features

- **Zero Dependencies** — Client SDK uses only Node.js builtins (no external packages required)
- **License Key Generation** — Format `XXXX-XXXX-XXXX-XXXX` with unambiguous characters
- **Machine Fingerprinting** — SHA-256 hash of hostname, CPU, MAC, RAM, homedir
- **Offline Validation** — Encrypted local license file, validated on startup
- **Anti-Tampering** — AES-256-GCM encryption + HMAC-SHA256 integrity checks
- **Anti-Copy** — License bound to specific machine ID
- **Activation Limits** — Configurable max activations per key
- **Revocation** — Revoke keys remotely, deactivate specific machines
- **Expiration** — Optional expiration dates per license
- **Batch Generation** — Create up to 100 keys at once
- **Dual Exports** — Lightweight SDK (`"."`) + Server components (`"./server"`)

---

## Package Exports

This package provides **two entry points**:

| Import | Contents | Dependencies | Use Case |
|--------|----------|-------------|----------|
| `key-license-manager` | Client SDK only | **Zero** (Node.js builtins only) | Your apps that need license checking |
| `key-license-manager/server` | SDK + Server components | `better-sqlite3`, `express`, `cors` (peer deps) | Building your own license admin server |

```typescript
// In your APPLICATION (consumer) — lightweight, no server deps
import { activateLicense, validateLicense, isActivated } from 'key-license-manager';

// In your ADMIN SERVER — full server components
import { LicenseService, licenseRoutes, getDatabase } from 'key-license-manager/server';
```

---

## Quick Start

### As a Library (npm package)

```bash
npm install key-license-manager
# Zero dependencies — nothing else needed for the client SDK
```

```typescript
import { validateLicense, activateLicense, isActivated, getLicenseInfo } from 'key-license-manager';

const SECRET = 'your-secret-key';
const SERVER = 'https://your-license-server.com';

// Check license on startup (OFFLINE — no internet needed)
if (!isActivated({ secret: SECRET })) {
  console.error('Software not licensed.');
  process.exit(1);
}

// Activate a license key (ONLINE — first time only)
const result = await activateLicense('XXXX-XXXX-XXXX-XXXX', {
  serverUrl: SERVER,
  secret: SECRET,
});
console.log(result.message); // "Licença ativada com sucesso!"

// Get license details
const info = getLicenseInfo({ secret: SECRET });
console.log(info.plan, info.expiresAt);
```

### Building an Admin License Server

Use the `key-license-manager/server` subpath to build your own license management server.

First install the required peer dependencies:

```bash
npm install key-license-manager better-sqlite3 express cors
```

Then create your server:

```typescript
import express from 'express';
import {
  LicenseService,
  initController,
  licenseRoutes,
  getDatabase,
  closeDatabase,
} from 'key-license-manager/server';

const app = express();
app.use(express.json());

// Initialize database and controller
getDatabase('./data/licenses.db');
initController('your-signing-secret');

// Mount license API
app.use('/api', licenseRoutes);

app.listen(3001, () => console.log('License server running on :3001'));
```

> **Important:** Your `tsconfig.json` must use `"module": "Node16"` and `"moduleResolution": "node16"` for subpath exports to resolve correctly.

---

## Key Format

```
XXXX-XXXX-XXXX-XXXX
```

Characters: `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no `0`, `O`, `1`, `I` to avoid confusion)

---

## Architecture

```
key-license-manager/            ← NPM Package
├── src/
│   ├── client/                 # Client SDK (zero external deps)
│   │   ├── activate.ts            → activateLicense()
│   │   ├── validator.ts           → validateLicense(), isActivated(), getLicenseInfo()
│   │   └── machine.ts             → getMachineId(), getHostname()
│   ├── crypto/                 # AES-256-GCM + HMAC-SHA256
│   │   └── encryption.ts
│   ├── storage/                # Encrypted local license file (.license)
│   │   └── license.storage.ts
│   ├── types/                  # TypeScript interfaces & enums
│   │   └── index.ts
│   ├── server/                 # Server components (requires peer deps)
│   │   ├── license.controller.ts  → Express handlers
│   │   ├── license.service.ts     → CRUD + activation logic
│   │   └── license.routes.ts      → Express Router
│   ├── database/               # SQLite setup (requires better-sqlite3)
│   │   └── index.ts
│   ├── index.ts                # "." entry — Client SDK only
│   └── server-exports.ts      # "./server" entry — SDK + Server
└── package.json
```

---

## API Reference

These endpoints are available when using the `./server` components.
You need to install peer dependencies: `better-sqlite3`, `express`, `cors`.

### Admin Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/stats` | Dashboard statistics |
| `POST` | `/api/licenses` | Create license key(s) |
| `GET` | `/api/licenses` | List licenses (filters: `status`, `plan`, `product`, `search`) |
| `GET` | `/api/licenses/:id` | License details + activations |
| `PUT` | `/api/licenses/:id` | Update license |
| `DELETE` | `/api/licenses/:id` | Delete license |
| `POST` | `/api/licenses/:id/revoke` | Revoke license |
| `GET` | `/api/licenses/:id/activations` | List activations |
| `POST` | `/api/activations/:id/deactivate` | Deactivate a machine |

### Public Endpoints (used by client SDK)

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/api/activate` | Activate license key |
| `POST` | `/api/validate` | Online validation |

### Create License(s)

```json
POST /api/licenses
{
  "plan": "pro",
  "product": "my-app",
  "max_activations": 1,
  "quantity": 5,
  "expires_at": "2027-12-31",
  "notes": "Client X"
}
```

### Activate License

```json
POST /api/activate
{
  "key": "ABCD-EFGH-IJKL-MNOP",
  "machineId": "sha256-hash",
  "hostname": "DESKTOP-USER"
}
```

---

## Client SDK API

### `activateLicense(key, options)`

Activates a license key against the server and saves it locally encrypted.

```typescript
const result = await activateLicense('XXXX-XXXX-XXXX-XXXX', {
  serverUrl: 'https://license.example.com',
  secret: 'your-encryption-secret',
  storagePath: '/custom/path/.license', // optional
  timeout: 15000, // optional (ms)
});
// → { success: boolean, message: string }
```

### `validateLicense(options)`

Validates the local license file (offline). Checks decryption, HMAC integrity, machine binding, and expiration.

```typescript
const result = validateLicense({ secret: 'your-secret' });
// → { valid: boolean, reason?: string, license?: LocalLicenseData }
```

### `isActivated(options)`

Simple boolean check.

```typescript
if (!isActivated({ secret: 'your-secret' })) {
  process.exit(1);
}
```

### `getLicenseInfo(options)`

Returns current license metadata.

```typescript
const info = getLicenseInfo({ secret: 'your-secret' });
// → { activated, key, plan, product, activatedAt, expiresAt, machineId }
```

### Express Middleware Example

```typescript
import { validateLicense } from 'key-license-manager';

function licenseGuard(req, res, next) {
  const result = validateLicense({ secret: process.env.LICENSE_SECRET });
  if (!result.valid) {
    return res.status(403).json({ error: 'Unlicensed software', reason: result.reason });
  }
  next();
}

app.use(licenseGuard);
```

---

## Activation Flow

```
1. User installs the software
2. System checks local license → not found
3. Prompts user for key (XXXX-XXXX-XXXX-XXXX)
4. activateLicense(key) → sends to your license server
5. Server verifies:
   ✓ Key exists
   ✓ Not revoked/expired
   ✓ Activation limit not reached
6. Server registers activation (machine + hostname)
7. Client saves encrypted license locally (.license file)
8. System works OFFLINE from here on
```

## Security

| Layer | Technology |
|-------|-----------|
| Encryption | AES-256-GCM with PBKDF2 (100k iterations, SHA-512) |
| Integrity | HMAC-SHA256 signature on license data |
| Anti-Copy | License bound to machine fingerprint (hostname + CPU + MAC + RAM + homedir) |
| Anti-Reuse | Server-controlled activation limits |
| Anti-Tamper | GCM auth tag + HMAC detect any modification |

## Environment Variables

These apply when running a server built with `key-license-manager/server`.

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Server port |
| `LICENSE_SIGNING_SECRET` | *(change in production)* | Secret for signing & encryption |
| `LICENSE_DB_PATH` | `data/licenses.db` | SQLite database path |

## Admin Dashboard

The server components provide the API backend. To build a full admin dashboard,
create a separate frontend project (React, Vue, etc.) that consumes the API endpoints above.

---

## License

[MIT](LICENSE) © Vitor Lohan
