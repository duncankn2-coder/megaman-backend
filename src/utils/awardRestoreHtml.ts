export const awardRestoreHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Restore Award Logos - Megaman CMS</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      padding: 36px 20px;
      line-height: 1.5;
    }
    .container { max-width: 780px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    .header {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      border-bottom: 1px solid #e2e8f0; padding-bottom: 16px;
    }
    h1 { font-size: 24px; font-weight: 700; color: #005288; }
    .subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
    .btn-secondary {
      display: inline-flex; align-items: center; padding: 8px 14px;
      background: #fff; border: 1px solid #cbd5e1; border-radius: 8px;
      color: #334155; font-size: 13px; font-weight: 600; text-decoration: none;
    }
    .btn-secondary:hover { background: #f1f5f9; }
    .card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;
      padding: 24px; box-shadow: 0 4px 16px -8px rgba(15, 23, 42, 0.08);
    }
    .btn-primary {
      width: 100%; padding: 12px 18px; border: none; border-radius: 8px;
      background: #005288; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer;
    }
    .btn-primary:hover:not(:disabled) { background: #003c64; }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .status {
      margin-top: 16px; padding: 14px 16px; border-radius: 8px; font-size: 13px;
      background: #f1f5f9; border: 1px solid #cbd5e1; display: none;
    }
    .status.ok { background: #f0fdf4; border-color: #bbf7d0; color: #166534; }
    .status.err { background: #fef2f2; border-color: #fecaca; color: #991b1b; }
    .stats {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 10px; margin-top: 14px;
    }
    .stat {
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px;
    }
    .stat-label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600; }
    .stat-val { font-size: 20px; font-weight: 700; color: #0f172a; margin-top: 2px; }
    pre {
      margin-top: 14px; background: #0f172a; color: #e2e8f0; padding: 14px;
      border-radius: 8px; font-size: 12px; max-height: 260px; overflow: auto;
      white-space: pre-wrap; word-break: break-word; display: none;
    }
    a.login-link { color: #005288; font-weight: 700; text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>Restore Award Logos</h1>
        <p class="subtitle">Re-uploads original award logo files from <code>/media/&lt;filename&gt;</code> into Payload Media (Vercel Blob) and links them to Awards.</p>
      </div>
      <a class="btn-secondary" href="/admin/collections/awards">Back to Awards</a>
    </div>

    <div class="card">
      <button id="restoreBtn" class="btn-primary">Restore Award Logos</button>
      <div id="statusBox" class="status"></div>
      <div id="statsBox" class="stats" style="display:none;">
        <div class="stat"><div class="stat-label">Total Awards</div><div id="sTotal" class="stat-val">0</div></div>
        <div class="stat"><div class="stat-label">Already Valid</div><div id="sValid" class="stat-val">0</div></div>
        <div class="stat"><div class="stat-label">Restored Now</div><div id="sRestored" class="stat-val">0</div></div>
        <div class="stat"><div class="stat-label">Remaining</div><div id="sRemaining" class="stat-val">0</div></div>
        <div class="stat"><div class="stat-label">Failed</div><div id="sFailed" class="stat-val">0</div></div>
      </div>
      <pre id="logBox"></pre>
    </div>
  </div>

  <script>
    const btn = document.getElementById('restoreBtn');
    const statusBox = document.getElementById('statusBox');
    const statsBox = document.getElementById('statsBox');
    const logBox = document.getElementById('logBox');
    const sTotal = document.getElementById('sTotal');
    const sValid = document.getElementById('sValid');
    const sRestored = document.getElementById('sRestored');
    const sRemaining = document.getElementById('sRemaining');
    const sFailed = document.getElementById('sFailed');

    function appendLog(line) {
      logBox.style.display = 'block';
      logBox.textContent += line + '\\n';
      logBox.scrollTop = logBox.scrollHeight;
    }

    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Restoring Award Logos...';
      statusBox.style.display = 'block';
      statusBox.className = 'status';
      statusBox.textContent = 'Starting batch restoration...';
      statsBox.style.display = 'grid';
      logBox.textContent = '';

      let cumulativeRestored = 0;
      const allFailed = [];

      try {
        for (let iter = 1; iter <= 10; iter++) {
          appendLog('Batch ' + iter + ': requesting POST /api/awards/restore-logos?limit=15 ...');
          const res = await fetch('/api/awards/restore-logos?limit=15', {
            method: 'POST',
            credentials: 'include',
          });

          if (res.status === 401) {
            statusBox.className = 'status err';
            statusBox.innerHTML = 'Unauthorized (401). Please <a class="login-link" href="/admin">log in to CMS Admin</a> first, then come back and click Restore Award Logos.';
            appendLog('Error: 401 Unauthorized. Not logged in to CMS.');
            break;
          }

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || ('Request failed with status ' + res.status));
          }

          cumulativeRestored += Number(data.restoredInBatch || 0);
          if (Array.isArray(data.failed) && data.failed.length) {
            allFailed.push(...data.failed);
          }

          sTotal.textContent = String(data.totalAwards ?? 0);
          sValid.textContent = String(data.alreadyValid ?? 0);
          sRestored.textContent = String(cumulativeRestored);
          sRemaining.textContent = String(data.remaining ?? 0);
          sFailed.textContent = String(allFailed.length);

          appendLog(
            'Batch ' + iter + ' done: restoredInBatch=' + data.restoredInBatch +
            ', alreadyValid=' + data.alreadyValid +
            ', remaining=' + data.remaining +
            ', unmatched=' + (data.unmatchedCount ?? 0) +
            ', failed=' + (data.failed ? data.failed.length : 0)
          );

          if (Array.isArray(data.failed) && data.failed.length) {
            for (const f of data.failed) {
              appendLog('  FAILED: ' + (f.title || f.id) + ' -> ' + f.error);
            }
          }

          if (!data.remaining || data.remaining <= 0 || (data.restoredInBatch === 0 && (!data.failed || data.failed.length === 0))) {
            if (allFailed.length > 0) {
              statusBox.className = 'status err';
              statusBox.textContent = 'Completed with ' + allFailed.length + ' failed item(s). Restored ' + cumulativeRestored + ' award logo(s).';
            } else {
              statusBox.className = 'status ok';
              statusBox.textContent = 'All award logos restored! Restored ' + cumulativeRestored + ' award logo(s) in this run; ' + (data.alreadyValid + cumulativeRestored) + ' / ' + data.totalAwards + ' valid.';
            }
            break;
          }

          statusBox.textContent = 'Restored ' + cumulativeRestored + ' so far, ' + data.remaining + ' remaining...';
        }
      } catch (err) {
        statusBox.className = 'status err';
        statusBox.textContent = 'Error: ' + (err && err.message ? err.message : String(err));
        appendLog('Fatal error: ' + (err && err.stack ? err.stack : String(err)));
      } finally {
        btn.disabled = false;
        btn.textContent = 'Restore Award Logos';
      }
    });
  </script>
</body>
</html>`;
