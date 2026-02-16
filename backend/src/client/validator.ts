// ============================================================
// key-license-manager — Client: License Validator
// ============================================================
import { LicenseStorage } from '../storage/license.storage';
import { getMachineId } from './machine';
import type { ValidationResult, LicenseInfo } from '../types';

export interface ValidatorOptions {
  /** Segredo para criptografia local (deve ser o mesmo da ativação) */
  secret: string;
  /** Caminho do arquivo de licença (opcional) */
  storagePath?: string;
}

/**
 * Valida a licença local ao iniciar o sistema.
 * Verifica:
 *  - Existência do arquivo
 *  - Descriptografia e integridade (HMAC)
 *  - Vínculo com a máquina
 *  - Expiração
 */
export function validateLicense(options: ValidatorOptions): ValidationResult {
  const { secret, storagePath } = options;
  const storage = new LicenseStorage(secret, storagePath);

  // 1. Verifica se arquivo existe
  if (!storage.exists()) {
    return { valid: false, reason: 'Arquivo de licença não encontrado.' };
  }

  // 2. Carrega e verifica integridade
  const data = storage.load();
  if (!data) {
    return {
      valid: false,
      reason: 'Licença inválida ou adulterada.',
    };
  }

  // 3. Verifica vínculo com a máquina
  const machineId = getMachineId();
  if (data.machineId !== machineId) {
    return {
      valid: false,
      reason: 'Licença não pertence a esta máquina.',
    };
  }

  // 4. Verifica expiração
  if (data.expiresAt) {
    const expiresDate = new Date(data.expiresAt);
    if (expiresDate < new Date()) {
      return {
        valid: false,
        reason: 'Licença expirada.',
        license: data,
      };
    }
  }

  return { valid: true, license: data };
}

/**
 * Verifica se o sistema está ativado (licença válida).
 * Retorna true/false de forma simples.
 */
export function isActivated(options: ValidatorOptions): boolean {
  return validateLicense(options).valid;
}

/**
 * Retorna informações da licença ativa.
 */
export function getLicenseInfo(options: ValidatorOptions): LicenseInfo {
  const result = validateLicense(options);

  if (!result.valid || !result.license) {
    return { activated: false };
  }

  return {
    activated: true,
    key: result.license.key,
    plan: result.license.plan,
    product: result.license.product,
    activatedAt: result.license.activatedAt,
    expiresAt: result.license.expiresAt,
    machineId: result.license.machineId,
  };
}
