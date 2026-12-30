'use client';

import React, { useEffect, useState } from 'react';
import { useDocumentInfo, useFormFields } from '@payloadcms/ui';
import QRCode from 'qrcode';

type ErrorCorrectionLevel = 'M' | 'Q' | 'H';
type DefaultTabOption = 'overview' | 'technical' | 'download';

export const ProductQrDownload: React.FC = () => {
  const { id, collectionSlug } = useDocumentInfo();
  const isSku = collectionSlug === 'skus';

  const nameValue = useFormFields(([fields]) => fields?.name?.value as string | undefined);
  const modelNumberValue = useFormFields(([fields]) => fields?.modelNumber?.value as string | undefined);

  const [familySlug, setFamilySlug] = useState<string>('');
  const [resolvedModelNo, setResolvedModelNo] = useState<string>('');
  const [loadingFamily, setLoadingFamily] = useState<boolean>(false);
  const [ecLevel, setEcLevel] = useState<ErrorCorrectionLevel>('M');
  const [defaultTab, setDefaultTab] = useState<DefaultTabOption>('overview');
  const [anchorBy, setAnchorBy] = useState<'model' | 'sku'>(isSku ? 'model' : 'model');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [genError, setGenError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;

    async function resolveFamilyAndModel() {
      setLoadingFamily(true);
      try {
        let productId = String(id);
        let fallbackModel = (modelNumberValue || nameValue || '').trim();

        if (isSku) {
          const skuRes = await fetch(`/api/skus/${id}?depth=1`);
          if (skuRes.ok) {
            const skuDoc = await skuRes.json();
            const prod = skuDoc?.product;
            if (prod && typeof prod === 'object') {
              productId = String(prod.id || prod._id || '');
              fallbackModel =
                skuDoc?.specifications?.customer_model_no_new ||
                skuDoc?.modelNumber ||
                prod?.name ||
                skuDoc?.name ||
                '';
            } else if (typeof prod === 'string') {
              productId = prod;
            }
          }
        } else {
          const prodRes = await fetch(`/api/products/${id}?depth=1`);
          if (prodRes.ok) {
            const prodDoc = await prodRes.json();
            fallbackModel = prodDoc?.name || fallbackModel;
            if (prodDoc?.families && typeof prodDoc.families === 'object' && prodDoc.families.slug) {
              if (active) {
                setFamilySlug(String(prodDoc.families.slug));
                setResolvedModelNo(String(fallbackModel).trim());
                setLoadingFamily(false);
              }
              return;
            }
          }
        }

        if (productId) {
          const famRes = await fetch(
            `/api/families?where[or][0][products][contains]=${encodeURIComponent(productId)}&where[or][1][accessoryProducts][contains]=${encodeURIComponent(productId)}&depth=0&limit=1`
          );
          if (famRes.ok) {
            const famData = await famRes.json();
            const famDoc = famData?.docs?.[0];
            if (active && famDoc) {
              setFamilySlug(String(famDoc.slug || famDoc.id || ''));
            }
          }
        }

        if (active) {
          setResolvedModelNo(String(fallbackModel).trim());
        }
      } catch (err) {
        console.error('Error resolving family for Product QR Code:', err);
      } finally {
        if (active) setLoadingFamily(false);
      }
    }

    resolveFamilyAndModel();
    return () => {
      active = false;
    };
  }, [id, isSku, nameValue, modelNumberValue]);

  const modelParamValue = (resolvedModelNo || modelNumberValue || nameValue || '').trim();
  const skuParamValue = (nameValue || '').trim();
  const queryKey = isSku && anchorBy === 'sku' ? 'sku' : 'model';
  const queryVal = queryKey === 'sku' ? skuParamValue : modelParamValue;

  const targetUrl =
    familySlug && queryVal
      ? `https://megaman.cc/families/${encodeURIComponent(familySlug)}?${queryKey}=${encodeURIComponent(queryVal)}${
          defaultTab !== 'overview' ? `&tab=${defaultTab}` : ''
        }`
      : '';

  const safeFileBase = (queryVal || 'product').replace(/[^a-zA-Z0-9._-]+/g, '_');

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
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MEGAMAN-QR-${safeFileBase}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async () => {
    if (!targetUrl) return;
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
      a.download = `MEGAMAN-QR-${safeFileBase}.png`;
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
        Product Deep-Link QR Code
      </div>

      {!id ? (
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
          Save first to generate a QR code that anchors to this model and opens its drawer.
        </div>
      ) : loadingFamily ? (
        <div style={{ fontSize: '0.75rem', color: 'var(--theme-elevation-600)', padding: '0.5rem 0' }}>
          Resolving parent family link...
        </div>
      ) : !familySlug ? (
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
          Link this product to a Family first to generate its deep-link QR code.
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
              fontSize: '0.68rem',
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

          {isSku && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', gap: '0.5rem' }}>
              <label htmlFor="product-qr-anchor" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
                Anchor By:
              </label>
              <select
                id="product-qr-anchor"
                value={anchorBy}
                onChange={(e) => setAnchorBy(e.target.value as 'model' | 'sku')}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.25rem 0.5rem',
                  borderRadius: '4px',
                  border: '1px solid var(--theme-elevation-250)',
                  background: 'var(--theme-input-bg)',
                  color: 'var(--theme-text)',
                }}
              >
                <option value="model">Model No.</option>
                <option value="sku">MM Code</option>
              </select>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', gap: '0.5rem' }}>
            <label htmlFor="product-qr-tab" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
              Open Tab:
            </label>
            <select
              id="product-qr-tab"
              value={defaultTab}
              onChange={(e) => setDefaultTab(e.target.value as DefaultTabOption)}
              style={{
                fontSize: '0.75rem',
                padding: '0.25rem 0.5rem',
                borderRadius: '4px',
                border: '1px solid var(--theme-elevation-250)',
                background: 'var(--theme-input-bg)',
                color: 'var(--theme-text)',
              }}
            >
              <option value="overview">Overview</option>
              <option value="technical">Technical Data</option>
              <option value="download">Download</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', gap: '0.5rem' }}>
            <label htmlFor="product-qr-ec" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
              Error Correction:
            </label>
            <select
              id="product-qr-ec"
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
            Scanning opens the family page anchored to this model with the spec drawer expanded.
          </p>
        </>
      )}
    </div>
  );
};
