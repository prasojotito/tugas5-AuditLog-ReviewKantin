import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { state: { message: 'Anda sudah logout.' } });
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            🍴
          </span>
          <span className="brand-text">
            Review Kantin
            <small className="brand-tag">Kuliner Kampus</small>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Navigasi utama">
          <NavLink to="/" end>
            Eksplor Warung
          </NavLink>
          <NavLink to="/stalls/new">Tambah Warung</NavLink>
          {user?.role === 'admin' && <NavLink to="/audit-logs">Audit Log</NavLink>}
          {user ? (
            <>
              <NavLink to="/profile">Profil</NavLink>
              <span className="badge" title={`Login sebagai ${user.role}`}>
                <span className="badge-dot" aria-hidden="true" />
                {user.name} · <em>{user.role}</em>
              </span>
              <motion.button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => void handleLogout()}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              >
                Logout
              </motion.button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <motion.div
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              >
                <Link to="/register" className="btn btn-primary btn-sm">
                  Daftar
                </Link>
              </motion.div>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
