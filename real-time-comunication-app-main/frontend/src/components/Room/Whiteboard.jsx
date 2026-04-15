import React, { useRef, useEffect, useState } from 'react';

export const Whiteboard = ({ socket }) => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const colorRef = useRef('#3b82f6'); // Default color

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Set proper size
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    const ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (socket) {
      socket.on('draw-action', (data) => {
        const w = canvas.width;
        const h = canvas.height;
        drawLine(
            data.x0 * w, data.y0 * h, 
            data.x1 * w, data.y1 * h, 
            data.color, false
        );
      });
    }

    return () => {
        if (socket) socket.off('draw-action');
    }
  }, [socket]);

  const drawLine = (x0, y0, x1, y1, color, emit) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.closePath();

    if (!emit || !socket) return;
    
    const w = canvas.width;
    const h = canvas.height;
    
    socket.emit('draw-action', {
      x0: x0 / w,
      y0: y0 / h,
      x1: x1 / w,
      y1: y1 / h,
      color: color
    });
  };

  const handleMouseDown = (e) => {
    setIsDrawing(true);
    const rect = canvasRef.current.getBoundingClientRect();
    currentRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
  };

  const currentRef = useRef({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    if (!isDrawing) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    drawLine(currentRef.current.x, currentRef.current.y, x, y, colorRef.current, true);
    currentRef.current = { x, y };
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
  };

  return (
    <div className="whiteboard-container">
      <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: '5px' }}>
          {['#ef4444', '#3b82f6', '#10b981', '#000000'].map(color => (
              <button 
                key={color} 
                style={{ width: 24, height: 24, backgroundColor: color, borderRadius: '50%', border: '2px solid white', cursor: 'pointer' }}
                onClick={() => colorRef.current = color}
              />
          ))}
          <button onClick={() => {
              const canvas = canvasRef.current;
              const ctx = canvas.getContext('2d');
              ctx.clearRect(0,0, canvas.width, canvas.height);
          }} style={{ padding: '0 8px', fontSize: '12px' }}>Clear</button>
      </div>
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseOut={handleMouseUp}
        style={{ width: '100%', height: '100%', cursor: 'crosshair' }}
      />
    </div>
  );
};
