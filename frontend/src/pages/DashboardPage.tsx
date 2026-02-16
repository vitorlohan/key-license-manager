import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import type { DashboardStats, License } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<License[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [statsRes, licensesRes] = await Promise.all([
        api.get('/stats'),
        api.get('/licenses'),
      ]);
      setStats(statsRes.data);
      setRecent(licensesRes.data.licenses.slice(0, 10));
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <div className="loading-center"><div className="spinner" /></div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card primary">
            <div className="label">Total de Licenças</div>
            <div className="value">{stats.total_licenses}</div>
          </div>
          <div className="stat-card success">
            <div className="label">Disponíveis</div>
            <div className="value">{stats.active_licenses}</div>
          </div>
          <div className="stat-card">
            <div className="label">Utilizadas</div>
            <div className="value">{stats.used_licenses}</div>
          </div>
          <div className="stat-card danger">
            <div className="label">Revogadas</div>
            <div className="value">{stats.revoked_licenses}</div>
          </div>
          <div className="stat-card warning">
            <div className="label">Expiradas</div>
            <div className="value">{stats.expired_licenses}</div>
          </div>
          <div className="stat-card primary">
            <div className="label">Ativações Ativas</div>
            <div className="value">{stats.total_activations}</div>
          </div>
        </div>
      )}

      <h2 style={{ marginBottom: '1rem' }}>Licenças Recentes</h2>
      {recent.length === 0 ? (
        <div className="empty-state">
          <h3>Nenhuma licença criada</h3>
          <p>Crie sua primeira licença na página de Licenças.</p>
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
                <th>Criado em</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((lic) => (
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
                  <td>{new Date(lic.created_at).toLocaleDateString('pt-BR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
