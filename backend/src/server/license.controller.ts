// ============================================================
// key-license-manager — License Controller (Express handlers)
// ============================================================
import type { Request, Response } from 'express';
import { LicenseService } from './license.service';
import type { CreateLicenseBody, LicenseStatus, LicensePlan } from '../types';

let _service: LicenseService | null = null;

function getService(): LicenseService {
  if (!_service) throw new Error('LicenseService not initialized. Call initController() first.');
  return _service;
}

export function initController(signingSecret: string): void {
  _service = new LicenseService(signingSecret);
}

// -------  Licenças CRUD  -------

/** POST /api/licenses — Criar chave(s) */
export async function createLicense(req: Request, res: Response) {
  try {
    const { plan, product, max_activations, expires_at, notes, quantity } = req.body;

    if (!plan || !product) {
      return res.status(400).json({ error: 'plan e product são obrigatórios.' });
    }

    const validPlans = ['trial', 'basic', 'pro', 'enterprise'];
    if (!validPlans.includes(plan)) {
      return res.status(400).json({ error: `plan deve ser: ${validPlans.join(', ')}` });
    }

    const body: CreateLicenseBody = {
      plan,
      product,
      max_activations: max_activations ? Number(max_activations) : 1,
      expires_at: expires_at || null,
      notes: notes || undefined,
    };

    const qty = Math.min(Math.max(Number(quantity) || 1, 1), 100); // 1-100
    const licenses = getService().createLicenses(body, qty);
    res.status(201).json({ licenses, count: licenses.length });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

/** GET /api/licenses — Listar */
export async function listLicenses(req: Request, res: Response) {
  try {
    const { status, plan, product, search } = req.query;
    const licenses = getService().list({
      status: status as LicenseStatus | undefined,
      plan: plan as LicensePlan | undefined,
      product: product as string | undefined,
      search: search as string | undefined,
    });
    res.json({ licenses, count: licenses.length });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

/** GET /api/licenses/:id — Detalhes */
export async function getLicense(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const license = getService().getById(id);
    if (!license) return res.status(404).json({ error: 'Licença não encontrada.' });

    const activations = getService().getActivations(id);
    res.json({ license, activations });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

/** PUT /api/licenses/:id — Atualizar */
export async function updateLicense(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const { plan, max_activations, notes, expires_at, product } = req.body;
    const license = getService().update(id, {
      plan,
      max_activations: max_activations !== undefined ? Number(max_activations) : undefined,
      notes,
      expires_at,
      product,
    });
    if (!license) return res.status(404).json({ error: 'Licença não encontrada.' });
    res.json({ license });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

/** DELETE /api/licenses/:id — Excluir */
export async function deleteLicense(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const ok = getService().delete(id);
    if (!ok) return res.status(404).json({ error: 'Licença não encontrada.' });
    res.json({ message: 'Licença excluída.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

/** POST /api/licenses/:id/revoke — Revogar */
export async function revokeLicense(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const license = getService().revoke(id);
    if (!license) return res.status(404).json({ error: 'Licença não encontrada.' });
    res.json({ license, message: 'Licença revogada.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

// -------  Ativação  -------

/** POST /api/activate — Ativar licença */
export async function activate(req: Request, res: Response) {
  try {
    const { key, machineId, hostname } = req.body;

    if (!key || !machineId) {
      return res.status(400).json({ success: false, message: 'key e machineId são obrigatórios.' });
    }

    const result = getService().activate(key, machineId, hostname || '');
    const status = result.success ? 200 : 400;
    res.status(status).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

/** POST /api/validate — Validação online */
export async function validateOnline(req: Request, res: Response) {
  try {
    const { key, machineId } = req.body;

    if (!key || !machineId) {
      return res.status(400).json({ valid: false, message: 'key e machineId são obrigatórios.' });
    }

    const result = getService().validateOnline(key, machineId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ valid: false, message: err.message });
  }
}

// -------  Ativações  -------

/** GET /api/licenses/:id/activations — Listar ativações */
export async function getActivations(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const activations = getService().getActivations(id);
    res.json({ activations });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

/** POST /api/activations/:id/deactivate — Desativar */
export async function deactivateActivation(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const ok = getService().deactivate(id);
    if (!ok) return res.status(404).json({ error: 'Ativação não encontrada.' });
    res.json({ message: 'Ativação desativada.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

// -------  Dashboard  -------

/** GET /api/stats — Estatísticas */
export async function getStats(req: Request, res: Response) {
  try {
    const stats = getService().getStats();
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}
