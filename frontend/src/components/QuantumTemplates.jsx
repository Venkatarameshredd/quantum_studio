import React from 'react';
import '../styles/QuantumTemplates.css';

export default function QuantumTemplates({ onLoadTemplate }) {
  const templates = [
    {
      id: 'bell-state',
      name: 'Bell State (Entanglement)',
      description: 'Creates a maximally entangled state between two qubits',
      emoji: '🔗',
      gates: [
        { gate: 'H', qubit: 0, step: 0 },
        { gate: 'CNOT', qubit: 0, step: 1 },
      ],
      difficulty: 'Beginner',
    },
    {
      id: 'deutsch',
      name: "Deutsch's Algorithm",
      description: 'Determines if a function is balanced or constant',
      emoji: '⚖️',
      gates: [
        { gate: 'X', qubit: 1, step: 0 },
        { gate: 'H', qubit: 0, step: 1 },
        { gate: 'H', qubit: 1, step: 1 },
        { gate: 'CNOT', qubit: 0, step: 2 },
        { gate: 'H', qubit: 0, step: 3 },
      ],
      difficulty: 'Intermediate',
    },
    {
      id: 'grover-2qubit',
      name: "Grover's Algorithm (2-qubit)",
      description: 'Searches unsorted database with quadratic speedup',
      emoji: '🔍',
      gates: [
        { gate: 'H', qubit: 0, step: 0 },
        { gate: 'H', qubit: 1, step: 0 },
        { gate: 'Z', qubit: 0, step: 1 },
        { gate: 'Z', qubit: 1, step: 1 },
        { gate: 'CNOT', qubit: 0, step: 2 },
        { gate: 'H', qubit: 0, step: 3 },
        { gate: 'H', qubit: 1, step: 3 },
      ],
      difficulty: 'Advanced',
    },
    {
      id: 'ghz-state',
      name: 'GHZ State (3-qubit)',
      description: 'Maximally entangled state of three qubits',
      emoji: '👻',
      gates: [
        { gate: 'H', qubit: 0, step: 0 },
        { gate: 'CNOT', qubit: 0, step: 1 },
        { gate: 'CNOT', qubit: 0, step: 2 },
      ],
      difficulty: 'Intermediate',
    },
    {
      id: 'teleportation',
      name: 'Quantum Teleportation',
      description: 'Teleports quantum state from one qubit to another',
      emoji: '📡',
      gates: [
        { gate: 'H', qubit: 0, step: 0 },
        { gate: 'CNOT', qubit: 0, step: 1 },
        { gate: 'X', qubit: 0, step: 2 },
        { gate: 'H', qubit: 0, step: 3 },
      ],
      difficulty: 'Advanced',
    },
    {
      id: 'superposition',
      name: 'Simple Superposition',
      description: 'Basic superposition state using Hadamard gates',
      emoji: '🌊',
      gates: [
        { gate: 'H', qubit: 0, step: 0 },
        { gate: 'H', qubit: 1, step: 0 },
      ],
      difficulty: 'Beginner',
    },
  ];

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'Beginner':
        return '#10b981';
      case 'Intermediate':
        return '#f59e0b';
      case 'Advanced':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  return (
    <div className="templates-container">
      <div className="templates-header">
        <h3>📚 Quantum Circuit Templates</h3>
        <p>Load pre-built quantum algorithms and explore</p>
      </div>
      <div className="templates-grid">
        {templates.map((template) => (
          <div key={template.id} className="template-card">
            <div className="template-icon">{template.emoji}</div>
            <h4>{template.name}</h4>
            <p className="template-description">{template.description}</p>
            <div className="template-meta">
              <span
                className="difficulty-badge"
                style={{ backgroundColor: getDifficultyColor(template.difficulty) }}
              >
                {template.difficulty}
              </span>
              <span className="gate-count">{template.gates.length} gates</span>
            </div>
            <button
              className="load-btn"
              onClick={() => onLoadTemplate(template)}
            >
              Load Template
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
