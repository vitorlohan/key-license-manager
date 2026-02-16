// ============================================================
// key-license-manager — Main Package Entry Point
// ============================================================

// -------  Client exports  -------
export { activateLicense } from './client/activate';
export type { ActivateOptions } from './client/activate';

export { validateLicense, isActivated, getLicenseInfo } from './client/validator';
export type { ValidatorOptions } from './client/validator';

export { getMachineId, getHostname } from './client/machine';

export { LicenseStorage } from './storage/license.storage';

// -------  Crypto exports  -------
export { encrypt, decrypt, generateLicenseKey, hmacSign, hmacVerify } from './crypto/encryption';

// -------  Server exports  -------
export { LicenseService } from './server/license.service';
export { initController } from './server/license.controller';
export { default as licenseRoutes } from './server/license.routes';
export { getDatabase, closeDatabase } from './database';

// -------  Types  -------
export * from './types';
