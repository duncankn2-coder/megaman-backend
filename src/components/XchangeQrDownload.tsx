'use client';

import React, { useEffect, useState } from 'react';
import { useDocumentInfo, useFormFields } from '@payloadcms/ui';
import QRCode from 'qrcode';

type ErrorCorrectionLevel = 'M' | 'Q' | 'H';

function toSlug(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export const XchangeQrDownload: React.FC = () => {
  const { id } = useDocumentInfo();
  const slugValue = useFormFields(([fields]) => fields?.slug?.value as string | undefined);
  const seriesNameValue = useFormFields(([fields]) => fields?.seriesName?.value as string | undefined);
  const [ecLevel, setEcLevel] = useState<ErrorCorrectionLevel>('M');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [genError, setGenError] = useState<string | null>(null);

  const effectiveSlug = (slugValue || '').trim() || toSlug(seriesNameValue || '');
  const targetUrl = effectiveSlug
    ? `https://megaman.cc/xchange/${encodeURIComponent(effectiveSlug)}`
    : '';

  useEffect(() => {
    let active = true;
    if (!targetUrl) {
      setSvgMarkup('');
      setGenError(null);
      return;
    }

    QRCode.toString(targetUrl, {
      type: 'svg',
      margin: 4,
      errorCorrectionLevel: ecLevel,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    })
      .then((svg) => {
        if (active) {
          setSvgMarkup(svg);
          setGenError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setGenError(err instanceof Error ? err.message : 'Failed to generate QR code');
        }
      });

    return () => {
      active = false;
    };
  }, [targetUrl, ecLevel]);

  const handleDownloadSvg = () => {
    if (!svgMarkup || !effectiveSlug) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MEGAMAN-Xchange-QR-${effectiveSlug}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async () => {
    if (!targetUrl || !effectiveSlug) return;
    try {
      const dataUrl = await QRCode.toDataURL(targetUrl, {
        width: 1024,
        margin: 4,
        errorCorrectionLevel: ecLevel,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `MEGAMAN-Xchange-QR-${effectiveSlug}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to export PNG');
    }
  };

  const handleCopyUrl = async () => {
    if (!targetUrl) return;
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div
      style={{
        marginTop: '1rem',
        padding: '1rem',
        borderRadius: '8px',
        border: '1px solid var(--theme-elevation-150)',
        background: 'var(--theme-elevation-50)',
      }}
    >
      <div
        style={{
          fontSize: '0.75rem',
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: '#009fe3',
          marginBottom: '0.5rem',
        }}
      >
        Xchange Series QR Code
      </div>

      {!effectiveSlug ? (
        <div
          style={{
            padding: '0.75rem',
            borderRadius: '6px',
            border: '1px dashed var(--theme-elevation-250)',
            fontSize: '0.75rem',
            color: 'var(--theme-elevation-600)',
            textAlign: 'center',
          }}
        >
          Enter a Series Name or URL Slug (e.g. <strong>milena-xchange</strong>) to generate its QR code.
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '0.75rem',
              background: '#ffffff',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
              marginBottom: '0.75rem',
            }}
          >
            {svgMarkup ? (
              <div
                style={{ width: '168px', height: '168px' }}
                dangerouslySetInnerHTML={{
                  __html: svgMarkup.replace(
                    '<svg ',
                    '<svg style="width:100%;height:100%;display:block;" '
                  ),
                }}
              />
            ) : (
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Generating...</span>
            )}
          </div>

          {genError && (
            <p style={{ fontSize: '0.75rem', color: '#dc2626', marginBottom: '0.5rem' }}>{genError}</p>
          )}

          <div
            style={{
              fontSize: '0.7rem',
              fontFamily: 'monospace',
              wordBreak: 'break-all',
              padding: '0.45rem 0.6rem',
              borderRadius: '4px',
              background: 'var(--theme-elevation-100)',
              marginBottom: '0.65rem',
            }}
          >
            {targetUrl}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', gap: '0.5rem' }}>
            <label htmlFor="xchange-qr-ec" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
              Error Correction:
            </label>
            <select
              id="xchange-qr-ec"
              value={ecLevel}
              onChange={(e) => setEcLevel(e.target.value as ErrorCorrectionLevel)}
              style={{
                fontSize: '0.75rem',
                padding: '0.25rem 0.5rem',
                borderRadius: '4px',
                border: '1px solid var(--theme-elevation-250)',
                background: 'var(--theme-input-bg)',
                color: 'var(--theme-text)',
              }}
            >
              <option value="M">M (15% — Compact)</option>
              <option value="Q">Q (25% — Balanced)</option>
              <option value="H">H (30% — High)</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <button
              type="button"
              onClick={handleDownloadSvg}
              disabled={!svgMarkup}
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '5px',
                border: 'none',
                background: '#005288',
                color: '#ffffff',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: svgMarkup ? 'pointer' : 'not-allowed',
              }}
            >
              Download SVG (Print Vector)
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!svgMarkup}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                borderRadius: '5px',
                border: '1px solid var(--theme-elevation-300)',
                background: 'var(--theme-elevation-100)',
                color: 'var(--theme-text)',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: svgMarkup ? 'pointer' : 'not-allowed',
              }}
            >
              Download PNG (1024px)
            </button>

            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <button
                type="button"
                onClick={handleCopyUrl}
                style={{
                  flex: 1,
                  padding: '0.4rem 0.5rem',
                  borderRadius: '5px',
                  border: '1px solid var(--theme-elevation-250)',
                  background: 'transparent',
                  color: 'var(--theme-text)',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                }}
              >
                {copied ? 'Copied!' : 'Copy URL'}
              </button>

              {id && (
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    flex: 1,
                    padding: '0.4rem 0.5rem',
                    borderRadius: '5px',
                    border: '1px solid var(--theme-elevation-250)',
                    color: 'var(--theme-text)',
                    fontSize: '0.7rem',
                    textAlign: 'center',
                    textDecoration: 'none',
                  }}
                >
                  Open Page ↗
                </a>
              )}
            </div>
          </div>

          <p
            style={{
              marginTop: '0.65rem',
              marginBottom: 0,
              fontSize: '0.68rem',
              lineHeight: 1.4,
              color: 'var(--theme-elevation-600)',
            }}
          >
            ISO/IEC 18004:2015 · 4-module quiet zone · High contrast
          </p>
        </>
      )}
    </div>
  );
};
