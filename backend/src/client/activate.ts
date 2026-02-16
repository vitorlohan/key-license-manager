// ============================================================
// key-license-manager — Client: License Activation
// ============================================================
import { LicenseStorage } from '../storage/license.storage';
import { getMachineId, getHostname } from './machine';
import type {
  ActivateResponse,
  LocalLicenseData,
  LicensePlan,
} from '../types';

export interface ActivateOptions {
  /** URL base do servidor de licenças (ex: https://license.example.com) */
  serverUrl: string;
  /** Segredo para criptografia local */
  secret: string;
  /** Caminho do arquivo de licença (opcional) */
  storagePath?: string;
  /** Timeout em ms (padrão: 15000) */
  timeout?: number;
}

/**
 * Ativa uma licença junto ao servidor e salva localmente.
 *
 * @param key Chave no formato XXXX-XXXX-XXXX-XXXX
 * @param options Configurações do cliente
 * @returns Resultado da ativação
 */
export async function activateLicense(
  key: string,
  options: ActivateOptions,
): Promise<{ success: boolean; message: string }> {
  const { serverUrl, secret, storagePath, timeout = 15000 } = options;
  const machineId = getMachineId();
  const hostname = getHostname();

  // Validação de formato
  if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key)) {
    return { success: false, message: 'Formato de chave inválido. Use XXXX-XXXX-XXXX-XXXX.' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    const response = await fetch(`${serverUrl}/api/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, machineId, hostname }),
      signal: controller.signal,
    });

    clearTimeout(timer);

    const body = (await response.json()) as ActivateResponse;

    if (!response.ok || !body.success || !body.license) {
      return { success: false, message: body.message || 'Falha na ativação.' };
    }

    // Salvar licença localmente
    const storage = new LicenseStorage(secret, storagePath);
    storage.save({
      key: body.license.key,
      plan: body.license.plan as LicensePlan,
      product: body.license.product,
      machineId,
      activatedAt: body.license.activatedAt,
      expiresAt: body.license.expiresAt,
    });

    return { success: true, message: body.message };
  } catch (err: any) {
    if (err.name === 'AbortError') {
      return { success: false, message: 'Timeout ao conectar ao servidor de licenças.' };
    }
    return {
      success: false,
      message: `Erro ao conectar ao servidor: ${err.message}`,
    };
  }
}
