// frontend/src/pages/Login.jsx
import React, { useState } from 'react';
import axios from 'axios';
import '../styles/Login.css';

export default function Login({ onLogin, apiUrl }) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        // Login
        const response = await axios.post(`${apiUrl}/auth/login`, {
          email: formData.email,
          password: formData.password,
        });

        onLogin(response.data.token, response.data.user);
      } else {
        // Register
        if (formData.password !== formData.confirmPassword) {
          setError('Passwords do not match');
          setLoading(false);
          return;
        }

        const response = await axios.post(`${apiUrl}/auth/register`, {
          username: formData.username,
          email: formData.email,
          password: formData.password,
        });

        onLogin(response.data.token, response.data.user);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1>⚛️ Quantum Studio</h1>
          <p>Interactive Quantum Computing Platform</p>
        </div>

        <div className="login-tabs">
          <button
            className={`tab ${isLogin ? 'active' : ''}`}
            onClick={() => {
              setIsLogin(true);
              setError('');
            }}
          >
            Login
          </button>
          <button
            className={`tab ${!isLogin ? 'active' : ''}`}
            onClick={() => {
              setIsLogin(false);
              setError('');
            }}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {!isLogin && (
            <div className="form-group">
              <label>Username</label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
                placeholder="Choose a username"
              />
            </div>
          )}

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="your@email.com"
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="••••••••"
            />
          </div>

          {!isLogin && (
            <div className="form-group">
              <label>Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                placeholder="••••••••"
              />
            </div>
          )}

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? 'Processing...' : isLogin ? 'Login' : 'Create Account'}
          </button>
        </form>

        <div className="login-footer">
          <p>
            {isLogin
              ? "Don't have an account? Register to get started"
              : 'Already have an account? Sign in'}
          </p>
        </div>
      </div>

      <div className="partners-section">
        <h2>Quantum Research & Innovative Partners</h2>
        <div className="partners-showcase">
          <div className="partner-card main-partner">
            <img src="/quantum_partners.jpg" alt="Quantum Hub Innovative Partners" className="partner-main-img" />
            <div className="partner-card-overlay">
              <h3>Quantum Hub Core Research Team</h3>
              <p>SRM University AP, Andhra Pradesh</p>
            </div>
          </div>
          <div className="other-partners">
            <div className="mini-partner-logo">Google Quantum AI</div>
            <div className="mini-partner-logo">IBM Quantum Network</div>
            <div className="mini-partner-logo">SRM University AP</div>
          </div>
        </div>
      </div>

      <div className="login-background">
        <div className="gradient-orb orb-1"></div>
        <div className="gradient-orb orb-2"></div>
        <div className="gradient-orb orb-3"></div>
      </div>
    </div>
  );
}
