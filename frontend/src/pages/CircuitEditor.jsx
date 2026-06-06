// frontend/src/pages/CircuitEditor.jsx
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import '../styles/CircuitEditor.css';
import CircuitAnalytics from '../components/CircuitAnalytics';

// ===== LOCAL SIMULATION ENGINE =====
const calculateLocalStates = (currentGrid) => {
  const H_VAL = 1 / Math.sqrt(2);
  const complexMult = (a, b) => ({
    real: a.real * b.real - a.imag * b.imag,
    imag: a.real * b.imag + a.imag * b.real,
  });
  const complexAdd = (a, b) => ({
    real: a.real + b.real,
    imag: a.imag + b.imag,
  });

  const gates = {
    H: [
      [{ real: H_VAL, imag: 0 }, { real: H_VAL, imag: 0 }],
      [{ real: H_VAL, imag: 0 }, { real: -H_VAL, imag: 0 }],
    ],
    X: [
      [{ real: 0, imag: 0 }, { real: 1, imag: 0 }],
      [{ real: 1, imag: 0 }, { real: 0, imag: 0 }],
    ],
    Y: [
      [{ real: 0, imag: 0 }, { real: 0, imag: -1 }],
      [{ real: 0, imag: 1 }, { real: 0, imag: 0 }],
    ],
    Z: [
      [{ real: 1, imag: 0 }, { real: 0, imag: 0 }],
      [{ real: 0, imag: 0 }, { real: -1, imag: 0 }],
    ],
  };

  const applySingleQubit = (state, gate, target) => {
    const next = Array(4).fill(null).map(() => ({ real: 0, imag: 0 }));
    for (let i = 0; i < 4; i++) {
      const bit = (i >> target) & 1;
      for (let g = 0; g < 2; g++) {
        const j = (i & ~(1 << target)) | (g << target);
        const prod = complexMult(gate[g][bit], state[i]);
        next[j] = complexAdd(next[j], prod);
      }
    }
    return next;
  };

  const applyCNOT = (state, control, target) => {
    const next = [...state];
    for (let i = 0; i < 4; i++) {
      const controlBit = (i >> control) & 1;
      const targetBit = (i >> target) & 1;
      if (controlBit === 1 && targetBit === 0) {
        const j = i ^ (1 << target);
        const temp = next[i];
        next[i] = next[j];
        next[j] = temp;
      }
    }
    return next;
  };

  let state = [
    { real: 1, imag: 0 },
    { real: 0, imag: 0 },
    { real: 0, imag: 0 },
    { real: 0, imag: 0 },
  ];

  const history = [];

  for (let s = 0; s < 6; s++) {
    const stepData = currentGrid[s];
    if (!stepData) {
      history.push(state);
      continue;
    }
    if (stepData.q0 === 'CNOT' || stepData.q1 === 'CNOT') {
      state = applyCNOT(state, 0, 1);
    } else {
      if (stepData.q0) {
        if (typeof stepData.q0 === 'object' && stepData.q0.gate === 'Rφ') {
          const phiVal = stepData.q0.params?.phi || 0;
          const rphiMatrix = [
            [{ real: 1, imag: 0 }, { real: 0, imag: 0 }],
            [{ real: 0, imag: 0 }, { real: Math.cos(phiVal), imag: Math.sin(phiVal) }]
          ];
          state = applySingleQubit(state, rphiMatrix, 0);
        } else if (gates[stepData.q0]) {
          state = applySingleQubit(state, gates[stepData.q0], 0);
        }
      }
      if (stepData.q1) {
        if (typeof stepData.q1 === 'object' && stepData.q1.gate === 'Rφ') {
          const phiVal = stepData.q1.params?.phi || 0;
          const rphiMatrix = [
            [{ real: 1, imag: 0 }, { real: 0, imag: 0 }],
            [{ real: 0, imag: 0 }, { real: Math.cos(phiVal), imag: Math.sin(phiVal) }]
          ];
          state = applySingleQubit(state, rphiMatrix, 1);
        } else if (gates[stepData.q1]) {
          state = applySingleQubit(state, gates[stepData.q1], 1);
        }
      }
    }
    history.push(state);
  }
  return history;
};

