"use client";

import React from 'react';

export const MegamanLogo: React.FC = () => {
  return (
    <img
      src="/MEGAMAN_Logo.png"
      alt="MEGAMAN®"
      style={{
        maxWidth: '240px',
        width: '100%',
        height: 'auto',
        display: 'block',
        margin: '0 auto',
      }}
    />
  );
};

export const MegamanIcon: React.FC = () => {
  return (
    <img
      src="/MEGAMAN_Logo.png"
      alt="MEGAMAN®"
      style={{
        height: '22px',
        width: 'auto',
        display: 'block',
        objectFit: 'contain',
      }}
    />
  );
};
