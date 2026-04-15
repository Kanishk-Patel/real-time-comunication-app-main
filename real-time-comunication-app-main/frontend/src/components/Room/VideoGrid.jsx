import React, { useEffect, useRef } from 'react';

const VideoStream = ({ stream, isLocal, label }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="video-container">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
      />
      <div className="video-label">{label}</div>
    </div>
  );
};

export const VideoGrid = ({ localStream, remoteStreams }) => {
  return (
    <div className="video-grid">
      {localStream && (
        <VideoStream stream={localStream} isLocal={true} label="You" />
      )}
      
      {Object.entries(remoteStreams).map(([socketId, stream]) => (
        <VideoStream 
          key={socketId} 
          stream={stream} 
          isLocal={false} 
          label={`Guest (${socketId.substring(0, 4)})`} 
        />
      ))}
    </div>
  );
};
