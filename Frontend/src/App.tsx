import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SmoothScroll } from './components/SmoothScroll';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { StallDetailPage } from './pages/StallDetailPage';
import { StallCreatePage } from './pages/StallCreatePage';
import { StallEditPage } from './pages/StallEditPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { Footer } from './components/Footer';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SmoothScroll>
          <div className="app-shell">
            <Navbar />
            <main className="container page">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/stalls/:id" element={<StallDetailPage />} />
                <Route
                  path="/stalls/new"
                  element={
                    <ProtectedRoute roles={['owner', 'admin']}>
                      <StallCreatePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/stalls/:id/edit"
                  element={
                    <ProtectedRoute roles={['owner', 'admin']}>
                      <StallEditPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/audit-logs"
                  element={
                    <ProtectedRoute roles={['admin']}>
                      <AuditLogsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="*"
                  element={
                    <div className="card state-box">
                      <div className="state-emoji" aria-hidden="true">
                        🧭
                      </div>
                      <h1>Halaman tidak ditemukan</h1>
                      <p className="muted">Halaman yang Anda cari belum tersedia di direktori kantin.</p>
                      <Link to="/" className="btn btn-primary">
                        Kembali ke beranda
                      </Link>
                    </div>
                  }
                />
              </Routes>
            </main>
            <Footer />
          </div>
        </SmoothScroll>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
