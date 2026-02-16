import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCopy, FiSlash, FiTrash2 } from 'react-icons/fi';
import api from '../services/api';
import type { License, Activation } from '../types';

export default function LicenseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [license, setLicense] = useState<License | null>(null);
  const [activations, setActivations] = useState<Activation[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    plan: '',
    product: '',
    max_activations: 1,
    expires_at: '',
    notes: '',
  });

  useEffect(() => {
    load();
  }, [id]);

  async function load() {
    try {
      const res = await api.get(`/licenses/${id}`);
      setLicense(res.data.license);
      setActivations(res.data.activations);
      setForm({
        plan: res.data.license.plan,
        product: res.data.license.product,
        max_activations: res.data.license.max_activations,
        expires_at: res.data.license.expires_at?.split('T')[0] || '',
        notes: res.data.license.notes || '',
      });
    } catch {
      toast.error('Licença não encontrada');
      navigate('/licenses');
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.put(`/licenses/${id}`, {
        ...form,
        expires_at: form.expires_at || null,
        notes: form.notes || null,
      });
      toast.success('Licença atualizada');
      setEditing(false);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao atualizar');
    }
  }

  async function handleRevoke() {
    if (!confirm('Revogar esta licença?')) return;
    try {
      await api.post(`/licenses/${id}/revoke`);
      toast.success('Licença revogada');
      load();
    } catch {
      toast.error('Erro ao revogar');
    }
  }

  async function handleDelete() {
    if (!confirm('Excluir permanentemente?')) return;
    try {
      await api.delete(`/licenses/${id}`);
      toast.success('Licença excluída');
      navigate('/licenses');
    } catch {
      toast.error('Erro ao excluir');
    }
  }

  async function handleDeactivate(activationId: number) {
    if (!confirm('Desativar esta máquina?')) return;
    try {
      await api.post(`/activations/${activationId}/deactivate`);
      toast.success('Ativação desativada');
      load();
    } catch {
      toast.error('Erro ao desativar');
    }
  }

  function copyKey() {
    if (license) {
      navigator.clipboard.writeText(license.key);
      toast.success('Chave copiada!');
    }
  }

  if (loading) {
    return <div className="loading-center"><div className="spinner" /></div>;
  }

  if (!license) return null;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn-icon" onClick={() => navigate('/licenses')}>
            <FiArrowLeft size={18} />
          </button>
          <div>
            <h1 className="key-text">{license.key}</h1>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
              <span className={`badge ${license.status}`}>{license.status}</span>
              <span className={`badge ${license.plan}`}>{license.plan}</span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-outline btn-sm" onClick={copyKey}>
            <FiCopy /> Copiar
          </button>
          {license.status !== 'revoked' && (
            <button className="btn btn-outline btn-sm" onClick={handleRevoke}>
              <FiSlash /> Revogar
            </button>
          )}
          <button className="btn btn-danger btn-sm" onClick={handleDelete}>
            <FiTrash2 /> Excluir
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="detail-grid" style={{ marginBottom: '2rem' }}>
        <div className="detail-item">
          <div className="label">Produto</div>
          <div className="value">{license.product}</div>
        </div>
        <div className="detail-item">
          <div className="label">Plano</div>
          <div className="value">{license.plan}</div>
        </div>
        <div className="detail-item">
          <div className="label">Ativações</div>
          <div className="value">{license.activations_count} / {license.max_activations}</div>
        </div>
        <div className="detail-item">
          <div className="label">Expiração</div>
          <div className="value">
            {license.expires_at ? new Date(license.expires_at).toLocaleDateString('pt-BR') : 'Sem expiração'}
          </div>
        </div>
        <div className="detail-item">
          <div className="label">Criado em</div>
          <div className="value">{new Date(license.created_at).toLocaleString('pt-BR')}</div>
        </div>
        <div className="detail-item">
          <div className="label">Atualizado em</div>
          <div className="value">{new Date(license.updated_at).toLocaleString('pt-BR')}</div>
        </div>
        {license.notes && (
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="label">Notas</div>
            <div className="value">{license.notes}</div>
          </div>
        )}
      </div>

      {/* Edit button */}
      {!editing && (
        <button className="btn btn-outline" onClick={() => setEditing(true)} style={{ marginBottom: '1.5rem' }}>
          Editar Licença
        </button>
      )}

      {/* Edit form */}
      {editing && (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', marginBottom: '2rem' }}>
          <h2 style={{ marginBottom: '1rem' }}>Editar Licença</h2>
          <form onSubmit={handleUpdate}>
            <div className="form-row">
              <div className="form-group">
                <label>Produto</label>
                <input
                  className="form-control"
                  value={form.product}
                  onChange={(e) => setForm({ ...form, product: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Plano</label>
                <select
                  className="form-control"
                  value={form.plan}
                  onChange={(e) => setForm({ ...form, plan: e.target.value })}
                >
                  {['trial', 'basic', 'pro', 'enterprise'].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Máx. Ativações</label>
                <input
                  type="number"
                  className="form-control"
                  min={1}
                  value={form.max_activations}
                  onChange={(e) => setForm({ ...form, max_activations: +e.target.value })}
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
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit" className="btn btn-primary">Salvar</button>
              <button type="button" className="btn btn-outline" onClick={() => setEditing(false)}>Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {/* Activations */}
      <h2 style={{ marginBottom: '1rem' }}>Ativações ({activations.length})</h2>
      {activations.length === 0 ? (
        <div className="empty-state">
          <h3>Nenhuma ativação</h3>
          <p>Esta licença ainda não foi ativada em nenhuma máquina.</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Machine ID</th>
                <th>Hostname</th>
                <th>Ativado em</th>
                <th>Última Validação</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {activations.map((a) => (
                <tr key={a.id}>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{a.machine_id.substring(0, 16)}...</td>
                  <td>{a.hostname}</td>
                  <td>{new Date(a.activated_at).toLocaleString('pt-BR')}</td>
                  <td>{new Date(a.last_validated_at).toLocaleString('pt-BR')}</td>
                  <td>
                    <span className={`badge ${a.is_active ? 'active' : 'revoked'}`}>
                      {a.is_active ? 'ativo' : 'inativo'}
                    </span>
                  </td>
                  <td>
                    {a.is_active === 1 && (
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => handleDeactivate(a.id)}
                      >
                        <FiSlash size={12} /> Desativar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
