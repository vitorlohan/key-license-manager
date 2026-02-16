import { NavLink, Outlet } from 'react-router-dom';
import { FiHome, FiKey } from 'react-icons/fi';

const navItems = [
  { to: '/', label: 'Dashboard', icon: <FiHome size={18} /> },
  { to: '/licenses', label: 'Licenças', icon: <FiKey size={18} /> },
];

export default function Layout() {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h2>🔑 License Manager</h2>
          <span>Painel de Controle</span>
        </div>
        <nav>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
