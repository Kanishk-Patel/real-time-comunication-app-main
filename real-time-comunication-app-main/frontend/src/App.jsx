import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { Room } from './components/Room/Room';

const Login = () => {
  const [username, setUsername] = useState('');
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    if (username.trim()) {
      localStorage.setItem('username', username);
      navigate('/dashboard');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 style={{color: 'white' }}>Join Workspace</h1>
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label style={{color: '#94a3b8'}}>Display Name</label>
            <input 
              type="text" 
              placeholder="Enter your name" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn-primary btn-block">Continue</button>
        </form>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [roomId, setRoomId] = useState('');
  const navigate = useNavigate();
  const username = localStorage.getItem('username');

  if (!username) {
    navigate('/');
    return null;
  }

  const handleJoin = (e) => {
    e.preventDefault();
    if (roomId.trim()) {
      navigate(`/room/${roomId}`);
    }
  };

  const generateRoomId = () => {
    return Math.random().toString(36).substring(2, 9);
  };

  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: '500px' }}>
        <h1 style={{color: 'white'}}>Welcome, {username}</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', textAlign: 'center' }}>
          Create a new meeting or join an existing one by entering the room code.
        </p>

        <button 
          onClick={() => navigate(`/room/${generateRoomId()}`)} 
          className="btn-primary btn-block"
          style={{ marginBottom: '2rem' }}
        >
          New Meeting
        </button>

        <div style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--text-secondary)' }}>
          OR
        </div>

        <form onSubmit={handleJoin}>
          <div className="form-group">
            <input 
              type="text" 
              placeholder="Enter Room Code" 
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary btn-block" style={{ backgroundColor: 'var(--bg-surface-hover)' }}>
            Join Meeting
          </button>
        </form>
      </div>
    </div>
  );
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/room/:id" element={<Room />} />
      </Routes>
    </Router>
  );
}

export default App;
