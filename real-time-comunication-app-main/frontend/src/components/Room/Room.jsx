import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../../hooks/useSocket';
import { useWebRTC } from '../../hooks/useWebRTC';
import { VideoGrid } from './VideoGrid';
import { Whiteboard } from './Whiteboard';
import { FileTransfer } from './FileTransfer';
import { Mic, MicOff, Video, VideoOff, MonitorUp, PhoneOff } from 'lucide-react';

export const Room = () => {
  const { id: roomId } = useParams();
  const navigate = useNavigate();
  const username = localStorage.getItem('username');
  
  const [activeTab, setActiveTab] = useState('video'); // video | whiteboard | files
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  // Hook initializations
  const { socket, isConnected } = useSocket(roomId, username);
  const { 
    localStream, 
    remoteStreams, 
    shareScreen, 
    sendFile,
    toggleAudio,
    toggleVideo
  } = useWebRTC(socket, roomId, username);

  if (!username) {
    navigate('/');
    return null;
  }

  const handleToggleMute = () => {
      toggleAudio();
      setIsMuted(!isMuted);
  };

  const handleToggleVideo = () => {
      toggleVideo();
      setIsVideoOff(!isVideoOff);
  };

  const leaveRoom = () => {
      if (localStream) {
          localStream.getTracks().forEach(track => track.stop());
      }
      navigate('/dashboard');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: 'var(--bg-color)' }}>
      {/* Header */}
      <header className="app-header">
          <div style={{ fontWeight: 'bold', fontSize: '1.25rem' }}>Workspace: {roomId}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ color: isConnected ? 'var(--success-color)' : 'var(--danger-color)' }}>
                  ● {isConnected ? 'Connected' : 'Connecting...'}
              </span>
              <span>{username}</span>
          </div>
      </header>

      {/* Main Content Layout */}
      <div className="room-layout">
          {/* Main Stage (Dynamic based on tab) */}
          <main className="main-content">
              {activeTab === 'video' && <VideoGrid localStream={localStream} remoteStreams={remoteStreams} />}
              {activeTab === 'whiteboard' && <Whiteboard socket={socket} />}
              {activeTab === 'files' && <FileTransfer sendFile={sendFile} />}
          </main>

          {/* Right Sidebar (Tabs & Chat) */}
          <aside className="room-sidebar">
              <div className="tabs">
                  <button className={`tab ${activeTab === 'video' ? 'active' : ''}`} onClick={() => setActiveTab('video')}>
                      Video Flow
                  </button>
                  <button className={`tab ${activeTab === 'whiteboard' ? 'active' : ''}`} onClick={() => setActiveTab('whiteboard')}>
                      Whiteboard
                  </button>
                  <button className={`tab ${activeTab === 'files' ? 'active' : ''}`} onClick={() => setActiveTab('files')}>
                      Files
                  </button>
              </div>

              <div className="tab-content" style={{ display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ marginBottom: '1rem' }}>Room Chat</h3>
                  <div className="chat-messages" style={{ flex: 1 }}>
                      <div className="message self">Hello from {username}!</div>
                      <div className="message" style={{ fontStyle: 'italic', fontSize: '0.9rem', color: 'gray' }}>Chat implementation placeholder.</div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                      <input type="text" placeholder="Type a message..." style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'white' }} />
                      <button className="btn-primary" style={{ padding: '0.5rem 1rem' }}>Send</button>
                  </div>
              </div>
          </aside>
      </div>

      {/* Bottom Control Bar */}
      <footer className="controls-bar">
          <button className="control-btn" onClick={handleToggleMute} title={isMuted ? "Unmute" : "Mute"}>
              {isMuted ? <MicOff size={20} color="var(--danger-color)" /> : <Mic size={20} />}
          </button>
          
          <button className="control-btn" onClick={handleToggleVideo} title={isVideoOff ? "Turn on camera" : "Turn off camera"}>
              {isVideoOff ? <VideoOff size={20} color="var(--danger-color)" /> : <Video size={20} />}
          </button>
          
          <button className="control-btn" onClick={shareScreen} title="Share Screen">
              <MonitorUp size={20} />
          </button>
          
          <button className="control-btn danger" onClick={leaveRoom} title="Leave Room">
              <PhoneOff size={20} />
          </button>
      </footer>
    </div>
  );
};
