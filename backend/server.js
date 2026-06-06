// backend/server.js
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// ===== IN-MEMORY MONGODB MOCK =====
const database = {
  users: [],
  circuits: []
};

class MockModel {
  constructor(data) {
    Object.assign(this, data);
    if (!this._id) {
      this._id = Math.random().toString(36).substring(2, 9);
    }
    if (!this.createdAt) this.createdAt = new Date();
    if (!this.updatedAt) this.updatedAt = new Date();
  }

  async save() {
    const coll = this.constructor.collection;
    const idx = coll.findIndex(item => item._id.toString() === this._id.toString());
    if (idx >= 0) {
      coll[idx] = this;
    } else {
      coll.push(this);
    }
    return this;
  }
}

class MockUser extends MockModel {
  static collection = database.users;

  static async findOne(query) {
    return this.collection.find(item => {
      for (let key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    }) || null;
  }
}

class MockCircuit extends MockModel {
  static collection = database.circuits;

  static async find(query) {
    return this.collection.filter(item => {
      for (let key in query) {
        const itemVal = item[key] ? item[key].toString() : null;
        const queryVal = query[key] ? query[key].toString() : null;
        if (itemVal !== queryVal) return false;
      }
      return true;
    });
  }

  static async findById(id) {
    return this.collection.find(item => item._id.toString() === id.toString()) || null;
  }

  static async findByIdAndDelete(id) {
    const idx = this.collection.findIndex(item => item._id.toString() === id.toString());
    if (idx >= 0) {
      const deleted = this.collection[idx];
      this.collection.splice(idx, 1);
      return deleted;
    }
    return null;
  }
}

const mongoose = {
  connect: async (uri, options) => {
    console.log("Connected to in-memory Mock MongoDB database! 🚀");
  },
  Schema: class {
    constructor(obj) {
      this.obj = obj;
    }
    static Types = {
      ObjectId: 'ObjectId'
    };
  },
  model: (name, schema) => {
    if (name === 'User') return MockUser;
    if (name === 'Circuit') return MockCircuit;
  }
};
mongoose.Schema.Types = {
  ObjectId: 'ObjectId'
};

require('dotenv').config();

const app = express();

// ===== MIDDLEWARE =====
app.use(cors());
app.use(express.json());

// ===== DATABASE CONNECTION =====
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/quantum-studio', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// ===== MODELS =====
const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const circuitSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: String,
  description: String,
  gates: [{ gate: String, qubit: Number, params: Object }],
  measurements: Number,
  resultData: Object,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const User = mongoose.model('User', userSchema);
const Circuit = mongoose.model('Circuit', circuitSchema);

// ===== QUANTUM COMPUTATION ENGINE =====
class QuantumComputer {
  // Complex number operations
  static complexMult(a, b) {
    return {
      real: a.real * b.real - a.imag * b.imag,
      imag: a.real * b.imag + a.imag * b.real,
    };
  }

  static complexAdd(a, b) {
    return {
      real: a.real + b.real,
      imag: a.imag + b.imag,
    };
  }

  static complexMagnitude(c) {
    return Math.sqrt(c.real ** 2 + c.imag ** 2);
  }

  // State vector representation
  static initializeState(numQubits) {
    const size = Math.pow(2, numQubits);
    const state = Array(size).fill({ real: 0, imag: 0 });
    state[0] = { real: 1, imag: 0 }; // |0...0⟩
    return state;
  }

  // Quantum Gates
  static hadamardGate() {
    const h = 1 / Math.sqrt(2);
    return [
      [{ real: h, imag: 0 }, { real: h, imag: 0 }],
      [{ real: h, imag: 0 }, { real: -h, imag: 0 }],
    ];
  }

  static pauliX() {
    return [
      [{ real: 0, imag: 0 }, { real: 1, imag: 0 }],
      [{ real: 1, imag: 0 }, { real: 0, imag: 0 }],
    ];
  }

  static pauliY() {
    return [
      [{ real: 0, imag: 0 }, { real: 0, imag: -1 }],
      [{ real: 0, imag: 1 }, { real: 0, imag: 0 }],
    ];
  }

  static pauliZ() {
    return [
      [{ real: 1, imag: 0 }, { real: 0, imag: 0 }],
      [{ real: 0, imag: 0 }, { real: -1, imag: 0 }],
    ];
  }

  static phaseGate(theta) {
    return [
      [{ real: 1, imag: 0 }, { real: 0, imag: 0 }],
      [{ real: 0, imag: 0 }, { real: Math.cos(theta), imag: Math.sin(theta) }],
    ];
  }

  // Apply single-qubit gate
  static applySingleQubitGate(state, gate, targetQubit, numQubits) {
    const newState = state.map(() => ({ real: 0, imag: 0 }));

    for (let i = 0; i < state.length; i++) {
      const bit = (i >> targetQubit) & 1;

      for (let g = 0; g < 2; g++) {
        const j = (i & ~(1 << targetQubit)) | (g << targetQubit);
        
        const product = this.complexMult(gate[g][bit], state[i]);
        newState[j] = this.complexAdd(newState[j], product);
      }
    }

    return newState;
  }

