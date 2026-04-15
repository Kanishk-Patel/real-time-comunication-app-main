import React, { useState } from 'react';

export const FileTransfer = ({ sendFile }) => {
  const [file, setFile] = useState(null);

  const handleSend = () => {
      if (file) {
          sendFile(file);
          setFile(null); // reset UI
          alert(`File ${file.name} sent to all peers securely!`);
      }
  };

  return (
    <div style={{ padding: '1rem' }}>
      <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>Share Files Securely (P2P)</h3>
      <div style={{ padding: '2rem', border: '2px dashed var(--border-color)', borderRadius: '8px', textAlign: 'center' }}>
          <input 
             type="file" 
             onChange={(e) => setFile(e.target.files[0])} 
             style={{ display: 'none' }} 
             id="file-upload" 
          />
          <label htmlFor="file-upload" className="btn-primary" style={{ display: 'inline-block', cursor: 'pointer', marginBottom: '1rem' }}>
              Choose File
          </label>
          {file && (
              <div style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>
                  Selected: {file.name} ({(file.size / 1024).toFixed(2)} KB)
                  <button onClick={handleSend} className="btn-primary" style={{ display: 'block', width: '100%', marginTop: '1rem', backgroundColor: 'var(--success-color)' }}>
                      Send to Expected Everyone
                  </button>
              </div>
          )}
      </div>
    </div>
  );
};
