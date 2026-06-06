import React from 'react';
import '../styles/Owner.css';

export default function Owner() {
  return (
    <div className="owner-container">
      <div className="owner-content">
        {/* Owner Photo */}
        <div className="owner-photo-section">
          <div className="photo-frame">
            <img src="/owner-photo.jpg" alt="Owner" className="owner-photo" />
            <div className="photo-badge">Owner & Founder</div>
          </div>
        </div>

        {/* Owner Info */}
        <div className="owner-info-section">
          <h1 className="owner-name">Madhira Venkata Ramesh Reddy</h1>
          <p className="owner-title">Quantum Researcher</p>
          
          <div className="owner-bio">
            <p>
              I am a researcher of Quantum computing, passionate about making something new. 
              I love exploring new technologies and innovative ideas. I'm on a mission to set up 
              a new startup with groundbreaking quantum computing solutions.
            </p>
          </div>

          {/* Stats */}
          <div className="owner-stats">
            <div className="stat-card">
              <div className="stat-value">∞</div>
              <div className="stat-label">Vision</div>
              <div className="stat-desc">Limitless Possibilities</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">🚀</div>
              <div className="stat-label">Mission</div>
              <div className="stat-desc">Quantum Innovation</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">💡</div>
              <div className="stat-label">Focus</div>
              <div className="stat-desc">New Technologies</div>
            </div>
          </div>

          {/* Core Values */}
          <div className="core-values">
            <h3>Core Values</h3>
            <div className="values-grid">
              <div className="value-item">
                <div className="value-icon">🔬</div>
                <div className="value-name">Research</div>
                <p>Deep dive into quantum computing principles and applications</p>
              </div>
              <div className="value-item">
                <div className="value-icon">💻</div>
                <div className="value-name">Innovation</div>
                <p>Building cutting-edge solutions for quantum challenges</p>
              </div>
              <div className="value-item">
                <div className="value-icon">🌍</div>
                <div className="value-name">Global Impact</div>
                <p>Creating technology that transforms industries worldwide</p>
              </div>
              <div className="value-item">
                <div className="value-icon">📚</div>
                <div className="value-name">Education</div>
                <p>Sharing knowledge and inspiring the next generation</p>
              </div>
            </div>
          </div>

          {/* Startup Vision */}
          <div className="startup-vision">
            <h3>Startup Vision</h3>
            <p>
              Building a quantum computing research and development startup that focuses on 
              practical applications of quantum algorithms in real-world industries. Our goal is 
              to make quantum computing accessible and transformative.
            </p>
          </div>

          {/* Contact */}
          <div className="owner-contact">
            <h3>Get in Touch</h3>
            <div className="contact-links">
              <a href="mailto:contact@quantumstudio.com" className="contact-link">
                📧 Email
              </a>
              <a href="#" className="contact-link">
                💼 LinkedIn
              </a>
              <a href="#" className="contact-link">
                🐙 GitHub
              </a>
              <a href="#" className="contact-link">
                🐦 Twitter
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
