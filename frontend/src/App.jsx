import { useState, useEffect } from 'react'
import axios from 'axios'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend, ScatterChart, Scatter, ZAxis, ReferenceLine } from 'recharts'
import './App.css'

const API_BASE = 'http://localhost:5000'

// Position Visualization Component
function PositionGrid({ userX, userY, beamIndex }) {
  const gridSize = 300
  const scale = gridSize / 100 // Convert 0-100m to pixels

  // Base station at center (50, 50)
  const bsX = 50 * scale
  const bsY = gridSize - (50 * scale) // Flip Y for canvas coordinates

  // User position
  const userPosX = userX * scale
  const userPosY = gridSize - (userY * scale)

  // Calculate beam direction (32 beams, each 11.25 degrees)
  const beamAngle = beamIndex !== null ? (beamIndex * 11.25 - 90) * (Math.PI / 180) : null
  const beamLength = 120

  return (
    <div className="position-grid-container">
      <svg width={gridSize} height={gridSize} className="position-grid">
        {/* Grid background */}
        <defs>
          <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(0, 212, 255, 0.15)" strokeWidth="0.5" />
          </pattern>
          <radialGradient id="bsGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00d4ff" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#00d4ff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="userGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00ff9f" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#00ff9f" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="beamGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#ff6b35" />
          </linearGradient>
        </defs>

        <rect width="100%" height="100%" fill="#0f0f1a" />
        <rect width="100%" height="100%" fill="url(#grid)" />

        {/* Beam direction indicator */}
        {beamAngle !== null && (
          <>
            {/* Beam cone */}
            <path
              d={`M ${bsX} ${bsY} 
                  L ${bsX + beamLength * Math.cos(beamAngle - 0.12)} ${bsY + beamLength * Math.sin(beamAngle - 0.12)}
                  A ${beamLength} ${beamLength} 0 0 1 ${bsX + beamLength * Math.cos(beamAngle + 0.12)} ${bsY + beamLength * Math.sin(beamAngle + 0.12)}
                  Z`}
              fill="rgba(168, 85, 247, 0.25)"
              stroke="url(#beamGrad)"
              strokeWidth="2"
            />
            {/* Main beam line */}
            <line
              x1={bsX}
              y1={bsY}
              x2={bsX + beamLength * Math.cos(beamAngle)}
              y2={bsY + beamLength * Math.sin(beamAngle)}
              stroke="#a855f7"
              strokeWidth="2"
              strokeDasharray="6,4"
              style={{ filter: 'drop-shadow(0 0 6px #a855f7)' }}
            />
          </>
        )}

        {/* Connection line */}
        <line
          x1={bsX}
          y1={bsY}
          x2={userPosX}
          y2={userPosY}
          stroke="#00d4ff"
          strokeWidth="1.5"
          strokeDasharray="4,4"
          opacity="0.6"
          style={{ filter: 'drop-shadow(0 0 4px #00d4ff)' }}
        />

        {/* Base Station */}
        <circle cx={bsX} cy={bsY} r="28" fill="url(#bsGlow)" />
        <circle cx={bsX} cy={bsY} r="14" fill="#0a3d62" stroke="#00d4ff" strokeWidth="2" style={{ filter: 'drop-shadow(0 0 8px #00d4ff)' }} />
        <text x={bsX} y={bsY + 4} textAnchor="middle" fill="white" fontSize="9" fontWeight="bold">BS</text>

        {/* User */}
        <circle cx={userPosX} cy={userPosY} r="22" fill="url(#userGlow)" />
        <circle cx={userPosX} cy={userPosY} r="10" fill="#065f46" stroke="#00ff9f" strokeWidth="2" style={{ filter: 'drop-shadow(0 0 8px #00ff9f)' }} />
        <text x={userPosX} y={userPosY + 3} textAnchor="middle" fill="white" fontSize="7" fontWeight="bold">UE</text>

        {/* Labels */}
        <text x="10" y="20" fill="#00d4ff" fontSize="10" fontWeight="500">100m</text>
        <text x="10" y={gridSize - 5} fill="#a0aec0" fontSize="10">0m</text>
        <text x={gridSize - 30} y={gridSize - 5} fill="#a0aec0" fontSize="10">100m</text>
      </svg>

      <div className="position-legend">
        <div className="legend-item">
          <span className="legend-dot bs"></span>
          <span>Base Station (50, 50)</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot ue"></span>
          <span>User ({userX.toFixed(1)}, {userY.toFixed(1)})</span>
        </div>
        {beamIndex !== null && (
          <div className="legend-item">
            <span className="legend-dot beam"></span>
            <span>Beam #{beamIndex}</span>
          </div>
        )}
      </div>
    </div>
  )
}

