"use client";

import React from 'react'

const UTILITY_LINKS = [
  { href: '/api/products/bulk-import', icon: '📊', label: 'Excel / JSON Bulk Importer' },
  { href: '/api/edms/upload', icon: '📧', label: 'eDM ZIP Uploader' },
  { href: '/api/projects/upload', icon: '🏗️', label: 'Project ZIP Uploader' },
]

export const BulkImportLink: React.FC = () => {
  return (
    <div style={{ padding: '0 0 1.25rem 0' }}>
      <hr
        style={{
          border: 'none',
          borderTop: '1px solid var(--theme-elevation-200)',
          margin: '1.25rem 0',
        }}
      />
      <span
        style={{
          fontSize: '0.82rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
          color: 'var(--theme-elevation-700)',
          display: 'block',
          marginBottom: '0.75rem',
          padding: '0 0.5rem',
        }}
      >
        Data Utilities
      </span>
      {UTILITY_LINKS.map((item, idx) => (
        <a
          key={item.href}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '0.75rem 1rem',
            fontSize: '0.98rem',
            color: 'var(--theme-text)',
            textDecoration: 'none',
            borderRadius: '8px',
            background: 'var(--theme-elevation-50)',
            border: '1px solid var(--theme-elevation-200)',
            transition: 'all 0.2s ease',
            fontWeight: 600,
            marginBottom: idx < UTILITY_LINKS.length - 1 ? '0.6rem' : 0,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--theme-elevation-150)';
            e.currentTarget.style.borderColor = '#009fe3';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'var(--theme-elevation-50)';
            e.currentTarget.style.borderColor = 'var(--theme-elevation-200)';
          }}
        >
          <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>{item.icon}</span>
          <span>{item.label}</span>
        </a>
      ))}
    </div>
  )
}