const formatStateVector = (state) => {
  const basisStates = ['00', '01', '10', '11'];
  const terms = [];

  const formatAmplitude = (amp, basis) => {
    const mag = Math.sqrt(amp.real ** 2 + amp.imag ** 2);
    if (mag < 0.001) return null;

    let coefStr = '';
    const isPositiveReal = amp.real > 0.001;
    const isNegativeReal = amp.real < -0.001;
    const isPositiveImag = amp.imag > 0.001;
    const isNegativeImag = amp.imag < -0.001;

    const formatValue = (val) => {
      if (Math.abs(val - 0.707) < 0.05) return '1/√2';
      if (Math.abs(val - 0.5) < 0.05) return '1/2';
      return val.toFixed(2);
    };

    if (Math.abs(mag - 1.0) < 0.01) {
      if (isNegativeReal) coefStr = '-';
      else if (isPositiveImag) coefStr = 'i';
      else if (isNegativeImag) coefStr = '-i';
      else coefStr = '';
    } else {
      if (Math.abs(amp.imag) < 0.001) {
        coefStr = formatValue(amp.real);
      } else if (Math.abs(amp.real) < 0.001) {
        coefStr = (amp.imag > 0 ? '' : '-') + formatValue(Math.abs(amp.imag)) + 'i';
      } else {
        coefStr = `(${amp.real.toFixed(2)} + ${amp.imag.toFixed(2)}i)`;
      }
    }

    return { coef: coefStr, basis };
  };

  state.forEach((amp, idx) => {
    const term = formatAmplitude(amp, basisStates[idx]);
    if (term) terms.push(term);
  });

  if (terms.length === 0) return '|00⟩';

  let result = '';
  terms.forEach((t, i) => {
    let sign = ' + ';
    let val = t.coef;
    if (i === 0) {
      if (val.startsWith('-')) {
        sign = '-';
        val = val.substring(1);
      } else {
        sign = '';
      }
    } else {
      if (val.startsWith('-')) {
        sign = ' - ';
        val = val.substring(1);
      }
    }
    if (val === '') {
      result += `${sign}|${t.basis}⟩`;
    } else {
      result += `${sign}${val}|${t.basis}⟩`;
    }
  });

  return result;
};

const getBlochVector = (state, qubit) => {
  const c0 = state[0];
  const c1 = state[1];
  const c2 = state[2];
  const c3 = state[3];

  let x = 0, y = 0, z = 0;

  if (qubit === 0) {
    x = 2 * (c0.real * c1.real + c0.imag * c1.imag + c2.real * c3.real + c2.imag * c3.imag);
    y = 2 * (c0.real * c1.imag - c0.imag * c1.real + c2.real * c3.imag - c2.imag * c3.real);
    z = (c0.real**2 + c0.imag**2) - (c1.real**2 + c1.imag**2) + (c2.real**2 + c2.imag**2) - (c3.real**2 + c3.imag**2);
  } else {
    x = 2 * (c0.real * c2.real + c0.imag * c2.imag + c1.real * c3.real + c1.imag * c3.imag);
    y = 2 * (c0.real * c2.imag - c0.imag * c2.real + c1.real * c3.imag - c1.imag * c3.real);
    z = (c0.real**2 + c0.imag**2) + (c1.real**2 + c1.imag**2) - (c2.real**2 + c2.imag**2) - (c3.real**2 + c3.imag**2);
  }

  return { x, y, z };
};

