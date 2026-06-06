// frontend/src/pages/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/Dashboard.css';
import QuantumTemplates from '../components/QuantumTemplates';
import QuantumHub from '../components/QuantumHub';

export default function Dashboard({ user, apiUrl, token, onEditCircuit }) {
  const [circuits, setCircuits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newCircuit, setNewCircuit] = useState({ name: '', description: '' });
  const [showForm, setShowForm] = useState(false);
  const [loadingTemplate, setLoadingTemplate] = useState(false);

  useEffect(() => {
    fetchCircuits();
  }, []);

  const fetchCircuits = async () => {
    try {
      const response = await axios.get(`${apiUrl}/circuits`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCircuits(response.data);
    } catch (error) {
      console.error('Error fetching circuits:', error);
    } finally {
      setLoading(false);
    }
  };

  const createCircuit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(
        `${apiUrl}/circuits`,
        {
          name: newCircuit.name,
          description: newCircuit.description,
          gates: [],
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setCircuits((prev) => [response.data, ...prev]);
      setNewCircuit({ name: '', description: '' });
      setShowForm(false);
      
      // Proactively navigate to edit the newly created circuit
      if (onEditCircuit) {
        onEditCircuit(response.data._id);
      }
    } catch (error) {
      console.error('Error creating circuit:', error);
    }
  };

  const deleteCircuit = async (id) => {
    try {
      await axios.delete(`${apiUrl}/circuits/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCircuits((prev) => prev.filter((c) => c._id !== id));
    } catch (error) {
      console.error('Error deleting circuit:', error);
    }
  };

  const loadTemplate = async (template) => {
    setLoadingTemplate(true);
    try {
      const response = await axios.post(
        `${apiUrl}/circuits`,
        {
          name: template.name,
          description: `Template: ${template.description}`,
          gates: template.gates,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setCircuits((prev) => [response.data, ...prev]);
      
      // Navigate to edit the newly loaded template
      if (onEditCircuit) {
        onEditCircuit(response.data._id);
      }
    } catch (error) {
      console.error('Error loading template:', error);
      alert('Failed to load template');
    } finally {
      setLoadingTemplate(false);
    }
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Welcome back, {user?.username}! 👋</h2>
        <p>Manage your quantum circuits and explore quantum computing</p>
      </div>

      <QuantumTemplates onLoadTemplate={loadTemplate} />

      <QuantumHub />

      <div className="dashboard-stats">
        <div className="stat-card">
          <span className="stat-icon">📊</span>
          <div>
            <p className="stat-label">Total Circuits</p>
            <p className="stat-value">{circuits.length}</p>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon">⚛️</span>
          <div>
            <p className="stat-label">Quantum Gates Learned</p>
            <p className="stat-value">5</p>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon">🔬</span>
          <div>
            <p className="stat-label">Simulations Run</p>
            <p className="stat-value">12</p>
          </div>
        </div>
      </div>

      <div className="circuits-section">
        <div className="section-header">
          <h3>Your Quantum Circuits</h3>
          <button className="create-btn" onClick={() => setShowForm(!showForm)}>
            + New Circuit
          </button>
        </div>

        {showForm && (
          <form onSubmit={createCircuit} className="create-form">
            <input
              type="text"
              placeholder="Circuit name"
              value={newCircuit.name}
              onChange={(e) =>
                setNewCircuit((prev) => ({ ...prev, name: e.target.value }))
              }
              required
            />
            <textarea
              placeholder="Description (optional)"
              value={newCircuit.description}
              onChange={(e) =>
                setNewCircuit((prev) => ({ ...prev, description: e.target.value }))
              }
            ></textarea>
            <div className="form-buttons">
              <button type="submit" className="btn-primary">
                Create & Edit
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="loading">Loading circuits...</p>
        ) : circuits.length > 0 ? (
          <div className="circuits-grid">
            {circuits.map((circuit) => (
              <div key={circuit._id} className="circuit-card">
                <div className="circuit-header">
                  <h4>{circuit.name}</h4>
                  <button
                    className="delete-btn"
                    onClick={() => deleteCircuit(circuit._id)}
                    title="Delete circuit"
                  >
                    ✕
                  </button>
                </div>
                <p className="circuit-description">{circuit.description}</p>
                <div className="circuit-meta">
                  <span>🔧 {circuit.gates?.length || 0} gates</span>
                  <span>📅 {new Date(circuit.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="circuit-actions">
                  <button 
                    className="btn-edit"
                    onClick={() => onEditCircuit && onEditCircuit(circuit._id)}
                  >
                    Edit Circuit
                  </button>
                  <button 
                    className="btn-run"
                    onClick={() => onEditCircuit && onEditCircuit(circuit._id)}
                  >
                    Run Simulation
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No circuits yet. Create your first quantum circuit!</p>
            <button className="btn-primary" onClick={() => setShowForm(true)}>
              Create Circuit
            </button>
          </div>
        )}
      </div>

      <div className="learning-section">
        <h3>Quick Learning Resources</h3>
        <div className="resource-grid">
          <div className="resource-card">
            <h4>Understanding Superposition</h4>
            <p>Learn how qubits can exist in multiple states simultaneously.</p>
            <button className="btn-small">Explore</button>
          </div>
          <div className="resource-card">
            <h4>Quantum Gates</h4>
            <p>Master Hadamard, Pauli, and CNOT gates with interactive examples.</p>
            <button className="btn-small">Learn</button>
          </div>
          <div className="resource-card">
            <h4>Entanglement</h4>
            <p>Discover "spooky action at a distance" with Bell states.</p>
            <button className="btn-small">Discover</button>
          </div>
          <div className="resource-card">
            <h4>Quantum Algorithms</h4>
            <p>Study Grover's search and Shor's factoring visually.</p>
            <button className="btn-small">Study</button>
          </div>
        </div>
      </div>
    </div>
  );
}
