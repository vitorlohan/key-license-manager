// ============================================================
// key-license-manager — Main Package Entry Point (Client SDK)
// ============================================================
// Este é o ponto de entrada para CONSUMIDORES do pacote.
// Exporta APENAS o SDK cliente: ativação, validação offline,
// informações de máquina e storage.
//
// Para componentes de servidor (Service, Controller, Routes, DB),
// use: import { ... } from 'key-license-manager/server'
// ============================================================

// -------  Client SDK  -------
export { activateLicense } from './client/activate';
export type { ActivateOptions } from './client/activate';

export { validateLicense, isActivated, getLicenseInfo } from './client/validator';
export type { ValidatorOptions } from './client/validator';

export { getMachineId, getHostname } from './client/machine';

export { LicenseStorage } from './storage/license.storage';

// -------  Types (Client only)  -------
export { LicenseStatus, LicensePlan } from './types';
export type {
  LicenseKeyFormat,
  LocalLicenseData,
  ValidationResult,
  LicenseInfo,
  ActivateBody,
  ActivateResponse,
  ValidateBody,
  ValidateResponse,
} from './types';
