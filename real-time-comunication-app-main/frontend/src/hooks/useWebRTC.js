import { useEffect, useRef, useState, useCallback } from 'react';

export const useWebRTC = (socket, roomId, userId) => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({}); // Map of socketId -> mediaStream
  const peersRef = useRef({}); // Set of RTCPeerConnections
  const [dataChannels, setDataChannels] = useState({});

  const configuration = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  // 1. Initialize Local Stream
  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        setLocalStream(stream);
      })
      .catch((err) => {
        console.error("Failed to get local stream", err);
      });
  }, []);

  // 2. Setup Signaling Hooks
  useEffect(() => {
    if (!socket || !localStream) return;

    socket.on('user-connected', ({ userId: incomingUserId, socketId }) => {
        // Someone joined. I should call them.
        createPeerConnection(socketId, true);
    });

    socket.on('user-disconnected', (socketId) => {
        if (peersRef.current[socketId]) {
            peersRef.current[socketId].close();
            delete peersRef.current[socketId];
        }
        setRemoteStreams((prev) => {
            const next = { ...prev };
            delete next[socketId];
            return next;
        });
    });

    socket.on('offer', async ({ callerId, sdp }) => {
        // Someone called me.
        const pc = createPeerConnection(callerId, false);
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('answer', { target: callerId, sdp: answer });
    });

    socket.on('answer', async ({ answererId, sdp }) => {
        const pc = peersRef.current[answererId];
        if (pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        }
    });

    socket.on('ice-candidate', async ({ senderId, candidate }) => {
        const pc = peersRef.current[senderId];
        if (pc) {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
    });

    return () => {
        socket.off('user-connected');
        socket.off('user-disconnected');
        socket.off('offer');
        socket.off('answer');
        socket.off('ice-candidate');
    };
  }, [socket, localStream]);

  const createPeerConnection = (partnerSocketId, isCaller) => {
      const pc = new RTCPeerConnection(configuration);
      peersRef.current[partnerSocketId] = pc;

      // Add local stream tracks to PC
      localStream.getTracks().forEach(track => pc.addTrack(track, localStream));

      // Handle ICE
      pc.onicecandidate = (event) => {
          if (event.candidate) {
              socket.emit('ice-candidate', {
                  target: partnerSocketId,
                  candidate: event.candidate,
              });
          }
      };

      // Handle incoming streams
      pc.ontrack = (event) => {
          setRemoteStreams((prev) => ({
              ...prev,
              [partnerSocketId]: event.streams[0]
          }));
      };

      // Handle Data Channels for file sharing
      if (isCaller) {
          const dc = pc.createDataChannel('fileTransfer');
          setupDataChannel(dc, partnerSocketId);
      } else {
          pc.ondatachannel = (event) => {
              setupDataChannel(event.channel, partnerSocketId);
          };
      }

      if (isCaller) {
          pc.createOffer().then(offer => {
              pc.setLocalDescription(offer);
              socket.emit('offer', { target: partnerSocketId, sdp: offer });
          });
      }

      return pc;
  };

  const setupDataChannel = (dc, partnerId) => {
      dc.onopen = () => console.log('Data channel open with', partnerId);
      dc.onmessage = (event) => {
          // In a real app we'd construct a Blob from ArrayBuffers here
          try {
             const data = JSON.parse(event.data);
             if(data.type === 'file') {
                 downloadObjectAsFile(data.file, data.name);
             }
          } catch(e) {
             console.log('Received dc message:', event.data);
          }
      };
      
      setDataChannels(prev => ({
          ...prev,
          [partnerId]: dc
      }));
  };

  const shareScreen = async () => {
    try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const videoTrack = screenStream.getVideoTracks()[0];

        // Replace video track for all peers
        Object.values(peersRef.current).forEach(pc => {
            const sender = pc.getSenders().find(s => s.track.kind === videoTrack.kind);
            if (sender) {
                sender.replaceTrack(videoTrack);
            }
        });

        // Set local stream temporarily to screen for UI
        const newLocal = new MediaStream([videoTrack, localStream.getAudioTracks()[0]]);
        setLocalStream(newLocal);

        videoTrack.onended = () => {
            // Restore camera when screen share stops
            navigator.mediaDevices.getUserMedia({ video: true }).then(camStream => {
                const camTrack = camStream.getVideoTracks()[0];
                Object.values(peersRef.current).forEach(pc => {
                    const sender = pc.getSenders().find(s => s.track.kind === camTrack.kind);
                    if (sender) sender.replaceTrack(camTrack);
                });
                const restoredStream = new MediaStream([camTrack, localStream.getAudioTracks()[0]]);
                setLocalStream(restoredStream);
            });
        };
    } catch (e) {
        console.error('Failed to share screen', e);
    }
  };

  const downloadObjectAsFile = (base64, filename) => {
      const link = document.createElement('a');
      link.href = base64;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const sendFile = (file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
          const base64 = e.target.result;
          const message = JSON.stringify({ type: 'file', name: file.name, file: base64 });
          Object.values(dataChannels).forEach(dc => {
              if(dc.readyState === 'open') {
                  dc.send(message);
              }
          });
      };
      reader.readAsDataURL(file);
  };

  const toggleAudio = () => {
      if (localStream) {
          const audioTrack = localStream.getAudioTracks()[0];
          if (audioTrack) {
              audioTrack.enabled = !audioTrack.enabled;
          }
      }
  };

  const toggleVideo = () => {
      if (localStream) {
          const videoTrack = localStream.getVideoTracks()[0];
          if (videoTrack) {
              videoTrack.enabled = !videoTrack.enabled;
          }
      }
  };

  return {
    localStream,
    remoteStreams,
    shareScreen,
    sendFile,
    toggleAudio,
    toggleVideo
  };
};
