'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';

export default function LoginPage() {
  const router = useRouter();
  const { login, loadUser, isAuthenticated, isLoading } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // If already authenticated, go to inbox
  useEffect(() => {
    loadUser().then(() => {
      if (useAuthStore.getState().isAuthenticated) {
        router.push('/inbox');
      }
    });
  }, []);

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      router.push('/inbox');
    }
  }, [isAuthenticated, isLoading]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      router.push('/inbox');
    } catch {
      setError('E-mail ou senha inválidos. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page" role="main">
      <div className="login-card">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">
            <Mail size={32} color="white" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="login-logo-text">
              Seplati <span>Mail</span>
            </h1>
            <p className="login-subtitle">Secretaria de Tecnologia</p>
          </div>
        </div>

        {/* Form */}
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="email" className="form-label">
              E-mail institucional
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@seplati.gov.br"
              className={`form-input ${error ? 'error' : ''}`}
              required
              disabled={submitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label">
              Senha
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`form-input ${error ? 'error' : ''}`}
                style={{ paddingRight: '44px' }}
                required
                disabled={submitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 0,
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="form-error" role="alert">
              <AlertCircle size={13} />
              {error}
            </div>
          )}

          <button
            id="login-submit"
            type="submit"
            className="btn-login"
            disabled={submitting || !email || !password}
          >
            {submitting ? (
              <>
                <div className="loading-spinner" />
                Entrando...
              </>
            ) : (
              'Entrar'
            )}
          </button>
        </form>

        <p style={{
          textAlign: 'center',
          marginTop: '24px',
          fontSize: '12px',
          color: 'var(--text-muted)',
        }}>
          © {new Date().getFullYear()} Seplati — Prefeitura Municipal
        </p>
      </div>
    </main>
  );
}
