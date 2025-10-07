import React from 'react';
import LocationLoader from './LocationLoader';

const LoadingOverlay = ({ 
  visible = false, 
  size = 'large', 
  text = '',
  showText = false,
  transparent = true,
  onRequestClose = null
}) => {
  if (!visible) return null;

  const backgroundColor = transparent ? 'rgba(0, 0, 0, 0.5)' : '#fff';

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: backgroundColor,
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 9999
    }}>
      <div style={{
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '20px',
        padding: '30px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
        minWidth: '120px',
        minHeight: '120px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <LocationLoader
          size={size}
          text={text}
          showText={showText}
          containerStyle={{
            position: 'relative',
            top: 'auto',
            left: 'auto',
            right: 'auto',
            bottom: 'auto'
          }}
        />
      </div>
    </div>
  );
};

export default LoadingOverlay;
