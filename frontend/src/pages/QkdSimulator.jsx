// frontend/src/pages/QkdSimulator.jsx
import React, { useState } from 'react';
import '../styles/QkdSimulator.css';

export default function QkdSimulator() {
  const [activeStep, setActiveStep] = useState(1);
  const [eveEnabled, setEveEnabled] = useState(false);
  const [numBits, setNumBits] = useState(10);
  
  // Alice states
  const [aliceBits, setAliceBits] = useState([]);
  const [aliceBases, setAliceBases] = useState([]);
  const [alicePolarizations, setAlicePolarizations] = useState([]);
  
  // Eve states (if active)
  const [eveBases, setEveBases] = useState([]);
  const [eveResults, setEveResults] = useState([]);
  
  // Bob states
  const [bobBases, setBobBases] = useState([]);
  const [bobResults, setBobResults] = useState([]);
  
  // Analysis states
  const [siftedKeys, setSiftedKeys] = useState(null); // { aliceSifted, bobSifted, matchingBases }
  const [qber, setQber] = useState(0);
  const [isKeySecure, setIsKeySecure] = useState(false);

  // Generate Alice's initial state
  const runAliceSetup = () => {
    const bits = [];
    const bases = [];
    const polarizations = [];
    
    for (let i = 0; i < numBits; i++) {
      const bit = Math.random() < 0.5 ? 0 : 1;
      const basis = Math.random() < 0.5 ? '+' : '×';
      bits.push(bit);
      bases.push(basis);
      
      // Determine polarization:
      // + basis: 0 -> Horizontal (→), 1 -> Vertical (↑)
      // × basis: 0 -> Diagonal 45° (↗), 1 -> Diagonal 135° (↖)
      let polar = '';
      if (basis === '+') {
        polar = bit === 0 ? '→' : '↑';
      } else {
        polar = bit === 0 ? '↗' : '↖';
      }
      polarizations.push(polar);
    }
    
    setAliceBits(bits);
    setAliceBases(bases);
    setAlicePolarizations(polarizations);
    
    // Reset subsequent steps
    setEveBases([]);
    setEveResults([]);
    setBobBases([]);
    setBobResults([]);
    setSiftedKeys(null);
    
    setActiveStep(2);
  };

  // Run Eve's intercept-resend step (if enabled) and Bob's measurements
  const runTransmissionAndMeasurement = () => {
    const eBases = [];
    const eResults = [];
    const bBases = [];
    const bResults = [];
    
    for (let i = 0; i < numBits; i++) {
      let currentPolar = alicePolarizations[i];
      let currentBit = aliceBits[i];
      let currentBasis = aliceBases[i];
      
      // 1. Eve intercepts
      if (eveEnabled) {
        const eveBasis = Math.random() < 0.5 ? '+' : '×';
        eBases.push(eveBasis);
        
        let eveMeasuredBit = 0;
        if (eveBasis === currentBasis) {
          eveMeasuredBit = currentBit;
        } else {
          eveMeasuredBit = Math.random() < 0.5 ? 0 : 1;
        }
        eResults.push(eveMeasuredBit);
        
        // Eve sends a new polarized photon based on her measurement
        currentBasis = eveBasis;
        currentBit = eveMeasuredBit;
        if (eveBasis === '+') {
          currentPolar = eveMeasuredBit === 0 ? '→' : '↑';
        } else {
          currentPolar = eveMeasuredBit === 0 ? '↗' : '↖';
        }
      }
      
      // 2. Bob measures
      const bobBasis = Math.random() < 0.5 ? '+' : '×';
      bBases.push(bobBasis);
      
      let bobMeasuredBit = 0;
      if (bobBasis === currentBasis) {
        bobMeasuredBit = currentBit;
      } else {
        bobMeasuredBit = Math.random() < 0.5 ? 0 : 1;
      }
      bResults.push(bobMeasuredBit);
    }
    
    setEveBases(eBases);
    setEveResults(eResults);
    setBobBases(bBases);
    setBobResults(bResults);
    
    setActiveStep(3);
  };

  // Perform Sifting step
  const runKeySifting = () => {
    const aliceSifted = [];
    const bobSifted = [];
    const matchingBases = [];
    
    for (let i = 0; i < numBits; i++) {
      const isMatch = aliceBases[i] === bobBases[i];
      matchingBases.push(isMatch);
      if (isMatch) {
        aliceSifted.push(aliceBits[i]);
        bobSifted.push(bobResults[i]);
      }
    }
    
    setSiftedKeys({ aliceSifted, bobSifted, matchingBases });
    setActiveStep(4);
  };

  // Analyze errors to detect Eve
  const runSecurityAnalysis = () => {
    if (!siftedKeys || siftedKeys.aliceSifted.length === 0) return;
    
    const { aliceSifted, bobSifted } = siftedKeys;
    let errors = 0;
    
    for (let i = 0; i < aliceSifted.length; i++) {
      if (aliceSifted[i] !== bobSifted[i]) {
        errors++;
      }
    }
    
    const calculatedQber = (errors / aliceSifted.length) * 100;
    setQber(calculatedQber);
    setIsKeySecure(calculatedQber === 0);
    
    setActiveStep(5);
  };

  const resetAll = () => {
    setAliceBits([]);
    setAliceBases([]);
    setAlicePolarizations([]);
    setEveBases([]);
    setEveResults([]);
    setBobBases([]);
    setBobResults([]);
    setSiftedKeys(null);
    setQber(0);
    setIsKeySecure(false);
    setActiveStep(1);
  };

  return (
    <div className="qkd-simulator-page animate-fade-in">
      <div className="qkd-header">
        <h2 className="glow-text">🔐 Quantum Key Distribution (BB84)</h2>
        <p className="qkd-sub">Simulate secure communication using the fundamental laws of quantum physics.</p>
      </div>

      {/* Protocol Step Indicator */}
      <div className="qkd-steps-timeline">
        {[
          { num: 1, label: 'Alice Setup' },
          { num: 2, label: 'Quantum Transmission' },
          { num: 3, label: 'Bob Measurement' },
          { num: 4, label: 'Sifting Bases' },
          { num: 5, label: 'Security Analysis' }
        ].map((s) => (
          <div key={s.num} className={`timeline-node ${activeStep >= s.num ? 'active' : ''} ${activeStep === s.num ? 'current' : ''}`}>
            <div className="node-number">{s.num}</div>
            <div className="node-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="qkd-content-grid">
        {/* Step controls panel */}
        <div className="qkd-controls-panel card-glass">
          <h3>Interactive Protocol Wizard</h3>
          <p className="wizard-instructions">
            {activeStep === 1 && "Start by choosing the key length and setting up Alice's random state."}
            {activeStep === 2 && "Choose whether Eve (an eavesdropper) intercepts the quantum channel, then transmit the photons."}
            {activeStep === 3 && "Bob has measured the photons. Proceed to share and sift bases publicly."}
            {activeStep === 4 && "Alice and Bob publicly compare bases. Discard bits where bases did not match."}
            {activeStep === 5 && "Analyze the error rate (QBER) to verify if the key was compromised by an eavesdropper."}
          </p>

          <div className="wizard-controls">
            {activeStep === 1 && (
              <div className="setup-options">
                <div className="input-group-qkd">
                  <label>Bit Sequence Length:</label>
                  <select value={numBits} onChange={(e) => setNumBits(parseInt(e.target.value))}>
                    <option value={8}>8 Qubits</option>
                    <option value={10}>10 Qubits</option>
                    <option value={12}>12 Qubits</option>
                  </select>
                </div>
                <button className="qkd-primary-btn" onClick={runAliceSetup}>
                  Generate Alice's Qubits ⚛️
                </button>
              </div>
            )}

            {activeStep === 2 && (
              <div className="transmission-options">
                <div className="eve-toggle-container">
                  <label className="toggle-switch">
                    <input 
                      type="checkbox" 
                      checked={eveEnabled} 
                      onChange={(e) => setEveEnabled(e.target.checked)} 
                    />
                    <span className="slider-toggle"></span>
                  </label>
                  <span className={`eve-status-text ${eveEnabled ? 'warning' : 'safe'}`}>
                    {eveEnabled ? '😈 Eavesdropping Active (Eve Intercepting)' : '🛡️ Channel Secure (No Eavesdropper)'}
                  </span>
                </div>
                
                <div className="laser-beam-animation-box">
                  <div className={`laser-source ${activeStep >= 2 ? 'firing' : ''}`}>A</div>
                  <div className={`laser-path ${eveEnabled ? 'interrupted' : ''} firing`}>
                    <div className="photon-particle">⚛️</div>
                  </div>
                  {eveEnabled && <div className="laser-eve firing">E</div>}
                  <div className="laser-target">B</div>
                </div>

                <button className="qkd-primary-btn" onClick={runTransmissionAndMeasurement}>
                  Transmit & Measure 🚀
                </button>
              </div>
            )}

            {activeStep === 3 && (
              <button className="qkd-primary-btn" onClick={runKeySifting}>
                Sift Bases (Compare Bases) ⚖️
              </button>
            )}

            {activeStep === 4 && (
              <button className="qkd-primary-btn" onClick={runSecurityAnalysis}>
                Calculate QBER & Analyze 🛡️
              </button>
            )}

            {activeStep === 5 && (
              <div className="result-summary-box">
                <div className={`security-badge ${isKeySecure ? 'secure' : 'compromised'}`}>
                  {isKeySecure ? '🔒 Key Established (Secure)' : '⚠️ Compromised (Discard Key)'}
                </div>
                <p className="qber-readout">
                  Quantum Bit Error Rate (QBER): <strong>{qber.toFixed(1)}%</strong>
                </p>
                <p className="explanation-text">
                  {isKeySecure 
                    ? "Congratulations! The error rate is 0%, meaning no eavesdropper was active. A secure symmetric key is established."
                    : `Warning: The error rate of ${qber.toFixed(1)}% is above the security threshold. Eve's measurements collapsed the quantum states, introducing detectable errors!`}
                </p>
                <button className="qkd-secondary-btn" onClick={resetAll}>
                  Run Another Simulation 🔄
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Live Data Visualizer Table */}
        <div className="qkd-visualizer-panel card-glass">
          <h3>Quantum State Registry</h3>
          <div className="table-responsive-qkd">
            <table className="qkd-table">
              <thead>
                <tr>
                  <th>Photon Index</th>
                  <th>Alice Bit</th>
                  <th>Alice Basis</th>
                  <th>Polarization</th>
                  {eveEnabled && <th>Eve Basis</th>}
                  {eveEnabled && <th>Eve Bit</th>}
                  <th>Bob Basis</th>
                  <th>Bob Measured</th>
                  {activeStep >= 4 && <th>Basis Match?</th>}
                  {activeStep >= 4 && <th>Sifted Key</th>}
                </tr>
              </thead>
              <tbody>
                {aliceBits.length > 0 ? (
                  aliceBits.map((bit, idx) => {
                    const basisMatch = siftedKeys?.matchingBases[idx];
                    return (
                      <tr key={idx} className={`${basisMatch ? 'match-row' : ''} ${basisMatch === false ? 'discard-row' : ''}`}>
                        <td>#{idx + 1}</td>
                        <td className="font-mono font-bold text-cyan">{bit}</td>
                        <td className="font-mono text-purple">{aliceBases[idx]}</td>
                        <td className="font-mono text-yellow">{alicePolarizations[idx]}</td>
                        {eveEnabled && <td className="font-mono text-red">{eveBases[idx] || '-'}</td>}
                        {eveEnabled && <td className="font-mono text-red">{eveResults[idx] !== undefined ? eveResults[idx] : '-'}</td>}
                        <td className="font-mono text-purple">{bobBases[idx] || '-'}</td>
                        <td className="font-mono font-bold text-cyan">{bobResults[idx] !== undefined ? bobResults[idx] : '-'}</td>
                        {activeStep >= 4 && (
                          <td className="font-bold">
                            {basisMatch ? '✅ Match' : '❌ Discard'}
                          </td>
                        )}
                        {activeStep >= 4 && (
                          <td className="font-mono font-bold text-green">
                            {basisMatch ? bobResults[idx] : '-'}
                          </td>
                        )}
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={eveEnabled ? 10 : 8} className="empty-table-text">
                      No data. Complete step 1 to generate qubits.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
