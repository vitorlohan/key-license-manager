// ============================================================
// key-license-manager — Shared Types
// ============================================================

/** Formato da chave: XXXX-XXXX-XXXX-XXXX */
export type LicenseKeyFormat = string;

/** Status de uma chave de licença */
export enum LicenseStatus {
  ACTIVE = 'active',
  USED = 'used',
  REVOKED = 'revoked',
  EXPIRED = 'expired',
}

/** Plano / tipo de licença */
export enum LicensePlan {
  TRIAL = 'trial',
  BASIC = 'basic',
  PRO = 'pro',
  ENTERPRISE = 'enterprise',
}

// -------  Server-side models  -------

/** Registro de licença no banco de dados do servidor */
export interface LicenseRecord {
  id: number;
  key: string;
  status: LicenseStatus;
  plan: LicensePlan;
  max_activations: number;
  activations_count: number;
  product: string;
  notes: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Registro de ativação no servidor */
export interface ActivationRecord {
  id: number;
  license_id: number;
  machine_id: string;
  hostname: string;
  activated_at: string;
  last_validated_at: string;
  is_active: number; // 0 | 1  (sqlite boolean)
}

// -------  Client-side models  -------

/** Dados armazenados localmente no cliente (criptografados) */
export interface LocalLicenseData {
  key: string;
  plan: LicensePlan;
  product: string;
  machineId: string;
  activatedAt: string;
  expiresAt: string | null;
  signature: string; // HMAC do conteúdo para detecção de adulteração
}

/** Resultado de uma validação de licença */
export interface ValidationResult {
  valid: boolean;
  reason?: string;
  license?: LocalLicenseData;
}

/** Informações da licença expostas ao consumidor */
export interface LicenseInfo {
  activated: boolean;
  key?: string;
  plan?: LicensePlan;
  product?: string;
  activatedAt?: string;
  expiresAt?: string | null;
  machineId?: string;
}

// -------  API payloads  -------

/** POST /api/licenses — criar chave */
export interface CreateLicenseBody {
  plan: LicensePlan;
  product: string;
  max_activations?: number;
  expires_at?: string | null;
  notes?: string;
}

/** POST /api/activate — ativação */
export interface ActivateBody {
  key: string;
  machineId: string;
  hostname: string;
}

/** Resposta de ativação */
export interface ActivateResponse {
  success: boolean;
  message: string;
  license?: {
    key: string;
    plan: LicensePlan;
    product: string;
    expiresAt: string | null;
    activatedAt: string;
    signature: string;
  };
}

/** POST /api/validate — validação online (opcional) */
export interface ValidateBody {
  key: string;
  machineId: string;
}

/** Resposta de validação online */
export interface ValidateResponse {
  valid: boolean;
  message: string;
}

/** Estatísticas do painel admin */
export interface DashboardStats {
  total_licenses: number;
  active_licenses: number;
  used_licenses: number;
  revoked_licenses: number;
  expired_licenses: number;
  total_activations: number;
}