export default function CircuitEditor({ user, apiUrl, token, circuitId, onBack }) {
  const [circuit, setCircuit] = useState(null);
  const [grid, setGrid] = useState(
    Array(6).fill(null).map(() => ({ q0: null, q1: null }))
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [results, setResults] = useState(null);
  const [selectedCell, setSelectedCell] = useState(null); // { qubit, step }
  const [inspectedStep, setInspectedStep] = useState(5);
  const [localHistory, setLocalHistory] = useState([]);
  const [popupPhi, setPopupPhi] = useState(Math.PI / 2);
  const [isSelectingPhase, setIsSelectingPhase] = useState(false);

  useEffect(() => {
    const history = calculateLocalStates(grid);
    setLocalHistory(history);
  }, [grid]);

  const getGateBadgeLabel = (cellData) => {
    if (!cellData) return '';
    if (typeof cellData === 'string') return cellData;
    if (cellData.gate === 'Rφ') {
      const phiVal = cellData.params?.phi || 0;
      if (Math.abs(phiVal - Math.PI) < 0.05) return 'Rφ(π)';
      if (Math.abs(phiVal - Math.PI / 2) < 0.05) return 'Rφ(π/2)';
      if (Math.abs(phiVal - Math.PI / 4) < 0.05) return 'Rφ(π/4)';
      if (Math.abs(phiVal - 3 * Math.PI / 4) < 0.05) return 'Rφ(3π/4)';
      return `Rφ(${phiVal.toFixed(1)})`;
    }
    return cellData.gate || '';
  };

  // Render Bloch vector Canvas
  useEffect(() => {
    if (localHistory.length === 0 || !localHistory[inspectedStep]) return;
    
    const state = localHistory[inspectedStep];
    const q0Vector = getBlochVector(state, 0);
    const q1Vector = getBlochVector(state, 1);
    
    const drawBloch = (canvasId, vector, labelColor) => {
      const canvas = document.getElementById(canvasId);
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const r = w * 0.35;
      
      // Clear
      ctx.fillStyle = '#0a0d1a';
      ctx.fillRect(0, 0, w, h);
      
      // Outer sphere circle
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      
      // Equator ellipse
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
      
      // Axes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.stroke();
      
      // Project 3D vector (x,y,z) onto 2D canvas
      const projX = cx + vector.y * r + vector.x * r * 0.3 * -0.7;
      const projY = cy - vector.z * r - vector.x * r * 0.3 * -0.7;
      
      // Draw state vector line
      ctx.strokeStyle = labelColor || '#00f2fe';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(projX, projY);
      ctx.stroke();
      
      // Draw tip dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(projX, projY, 4, 0, Math.PI * 2);
      ctx.fill();
    };
    
    drawBloch('q0-bloch-canvas', q0Vector, 'var(--accent-cyan)');
    drawBloch('q1-bloch-canvas', q1Vector, 'var(--accent-blue)');
  }, [inspectedStep, localHistory]);

  useEffect(() => {
    if (circuitId) {
      fetchCircuit();
    }
  }, [circuitId]);

  const fetchCircuit = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${apiUrl}/circuits/${circuitId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCircuit(response.data);
      
      // Reconstruct grid from flat gates array
      const initialGrid = Array(6).fill(null).map(() => ({ q0: null, q1: null }));
      let stepIdx = 0;
      
      (response.data.gates || []).forEach((g) => {
        if (stepIdx >= 6) return;
        if (g.gate === 'CNOT') {
          initialGrid[stepIdx].q0 = 'CNOT';
          initialGrid[stepIdx].q1 = 'CNOT';
          stepIdx++;
        } else {
          const val = g.params ? { gate: g.gate, params: g.params } : g.gate;
          if (g.qubit === 0) {
            initialGrid[stepIdx].q0 = val;
          } else {
            initialGrid[stepIdx].q1 = val;
          }
          stepIdx++;
        }
      });
      
      setGrid(initialGrid);
      if (response.data.resultData) {
        setResults(response.data.resultData);
      }
    } catch (error) {
      console.error('Error fetching circuit:', error);
    } finally {
      setLoading(false);
    }
  };

  const getGatesArrayFromGrid = () => {
    const gates = [];
    grid.forEach((stepData) => {
      if (stepData.q0 === 'CNOT' || stepData.q1 === 'CNOT') {
        gates.push({ gate: 'CNOT', qubit: 0 });
      } else {
        if (stepData.q0) {
          if (typeof stepData.q0 === 'object') {
            gates.push({ gate: stepData.q0.gate, qubit: 0, params: stepData.q0.params });
          } else {
            gates.push({ gate: stepData.q0, qubit: 0 });
          }
        }
        if (stepData.q1) {
          if (typeof stepData.q1 === 'object') {
            gates.push({ gate: stepData.q1.gate, qubit: 1, params: stepData.q1.params });
          } else {
            gates.push({ gate: stepData.q1, qubit: 1 });
          }
        }
      }
    });
    return gates;
  };

  const saveCircuit = async () => {
    setSaving(true);
    try {
      const gates = getGatesArrayFromGrid();
      const response = await axios.put(
        `${apiUrl}/circuits/${circuitId}`,
        { ...circuit, gates },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCircuit(response.data);
    } catch (error) {
      console.error('Error saving circuit:', error);
      alert('Failed to save circuit');
    } finally {
      setSaving(false);
    }
  };

  const runSimulation = async () => {
    setSimulating(true);
    try {
      // First save the current circuit state
      const gates = getGatesArrayFromGrid();
      await axios.put(
        `${apiUrl}/circuits/${circuitId}`,
        { ...circuit, gates },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Execute simulation
      const response = await axios.post(
        `${apiUrl}/circuits/${circuitId}/execute`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setResults(response.data);
    } catch (error) {
      console.error('Error running simulation:', error);
      alert('Failed to simulate circuit');
    } finally {
      setSimulating(false);
    }
  };

  const handleCellClick = (qubit, step) => {
    setSelectedCell({ qubit, step });
    setIsSelectingPhase(false);
    setPopupPhi(Math.PI / 2);
  };

  const selectGate = (gateType) => {
    if (!selectedCell) return;
    const { qubit, step } = selectedCell;

    if (gateType === 'Rφ') {
      setIsSelectingPhase(true);
      return;
    }
    
    setGrid((prevGrid) => {
      const newGrid = prevGrid.map((s, idx) => {
        if (idx !== step) return s;
        
        // Handle CNOT (occupies both qubits at this step)
        if (gateType === 'CNOT') {
          return { q0: 'CNOT', q1: 'CNOT' };
        }
        
        // If current was CNOT, clear both before setting the new one
        const wasCNOT = s.q0 === 'CNOT';
        const updated = wasCNOT ? { q0: null, q1: null } : { ...s };
        
        if (qubit === 0) {
          updated.q0 = gateType;
        } else {
          updated.q1 = gateType;
        }
        return updated;
      });
      return newGrid;
    });
    
    setSelectedCell(null);
    setIsSelectingPhase(false);
  };

  const clearCell = () => {
    if (!selectedCell) return;
    const { qubit, step } = selectedCell;
    
    setGrid((prevGrid) => {
      const newGrid = prevGrid.map((s, idx) => {
        if (idx !== step) return s;
        if (s.q0 === 'CNOT' || s.q1 === 'CNOT') {
          return { q0: null, q1: null };
        }
        if (qubit === 0) {
          return { ...s, q0: null };
        } else {
          return { ...s, q1: null };
        }
      });
      return newGrid;
    });
    
    setSelectedCell(null);
  };

  const clearAllGates = () => {
    if (window.confirm('Clear all gates?')) {
      setGrid(Array(6).fill(null).map(() => ({ q0: null, q1: null })));
      setResults(null);
    }
  };

  if (loading) {
    return <div className="editor-loading">Loading quantum circuit editor...</div>;
  }

  return (
    <div className="circuit-editor">
      {/* Top Controls Bar */}
      <div className="editor-top-bar">
        <div className="top-bar-left">
          <button className="back-btn" onClick={onBack}>⬅ Back to Dashboard</button>
          <h2>🔧 {circuit?.name}</h2>
          <p className="circuit-desc">{circuit?.description || 'No description provided'}</p>
        </div>
        <div className="top-bar-right">
          <button className="clear-btn" onClick={clearAllGates}>↺ Clear Grid</button>
          <button className="save-btn" onClick={saveCircuit} disabled={saving}>
            {saving ? '💾 Saving...' : '💾 Save Circuit'}
          </button>
          <button className="simulate-btn" onClick={runSimulation} disabled={simulating}>
            {simulating ? '⚡ Simulating...' : '⚡ Run Simulation'}
          </button>
        </div>
      </div>

      {/* Editor Grid Area */}
      <div className="editor-main-area">
        <div className="workspace-panel">
          <h3>Interactive Schematic</h3>
          <p className="hint-text">Click any empty slot on the grid lines to place quantum gates.</p>
          
          <div className="circuit-grid-container">
            {/* Timeline header */}
            <div className="grid-timeline-header">
              <div className="row-label-placeholder"></div>
              {Array(6).fill(0).map((_, i) => (
                <button
                  key={i}
                  className={`step-label-btn ${inspectedStep === i ? 'active' : ''}`}
                  onClick={() => setInspectedStep(i)}
                  type="button"
                >
                  Step {i + 1} {inspectedStep === i ? '👁️' : ''}
                </button>
              ))}
            </div>

            {/* Qubit 0 Row */}
            <div className="grid-row">
              <div className="qubit-label">
                <span className="qubit-name">Q0</span>
                <span className="qubit-state">|0⟩</span>
              </div>
              <div className="qubit-line"></div>
              {grid.map((step, idx) => {
                const isSelected = selectedCell?.qubit === 0 && selectedCell?.step === idx;
                const isCNOT = step.q0 === 'CNOT';
                return (
                  <div
                    key={idx}
                    className={`grid-cell ${isSelected ? 'selected' : ''} ${step.q0 ? 'has-gate' : ''} ${isCNOT ? 'cnot-control' : ''}`}
                    onClick={() => handleCellClick(0, idx)}
                  >
                    {step.q0 && !isCNOT && <div className="gate-badge">{getGateBadgeLabel(step.q0)}</div>}
                    {isCNOT && <div className="gate-badge cnot-ctrl-dot">●</div>}
                  </div>
                );
              })}
            </div>

            {/* Link line for CNOT */}
            <div className="cnot-connections-layer">
              <div className="row-label-placeholder"></div>
              {grid.map((step, idx) => {
                const isCNOT = step.q0 === 'CNOT';
                return (
                  <div key={idx} className="cnot-connection-cell">
                    {isCNOT && <div className="cnot-bridge-line"></div>}
                  </div>
                );
              })}
            </div>

            {/* Qubit 1 Row */}
            <div className="grid-row">
              <div className="qubit-label">
                <span className="qubit-name">Q1</span>
                <span className="qubit-state">|0⟩</span>
              </div>
              <div className="qubit-line"></div>
              {grid.map((step, idx) => {
                const isSelected = selectedCell?.qubit === 1 && selectedCell?.step === idx;
                const isCNOT = step.q1 === 'CNOT';
                return (
                  <div
                    key={idx}
                    className={`grid-cell ${isSelected ? 'selected' : ''} ${step.q1 ? 'has-gate' : ''} ${isCNOT ? 'cnot-target' : ''}`}
                    onClick={() => handleCellClick(1, idx)}
                  >
                    {step.q1 && !isCNOT && <div className="gate-badge">{getGateBadgeLabel(step.q1)}</div>}
                    {isCNOT && <div className="gate-badge cnot-tgt-plus">⊕</div>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cell Gate Selector Popup */}
          {selectedCell && (
            <div className="gate-selector-popup">
              {isSelectingPhase ? (
                <>
                  <h4>Set Phase Angle for Rφ Gate</h4>
                  <div className="phase-slider-container" style={{ margin: '1rem 0' }}>
                    <input
                      type="range"
                      min="0"
                      max={Math.PI * 2}
                      step={Math.PI / 12}
                      value={popupPhi}
                      onChange={(e) => setPopupPhi(parseFloat(e.target.value))}
                      className="slider"
                      style={{ width: '100%' }}
                    />
                    <div className="phase-value-display" style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: 'var(--accent-cyan)' }}>
                      Angle: <strong>{((popupPhi * 180) / Math.PI).toFixed(0)}°</strong> ({(popupPhi / Math.PI).toFixed(2)}π rad)
                    </div>
                  </div>
                  <div className="gate-option-buttons">
                    <button 
                      className="gate-opt-btn" 
                      onClick={() => selectGate({ gate: 'Rφ', params: { phi: popupPhi } })}
                      style={{ background: 'var(--accent-cyan)', color: '#000' }}
                    >
                      Confirm Rφ
                    </button>
                    <button className="gate-clear-btn" onClick={() => setIsSelectingPhase(false)}>Back</button>
                  </div>
                </>
              ) : (
                <>
                  <h4>Select Gate for Q{selectedCell.qubit} at Step {selectedCell.step + 1}</h4>
                  <div className="gate-option-buttons">
                    {['H', 'X', 'Y', 'Z', 'CNOT', 'Rφ'].map((gate) => (
                      <button key={gate} className="gate-opt-btn" onClick={() => selectGate(gate)}>
                        {gate}
                      </button>
                    ))}
                    <button className="gate-clear-btn" onClick={clearCell}>Clear Slot</button>
                    <button className="gate-close-btn" onClick={() => setSelectedCell(null)}>Cancel</button>
                  </div>
                  {selectedCell.qubit === 1 && (
                    <p className="helper-text-popup">Note: Placing CNOT sets Q0 as Control and Q1 as Target.</p>
                  )}
                </>
              )}
            </div>
          )}
          
          {/* Live State Vector Inspector */}
          <div className="live-state-inspector-panel">
            <div className="inspector-header">
              <h3>👁️ Live State Inspector (After Step {inspectedStep + 1})</h3>
              <p className="inspector-desc">Real-time state vector calculation as you build the circuit.</p>
            </div>
            
            <div className="inspector-body">
              <div className="state-formula-box">
                <span className="formula-label">State Vector |ψ⟩ =</span>
                <div className="formula-math-display">
                  {localHistory[inspectedStep] ? formatStateVector(localHistory[inspectedStep]) : '|00⟩'}
                </div>
              </div>
              
              <div className="inspector-visualizers">
                {/* Mini Bloch Spheres */}
                <div className="mini-bloch-section">
                  <h4>Qubit Bloch Projections</h4>
                  <div className="bloch-canvas-row">
                    <div className="bloch-canvas-box">
                      <span className="canvas-label">Q0 Bloch Vector</span>
                      <canvas id="q0-bloch-canvas" className="mini-bloch-canvas" width="140" height="140" />
                    </div>
                    <div className="bloch-canvas-box">
                      <span className="canvas-label">Q1 Bloch Vector</span>
                      <canvas id="q1-bloch-canvas" className="mini-bloch-canvas" width="140" height="140" />
                    </div>
                  </div>
                </div>
                
                {/* Step Probabilities breakdown */}
                <div className="step-probs-section">
                  <h4>State Probabilities</h4>
                  <div className="mini-probs-chart">
                    {localHistory[inspectedStep] && (() => {
                      const state = localHistory[inspectedStep];
                      const probs = [
                        state[0].real**2 + state[0].imag**2,
                        state[1].real**2 + state[1].imag**2,
                        state[2].real**2 + state[2].imag**2,
                        state[3].real**2 + state[3].imag**2,
                      ];
                      return ['00', '01', '10', '11'].map((basis, idx) => (
                        <div key={basis} className="mini-chart-bar-row">
                          <span className="mini-state-label">|{basis}⟩</span>
                          <div className="mini-bar-wrapper">
                            <div
                              className="mini-bar-filled"
                              style={{ width: `${probs[idx] * 100}%` }}
                            ></div>
                          </div>
                          <span className="mini-percentage-label">{(probs[idx] * 100).toFixed(0)}%</span>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Results / Simulator Panel */}
        <div className="results-panel">
          <h3>Simulation Results</h3>
          
          <CircuitAnalytics gates={getGatesArrayFromGrid()} />
          {results ? (
            <div className="results-content animate-fade-in">
              <div className="probs-container">
                <h4>State Probabilities</h4>
                <div className="histogram-chart">
                  {Object.entries({
                    '00': results.probabilities?.[0] ?? 0,
                    '01': results.probabilities?.[1] ?? 0,
                    '10': results.probabilities?.[2] ?? 0,
                    '11': results.probabilities?.[3] ?? 0,
                  }).map(([state, prob]) => (
                    <div key={state} className="chart-bar-row">
                      <span className="state-label">|{state}⟩</span>
                      <div className="bar-wrapper">
                        <div
                          className="bar-filled"
                          style={{ width: `${prob * 100}%` }}
                        ></div>
                      </div>
                      <span className="percentage-label">{(prob * 100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {results.measurements && (
                <div className="shots-container">
                  <h4>Simulated Measurement Shots (100 runs)</h4>
                  <div className="shot-distribution-list">
                    {(() => {
                      const counts = { '00': 0, '01': 0, '10': 0, '11': 0 };
                      results.measurements.forEach((val) => {
                        const stateStr = val.toString(2).padStart(2, '0');
                        counts[stateStr] = (counts[stateStr] || 0) + 1;
                      });
                      return Object.entries(counts).map(([state, count]) => (
                        <div key={state} className="shot-stat-pill">
                          <span className="state-pill-name">|{state}⟩</span>
                          <span className="state-pill-value">{count} shots</span>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="empty-results">
              <p>Click "Run Simulation" above to execute this quantum circuit schematic on the backend.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
