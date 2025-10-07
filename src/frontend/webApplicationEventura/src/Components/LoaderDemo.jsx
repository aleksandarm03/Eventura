import React, { useState } from 'react';
import LocationLoader from './LocationLoader';
import LoadingOverlay from './LoadingOverlay';

const LoaderDemo = () => {
  const [showOverlay, setShowOverlay] = useState(false);

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>LocationLoader Demo</h1>
      
      <div style={{ marginBottom: '40px' }}>
        <h2>Standalone LocationLoader</h2>
        <div style={{ 
          position: 'relative', 
          width: '300px', 
          height: '200px', 
          border: '2px solid #ddd',
          borderRadius: '10px',
          margin: '20px 0'
        }}>
          <LocationLoader 
            size="large"
            text="Učitavanje podataka..."
            showText={true}
          />
        </div>
      </div>

      <div style={{ marginBottom: '40px' }}>
        <h2>Mali LocationLoader</h2>
        <div style={{ 
          position: 'relative', 
          width: '200px', 
          height: '150px', 
          border: '2px solid #ddd',
          borderRadius: '10px',
          margin: '20px 0'
        }}>
          <LocationLoader 
            size="small"
            text="Učitavanje..."
            showText={true}
          />
        </div>
      </div>

      <div style={{ marginBottom: '40px' }}>
        <h2>LocationLoader bez teksta</h2>
        <div style={{ 
          position: 'relative', 
          width: '250px', 
          height: '180px', 
          border: '2px solid #ddd',
          borderRadius: '10px',
          margin: '20px 0'
        }}>
          <LocationLoader 
            size="large"
            showText={false}
          />
        </div>
      </div>

      <div style={{ marginBottom: '40px' }}>
        <h2>LoadingOverlay</h2>
        <button 
          onClick={() => setShowOverlay(true)}
          style={{
            padding: '12px 24px',
            backgroundColor: '#005D87',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '16px'
          }}
        >
          Prikaži Loading Overlay
        </button>
        
        <LoadingOverlay 
          visible={showOverlay}
          size="large"
          text="Učitavanje aplikacije..."
          showText={true}
          transparent={true}
        />
        
        {showOverlay && (
          <button 
            onClick={() => setShowOverlay(false)}
            style={{
              position: 'fixed',
              top: '20px',
              right: '20px',
              padding: '8px 16px',
              backgroundColor: '#e74c3c',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              zIndex: 10000
            }}
          >
            Zatvori
          </button>
        )}
      </div>

      <div style={{ marginBottom: '40px' }}>
        <h2>Opis animacije</h2>
        <p style={{ lineHeight: '1.6', color: '#666' }}>
          <strong>LocationLoader</strong> ima istu animaciju kao na mobilnoj aplikaciji:
        </p>
        <ul style={{ lineHeight: '1.6', color: '#666' }}>
          <li><strong>Tri tačkice</strong> koje pulsiraju (scale i opacity animacija)</li>
          <li><strong>Pin lokacije</strong> koji skače između tačkica (levo-desno-levo)</li>
          <li><strong>Eventura brand boja</strong> (#005D87) za konzistentnost</li>
          <li><strong>Glatke animacije</strong> koristeći requestAnimationFrame</li>
        </ul>
      </div>
    </div>
  );
};

export default LoaderDemo;