  // CNOT gate (2-qubit entanglement)
  static applyCNOT(state, controlQubit, targetQubit, numQubits) {
    const newState = [...state];

    for (let i = 0; i < state.length; i++) {
      const controlBit = (i >> controlQubit) & 1;
      const targetBit = (i >> targetQubit) & 1;

      if (controlBit === 1 && targetBit === 0) {
        const j = i ^ (1 << targetQubit); // Flip target bit
        const temp = newState[i];
        newState[i] = newState[j];
        newState[j] = temp;
      }
    }

    return newState;
  }

  // Measure qubit
  static measure(state, qubit, numQubits) {
    let prob0 = 0;

    for (let i = 0; i < state.length; i++) {
      if (((i >> qubit) & 1) === 0) {
        const mag = this.complexMagnitude(state[i]);
        prob0 += mag ** 2;
      }
    }

    return Math.random() < prob0 ? 0 : 1;
  }

  // Get probabilities for all basis states
  static getProbabilities(state) {
    return state.map((amplitude) => {
      const mag = this.complexMagnitude(amplitude);
      return mag ** 2;
    });
  }

  // Simulate measurement multiple times
  static simulateMeasurements(state, numMeasurements = 100) {
    const measurements = [];
    for (let i = 0; i < numMeasurements; i++) {
      let result = 0;
      for (let qubit = 0; qubit < Math.log2(state.length); qubit++) {
        result |= this.measure(state, qubit, Math.log2(state.length)) << qubit;
      }
      measurements.push(result);
    }
    return measurements;
  }
}

// ===== AUTHENTICATION MIDDLEWARE =====
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, process.env.JWT_SECRET || 'secret_key', (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// ===== ROUTES =====

// Auth endpoints
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      username,
      email,
      password: hashedPassword,
    });

    await user.save();

    const token = jwt.sign({ id: user._id, username }, process.env.JWT_SECRET || 'secret_key');
    res.json({ token, user: { id: user._id, username, email } });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(401).json({ error: 'Invalid password' });

    const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET || 'secret_key');
    res.json({ token, user: { id: user._id, username: user.username, email } });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Quantum computation endpoints
app.post('/api/quantum/bloch-sphere', (req, res) => {
  const { theta, phi } = req.body;

  const alpha = { real: Math.cos(theta / 2), imag: 0 };
  const beta = {
    real: Math.sin(theta / 2) * Math.cos(phi),
    imag: Math.sin(theta / 2) * Math.sin(phi),
  };

  const p0 = Math.cos(theta / 2) ** 2;
  const p1 = Math.sin(theta / 2) ** 2;

  res.json({
    state: { alpha, beta },
    probabilities: { p0, p1 },
  });
});

