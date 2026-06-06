import React from 'react';
import '../styles/CircuitAnalytics.css';

export default function CircuitAnalytics({ gates }) {
  // Calculate circuit metrics
  const calculateMetrics = () => {
    if (!gates || gates.length === 0) {
      return {
        totalGates: 0,
        gateTypes: {},
        circuitDepth: 0,
        qubitsUsed: 0,
        estimatedTime: '0 µs',
      };
    }

    // Count gates and types
    let gateTypes = {};
    let maxStep = 0;
    let qubitsUsed = new Set();

    gates.forEach((g) => {
      gateTypes[g.gate] = (gateTypes[g.gate] || 0) + 1;
      maxStep = Math.max(maxStep, g.step || 0);
      if (g.qubit !== undefined) qubitsUsed.add(g.qubit);
    });

    const circuitDepth = maxStep + 1;
    const totalGates = gates.length;

    // Estimate execution time: ~20ns per gate + 100ns overhead
    const estimatedTime = totalGates * 20 + 100;

    return {
      totalGates,
      gateTypes,
      circuitDepth,
      qubitsUsed: qubitsUsed.size,
      estimatedTime: estimatedTime > 1000 ? `${(estimatedTime / 1000).toFixed(2)} µs` : `${estimatedTime} ns`,
    };
  };

  const metrics = calculateMetrics();

  const getGateColor = (gateType) => {
    const colors = {
      H: '#3b82f6',
      X: '#ef4444',
      Y: '#8b5cf6',
      Z: '#ec4899',
      CNOT: '#10b981',
      T: '#f59e0b',
      S: '#06b6d4',
    };
    return colors[gateType] || '#6b7280';
  };

  return (
    <div className="analytics-container">
      <h3>📊 Circuit Analytics</h3>
      
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-value">{metrics.totalGates}</div>
          <div className="metric-label">Total Gates</div>
        </div>
        <div className="metric-card">
          <div className="metric-value">{metrics.circuitDepth}</div>
          <div className="metric-label">Circuit Depth</div>
        </div>
        <div className="metric-card">
          <div className="metric-value">{metrics.qubitsUsed}</div>
          <div className="metric-label">Qubits Used</div>
        </div>
        <div className="metric-card">
          <div className="metric-value">{metrics.estimatedTime}</div>
          <div className="metric-label">Est. Time</div>
        </div>
      </div>

      {Object.keys(metrics.gateTypes).length > 0 && (
        <div className="gate-breakdown">
          <h4>Gate Breakdown</h4>
          <div className="gate-list">
            {Object.entries(metrics.gateTypes).map(([gate, count]) => (
              <div key={gate} className="gate-item">
                <div className="gate-info">
                  <span className="gate-name" style={{ color: getGateColor(gate) }}>
                    {gate}
                  </span>
                  <span className="gate-count-text">{count}x</span>
                </div>
                <div className="gate-bar">
                  <div
                    className="gate-bar-fill"
                    style={{
                      width: `${(count / metrics.totalGates) * 100}%`,
                      backgroundColor: getGateColor(gate),
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
