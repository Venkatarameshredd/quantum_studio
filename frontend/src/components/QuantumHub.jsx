import React from 'react';
import '../styles/QuantumHub.css';
import QuantumAudioPlayer from './QuantumAudioPlayer';

export default function QuantumHub() {
  const hubFeatures = [
    {
      icon: '🎓',
      title: 'Academic Excellence',
      description: 'Learn quantum computing from industry-leading researchers',
    },
    {
      icon: '🔬',
      title: 'Research Lab',
      description: 'Access cutting-edge quantum simulation tools and experiments',
    },
    {
      icon: '🌐',
      title: 'Global Network',
      description: 'Connect with quantum researchers worldwide',
    },
    {
      icon: '💼',
      title: 'Industry Partnership',
      description: 'Collaborate with leading quantum technology companies',
    },
    {
      icon: '📚',
      title: 'Resources',
      description: 'Free courses, tutorials, and quantum computing documentation',
    },
    {
      icon: '🏆',
      title: 'Certification',
      description: 'Earn recognized quantum computing certifications',
    },
  ];

  return (
    <div className="quantum-hub-container">
      <div className="hub-header">
        <div className="hub-logo-section">
          <div className="hub-logo">⚛️</div>
          <div className="hub-branding">
            <h2>Quantum Hub</h2>
            <p className="hub-subtitle">Powered by SRM University, Andhra Pradesh</p>
          </div>
        </div>
        <p className="hub-description">
          Welcome to the premier quantum computing education and research platform. 
          Explore the quantum realm with cutting-edge tools and resources.
        </p>
      </div>

      <QuantumAudioPlayer />

      <div className="hub-features-grid">
        {hubFeatures.map((feature, idx) => (
          <div key={idx} className="hub-feature-card">
            <div className="feature-icon">{feature.icon}</div>
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
          </div>
        ))}
      </div>

      <div className="hub-stats">
        <div className="stat">
          <div className="stat-number">500+</div>
          <div className="stat-label">Active Users</div>
        </div>
        <div className="stat">
          <div className="stat-number">50+</div>
          <div className="stat-label">Quantum Algorithms</div>
        </div>
        <div className="stat">
          <div className="stat-number">100+</div>
          <div className="stat-label">Learning Modules</div>
        </div>
        <div className="stat">
          <div className="stat-number">24/7</div>
          <div className="stat-label">Support Available</div>
        </div>
      </div>

      <div className="hub-cta">
        <h3>Ready to explore quantum computing?</h3>
        <p>Start building quantum circuits and run simulations today!</p>
        <div className="cta-links">
          <a href="#getting-started" className="cta-link primary">Get Started</a>
          <a href="#documentation" className="cta-link secondary">View Documentation</a>
        </div>
      </div>

      {/* Quantum Research & Innovative Partners */}
      <div className="partners-section dashboard-partners">
        <h2>Quantum Research & Innovative Partners</h2>
        <div className="partners-showcase">
          <div className="partner-card main-partner">
            <img src="/quantum_partners.jpg" alt="SRM Quantum Hub Innovative Partners" className="partner-main-img" />
            <div className="partner-card-overlay">
              <h3>SRM Quantum Hub Core Research Team</h3>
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

      <div className="hub-footer-info">
        <div className="footer-section">
          <h4>About SRM University Quantum Hub</h4>
          <p>
            SRM University, Andhra Pradesh is committed to fostering quantum computing education 
            and research. Our Quantum Hub provides students and researchers with state-of-the-art 
            tools to understand and implement quantum algorithms.
          </p>
        </div>
        <div className="footer-section">
          <h4>Contact</h4>
          <p>📧 quantum@srmap.edu.in</p>
          <p>📍 SRM University, Andhra Pradesh, India</p>
          <p>🌐 www.srmap.edu.in/quantum</p>
        </div>
      </div>
    </div>
  );
}
