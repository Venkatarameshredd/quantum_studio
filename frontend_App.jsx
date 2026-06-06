// frontend/src/App.jsx
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './App.css';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CircuitEditor from './pages/CircuitEditor';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [currentPage, setCurrentPage] = useState('dashboard');

  useEffect(() => {
    if (token) {
      const userData = JSON.parse(localStorage.getItem('user'));
      setUser(userData);
    }
  }, [token]);

  const handleLogin = (newToken, userData) => {
    setToken(newToken);
    setUser(userData);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentPage('dashboard');
  };

  if (!token) {
    return <Login onLogin={handleLogin} apiUrl={API_URL} />;
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <h1 className="app-title">⚛️ Quantum Studio</h1>
          <p className="app-subtitle">Interactive Quantum Computing Platform</p>
        </div>
        <div className="header-right">
          <span className="user-info">👤 {user?.username}</span>
          <button className="logout-btn" onClick={handleLogout}>Logout</button>
        </div>
      </header>

      {/* Navigation */}
      <nav className="app-nav">
        <button
          className={`nav-btn ${currentPage === 'dashboard' ? 'active' : ''}`}
          onClick={() => setCurrentPage('dashboard')}
        >
          📊 Dashboard
        </button>
        <button
          className={`nav-btn ${currentPage === 'editor' ? 'active' : ''}`}
          onClick={() => setCurrentPage('editor')}
        >
          🔧 Circuit Editor
        </button>
        <button
          className={`nav-btn ${currentPage === 'visualizer' ? 'active' : ''}`}
          onClick={() => setCurrentPage('visualizer')}
        >
          🔵 Visualizers
        </button>
      </nav>

      {/* Main Content */}
      <main className="app-main">
        {currentPage === 'dashboard' && (
          <Dashboard user={user} apiUrl={API_URL} token={token} />
        )}
        {currentPage === 'editor' && (
          <CircuitEditor user={user} apiUrl={API_URL} token={token} />
        )}
        {currentPage === 'visualizer' && (
          <VisualizerPage apiUrl={API_URL} />
        )}
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>🔬 Quantum Studio v1.0 | Learn quantum computing interactively</p>
      </footer>
    </div>
  );
}