app.post('/api/quantum/apply-gate', (req, res) => {
  try {
    const { gateType, theta, phi, numQubits = 1 } = req.body;

    let state = QuantumComputer.initializeState(numQubits);
    let gate;

    switch (gateType) {
      case 'H':
        gate = QuantumComputer.hadamardGate();
        break;
      case 'X':
        gate = QuantumComputer.pauliX();
        break;
      case 'Y':
        gate = QuantumComputer.pauliY();
        break;
      case 'Z':
        gate = QuantumComputer.pauliZ();
        break;
      case 'Phase':
        gate = QuantumComputer.phaseGate(phi);
        break;
      default:
        return res.status(400).json({ error: 'Unknown gate' });
    }

    state = QuantumComputer.applySingleQubitGate(state, gate, 0, numQubits);
    const probs = QuantumComputer.getProbabilities(state);

    res.json({ state, probabilities: probs });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/quantum/bell-state', (req, res) => {
  try {
    let state = QuantumComputer.initializeState(2);

    // Apply Hadamard to first qubit
    state = QuantumComputer.applySingleQubitGate(
      state,
      QuantumComputer.hadamardGate(),
      0,
      2
    );

    // Apply CNOT
    state = QuantumComputer.applyCNOT(state, 0, 1, 2);

    const probs = QuantumComputer.getProbabilities(state);

    res.json({
      name: 'Bell State |Φ⁺⟩',
      state,
      probabilities: probs,
      description: '(1/√2)(|00⟩ + |11⟩)',
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/quantum/grover-search', (req, res) => {
  try {
    const { target, databaseSize = 4, iterations = 1 } = req.body;

    const numQubits = Math.ceil(Math.log2(databaseSize));
    let state = QuantumComputer.initializeState(numQubits);

    // Initialize superposition
    const h = 1 / Math.sqrt(databaseSize);
    for (let i = 0; i < state.length; i++) {
      state[i] = { real: h, imag: 0 };
    }

    // Grover iterations
    for (let iter = 0; iter < iterations; iter++) {
      // Oracle: mark target
      state[target] = {
        real: -state[target].real,
        imag: -state[target].imag,
      };

      // Diffusion operator (simplified)
      const avgAmp = state.reduce((sum, amp) => sum + QuantumComputer.complexMagnitude(amp), 0) / state.length;
      state = state.map((amp) => ({
        real: 2 * avgAmp * (amp.real / QuantumComputer.complexMagnitude(amp)) - amp.real,
        imag: 2 * avgAmp * (amp.imag / QuantumComputer.complexMagnitude(amp)) - amp.imag,
      }));
    }

    const probs = QuantumComputer.getProbabilities(state);

    res.json({
      algorithm: "Grover's Search",
      target,
      probabilities: probs,
      iterations,
      maxProbabilityIndex: probs.indexOf(Math.max(...probs)),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/quantum/measure', (req, res) => {
  try {
    const { state: stateData, measurements = 100 } = req.body;

    const state = stateData.map((s) => ({ real: s.real, imag: s.imag }));
    const results = QuantumComputer.simulateMeasurements(state, measurements);

    const histogram = {};
    results.forEach((result) => {
      histogram[result] = (histogram[result] || 0) + 1;
    });

    res.json({
      measurements: results.length,
      histogram,
      distribution: Object.entries(histogram).map(([state, count]) => ({
        state,
        count,
        percentage: (count / results.length) * 100,
      })),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Circuit management endpoints
app.post('/api/circuits', authenticateToken, async (req, res) => {
  try {
    const { name, description, gates } = req.body;

    const circuit = new Circuit({
      userId: req.user.id,
      name,
      description,
      gates,
    });

    await circuit.save();
    res.json(circuit);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/circuits', authenticateToken, async (req, res) => {
  try {
    const circuits = await Circuit.find({ userId: req.user.id });
    res.json(circuits);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/circuits/:id', authenticateToken, async (req, res) => {
  try {
    const circuit = await Circuit.findById(req.params.id);
    if (!circuit) return res.status(404).json({ error: 'Circuit not found' });
    if (circuit.userId.toString() !== req.user.id) return res.status(403).json({ error: 'Unauthorized' });

    res.json(circuit);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/circuits/:id', authenticateToken, async (req, res) => {
  try {
    const circuit = await Circuit.findById(req.params.id);
    if (!circuit) return res.status(404).json({ error: 'Circuit not found' });
    if (circuit.userId.toString() !== req.user.id) return res.status(403).json({ error: 'Unauthorized' });

    circuit.name = req.body.name || circuit.name;
    circuit.description = req.body.description || circuit.description;
    circuit.gates = req.body.gates || circuit.gates;
    circuit.updatedAt = Date.now();

    await circuit.save();
    res.json(circuit);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/circuits/:id', authenticateToken, async (req, res) => {
  try {
    const circuit = await Circuit.findById(req.params.id);
    if (!circuit) return res.status(404).json({ error: 'Circuit not found' });
    if (circuit.userId.toString() !== req.user.id) return res.status(403).json({ error: 'Unauthorized' });

    await Circuit.findByIdAndDelete(req.params.id);
    res.json({ message: 'Circuit deleted' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/circuits/:id/execute', authenticateToken, async (req, res) => {
  try {
    const circuit = await Circuit.findById(req.params.id);
    if (!circuit) return res.status(404).json({ error: 'Circuit not found' });

    // Execute circuit gates and return results
    let state = QuantumComputer.initializeState(2);

    (circuit.gates || []).forEach((g) => {
      const { gate, qubit = 0, params } = g;
      switch (gate) {
        case 'H':
          state = QuantumComputer.applySingleQubitGate(state, QuantumComputer.hadamardGate(), qubit, 2);
          break;
        case 'X':
          state = QuantumComputer.applySingleQubitGate(state, QuantumComputer.pauliX(), qubit, 2);
          break;
        case 'Y':
          state = QuantumComputer.applySingleQubitGate(state, QuantumComputer.pauliY(), qubit, 2);
          break;
        case 'Z':
          state = QuantumComputer.applySingleQubitGate(state, QuantumComputer.pauliZ(), qubit, 2);
          break;
        case 'Rφ':
        case 'Phase':
          const phiVal = params?.phi || 0;
          state = QuantumComputer.applySingleQubitGate(state, QuantumComputer.phaseGate(phiVal), qubit, 2);
          break;
        case 'CNOT':
          state = QuantumComputer.applyCNOT(state, 0, 1, 2);
          break;
      }
    });

    const probs = QuantumComputer.getProbabilities(state);
    const measurements = QuantumComputer.simulateMeasurements(state, 100);

    circuit.resultData = { probabilities: probs, measurements };
    await circuit.save();

    res.json({ probabilities: probs, measurements });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'Quantum Studio Backend Running 🚀⚛️' });
});

// ===== START SERVER =====
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Quantum Studio Backend running on port ${PORT}`);
});

module.exports = app;
