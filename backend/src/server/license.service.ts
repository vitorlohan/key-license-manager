// ============================================================
// key-license-manager — License Service (server-side)
// ============================================================
import { getDatabase } from '../database';
import { generateLicenseKey, hmacSign } from '../crypto/encryption';
import type {
  LicenseRecord,
  ActivationRecord,
  CreateLicenseBody,
  LicenseStatus,
  LicensePlan,
  DashboardStats,
} from '../types';

/**
 * Serviço de licenças — CRUD + ativação + validação.
 */
export class LicenseService {
  private signingSecret: string;

  constructor(signingSecret: string) {
    this.signingSecret = signingSecret;
  }

  // -------  CRUD de Licenças  -------

  /**
   * Cria uma ou mais chaves de licença.
   */
  createLicenses(body: CreateLicenseBody, quantity = 1): LicenseRecord[] {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO licenses (key, plan, product, max_activations, expires_at, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const created: LicenseRecord[] = [];
    const insertMany = db.transaction(() => {
      for (let i = 0; i < quantity; i++) {
        const key = generateLicenseKey();
        const info = stmt.run(
          key,
          body.plan,
          body.product,
          body.max_activations ?? 1,
          body.expires_at ?? null,
          body.notes ?? null,
        );
        created.push(this.getById(Number(info.lastInsertRowid))!);
      }
    });
    insertMany();

    return created;
  }

  /**
   * Lista todas as licenças com filtros opcionais.
   */
  list(filters?: {
    status?: LicenseStatus;
    plan?: LicensePlan;
    product?: string;
    search?: string;
  }): LicenseRecord[] {
    const db = getDatabase();
    let sql = 'SELECT * FROM licenses WHERE 1=1';
    const params: any[] = [];

    if (filters?.status) {
      sql += ' AND status = ?';
      params.push(filters.status);
    }
    if (filters?.plan) {
      sql += ' AND plan = ?';
      params.push(filters.plan);
    }
    if (filters?.product) {
      sql += ' AND product = ?';
      params.push(filters.product);
    }
    if (filters?.search) {
      sql += ' AND key LIKE ?';
      params.push(`%${filters.search}%`);
    }

    sql += ' ORDER BY created_at DESC';
    return db.prepare(sql).all(...params) as LicenseRecord[];
  }

  /**
   * Obtém uma licença pelo ID.
   */
  getById(id: number): LicenseRecord | undefined {
    const db = getDatabase();
    return db.prepare('SELECT * FROM licenses WHERE id = ?').get(id) as
      | LicenseRecord
      | undefined;
  }

  /**
   * Obtém uma licença pela chave.
   */
  getByKey(key: string): LicenseRecord | undefined {
    const db = getDatabase();
    return db.prepare('SELECT * FROM licenses WHERE key = ?').get(key) as
      | LicenseRecord
      | undefined;
  }

  /**
   * Atualiza campos de uma licença.
   */
  update(
    id: number,
    data: Partial<
      Pick<LicenseRecord, 'plan' | 'max_activations' | 'notes' | 'expires_at' | 'product'>
    >,
  ): LicenseRecord | undefined {
    const db = getDatabase();
    const fields: string[] = [];
    const params: any[] = [];

    if (data.plan !== undefined) { fields.push('plan = ?'); params.push(data.plan); }
    if (data.max_activations !== undefined) { fields.push('max_activations = ?'); params.push(data.max_activations); }
    if (data.notes !== undefined) { fields.push('notes = ?'); params.push(data.notes); }
    if (data.expires_at !== undefined) { fields.push('expires_at = ?'); params.push(data.expires_at); }
    if (data.product !== undefined) { fields.push('product = ?'); params.push(data.product); }

    if (fields.length === 0) return this.getById(id);

    params.push(id);
    db.prepare(`UPDATE licenses SET ${fields.join(', ')} WHERE id = ?`).run(
      ...params,
    );
    return this.getById(id);
  }

  /**
   * Revoga uma licença e desativa todas as ativações.
   */
  revoke(id: number): LicenseRecord | undefined {
    const db = getDatabase();
    db.transaction(() => {
      db.prepare("UPDATE licenses SET status = 'revoked' WHERE id = ?").run(id);
      db.prepare(
        'UPDATE activations SET is_active = 0 WHERE license_id = ?',
      ).run(id);
    })();
    return this.getById(id);
  }

  /**
   * Exclui uma licença.
   */
  delete(id: number): boolean {
    const db = getDatabase();
    const result = db.prepare('DELETE FROM licenses WHERE id = ?').run(id);
    return result.changes > 0;
  }

  // -------  Ativação  -------

  /**
   * Ativa uma licença para uma máquina.
   */
  activate(
    key: string,
    machineId: string,
    hostname: string,
  ): {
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
  } {
    const db = getDatabase();
    const lic = this.getByKey(key);

    if (!lic) {
      return { success: false, message: 'Chave de licença não encontrada.' };
    }

    if (lic.status === 'revoked') {
      return { success: false, message: 'Esta licença foi revogada.' };
    }

    if (lic.status === 'expired') {
      return { success: false, message: 'Esta licença expirou.' };
    }

    // Verifica expiração pela data
    if (lic.expires_at && new Date(lic.expires_at) < new Date()) {
      db.prepare("UPDATE licenses SET status = 'expired' WHERE id = ?").run(
        lic.id,
      );
      return { success: false, message: 'Esta licença expirou.' };
    }

    // Verifica se máquina já está ativada para esta licença
    const existingActivation = db
      .prepare(
        'SELECT * FROM activations WHERE license_id = ? AND machine_id = ? AND is_active = 1',
      )
      .get(lic.id, machineId) as ActivationRecord | undefined;

    if (existingActivation) {
      // Já ativada nesta máquina — retorna sucesso
      const sig = this._signLicense(key, lic.plan, lic.product, machineId, existingActivation.activated_at, lic.expires_at);
      return {
        success: true,
        message: 'Licença já estava ativada nesta máquina.',
        license: {
          key,
          plan: lic.plan as LicensePlan,
          product: lic.product,
          expiresAt: lic.expires_at,
          activatedAt: existingActivation.activated_at,
          signature: sig,
        },
      };
    }

    // Verifica limite de ativações
    if (lic.activations_count >= lic.max_activations) {
      return {
        success: false,
        message: `Limite de ativações atingido (${lic.max_activations}).`,
      };
    }

    // Ativa
    const now = new Date().toISOString();
    db.transaction(() => {
      db.prepare(
        'INSERT INTO activations (license_id, machine_id, hostname, activated_at, last_validated_at) VALUES (?, ?, ?, ?, ?)',
      ).run(lic.id, machineId, hostname, now, now);

      const newCount = lic.activations_count + 1;
      const newStatus = newCount >= lic.max_activations ? 'used' : lic.status;
      db.prepare(
        'UPDATE licenses SET activations_count = ?, status = ? WHERE id = ?',
      ).run(newCount, newStatus, lic.id);
    })();

    const sig = this._signLicense(key, lic.plan, lic.product, machineId, now, lic.expires_at);

    return {
      success: true,
      message: 'Licença ativada com sucesso!',
      license: {
        key,
        plan: lic.plan as LicensePlan,
        product: lic.product,
        expiresAt: lic.expires_at,
        activatedAt: now,
        signature: sig,
      },
    };
  }

  /**
   * Validação online — verifica se a ativação ainda é válida.
   */
  validateOnline(key: string, machineId: string): { valid: boolean; message: string } {
    const db = getDatabase();
    const lic = this.getByKey(key);

    if (!lic) return { valid: false, message: 'Licença não encontrada.' };
    if (lic.status === 'revoked') return { valid: false, message: 'Licença revogada.' };
    if (lic.expires_at && new Date(lic.expires_at) < new Date()) {
      return { valid: false, message: 'Licença expirada.' };
    }

    const activation = db
      .prepare(
        'SELECT * FROM activations WHERE license_id = ? AND machine_id = ? AND is_active = 1',
      )
      .get(lic.id, machineId) as ActivationRecord | undefined;

    if (!activation) {
      return { valid: false, message: 'Máquina não ativada para esta licença.' };
    }

    // Atualiza last_validated_at
    db.prepare(
      'UPDATE activations SET last_validated_at = datetime(\'now\') WHERE id = ?',
    ).run(activation.id);

    return { valid: true, message: 'Licença válida.' };
  }

  // -------  Ativações  -------

  /**
   * Lista ativações de uma licença.
   */
  getActivations(licenseId: number): ActivationRecord[] {
    const db = getDatabase();
    return db
      .prepare('SELECT * FROM activations WHERE license_id = ? ORDER BY activated_at DESC')
      .all(licenseId) as ActivationRecord[];
  }

  /**
   * Desativa uma ativação específica.
   */
  deactivate(activationId: number): boolean {
    const db = getDatabase();
    const activation = db
      .prepare('SELECT * FROM activations WHERE id = ?')
      .get(activationId) as ActivationRecord | undefined;

    if (!activation) return false;

    db.transaction(() => {
      db.prepare('UPDATE activations SET is_active = 0 WHERE id = ?').run(
        activationId,
      );
      db.prepare(
        'UPDATE licenses SET activations_count = MAX(0, activations_count - 1), status = CASE WHEN status = \'used\' THEN \'active\' ELSE status END WHERE id = ?',
      ).run(activation.license_id);
    })();

    return true;
  }

  // -------  Estatísticas  -------

  /**
   * Retorna estatísticas para o dashboard.
   */
  getStats(): DashboardStats {
    const db = getDatabase();
    const row = db
      .prepare(
        `SELECT
          COUNT(*)                                    AS total_licenses,
          SUM(CASE WHEN status = 'active'  THEN 1 ELSE 0 END) AS active_licenses,
          SUM(CASE WHEN status = 'used'    THEN 1 ELSE 0 END) AS used_licenses,
          SUM(CASE WHEN status = 'revoked' THEN 1 ELSE 0 END) AS revoked_licenses,
          SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) AS expired_licenses
        FROM licenses`,
      )
      .get() as any;

    const activations = db
      .prepare('SELECT COUNT(*) AS total FROM activations WHERE is_active = 1')
      .get() as any;

    return {
      total_licenses: row.total_licenses ?? 0,
      active_licenses: row.active_licenses ?? 0,
      used_licenses: row.used_licenses ?? 0,
      revoked_licenses: row.revoked_licenses ?? 0,
      expired_licenses: row.expired_licenses ?? 0,
      total_activations: activations.total ?? 0,
    };
  }

  // -------  Helpers  -------

  private _signLicense(
    key: string,
    plan: string,
    product: string,
    machineId: string,
    activatedAt: string,
    expiresAt: string | null,
  ): string {
    const content = JSON.stringify({
      key,
      plan,
      product,
      machineId,
      activatedAt,
      expiresAt,
    });
    return hmacSign(content, this.signingSecret);
  }
}
