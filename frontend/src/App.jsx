// frontend/src/App.jsx
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './App.css';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CircuitEditor from './pages/CircuitEditor';
import Owner from './pages/Owner';
import QkdSimulator from './pages/QkdSimulator';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [selectedCircuitId, setSelectedCircuitId] = useState(null);
  const globalAudioRef = useRef(null);

  useEffect(() => {
    if (token) {
      try {
        const userData = JSON.parse(localStorage.getItem('user'));
        setUser(userData);
      } catch (e) {
        console.error('Error parsing user data:', e);
      }
    }
  }, [token]);

  // Setup global background music
  useEffect(() => {
    if (token && globalAudioRef.current) {
      const audio = globalAudioRef.current;
      audio.loop = true;
      audio.volume = 0.2;

      const playAudio = async () => {
        try {
          await audio.play();
        } catch (error) {
          console.log('Auto-play prevented, will play on user interaction');
        }
      };

      setTimeout(playAudio, 1000);

      // Enable play on any user interaction
      const handleUserInteraction = () => {
        if (audio.paused) {
          audio.play().catch(() => {});
        }
        document.removeEventListener('click', handleUserInteraction);
        document.removeEventListener('keydown', handleUserInteraction);
      };

      document.addEventListener('click', handleUserInteraction);
      document.addEventListener('keydown', handleUserInteraction);

      return () => {
        document.removeEventListener('click', handleUserInteraction);
        document.removeEventListener('keydown', handleUserInteraction);
      };
    }
  }, [token]);

  const handleLogin = (newToken, userData) => {
    setToken(newToken);
    setUser(userData);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    // Stop the music
    if (globalAudioRef.current) {
      globalAudioRef.current.pause();
      globalAudioRef.current.currentTime = 0;
    }
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentPage('dashboard');
    setSelectedCircuitId(null);
  };

  if (!token) {
    return <Login onLogin={handleLogin} apiUrl={API_URL} />;
  }

  return (
    <div className="app animate-fade-in">
      {/* Global Background Music */}
      <audio
        ref={globalAudioRef}
        src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3"
        crossOrigin="anonymous"
        preload="auto"
      />

      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <h1 className="app-title">⚛️ Quantum Studio</h1>
          <p className="app-subtitle">Interactive Quantum Computing Platform</p>
          <p className="university-badge">🏛️ SRM University, Andhra Pradesh - Quantum Hub</p>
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
          onClick={() => {
            setSelectedCircuitId(null);
            setCurrentPage('dashboard');
          }}
        >
          📊 Dashboard
        </button>
        <button
          className={`nav-btn ${currentPage === 'editor' ? 'active' : ''}`}
          onClick={() => {
            // Default to editor mode, which will prompt user to pick or create a circuit if none selected
            if (!selectedCircuitId) {
              alert('Please select or create a circuit from the dashboard first!');
              setCurrentPage('dashboard');
            } else {
              setCurrentPage('editor');
            }
          }}
        >
          🔧 Circuit Editor
        </button>
        <button
          className={`nav-btn ${currentPage === 'visualizer' ? 'active' : ''}`}
          onClick={() => setCurrentPage('visualizer')}
        >
          🔵 Visualizers
        </button>
        <button
          className={`nav-btn ${currentPage === 'qkd' ? 'active' : ''}`}
          onClick={() => setCurrentPage('qkd')}
        >
          🔐 QKD Simulator
        </button>
        <button
          className={`nav-btn ${currentPage === 'owner' ? 'active' : ''}`}
          onClick={() => setCurrentPage('owner')}
        >
          👨‍💼 Founder
        </button>
      </nav>

      {/* Main Content */}
      <main className="app-main">
        {currentPage === 'dashboard' && (
          <Dashboard 
            user={user} 
            apiUrl={API_URL} 
            token={token} 
            onEditCircuit={(id) => {
              setSelectedCircuitId(id);
              setCurrentPage('editor');
            }}
          />
        )}
        {currentPage === 'editor' && (
          <CircuitEditor 
            user={user} 
            apiUrl={API_URL} 
            token={token} 
            circuitId={selectedCircuitId}
            onBack={() => {
              setSelectedCircuitId(null);
              setCurrentPage('dashboard');
            }}
          />
        )}
        {currentPage === 'visualizer' && (
          <VisualizerPage apiUrl={API_URL} />
        )}
        {currentPage === 'qkd' && (
          <QkdSimulator />
        )}
        {currentPage === 'owner' && (
          <Owner />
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
  
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, theta: 0, phi: 0 });
  const [groverTarget, setGroverTarget] = useState(1);
  const [groverIterations, setGroverIterations] = useState(0);

  const [teleportAliceProb, setTeleportAliceProb] = useState(0.7); // 70% chance of |0>
  const [teleportStep, setTeleportStep] = useState(0);
  const [teleportAliceBits, setTeleportAliceBits] = useState(null);

  const getTeleportQubits = (prob0, step, measuredBits) => {
    const alpha = Math.sqrt(prob0);
    const beta = Math.sqrt(1 - prob0);
    const aliceOrig = { amp0: alpha, amp1: beta };
    
    let bobState = { amp0: 1, amp1: 0 };
    let aliceQ0 = { amp0: alpha, amp1: beta };
    let aliceQ1 = { amp0: 1, amp1: 0 };
    
    if (step === 1) {
      // Bell pair shared (Q1 and Bob's Q2 are entangled)
      aliceQ1 = { amp0: 1/Math.sqrt(2), amp1: 1/Math.sqrt(2) };
      bobState = { amp0: 1/Math.sqrt(2), amp1: 1/Math.sqrt(2) };
    } else if (step === 2) {
      // Alice entangles her qubit (Q0) with her Bell state half (Q1)
      aliceQ1 = { amp0: 0.5, amp1: 0.5 };
      bobState = { amp0: 1/Math.sqrt(2), amp1: 1/Math.sqrt(2) };
    } else if (step === 3 && measuredBits) {
      // Alice measures her two qubits. Bob's state collapses to one of four states
      const [b0, b1] = measuredBits;
      aliceQ0 = { amp0: b0 === 0 ? 1 : 0, amp1: b0 === 1 ? 1 : 0 };
      aliceQ1 = { amp0: b1 === 0 ? 1 : 0, amp1: b1 === 1 ? 1 : 0 };
      
      if (b0 === 0 && b1 === 0) {
        bobState = { amp0: alpha, amp1: beta }; // |psi>
      } else if (b0 === 0 && b1 === 1) {
        bobState = { amp0: beta, amp1: alpha }; // X|psi> (amplitudes swapped)
      } else if (b0 === 1 && b1 === 0) {
        bobState = { amp0: alpha, amp1: -beta }; // Z|psi> (phase flipped)
      } else if (b0 === 1 && b1 === 1) {
        bobState = { amp0: beta, amp1: -alpha }; // XZ|psi> (swapped & flipped)
      }
    } else if (step === 4 && measuredBits) {
      // Bob applies correction gates. Bob's state perfectly matches Alice's original
      const [b0, b1] = measuredBits;
      aliceQ0 = { amp0: b0 === 0 ? 1 : 0, amp1: b0 === 1 ? 1 : 0 };
      aliceQ1 = { amp0: b1 === 0 ? 1 : 0, amp1: b1 === 1 ? 1 : 0 };
      bobState = { amp0: alpha, amp1: beta }; // Recovered state |psi>
    }
    
    return { aliceOrig, aliceQ0, aliceQ1, bobState };
  };

  const [matrixQubits, setMatrixQubits] = useState(1); // 1 or 2
  const [matrixGate0, setMatrixGate0] = useState('H');
  const [matrixGate1, setMatrixGate1] = useState('I');
  const [matrixPhi, setMatrixPhi] = useState(Math.PI / 4);
  const [matrixInputState, setMatrixInputState] = useState(0);

  const getSingleGateMatrix = (gate, phiVal = Math.PI / 4) => {
    const r2 = Math.sqrt(2);
    switch (gate) {
      case 'I':
        return [[{ r: 1, i: 0 }, { r: 0, i: 0 }], [{ r: 0, i: 0 }, { r: 1, i: 0 }]];
      case 'H':
        return [[{ r: 1/r2, i: 0 }, { r: 1/r2, i: 0 }], [{ r: 1/r2, i: 0 }, { r: -1/r2, i: 0 }]];
      case 'X':
        return [[{ r: 0, i: 0 }, { r: 1, i: 0 }], [{ r: 1, i: 0 }, { r: 0, i: 0 }]];
      case 'Y':
        return [[{ r: 0, i: 0 }, { r: 0, i: -1 }], [{ r: 0, i: 1 }, { r: 0, i: 0 }]];
      case 'Z':
        return [[{ r: 1, i: 0 }, { r: 0, i: 0 }], [{ r: 0, i: 0 }, { r: -1, i: 0 }]];
      case 'S':
        return [[{ r: 1, i: 0 }, { r: 0, i: 0 }], [{ r: 0, i: 0 }, { r: 0, i: 1 }]];
      case 'T':
        return [[{ r: 1, i: 0 }, { r: 0, i: 0 }], [{ r: 0, i: 0 }, { r: 1/r2, i: 1/r2 }]];
      case 'Rphi':
        return [[{ r: 1, i: 0 }, { r: 0, i: 0 }], [{ r: 0, i: 0 }, { r: Math.cos(phiVal), i: Math.sin(phiVal) }]];
      default:
        return [[{ r: 1, i: 0 }, { r: 0, i: 0 }], [{ r: 0, i: 0 }, { r: 1, i: 0 }]];
    }
  };

  const getTensorProduct = (A, B) => {
    const result = Array(4).fill(0).map(() => Array(4).fill(0));
    for (let rA = 0; rA < 2; rA++) {
      for (let cA = 0; cA < 2; cA++) {
        const aVal = A[rA][cA];
        for (let rB = 0; rB < 2; rB++) {
          for (let cB = 0; cB < 2; cB++) {
            const bVal = B[rB][cB];
            result[rA * 2 + rB][cA * 2 + cB] = {
              r: aVal.r * bVal.r - aVal.i * bVal.i,
              i: aVal.r * bVal.i + aVal.i * bVal.r
            };
          }
        }
      }
    }
    return result;
  };

  const getGroverAmplitudes = (target, iterations) => {
    let amplitudes = [0.5, 0.5, 0.5, 0.5];
    for (let iter = 0; iter < iterations; iter++) {
      amplitudes[target] = -amplitudes[target];
      const mean = amplitudes.reduce((sum, val) => sum + val, 0) / 4;
      amplitudes = amplitudes.map(val => 2 * mean - val);
    }
    return amplitudes;
  };

  const handleMouseDown = (e) => {
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      theta,
      phi
    };
    setIsAnimating(false);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;

    const sensitivity = 0.007;
    // Rotate phi with horizontal movement
    let newPhi = (dragStartRef.current.phi - dx * sensitivity) % (Math.PI * 2);
    if (newPhi < 0) newPhi += Math.PI * 2;

    // Rotate theta with vertical movement
    let newTheta = dragStartRef.current.theta + dy * sensitivity;
    newTheta = Math.max(0, Math.min(Math.PI, newTheta));

    setTheta(newTheta);
    setPhi(newPhi);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, theta, phi]);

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
    ctx.fillStyle = '#0f132a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Sphere outline (dashed or light line)
    ctx.strokeStyle = 'rgba(0, 242, 254, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Horizontal equator ellipse
    ctx.strokeStyle = 'rgba(0, 242, 254, 0.1)';
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, radius, radius * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Vertical meridian ellipse
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, radius * 0.35, radius, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Axes
    const axisLength = radius * 1.25;

    // X axis (front/back diagonal projection)
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.6)'; // Pink
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(centerX - axisLength * 0.5, centerY + axisLength * 0.4);
    ctx.lineTo(centerX + axisLength * 0.5, centerY - axisLength * 0.4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(236, 72, 153, 0.9)';
    ctx.font = '500 12px var(--font-sans)';
    ctx.fillText('+X', centerX - axisLength * 0.5 - 20, centerY + axisLength * 0.4 + 10);

    // Z axis (vertical)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)'; // Blue
    ctx.beginPath();
    ctx.moveTo(centerX, centerY - axisLength);
    ctx.lineTo(centerX, centerY + axisLength);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.fillText('|0⟩ (+Z)', centerX - 22, centerY - axisLength - 10);
    ctx.fillText('|1⟩ (-Z)', centerX - 22, centerY + axisLength + 15);

    // Y axis (horizontal)
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.6)'; // Purple
    ctx.beginPath();
    ctx.moveTo(centerX - axisLength, centerY);
    ctx.lineTo(centerX + axisLength, centerY);
    ctx.stroke();
    ctx.fillStyle = 'rgba(168, 85, 247, 0.9)';
    ctx.fillText('+Y', centerX + axisLength + 10, centerY + 4);

    // State vector projection calculations
    const x = Math.sin(theta) * Math.cos(phi);
    const y = Math.sin(theta) * Math.sin(phi);
    const z = Math.cos(theta);
    
    // Project 3D vector coordinates onto 2D canvas coordinates
    // projection angle accounts for diagonal X axis
    const projX = centerX + y * radius + x * radius * 0.35 * -0.7;
    const projY = centerY - z * radius - x * radius * 0.35 * -0.7;

    // Draw vector line projection shadow on equator
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(projX, centerY);
    ctx.lineTo(projX, projY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw main state vector
    ctx.shadowColor = 'rgba(0, 242, 254, 0.8)';
    ctx.shadowBlur = 15;
    ctx.strokeStyle = 'var(--accent-cyan)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(projX, projY);
    ctx.stroke();

    // Draw state vector tip dot
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(projX, projY, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // Numerical State info overlay
    const p0 = Math.cos(theta / 2) ** 2;
    const p1 = Math.sin(theta / 2) ** 2;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '12px var(--font-mono)';
    ctx.fillText(`θ = ${(theta * 180 / Math.PI).toFixed(0)}°`, 15, 25);
    ctx.fillText(`φ = ${(phi * 180 / Math.PI).toFixed(0)}°`, 15, 45);
    ctx.fillText(`P(|0⟩) = ${(p0 * 100).toFixed(0)}%`, 15, 65);
    ctx.fillText(`P(|1⟩) = ${(p1 * 100).toFixed(0)}%`, 15, 85);
  }, [theta, phi, activeTab]);

  // Animation effect
  useEffect(() => {
    if (!isAnimating) return;
    const interval = setInterval(() => {
      if (activeTab === 'bloch') {
        setPhi((p) => (p + 0.04) % (Math.PI * 2));
      }
    }, 40);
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
        setPhi((phi + Math.PI) % (Math.PI * 2));
        break;
      case 'Y':
        setTheta(Math.PI - theta);
        break;
      case 'Z':
        setPhi((phi + Math.PI) % (Math.PI * 2));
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
      const response = await axios.post(`${apiUrl}/quantum/bell-state`);
      const { probabilities } = response.data;
      
      const results = Array(100)
        .fill(0)
        .map(() => (Math.random() < probabilities[0] ? '00' : '11'));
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
              { id: 'grover', label: 'Grover Lab', icon: '🔍' },
              { id: 'teleportation', label: 'Teleportation Lab', icon: '📡' },
              { id: 'matrix-lab', label: 'Matrix Explorer', icon: '🧮' },
            ].map((tab) => (
              <button
                key={tab.id}
                className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setMeasurements([]);
                  setTeleportStep(0);
                  setTeleportAliceBits(null);
                }}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'bloch' && (
            <>
              <div className="gate-controls">
                <h3>Pre-sets & Gates</h3>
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
                  {isAnimating ? '⏸ Pause' : '▶ Animate Rotation'}
                </button>
                <button
                  className="control-btn"
                  onClick={() => {
                    setTheta(Math.PI / 4);
                    setPhi(0);
                    setIsAnimating(false);
                  }}
                >
                  ↺ Reset Qubit
                </button>
              </div>
            </>
          )}

          {activeTab === 'entanglement' && (
            <div className="entanglement-controls">
              <h3>Bell State Construction</h3>
              <div className="stage-buttons">
                {['Initialize (|00⟩)', 'Hadamard (Q0)', 'CNOT (Q0 ➜ Q1)', 'Entangled State'].map((stage, idx) => (
                  <button
                    key={idx}
                    className={`stage-btn ${entanglementStage >= idx ? 'active' : ''}`}
                    onClick={() => setEntanglementStage(idx)}
                  >
                    {idx + 1}. {stage}
                  </button>
                ))}
              </div>
              <button 
                className="control-btn run-entangled-btn" 
                onClick={createBellState} 
                disabled={loading || entanglementStage < 3}
              >
                {loading ? '⏳ Creating...' : '🔗 Create Bell State'}
              </button>
              {entanglementStage < 3 && (
                <p className="hint-text-sidebar">Complete steps 1-3 to unlock entanglement simulation.</p>
              )}
            </div>
          )}
        </div>

        {/* Main Content */}
        <div className="visualizer-content">
          {activeTab === 'bloch' && (
            <div className="bloch-visualizer">
              <h2>Bloch Sphere Representation</h2>
              <p className="visualizer-desc">A geometrical representation of the pure state space of a two-level quantum mechanical system (qubit).</p>
              
              <div className="canvas-wrapper">
                <canvas 
                  ref={canvasRef} 
                  className="bloch-canvas" 
                  onMouseDown={handleMouseDown}
                  style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                />
              </div>

              <div className="controls-section">
                <div className="slider-control">
                  <div className="slider-label-row">
                    <label>Polar Angle (Theta / θ)</label>
                    <span>{((theta * 180) / Math.PI).toFixed(0)}°</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={Math.PI}
                    step="0.01"
                    value={theta}
                    onChange={(e) => {
                      setTheta(parseFloat(e.target.value));
                      setIsAnimating(false);
                    }}
                    className="slider"
                  />
                </div>

                <div className="slider-control">
                  <div className="slider-label-row">
                    <label>Phase Angle (Phi / φ)</label>
                    <span>{((phi * 180) / Math.PI).toFixed(0)}°</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={Math.PI * 2}
                    step="0.01"
                    value={phi}
                    onChange={(e) => {
                      setPhi(parseFloat(e.target.value));
                      setIsAnimating(false);
                    }}
                    className="slider"
                  />
                </div>
              </div>

              <button className="measure-btn-vis" onClick={measureState} disabled={loading}>
                {loading ? '⏳ Measuring...' : '📊 Run Qubit Measurement (100 shots)'}
              </button>

              {measurements.length > 0 && (
                <div className="measurement-results-vis animate-fade-in">
                  <h3>Measurement Collapse Results</h3>
                  <div className="vis-histogram">
                    <div className="vis-bar-row">
                      <span className="state-lbl">|0⟩</span>
                      <div className="bar-bg">
                        <div
                          className="bar-fg cyan-glow"
                          style={{
                            width: `${measurements.filter((m) => m === '0').length}%`,
                          }}
                        ></div>
                      </div>
                      <span className="count-lbl">{measurements.filter((m) => m === '0').length}%</span>
                    </div>
                    <div className="vis-bar-row">
                      <span className="state-lbl">|1⟩</span>
                      <div className="bar-bg">
                        <div
                          className="bar-fg purple-glow"
                          style={{
                            width: `${measurements.filter((m) => m === '1').length}%`,
                          }}
                        ></div>
                      </div>
                      <span className="count-lbl">{measurements.filter((m) => m === '1').length}%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'superposition' && (
            <div className="superposition-visualizer">
              <h2>Quantum Superposition Explained</h2>
              <p className="visualizer-desc">Superposition is a fundamental principle of quantum mechanics. It states that a physical system exists in multiple states simultaneously until it is measured.</p>
              
              <div className="comparison">
                <div className="card classical">
                  <div className="card-badge">Classical</div>
                  <h3>Classical Bit</h3>
                  <div className="state-display">0 or 1</div>
                  <p className="card-desc">Like a standard light switch. It must be either fully ON or fully OFF at any point in time.</p>
                </div>
                <div className="card quantum">
                  <div className="card-badge cyan">Quantum</div>
                  <h3>Quantum Qubit</h3>
                  <div className="state-display">α|0⟩ + β|1⟩</div>
                  <p className="card-desc">Like a spinning coin. While spinning, it exists in a state of both Heads and Tails simultaneously until caught.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'entanglement' && (
            <div className="entanglement-visualizer">
              <h2>Quantum Entanglement (Bell State)</h2>
              <p className="visualizer-desc">Einstein famously called entanglement "spooky action at a distance". Entangled particles remain connected so that actions performed on one affect the other, even when separated by vast distances.</p>
              
              <div className="qubits-row">
                {/* Qubit 0 representation */}
                <div className="qubit-card-vis">
                  <h3>Qubit 0</h3>
                  <div className="qubit-states-vis">
                    {entanglementStage === 0 && (
                      <>
                        <div className="state active">|0⟩</div>
                        <div className="state inactive">|1⟩</div>
                      </>
                    )}
                    {entanglementStage >= 1 && (
                      <>
                        <div className="state active glow-cyan">|0⟩</div>
                        <div className="state active glow-cyan">|1⟩</div>
                      </>
                    )}
                  </div>
                </div>

                {/* Connection line */}
                <div className="entanglement-indicator-vis">
                  {entanglementStage >= 2 ? (
                    <div className="connection-link active animate-pulse"></div>
                  ) : (
                    <div className="connection-link"></div>
                  )}
                  <p>{entanglementStage >= 3 ? '⚡ ENTANGLED' : entanglementStage === 2 ? 'Connecting...' : 'Separated'}</p>
                </div>

                {/* Qubit 1 representation */}
                <div className="qubit-card-vis">
                  <h3>Qubit 1</h3>
                  <div className="qubit-states-vis">
                    {entanglementStage < 2 && (
                      <>
                        <div className="state active">|0⟩</div>
                        <div className="state inactive">|1⟩</div>
                      </>
                    )}
                    {entanglementStage >= 2 && (
                      <>
                        <div className="state active glow-blue">|0⟩</div>
                        <div className="state active glow-blue">|1⟩</div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {entanglementStage >= 3 && (
                <div className="bell-info-card animate-fade-in">
                  <h3>Bell State Created: |Φ⁺⟩</h3>
                  <p className="math-text">|ψ⟩ = <sup>1</sup>/<sub>√2</sub> (|00⟩ + |11⟩)</p>
                  <p className="correlation-text">Perfect Correlation: If you measure Q0 to be in state |0⟩, Q1 collapses to |0⟩ instantly. If Q0 collapses to |1⟩, Q1 collapses to |1⟩.</p>
                </div>
              )}

              {measurements.length > 0 && (
                <div className="measurement-results-vis ent-results animate-fade-in">
                  <h3>Entanglement Verification Histogram</h3>
                  <p className="hint-text">Perfect correlation verified: 100% of measurements yield matching qubits (either |00⟩ or |11⟩).</p>
                  <div className="vis-histogram">
                    <div className="vis-bar-row">
                      <span className="state-lbl">|00⟩</span>
                      <div className="bar-bg">
                        <div
                          className="bar-fg cyan-glow"
                          style={{
                            width: `${measurements.filter((m) => m === '00').length}%`,
                          }}
                        ></div>
                      </div>
                      <span className="count-lbl">{measurements.filter((m) => m === '00').length}%</span>
                    </div>
                    <div className="vis-bar-row">
                      <span className="state-lbl">|11⟩</span>
                      <div className="bar-bg">
                        <div
                          className="bar-fg purple-glow"
                          style={{
                            width: `${measurements.filter((m) => m === '11').length}%`,
                          }}
                        ></div>
                      </div>
                      <span className="count-lbl">{measurements.filter((m) => m === '11').length}%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'grover' && (
            <div className="grover-visualizer animate-fade-in">
              <h2>Grover's Search Lab & Amplitude Amplification</h2>
              <p className="visualizer-desc">
                Grover's algorithm searches an unsorted database of $N$ items in $O(\sqrt{N})$ queries.
                It uses quantum interference to iteratively reflect the state amplitude about the average, amplifying the target state probability.
              </p>
              
              <div className="grover-setup-section">
                <div className="setup-target-selection">
                  <h3>1. Select Secret Target Database Item</h3>
                  <div className="grover-cards-grid">
                    {['00', '01', '10', '11'].map((state, idx) => (
                      <div
                        key={state}
                        className={`grover-target-card ${groverTarget === idx ? 'active' : ''}`}
                        onClick={() => setGroverTarget(idx)}
                      >
                        <span className="card-lbl">|{state}⟩</span>
                        {groverTarget === idx && <span className="target-badge-dot">Target</span>}
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="setup-slider-section">
                  <h3>2. Run Grover Oracle Reflections</h3>
                  <div className="grover-slider-box">
                    <div className="slider-label-row">
                      <label>Grover Iterations</label>
                      <span>{groverIterations} Iteration(s)</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="1"
                      value={groverIterations}
                      onChange={(e) => setGroverIterations(parseInt(e.target.value))}
                      className="slider"
                    />
                  </div>
                </div>
              </div>
              
              <div className="grover-results-section">
                <h3>3. Amplitude Amplification Visualization</h3>
                <div className="grover-charts-row">
                  {(() => {
                    const amplitudes = getGroverAmplitudes(groverTarget, groverIterations);
                    return ['00', '01', '10', '11'].map((state, idx) => {
                      const amp = amplitudes[idx];
                      const prob = amp ** 2;
                      const isTarget = groverTarget === idx;
                      return (
                        <div key={state} className={`grover-amplitude-column ${isTarget ? 'is-target' : ''}`}>
                          <div className="amplitude-bar-container">
                            <div className="amplitude-bar-axis"></div>
                            <div
                              className={`amplitude-bar-filled ${amp >= 0 ? 'pos' : 'neg'} ${isTarget ? 'target-glow' : 'standard-glow'}`}
                              style={{
                                height: `${Math.abs(amp) * 50}%`,
                              }}
                            >
                              <span className="amp-val-label">{amp.toFixed(2)}</span>
                            </div>
                          </div>
                          <span className="amplitude-lbl">|{state}⟩</span>
                          <span className="prob-pct-lbl">{(prob * 100).toFixed(0)}% prob</span>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              <div className="grover-explainer-card">
                <h3>Algorithm Status: {
                  groverIterations === 0 ? 'Equal Superposition' : 
                  groverIterations === 1 ? 'Optimal Amplification (100% Probability!)' : 
                  'Over-rotation / Decoherence Simulation'
                }</h3>
                <p style={{ marginTop: '0.5rem', lineHeight: '1.5', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  {groverIterations === 0 && 'The algorithm starts in a uniform superposition. Each of the 4 database items has an equal 25% chance of being measured.'}
                  {groverIterations === 1 && 'Applying 1 iteration (Oracle phase inversion + Diffusion reflection) perfectly concentrates 100% of the probability amplitude onto the target state!'}
                  {groverIterations === 2 && 'Applying a 2nd iteration rotates the state vector past the target, reducing its probability back to 25%. This demonstrates the importance of stopping at the optimal iteration count.'}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'teleportation' && (
            <div className="teleportation-visualizer animate-fade-in">
              <h2>Quantum Teleportation Lab</h2>
              <p className="visualizer-desc">
                Quantum teleportation transfers the quantum state of a qubit (rather than the physical qubit itself) from one location to another. 
                It utilizes quantum entanglement and 2 bits of classical communication, destroying the original state in compliance with the No-Cloning Theorem.
              </p>

              <div className="teleportation-control-panel">
                <div className="teleportation-slider-box">
                  <div className="slider-label-row">
                    <label>Alice's Qubit State Input: |ψ⟩ = α|0⟩ + β|1⟩</label>
                    <span>|0⟩ Prob: {(teleportAliceProb * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={teleportAliceProb}
                    disabled={teleportStep > 0}
                    onChange={(e) => setTeleportAliceProb(parseFloat(e.target.value))}
                    className="slider"
                  />
                  <p className="qubit-equation-text">
                    |ψ⟩ = {(Math.sqrt(teleportAliceProb)).toFixed(2)}|0⟩ + {(Math.sqrt(1 - teleportAliceProb)).toFixed(2)}|1⟩
                  </p>
                </div>

                <div className="teleportation-actions">
                  <button 
                    className="control-btn"
                    onClick={() => {
                      if (teleportStep === 4) {
                        setTeleportStep(0);
                        setTeleportAliceBits(null);
                      } else {
                        const nextStep = teleportStep + 1;
                        setTeleportStep(nextStep);
                        if (nextStep === 3) {
                          // Measure Alice's 2 qubits, generate random classical bits (00, 01, 10, 11)
                          const bit0 = Math.random() < 0.5 ? 0 : 1;
                          const bit1 = Math.random() < 0.5 ? 0 : 1;
                          setTeleportAliceBits([bit0, bit1]);
                        }
                      }
                    }}
                  >
                    {teleportStep === 0 && '🚀 Begin Protocol'}
                    {teleportStep === 1 && '🔗 Entangle Qubits'}
                    {teleportStep === 2 && '⚡ Perform Alice Operations'}
                    {teleportStep === 3 && '📊 Measure Alice Qubits'}
                    {teleportStep === 4 && '🔄 Reset Lab'}
                  </button>

                  {teleportStep > 0 && teleportStep < 4 && (
                    <button 
                      className="control-btn run-entangled-btn"
                      onClick={() => {
                        // Complete all remaining steps in one go
                        const finalBits = [Math.random() < 0.5 ? 0 : 1, Math.random() < 0.5 ? 0 : 1];
                        setTeleportAliceBits(finalBits);
                        setTeleportStep(4);
                      }}
                    >
                      ⚡ Fast-Forward to Bob
                    </button>
                  )}
                </div>
              </div>

              {/* Progress Steps Indicator */}
              <div className="teleport-steps-indicator">
                {[
                  { step: 0, title: 'State Prep', desc: 'Alice prepares |ψ⟩' },
                  { step: 1, title: 'Share Entanglement', desc: 'Q1 & Bob\'s Q2 entangled' },
                  { step: 2, title: 'Alice Gates', desc: 'CNOT & Hadamard on Q0/Q1' },
                  { step: 3, title: 'Measurement', desc: 'Q0/Q1 measured, bits sent' },
                  { step: 4, title: 'Bob Recovery', desc: 'Bob applies X/Z gates' },
                ].map((s) => (
                  <div key={s.step} className={`step-node ${teleportStep >= s.step ? 'active' : ''} ${teleportStep === s.step ? 'current' : ''}`}>
                    <div className="node-num">{s.step}</div>
                    <div className="node-info">
                      <h4>{s.title}</h4>
                      <p>{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Teleport Qubits Cards Visualizer */}
              <div className="teleport-qubits-display">
                {(() => {
                  const { aliceOrig, aliceQ0, aliceQ1, bobState } = getTeleportQubits(teleportAliceProb, teleportStep, teleportAliceBits);
                  
                  return (
                    <>
                      {/* Alice Qubit 0 */}
                      <div className="teleport-card-box alice">
                        <span className="qubit-owner-badge alice">Alice (Q0)</span>
                        <h3>Input Qubit |ψ⟩</h3>
                        <div className="teleport-qubit-sphere">
                          <div className="sphere-amplitude-bars">
                            <div className="amplitude-bar">
                              <span className="amp-val">α: {aliceQ0.amp0.toFixed(2)}</span>
                              <div className="bar-bg"><div className="bar-fg cyan-glow" style={{ width: `${aliceQ0.amp0 ** 2 * 100}%` }}></div></div>
                            </div>
                            <div className="amplitude-bar">
                              <span className="amp-val">β: {aliceQ0.amp1.toFixed(2)}</span>
                              <div className="bar-bg"><div className="bar-fg purple-glow" style={{ width: `${aliceQ0.amp1 ** 2 * 100}%` }}></div></div>
                            </div>
                          </div>
                        </div>
                        <p className="card-desc">
                          {teleportStep === 0 && "Alice's original source qubit state."}
                          {teleportStep > 0 && teleportStep < 3 && "Alice prepares to map this information onto the channel."}
                          {teleportStep >= 3 && "State is collapsed/destroyed by measurement! 💥"}
                        </p>
                      </div>

                      {/* Alice Qubit 1 */}
                      <div className="teleport-card-box alice">
                        <span className="qubit-owner-badge alice">Alice (Q1)</span>
                        <h3>Shared Qubit</h3>
                        <div className="teleport-qubit-sphere">
                          <div className="sphere-amplitude-bars">
                            <div className="amplitude-bar">
                              <span className="amp-val">|0⟩: {aliceQ1.amp0.toFixed(2)}</span>
                              <div className="bar-bg"><div className="bar-fg cyan-glow" style={{ width: `${aliceQ1.amp0 ** 2 * 100}%` }}></div></div>
                            </div>
                            <div className="amplitude-bar">
                              <span className="amp-val">|1⟩: {aliceQ1.amp1.toFixed(2)}</span>
                              <div className="bar-bg"><div className="bar-fg purple-glow" style={{ width: `${aliceQ1.amp1 ** 2 * 100}%` }}></div></div>
                            </div>
                          </div>
                        </div>
                        <p className="card-desc">
                          {teleportStep === 0 && "Initialized at state |0⟩."}
                          {teleportStep === 1 && "Entangled with Bob's Q2! (Equal probabilities)"}
                          {teleportStep === 2 && "Part of the entangled 3-qubit channel."}
                          {teleportStep >= 3 && "State collapsed by measurement! 💥"}
                        </p>
                      </div>

                      {/* Bob Qubit 2 */}
                      <div className="teleport-card-box bob">
                        <span className="qubit-owner-badge bob">Bob (Q2)</span>
                        <h3>Receiver Qubit</h3>
                        <div className="teleport-qubit-sphere">
                          <div className="sphere-amplitude-bars">
                            <div className="amplitude-bar">
                              <span className="amp-val">|0⟩: {bobState.amp0.toFixed(2)}</span>
                              <div className="bar-bg"><div className="bar-fg cyan-glow" style={{ width: `${bobState.amp0 ** 2 * 100}%` }}></div></div>
                            </div>
                            <div className="amplitude-bar">
                              <span className="amp-val">|1⟩: {bobState.amp1.toFixed(2)}</span>
                              <div className="bar-bg"><div className="bar-fg purple-glow" style={{ width: `${bobState.amp1 ** 2 * 100}%` }}></div></div>
                            </div>
                          </div>
                        </div>
                        <p className="card-desc">
                          {teleportStep === 0 && "Bob's qubit starts at state |0⟩."}
                          {teleportStep === 1 && "Entangled with Alice's Q1. Spooky correlation is active."}
                          {teleportStep === 2 && "Waiting for classical measurement bits from Alice."}
                          {teleportStep === 3 && teleportAliceBits && (
                            <span className="highlight-text">
                              Bits received: ({teleportAliceBits[0]},{teleportAliceBits[1]}). Qubit is scrambled. Requires correction!
                            </span>
                          )}
                          {teleportStep === 4 && (
                            <span className="success-text">
                              🎉 Recovered! Bob applied {
                                teleportAliceBits[0] === 0 && teleportAliceBits[1] === 0 ? "no gates (already matches)" :
                                teleportAliceBits[0] === 0 && teleportAliceBits[1] === 1 ? "X gate" :
                                teleportAliceBits[0] === 1 && teleportAliceBits[1] === 0 ? "Z gate" : "both X & Z gates"
                              }!
                            </span>
                          )}
                        </p>
                      </div>
                    </>
                  );
                })()}
              </div>

              {teleportStep === 4 && (
                <div className="teleportation-status-card animate-fade-in">
                  <h3>Teleportation Successful!</h3>
                  <p>
                    Alice's classical message `({teleportAliceBits[0]},{teleportAliceBits[1]})` instructed Bob to apply corresponding corrections. 
                    Bob's final state vector amplitudes match Alice's original input state <strong>exactly</strong>.
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'matrix-lab' && (
            <div className="matrix-lab-visualizer animate-fade-in">
              <h2>🧮 Matrix & Unitary Explorer</h2>
              <p className="visualizer-desc">
                Every quantum gate is a unitary matrix operator that rotates the state vector in Hilbert space. 
                Below, you can explore the exact complex numbers inside these gate unitaries and see how multiple qubits combine via the tensor product ($U_0 \otimes U_1$).
              </p>

              <div className="matrix-lab-setup">
                <div className="system-size-toggle">
                  <h3>1. Select System Complexity</h3>
                  <div className="toggle-row">
                    <button 
                      className={`control-btn ${matrixQubits === 1 ? 'active' : ''}`}
                      onClick={() => {
                        setMatrixQubits(1);
                        setMatrixInputState(0);
                      }}
                    >
                      1 Qubit (2 × 2 Unitary)
                    </button>
                    <button 
                      className={`control-btn ${matrixQubits === 2 ? 'active' : ''}`}
                      onClick={() => {
                        setMatrixQubits(2);
                        setMatrixInputState(0);
                      }}
                    >
                      2 Qubits (4 × 4 Unitary)
                    </button>
                  </div>
                </div>

                <div className="gate-selector-box">
                  <h3>2. Select Qubit Operator(s)</h3>
                  {matrixQubits === 1 ? (
                    <div className="operator-select-grid">
                      {['I', 'H', 'X', 'Y', 'Z', 'S', 'T', 'Rphi'].map((gate) => (
                        <button 
                          key={gate}
                          className={`gate-btn ${matrixGate0 === gate ? 'active' : ''}`}
                          onClick={() => setMatrixGate0(gate)}
                        >
                          {gate === 'Rphi' ? 'Rφ' : gate}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="two-qubit-selectors">
                      <div className="select-col">
                        <label>Qubit 0 Gate (U0)</label>
                        <select value={matrixGate0} onChange={(e) => setMatrixGate0(e.target.value)} className="quantum-dropdown">
                          {['I', 'H', 'X', 'Y', 'Z', 'S', 'T', 'Rphi'].map(g => (
                            <option key={g} value={g}>{g === 'Rphi' ? 'Rφ (Rotation)' : g}</option>
                          ))}
                        </select>
                      </div>
                      <div className="select-col">
                        <label>Qubit 1 Gate (U1)</label>
                        <select value={matrixGate1} onChange={(e) => setMatrixGate1(e.target.value)} className="quantum-dropdown">
                          {['I', 'H', 'X', 'Y', 'Z', 'S', 'T', 'Rphi'].map(g => (
                            <option key={g} value={g}>{g === 'Rphi' ? 'Rφ (Rotation)' : g}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {(matrixGate0 === 'Rphi' || (matrixQubits === 2 && matrixGate1 === 'Rphi')) && (
                  <div className="phi-slider-box animate-fade-in">
                    <div className="slider-label-row">
                      <label>Rotation Angle (φ)</label>
                      <span>{(matrixPhi * 180 / Math.PI).toFixed(0)}° ({(matrixPhi / Math.PI).toFixed(2)}π)</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={Math.PI * 2}
                      step={Math.PI / 12}
                      value={matrixPhi}
                      onChange={(e) => setMatrixPhi(parseFloat(e.target.value))}
                      className="slider"
                    />
                  </div>
                )}
              </div>

              {/* Rendering matrices */}
              <div className="matrices-display-row">
                {(() => {
                  const U0 = getSingleGateMatrix(matrixGate0, matrixPhi);
                  const U1 = getSingleGateMatrix(matrixGate1, matrixPhi);
                  
                  const renderComplexCell = (val) => {
                    const mag = Math.sqrt(val.r ** 2 + val.i ** 2);
                    const angle = Math.atan2(val.i, val.r); // -pi to pi
                    let colorClass = 'phase-pos-real'; // positive real -> cyan
                    if (Math.abs(mag) < 0.001) colorClass = 'phase-zero';
                    else if (Math.abs(angle) < 0.05 && val.r > 0) colorClass = 'phase-pos-real'; 
                    else if (Math.abs(Math.abs(angle) - Math.PI) < 0.05) colorClass = 'phase-neg-real'; // negative real -> pink
                    else if (Math.abs(angle - Math.PI/2) < 0.05) colorClass = 'phase-pos-imag'; // +i -> blue
                    else if (Math.abs(angle + Math.PI/2) < 0.05) colorClass = 'phase-neg-imag'; // -i -> purple
                    else colorClass = 'phase-mixed';

                    let str = '';
                    if (mag < 0.01) {
                      str = '0';
                    } else {
                      const rStr = val.r.toFixed(2);
                      const iStr = val.i.toFixed(2);
                      if (Math.abs(val.i) < 0.01) {
                        str = rStr.replace('.00', '');
                      } else if (Math.abs(val.r) < 0.01) {
                        str = iStr.replace('.00', '') + 'i';
                      } else {
                        str = `${rStr} ${val.i >= 0 ? '+' : '-'} ${Math.abs(val.i).toFixed(2)}i`;
                      }
                    }

                    return (
                      <div className={`matrix-cell-glow ${colorClass}`} style={{ opacity: mag > 0 ? 0.35 + 0.65 * mag : 0.15 }}>
                        <span className="cell-math">{str}</span>
                      </div>
                    );
                  };

                  if (matrixQubits === 1) {
                    return (
                      <div className="single-matrix-explorer animate-fade-in">
                        <h3>Unitary Operator Matrix (U)</h3>
                        <div className="matrix-bracket-box mx-2x2">
                          <div className="bracket left"></div>
                          <div className="matrix-grid-2x2">
                            {U0.map((row, r) => row.map((val, c) => (
                              <div key={`${r}-${c}`}>{renderComplexCell(val)}</div>
                            )))}
                          </div>
                          <div className="bracket right"></div>
                        </div>
                      </div>
                    );
                  } else {
                    const Usys = getTensorProduct(U0, U1);
                    return (
                      <div className="two-matrix-explorer animate-fade-in">
                        <div className="mini-tensor-formula">
                          <div className="operator-term">
                            <h4>U0 ({matrixGate0})</h4>
                            <div className="matrix-bracket-box mx-2x2 mini">
                              <div className="matrix-grid-2x2">
                                {U0.map((row, r) => row.map((val, c) => (
                                  <div key={`${r}-${c}`}>{renderComplexCell(val)}</div>
                                )))}
                              </div>
                            </div>
                          </div>
                          <span className="tensor-sign">⊗</span>
                          <div className="operator-term">
                            <h4>U1 ({matrixGate1})</h4>
                            <div className="matrix-bracket-box mx-2x2 mini">
                              <div className="matrix-grid-2x2">
                                {U1.map((row, r) => row.map((val, c) => (
                                  <div key={`${r}-${c}`}>{renderComplexCell(val)}</div>
                                )))}
                              </div>
                            </div>
                          </div>
                          <span className="tensor-sign">=</span>
                          <div className="operator-term full-system">
                            <h4>Combined System Matrix (U0 ⊗ U1)</h4>
                            <div className="matrix-bracket-box mx-4x4">
                              <div className="bracket left"></div>
                              <div className="matrix-grid-4x4">
                                {Usys.map((row, r) => row.map((val, c) => (
                                  <div key={`${r}-${c}`}>{renderComplexCell(val)}</div>
                                )))}
                              </div>
                              <div className="bracket right"></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }
                })()}
              </div>

              {/* Vector Transformation Section */}
              <div className="vector-transformation-explorer">
                <h3>3. State Vector Multiplication Explorer</h3>
                <p className="hint-text">Choose an input basis state and watch how matrix multiplication transforms it into the final output vector amplitudes.</p>
                
                <div className="vector-explorer-layout">
                  <div className="state-selection-col">
                    <label>Input Computational Basis State</label>
                    <div className="state-btns-row">
                      {matrixQubits === 1 ? (
                        ['0', '1'].map((state, idx) => (
                          <button 
                            key={state}
                            className={`control-btn ${matrixInputState === idx ? 'active' : ''}`}
                            onClick={() => setMatrixInputState(idx)}
                          >
                            |{state}⟩
                          </button>
                        ))
                      ) : (
                        ['00', '01', '10', '11'].map((state, idx) => (
                          <button 
                            key={state}
                            className={`control-btn ${matrixInputState === idx ? 'active' : ''}`}
                            onClick={() => setMatrixInputState(idx)}
                          >
                            |{state}⟩
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="multiplication-equation-box">
                    {(() => {
                      const U0 = getSingleGateMatrix(matrixGate0, matrixPhi);
                      const U1 = getSingleGateMatrix(matrixGate1, matrixPhi);
                      const sysMatrix = matrixQubits === 1 ? U0 : getTensorProduct(U0, U1);
                      const size = matrixQubits === 1 ? 2 : 4;
                      
                      // Input vector
                      const inputVec = Array(size).fill(0).map((_, idx) => idx === matrixInputState ? 1 : 0);
                      
                      // Output vector
                      const outputVec = Array(size).fill(0).map((_, idx) => sysMatrix[idx][matrixInputState]);

                      const formatVectorVal = (val) => {
                        const mag = Math.sqrt(val.r ** 2 + val.i ** 2);
                        if (mag < 0.01) return '0';
                        if (Math.abs(val.i) < 0.01) return val.r.toFixed(2).replace('.00', '');
                        if (Math.abs(val.r) < 0.01) return val.i.toFixed(2).replace('.00', '') + 'i';
                        return `${val.r.toFixed(2)} ${val.i >= 0 ? '+' : '-'} ${Math.abs(val.i).toFixed(2)}i`;
                      };

                      return (
                        <div className="equation-flow animate-fade-in">
                          <div className="matrix-representation">
                            <span className="label">Operator Matrix [U]</span>
                            <div className={`vector-bracket size-${size}`}>
                              {sysMatrix.map((row, r) => (
                                <div key={r} className="vector-row">
                                  {row.map((val, c) => (
                                    <span key={c} className="val">{formatVectorVal(val)}</span>
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>

                          <span className="math-operator">×</span>

                          <div className="matrix-representation">
                            <span className="label">Input Vector |ψ_in⟩</span>
                            <div className={`vector-bracket size-${size} col-vec`}>
                              {inputVec.map((val, r) => (
                                <div key={r} className="vector-row">
                                  <span className="val">{val}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <span className="math-operator">=</span>

                          <div className="matrix-representation">
                            <span className="label text-cyan">Output Vector |ψ_out⟩</span>
                            <div className={`vector-bracket size-${size} col-vec output-vec`}>
                              {outputVec.map((val, r) => (
                                <div key={r} className="vector-row">
                                  <span className="val">{formatVectorVal(val)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
