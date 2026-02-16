import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiPlus, FiSearch, FiCopy, FiTrash2, FiSlash } from 'react-icons/fi';
import api from '../services/api';
import type { License } from '../types';

const PLANS = ['trial', 'basic', 'pro', 'enterprise'] as const;
const STATUSES = ['active', 'used', 'revoked', 'expired'] as const;

export default function LicensesPage() {
  const [licenses, setLicenses] = useState<License[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPlan, setFilterPlan] = useState('');
  const [search, setSearch] = useState('');

  // Create form state
  const [form, setForm] = useState({
    plan: 'basic',
    product: '',
    max_activations: 1,
    quantity: 1,
    expires_at: '',
    notes: '',
  });

  useEffect(() => {
    load();
  }, [filterStatus, filterPlan, search]);

  async function load() {
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.set('status', filterStatus);
      if (filterPlan) params.set('plan', filterPlan);
      if (search) params.set('search', search);

      const res = await api.get(`/licenses?${params.toString()}`);
      setLicenses(res.data.licenses);
    } catch {
      toast.error('Erro ao carregar licenças');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.product.trim()) {
      toast.error('Nome do produto é obrigatório');
      return;
    }
    try {
      const res = await api.post('/licenses', {
        ...form,
        expires_at: form.expires_at || null,
        notes: form.notes || undefined,
      });
      toast.success(`${res.data.count} licença(s) criada(s)!`);
      setShowCreate(false);
      setForm({ plan: 'basic', product: '', max_activations: 1, quantity: 1, expires_at: '', notes: '' });
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao criar licença');
    }
  }

  async function handleRevoke(id: number) {
    if (!confirm('Revogar esta licença? Todas as ativações serão desativadas.')) return;
    try {
      await api.post(`/licenses/${id}/revoke`);
      toast.success('Licença revogada');
      load();
    } catch {
      toast.error('Erro ao revogar');
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Excluir esta licença permanentemente?')) return;
    try {
      await api.delete(`/licenses/${id}`);
      toast.success('Licença excluída');
      load();
    } catch {
      toast.error('Erro ao excluir');
    }
  }

  function copyKey(key: string) {
    navigator.clipboard.writeText(key);
    toast.success('Chave copiada!');
  }

  if (loading) {
    return <div className="loading-center"><div className="spinner" /></div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1>Licenças</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <FiPlus /> Nova Licença
        </button>
      </div>

      {/* Filters */}
      <div className="toolbar">
        <div style={{ position: 'relative' }}>
          <FiSearch style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-muted)' }} />
          <input
            className="form-control"
            placeholder="Buscar chave..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 32 }}
          />
        </div>
        <select className="form-control" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">Todos os status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="form-control" value={filterPlan} onChange={(e) => setFilterPlan(e.target.value)}>
          <option value="">Todos os planos</option>
          {PLANS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {licenses.length === 0 ? (
        <div className="empty-state">
          <h3>Nenhuma licença encontrada</h3>
          <p>Crie uma nova licença para começar.</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Chave</th>
                <th>Status</th>
                <th>Plano</th>
                <th>Produto</th>
                <th>Ativações</th>
                <th>Expira em</th>
                <th>Criado em</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {licenses.map((lic) => (
                <tr key={lic.id}>
                  <td>
                    <Link to={`/licenses/${lic.id}`} className="key-text">
                      {lic.key}
                    </Link>
                  </td>
                  <td><span className={`badge ${lic.status}`}>{lic.status}</span></td>
                  <td><span className={`badge ${lic.plan}`}>{lic.plan}</span></td>
                  <td>{lic.product}</td>
                  <td>{lic.activations_count}/{lic.max_activations}</td>
                  <td>{lic.expires_at ? new Date(lic.expires_at).toLocaleDateString('pt-BR') : '—'}</td>
                  <td>{new Date(lic.created_at).toLocaleDateString('pt-BR')}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn-icon" title="Copiar chave" onClick={() => copyKey(lic.key)}>
                        <FiCopy size={14} />
                      </button>
                      {lic.status === 'active' && (
                        <button className="btn-icon" title="Revogar" onClick={() => handleRevoke(lic.id)}>
                          <FiSlash size={14} />
                        </button>
                      )}
                      <button className="btn-icon" title="Excluir" onClick={() => handleDelete(lic.id)}>
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Nova Licença</h2>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Produto *</label>
                <input
                  className="form-control"
                  value={form.product}
                  onChange={(e) => setForm({ ...form, product: e.target.value })}
                  placeholder="Nome do produto"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Plano</label>
                  <select
                    className="form-control"
                    value={form.plan}
                    onChange={(e) => setForm({ ...form, plan: e.target.value })}
                  >
                    {PLANS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Máx. Ativações</label>
                  <input
                    type="number"
                    className="form-control"
                    min={1}
                    max={1000}
                    value={form.max_activations}
                    onChange={(e) => setForm({ ...form, max_activations: +e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Quantidade de Chaves</label>
                  <input
                    type="number"
                    className="form-control"
                    min={1}
                    max={100}
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: +e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Data de Expiração</label>
                  <input
                    type="date"
                    className="form-control"
                    value={form.expires_at}
                    onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Notas</label>
                <input
                  className="form-control"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Observações opcionais"
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  <FiPlus /> Criar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