// Prediction History Table Component
function PredictionHistory({ history }) {
  if (history.length === 0) {
    return (
      <div className="empty-history">
        <span className="icon">📋</span>
        <p>No predictions yet. Submit a prediction to see history.</p>
      </div>
    )
  }

  return (
    <div className="history-table-container">
      <table className="history-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Position (X, Y)</th>
            <th>Speed</th>
            <th>AoA</th>
            <th>SNR</th>
            <th>Beam</th>
            <th>Confidence</th>
          </tr>
        </thead>
        <tbody>
          {history.map((item, index) => (
            <tr key={index}>
              <td>{history.length - index}</td>
              <td>({item.input.pos_x.toFixed(1)}, {item.input.pos_y.toFixed(1)})</td>
              <td>{item.input.speed.toFixed(0)} km/h</td>
              <td>{item.input.aoa.toFixed(0)}°</td>
              <td>{item.input.snr.toFixed(1)} dB</td>
              <td><span className="beam-badge">{item.predicted_beam}</span></td>
              <td>
                <div className="mini-confidence">
                  <div className="mini-bar" style={{ width: `${item.confidence * 100}%` }}></div>
                  <span>{(item.confidence * 100).toFixed(0)}%</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function App() {
  // Form state
  const [formData, setFormData] = useState({
    pos_x: 50,
    pos_y: 50,
    speed: 30,
    aoa: 45,
    snr: 20
  })

  // Prediction result
  const [prediction, setPrediction] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Prediction history
  const [history, setHistory] = useState([])

  // Statistics
  const [stats, setStats] = useState(null)
  const [healthStatus, setHealthStatus] = useState(null)

  // Fetch stats on mount
  useEffect(() => {
    fetchStats()
    checkHealth()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_BASE}/stats`)
      setStats(response.data)
    } catch (err) {
      console.error('Failed to fetch stats:', err)
    }
  }

  const checkHealth = async () => {
    try {
      const response = await axios.get(`${API_BASE}/health`)
      setHealthStatus(response.data)
    } catch (err) {
      setHealthStatus({ status: 'error' })
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: parseFloat(value) || 0
    }))
  }

  const handlePredict = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await axios.post(`${API_BASE}/predict`, formData)
      setPrediction(response.data)
      // Add to history (most recent first)
      setHistory(prev => [response.data, ...prev].slice(0, 10)) // Keep last 10
    } catch (err) {
      setError(err.response?.data?.error || 'Prediction failed. Make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }

  const clearHistory = () => {
    setHistory([])
  }

  // Prepare chart data
  const beamUsageData = stats?.beam_usage
    ? Object.entries(stats.beam_usage).map(([beam, count]) => ({
      beam: `B${beam}`,
      count
    })).slice(0, 16)
    : []

  const snrPerBeamData = stats?.avg_snr_per_beam
    ? Object.entries(stats.avg_snr_per_beam).map(([beam, snr]) => ({
      beam: `B${beam}`,
      snr: parseFloat(snr.toFixed(2))
    })).slice(0, 16)
    : []

  const COLORS = ['#00d4ff', '#a855f7', '#ff6b35', '#00ff9f', '#ffd93d', '#ec4899', '#06b6d4', '#f43f5e']

  return (
    <div className="app">
      <header className="header">
        <h1>
          <span className="icon">📡</span>
          Beam AI - 5G mmWave Prediction
        </h1>
        <div className={`status-badge ${healthStatus?.status === 'ok' ? '' : 'error'}`}>
          <span className="dot"></span>
          {healthStatus?.status === 'ok' ? 'Model Active' : 'Backend Offline'}
        </div>
      </header>

      <main className="main-content">
        {/* Stats Row */}
        {stats && (
          <div className="stats-row">
            <div className="stat-card">
              <div className="value">{stats.total_samples?.toLocaleString()}</div>
              <div className="label">Training Samples</div>
            </div>
            <div className="stat-card">
              <div className="value">{stats.num_beams}</div>
              <div className="label">Total Beams</div>
            </div>
            <div className="stat-card">
              <div className="value">~95%</div>
              <div className="label">Model Accuracy</div>
            </div>
          </div>
        )}

        <div className="dashboard-grid">
          {/* Left Column: Input Form + Position Grid */}
          <div className="left-column">
            {/* Input Form */}
            <div className="card">
              <div className="card-header">
                <span className="icon">🎯</span>
                <h2>Beam Prediction Input</h2>
              </div>
              <div className="card-body">
                <form onSubmit={handlePredict}>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Position X (m)</label>
                      <input
                        type="number"
                        name="pos_x"
                        value={formData.pos_x}
                        onChange={handleInputChange}
                        min="0"
                        max="100"
                        step="0.1"
                      />
                    </div>
                    <div className="form-group">
                      <label>Position Y (m)</label>
                      <input
                        type="number"
                        name="pos_y"
                        value={formData.pos_y}
                        onChange={handleInputChange}
                        min="0"
                        max="100"
                        step="0.1"
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Speed (km/h)</label>
                      <input
                        type="number"
                        name="speed"
                        value={formData.speed}
                        onChange={handleInputChange}
                        min="0"
                        max="100"
                        step="1"
                      />
                    </div>
                    <div className="form-group">
                      <label>AoA (degrees)</label>
                      <input
                        type="number"
                        name="aoa"
                        value={formData.aoa}
                        onChange={handleInputChange}
                        min="0"
                        max="360"
                        step="1"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>SNR (dB)</label>
                    <input
                      type="number"
                      name="snr"
                      value={formData.snr}
                      onChange={handleInputChange}
                      min="0"
                      max="40"
                      step="0.1"
                    />
                  </div>

                  <button type="submit" className="btn-primary" disabled={loading}>
                    {loading ? (
                      <>
                        <span className="spinner"></span>
                        Predicting...
                      </>
                    ) : (
                      <>
                        <span>🔮</span>
                        Predict Optimal Beam
                      </>
                    )}
                  </button>
                </form>

                {error && <div className="error-message">{error}</div>}

                {prediction && (
                  <div className="prediction-result">
                    <div className="result-beam">
                      <div className="beam-number">{prediction.predicted_beam}</div>
                      <div className="beam-label">Optimal Beam Index</div>
                    </div>
                    <div className="confidence-bar">
                      <div className="label">
                        <span>Confidence</span>
                        <span>{(prediction.confidence * 100).toFixed(1)}%</span>
                      </div>
                      <div className="bar">
                        <div
                          className="fill"
                          style={{ width: `${prediction.confidence * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Position Visualization */}
            <div className="card">
              <div className="card-header">
                <span className="icon">🗺️</span>
                <h2>Position Visualization</h2>
              </div>
              <div className="card-body">
                <PositionGrid
                  userX={formData.pos_x}
                  userY={formData.pos_y}
                  beamIndex={prediction?.predicted_beam ?? null}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Charts */}
          <div className="charts-container">
            {/* Beam Usage Bar Chart */}
            <div className="card chart-card">
              <div className="card-header">
                <span className="icon">📊</span>
                <h2>Beam Usage Distribution</h2>
              </div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={beamUsageData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 212, 255, 0.15)" />
                    <XAxis dataKey="beam" stroke="#a0aec0" fontSize={10} />
                    <YAxis stroke="#a0aec0" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: '#16213e',
                        border: '1px solid rgba(0, 212, 255, 0.3)',
                        borderRadius: '12px',
                        boxShadow: '0 0 20px rgba(0, 212, 255, 0.2)'
                      }}
                    />
                    <Bar dataKey="count" fill="url(#beamGradient)" radius={[6, 6, 0, 0]} />
                    <defs>
                      <linearGradient id="beamGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00d4ff" />
                        <stop offset="100%" stopColor="#a855f7" />
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* SNR per Beam Line Chart */}
            <div className="card chart-card">
              <div className="card-header">
                <span className="icon">📈</span>
                <h2>Average SNR per Beam</h2>
              </div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={snrPerBeamData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 212, 255, 0.15)" />
                    <XAxis dataKey="beam" stroke="#a0aec0" fontSize={10} />
                    <YAxis stroke="#a0aec0" fontSize={12} domain={[15, 25]} />
                    <Tooltip
                      contentStyle={{
                        background: '#16213e',
                        border: '1px solid rgba(0, 255, 159, 0.3)',
                        borderRadius: '12px',
                        boxShadow: '0 0 20px rgba(0, 255, 159, 0.2)'
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="snr"
                      stroke="#00ff9f"
                      strokeWidth={3}
                      dot={{ fill: '#00ff9f', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, fill: '#00ff9f', stroke: '#0f0f1a', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Beam Distribution Pie Chart */}
            <div className="card chart-card" style={{ gridColumn: 'span 2' }}>
              <div className="card-header">
                <span className="icon">🥧</span>
                <h2>Top Beam Categories</h2>
              </div>
              <div className="card-body" style={{ display: 'flex', justifyContent: 'center' }}>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={beamUsageData.slice(0, 8)}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={85}
                      paddingAngle={2}
                      dataKey="count"
                      nameKey="beam"
                      label={({ beam, percent }) => `${beam}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {beamUsageData.slice(0, 8).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: '#16213e',
                        border: '1px solid rgba(168, 85, 247, 0.3)',
                        borderRadius: '12px',
                        boxShadow: '0 0 20px rgba(168, 85, 247, 0.2)'
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Prediction History Section */}
        <div className="card history-card">
          <div className="card-header">
            <span className="icon">📜</span>
            <h2>Prediction History</h2>
            {history.length > 0 && (
              <button className="btn-clear" onClick={clearHistory}>Clear</button>
            )}
          </div>
          <div className="card-body">
            <PredictionHistory history={history} />
          </div>
        </div>
      </main>
    </div>
  )
}

export default App