// ===== VISUALIZER PAGE COMPONENT =====
function VisualizerPage({ apiUrl }) {
  const [activeTab, setActiveTab] = useState('bloch');
  const [theta, setTheta] = useState(Math.PI / 4);
  const [phi, setPhi] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [entanglementStage, setEntanglementStage] = useState(0);
  const [measurements, setMeasurements] = useState([]);
  const [loading, setLoading] = useState(false);
  const canvasRef = useRef(null);

  // Draw Bloch Sphere
  useEffect(() => {
    if (activeTab !== 'bloch' || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(canvas.width, canvas.height) * 0.35;

    // Background
    ctx.fillStyle = 'rgba(20, 25, 35, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Sphere outline
    ctx.strokeStyle = 'rgba(100, 200, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, radius, radius * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Axes
    const axisLength = radius * 1.3;

    // X axis
    ctx.strokeStyle = 'rgba(255, 100, 100, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - axisLength, centerY);
    ctx.lineTo(centerX + axisLength, centerY);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 100, 100, 0.8)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('+X', centerX + axisLength + 15, centerY + 5);

    // Z axis
    ctx.strokeStyle = 'rgba(100, 150, 255, 0.7)';
    ctx.beginPath();
    ctx.moveTo(centerX, centerY - axisLength * 0.8);
    ctx.lineTo(centerX, centerY + axisLength * 0.8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(100, 150, 255, 0.8)';
    ctx.fillText('+Z', centerX - 25, centerY - axisLength * 0.8 - 10);

    // Y axis
    ctx.strokeStyle = 'rgba(100, 255, 150, 0.5)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + radius * 0.4, centerY - radius * 0.3);
    ctx.stroke();
    ctx.setLineDash([]);

    // State vector
    const x = Math.sin(theta) * Math.cos(phi);
    const z = Math.cos(theta);
    const stateX = centerX + x * radius;
    const stateY = centerY - z * radius * 0.8;

    // Glow
    ctx.shadowColor = 'rgba(100, 200, 255, 0.8)';
    ctx.shadowBlur = 20;

    ctx.strokeStyle = 'rgba(100, 200, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(stateX, stateY);
    ctx.stroke();

    ctx.fillStyle = 'rgba(100, 200, 255, 1)';
    ctx.beginPath();
    ctx.arc(stateX, stateY, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = 'transparent';

    // Info
    const p0 = Math.cos(theta / 2) ** 2;
    const p1 = Math.sin(theta / 2) ** 2;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = '12px monospace';
    ctx.fillText(`θ = ${(theta * 180 / Math.PI).toFixed(1)}°`, 20, 30);
    ctx.fillText(`φ = ${(phi * 180 / Math.PI).toFixed(1)}°`, 20, 50);
    ctx.fillText(`P(|0⟩) = ${(p0 * 100).toFixed(1)}%`, 20, 70);
    ctx.fillText(`P(|1⟩) = ${(p1 * 100).toFixed(1)}%`, 20, 90);
  }, [theta, phi, activeTab]);

  // Animation
  useEffect(() => {
    if (!isAnimating) return;
    const interval = setInterval(() => {
      if (activeTab === 'bloch') {
        setPhi((p) => (p + 0.03) % (Math.PI * 2));
      }
    }, 50);
    return () => clearInterval(interval);
  }, [isAnimating, activeTab]);

  const applyGate = (gateName) => {
    switch (gateName) {
      case 'H':
        setTheta(Math.PI / 2);
        setPhi(0);
        break;
      case 'X':
        setTheta(Math.PI - theta);
        setPhi(phi + Math.PI);
        break;
      case 'Y':
        setTheta(Math.PI - theta);
        break;
      case 'Z':
        setPhi(phi + Math.PI);
        break;
      case '|0>':
        setTheta(0);
        setPhi(0);
        break;
      case '|1>':
        setTheta(Math.PI);
        setPhi(0);
        break;
      case '|+>':
        setTheta(Math.PI / 2);
        setPhi(0);
        break;
      case '|->':
        setTheta(Math.PI / 2);
        setPhi(Math.PI);
        break;
      default:
        break;
    }
  };

  const measureState = async () => {
    setLoading(true);
    try {
      const p0 = Math.cos(theta / 2) ** 2;
      const results = Array(100)
        .fill(0)
        .map(() => (Math.random() < p0 ? '0' : '1'));
      setMeasurements(results);
    } catch (error) {
      console.error('Measurement error:', error);
    } finally {
      setLoading(false);
    }
  };

  const createBellState = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/quantum/bell-state`);
      const { probabilities } = response.data;
      
      // Simulate measurements based on probabilities
      const results = Array(100)
        .fill(0)
        .map(() => (Math.random() < probabilities[0] ? '0' : '1'));
      setMeasurements(results);
    } catch (error) {
      console.error('Bell state error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="visualizer-page">
      <div className="visualizer-container">
        {/* Sidebar */}
        <div className="visualizer-sidebar">
          <div className="tab-group">
            {[
              { id: 'bloch', label: '3D Bloch Sphere', icon: '🔵' },
              { id: 'superposition', label: 'Superposition', icon: '⚡' },
              { id: 'entanglement', label: 'Bell State', icon: '🔗' },
            ].map((tab) => (
              <button
                key={tab.id}
                className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'bloch' && (
            <>
              <div className="gate-controls">
                <h3>Quantum Gates</h3>
                <div className="gate-grid">
                  {['|0>', '|1>', '|+>', '|->', 'H', 'X', 'Y', 'Z'].map((gate) => (
                    <button
                      key={gate}
                      className="gate-btn"
                      onClick={() => applyGate(gate)}
                    >
                      {gate}
                    </button>
                  ))}
                </div>
              </div>

              <div className="animation-controls">
                <button
                  className={`control-btn ${isAnimating ? 'active' : ''}`}
                  onClick={() => setIsAnimating(!isAnimating)}
                >
                  {isAnimating ? '⏸ Pause' : '▶ Animate'}
                </button>
                <button
                  className="control-btn"
                  onClick={() => {
                    setTheta(Math.PI / 4);
                    setPhi(0);
                  }}
                >
                  ↺ Reset
                </button>
              </div>
            </>
          )}

          {activeTab === 'entanglement' && (
            <div className="entanglement-controls">
              <h3>Bell State Stages</h3>
              <div className="stage-buttons">
                {['Initialize', 'Hadamard', 'CNOT', 'Entangled'].map((stage, idx) => (
                  <button
                    key={idx}
                    className={`stage-btn ${entanglementStage >= idx ? 'active' : ''}`}
                    onClick={() => setEntanglementStage(idx)}
                  >
                    {stage}
                  </button>
                ))}
              </div>
              <button className="control-btn" onClick={createBellState} disabled={loading}>
                {loading ? '⏳ Creating...' : '🔗 Create Bell State'}
              </button>
            </div>
          )}
        </div>

        {/* Main Content */}
        <div className="visualizer-content">
          {activeTab === 'bloch' && (
            <div className="bloch-visualizer">
              <h2>Interactive Bloch Sphere</h2>
              <canvas ref={canvasRef} className="bloch-canvas" />

              <div className="controls-section">
                <div className="slider-control">
                  <label>
                    Theta (θ): <span>{(theta * 180 / Math.PI).toFixed(1)}°</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max={Math.PI}
                    step="0.01"
                    value={theta}
                    onChange={(e) => setTheta(parseFloat(e.target.value))}
                    className="slider"
                  />
                </div>

                <div className="slider-control">
                  <label>
                    Phi (φ): <span>{(phi * 180 / Math.PI).toFixed(1)}°</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max={Math.PI * 2}
                    step="0.01"
                    value={phi}
                    onChange={(e) => setPhi(parseFloat(e.target.value))}
                    className="slider"
                  />
                </div>
              </div>

              <button className="measure-btn" onClick={measureState} disabled={loading}>
                {loading ? '⏳ Measuring...' : '📊 Measure (100 shots)'}
              </button>

              {measurements.length > 0 && (
                <div className="measurement-results">
                  <h3>Measurement Results</h3>
                  <div className="histogram">
                    <div className="bar">
                      <span>|0⟩: {measurements.filter((m) => m === '0').length}</span>
                      <div
                        className="bar-fill"
                        style={{
                          width: `${(measurements.filter((m) => m === '0').length / 100) * 100}%`,
                        }}
                      ></div>
                    </div>
                    <div className="bar">
                      <span>|1⟩: {measurements.filter((m) => m === '1').length}</span>
                      <div
                        className="bar-fill"
                        style={{
                          width: `${(measurements.filter((m) => m === '1').length / 100) * 100}%`,
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'superposition' && (
            <div className="superposition-visualizer">
              <h2>Superposition Visualizer</h2>
              <p>Explore quantum superposition by manipulating the Bloch sphere parameters above.</p>
              <div className="comparison">
                <div className="card classical">
                  <h3>Classical Bit</h3>
                  <div className="state-display">0 or 1 (Definite)</div>
                </div>
                <div className="card quantum">
                  <h3>Quantum Qubit</h3>
                  <div className="state-display">0 AND 1 (Superposition)</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'entanglement' && (
            <div className="entanglement-visualizer">
              <h2>Quantum Entanglement (Bell State)</h2>
              
              {/* Qubit representation */}
              {[0, 1].map((q) => (
                <div key={q} className="qubit-card">
                  <h3>Qubit {q}</h3>
                  <div className="qubit-states">
                    {entanglementStage === 0 && (
                      <>
                        <div className="state active">|0⟩</div>
                        <div className="state inactive">|1⟩</div>
                      </>
                    )}
                    {entanglementStage >= 1 && (
                      <>
                        <div className="state active">|0⟩</div>
                        <div className="state active">|1⟩</div>
                      </>
                    )}
                  </div>
                </div>
              ))}

              {/* Entanglement indicator */}
              {entanglementStage >= 2 && (
                <div className="entanglement-indicator">
                  <div className="link"></div>
                  <p>{entanglementStage >= 3 ? '⚡ ENTANGLED!' : 'Entangling...'}</p>
                </div>
              )}

              {entanglementStage >= 3 && (
                <div className="bell-info">
                  <h3>Bell State |Φ⁺⟩</h3>
                  <p>|ψ⟩ = (1/√2)(|00⟩ + |11⟩)</p>
                  <p>Perfect correlation: When Q0=0, Q1=0; When Q0=1, Q1=1</p>
                </div>
              )}

              {measurements.length > 0 && (
                <div className="measurement-results">
                  <h3>Entanglement Verification</h3>
                  <p>Always measure either |00⟩ or |11⟩, never |01⟩ or |10⟩</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
