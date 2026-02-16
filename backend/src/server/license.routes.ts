// ============================================================
// key-license-manager — Express Router
// ============================================================
import { Router } from 'express';
import {
  createLicense,
  listLicenses,
  getLicense,
  updateLicense,
  deleteLicense,
  revokeLicense,
  activate,
  validateOnline,
  getActivations,
  deactivateActivation,
  getStats,
} from './license.controller';

const router = Router();

// Dashboard
router.get('/stats', getStats);

// Licenças CRUD
router.post('/licenses', createLicense);
router.get('/licenses', listLicenses);
router.get('/licenses/:id', getLicense);
router.put('/licenses/:id', updateLicense);
router.delete('/licenses/:id', deleteLicense);
router.post('/licenses/:id/revoke', revokeLicense);
router.get('/licenses/:id/activations', getActivations);

// Ativação & Validação (endpoints públicos para o cliente)
router.post('/activate', activate);
router.post('/validate', validateOnline);

// Gerenciar ativações
router.post('/activations/:id/deactivate', deactivateActivation);

export default router;
