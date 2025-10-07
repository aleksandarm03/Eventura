import React from 'react';

const LocationLoader = ({ 
  size = 'large', 
  text = '', 
  showText = false,
  containerStyle = {},
  textStyle = {}
}) => {
  
  // Veličine na osnovu size prop-a
  const circleSize = size === 'large' ? 30 : size === 'small' ? 20 : 25;
  const loaderWidth = size === 'large' ? 180 : size === 'small' ? 120 : 150;
  const loaderHeight = size === 'large' ? 80 : size === 'small' ? 60 : 70;
  const margin = size === 'large' ? 15 : size === 'small' ? 10 : 12;
  const jumpHeight = size === 'large' ? 75 : size === 'small' ? 50 : 60;
  
  return (
    <div style={{
      position: 'relative',
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      ...containerStyle
    }}>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: size === 'large' ? '16px' : size === 'small' ? '12px' : '14px'
      }}>
        {/* Loader sa tri skakajuće tačkice */}
        <div style={{
          width: loaderWidth,
          height: loaderHeight,
          margin: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          {/* Prva tačkica */}
          <div style={{
            width: circleSize,
            height: circleSize,
            backgroundColor: '#ffffff',
            borderRadius: '50%',
            margin: `0 ${margin}px`,
            animation: `jump 1s linear infinite`
          }} />
          
          {/* Druga tačkica */}
          <div style={{
            width: circleSize,
            height: circleSize,
            backgroundColor: '#ffffff',
            borderRadius: '50%',
            margin: `0 ${margin}px`,
            animation: `jump 1s linear infinite 0.2s`
          }} />
          
          {/* Treća tačkica */}
          <div style={{
            width: circleSize,
            height: circleSize,
            backgroundColor: '#ffffff',
            borderRadius: '50%',
            margin: `0 ${margin}px`,
            animation: `jump 1s linear infinite 0.4s`
          }} />
        </div>
      </div>

      {/* Tekst ispod (ako je potreban) */}
      {showText && text && (
        <div style={{
          marginTop: '16px',
          fontSize: size === 'large' ? '14px' : size === 'small' ? '12px' : '13px',
          color: '#000000',
          textAlign: 'center',
          ...textStyle
        }}>
          {text}
        </div>
      )}

      {/* CSS animacija za skakanje */}
      <style>
        {`
          @keyframes jump {
            0% {
              margin-top: 0;
            }
            35% {
              margin-top: -${jumpHeight}px;
            }
            70% {
              margin-top: 0px;
            }
          }
        `}
      </style>
    </div>
  );
};

export default LocationLoader;
