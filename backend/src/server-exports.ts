// ============================================================
// key-license-manager — Server Exports
// ============================================================
// Este módulo é para quem precisa EXECUTAR o servidor de licenças
// (como o central-licencas). Importa via:
//   import { ... } from 'key-license-manager/server'
// ============================================================

// Re-export everything from the client SDK
export * from './index';

// -------  Server components  -------
export { LicenseService } from './server/license.service';
export { initController } from './server/license.controller';
export { default as licenseRoutes } from './server/license.routes';
export { getDatabase, closeDatabase } from './database';

// -------  Crypto (server-side)  -------
export { encrypt, decrypt, generateLicenseKey, hmacSign, hmacVerify } from './crypto/encryption';
