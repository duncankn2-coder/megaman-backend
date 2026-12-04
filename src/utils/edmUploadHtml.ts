export const edmUploadHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>eDM ZIP Uploader - Megaman CMS</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      padding: 36px 20px;
      line-height: 1.5;
    }
    .container { max-width: 920px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }
    .header {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      border-bottom: 1px solid #e2e8f0; padding-bottom: 18px;
    }
    h1 { font-size: 24px; font-weight: 700; color: #005288; letter-spacing: -0.3px; }
    .subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
    .nav-links { display: flex; gap: 10px; }
    .btn-secondary {
      display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px;
      background: #fff; border: 1px solid #cbd5e1; border-radius: 8px;
      color: #334155; font-size: 13px; font-weight: 600; text-decoration: none; cursor: pointer;
    }
    .btn-secondary:hover { background: #f1f5f9; border-color: #94a3b8; }
    .card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;
      padding: 24px; box-shadow: 0 4px 16px -8px rgba(15, 23, 42, 0.08);
    }
    .card h2 { font-size: 16px; font-weight: 700; margin-bottom: 16px; color: #0f172a; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    @media (max-width: 700px) { .grid-2 { grid-template-columns: 1fr; } }
    .field { margin-bottom: 18px; }
    label.field-label { display: block; font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 6px; }
    .hint { font-size: 12px; color: #64748b; margin-top: 5px; }
    input[type="text"] {
      width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px;
      font-size: 14px; color: #0f172a; background: #fff;
    }
    input[type="text"]:focus { outline: none; border-color: #005288; box-shadow: 0 0 0 3px rgba(0, 82, 136, 0.12); }
    .sites-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 4px; }
    .site-chip {
      display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px;
      border: 1px solid #cbd5e1; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 500;
      background: #f8fafc; user-select: none;
    }
    .site-chip input { accent-color: #005288; width: 15px; height: 15px; cursor: pointer; }
    .dropzone {
      display: block; width: 100%;
      border: 2px dashed #cbd5e1; border-radius: 10px; padding: 28px 20px; text-align: center;
      background: #f8fafc; cursor: pointer; transition: all 0.2s;
    }
    .dropzone.dragover { border-color: #005288; background: #eff6ff; }
    .dropzone input { display: none; }
    .dropzone-title { font-size: 14px; font-weight: 600; color: #005288; }
    .dropzone-file { font-size: 13px; color: #0f172a; margin-top: 6px; font-weight: 500; }
    .btn-primary {
      width: 100%; padding: 12px 18px; border: none; border-radius: 8px;
      background: #005288; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer;
      transition: background 0.2s;
    }
    .btn-primary:hover:not(:disabled) { background: #003c64; }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .result-box {
      display: none; border-radius: 10px; padding: 18px; margin-top: 18px;
      border: 1px solid #bbf7d0; background: #f0fdf4;
    }
    .result-box.error { border-color: #fecaca; background: #fef2f2; color: #991b1b; }
    .link-card {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
      background: #fff; border: 1px solid #dcfce7; border-radius: 8px; padding: 10px 14px; margin-top: 10px;
    }
    .link-url { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; color: #005288; word-break: break-all; }
    .link-actions { display: flex; gap: 8px; }
    .btn-mini {
      padding: 6px 10px; font-size: 12px; font-weight: 600; border-radius: 6px;
      border: 1px solid #cbd5e1; background: #fff; color: #1e293b; cursor: pointer; text-decoration: none;
    }
    .btn-mini:hover { background: #f1f5f9; }
    .btn-mini.blue { background: #005288; color: #fff; border-color: #005288; }
    .btn-mini.blue:hover { background: #003c64; }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
    th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; }
    .badge {
      display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 11px; font-weight: 600;
      background: #e0f2fe; color: #0369a1; margin-right: 4px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>eDM ZIP Uploader</h1>
        <p class="subtitle">Upload a Dreamweaver newsletter ZIP package to publish a standalone eDM page and generate marketing links.</p>
      </div>
      <div class="nav-links">
        <a href="/admin/collections/edms" class="btn-secondary">Manage eDMs in CMS</a>
        <a href="/admin" class="btn-secondary">Back to Admin</a>
      </div>
    </div>

    <div class="card">
      <h2>Upload Dreamweaver eDM Package</h2>
      <form id="edmForm">
        <div class="grid-2">
          <div class="field">
            <label class="field-label" for="edmPath">eDM Folder Path (/YYYY/MM)</label>
            <input type="text" id="edmPath" name="path" placeholder="/2026/12" required />
            <p class="hint">Published at <strong>/edm/YYYY/MM</strong> (re-uploading the same path updates the existing eDM).</p>
          </div>
          <div class="field">
            <label class="field-label" for="edmTitle">Title (Optional)</label>
            <input type="text" id="edmTitle" name="title" placeholder="Auto-detected from index.html" />
            <p class="hint">Leave blank to use og:title / &lt;title&gt; inside index.html.</p>
          </div>
        </div>

        <div class="field">
          <label class="field-label">Display on Site(s)</label>
          <div class="sites-row">
            <label class="site-chip">
              <input type="checkbox" name="sites" value="hk" checked />
              Hong Kong (hk.megaman.cc)
            </label>
            <label class="site-chip">
              <input type="checkbox" name="sites" value="uk" />
              United Kingdom (uk.megaman.cc)
            </label>
            <label class="site-chip">
              <input type="checkbox" name="sites" value="international" />
              Global (megaman.cc)
            </label>
          </div>
        </div>

        <div class="field">
          <label class="field-label">Dreamweaver ZIP File (.zip)</label>
          <label class="dropzone" id="dropzone">
            <input type="file" id="zipFile" name="zip" accept=".zip,application/zip" required />
            <div class="dropzone-title">Click to select ZIP or drag and drop here</div>
            <div class="dropzone-file" id="fileName">Should contain index.html and its img/ folder</div>
          </label>
        </div>

        <button type="submit" class="btn-primary" id="submitBtn">Upload ZIP &amp; Generate eDM Link</button>
      </form>

      <div id="resultBox" class="result-box"></div>
    </div>

    <div class="card">
      <h2>Published eDMs</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Path</th>
              <th>Sites</th>
              <th>Marketing Link</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="edmListBody">
            <tr><td colspan="5" style="color:#64748b;">Loading eDMs...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <script>
    (function () {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const pathInput = document.getElementById('edmPath');
      if (!pathInput.value) pathInput.value = '/' + yyyy + '/' + mm;

      const dropzone = document.getElementById('dropzone');
      const zipInput = document.getElementById('zipFile');
      const fileNameEl = document.getElementById('fileName');
      const form = document.getElementById('edmForm');
      const submitBtn = document.getElementById('submitBtn');
      const resultBox = document.getElementById('resultBox');

      function updateFileLabel(file) {
        if (file) {
          fileNameEl.textContent = file.name + ' (' + Math.round(file.size / 1024) + ' KB)';
        }
      }

      zipInput.addEventListener('change', () => updateFileLabel(zipInput.files[0]));
      dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
          zipInput.files = e.dataTransfer.files;
          updateFileLabel(e.dataTransfer.files[0]);
        }
      });

      function copyText(text, btn) {
        navigator.clipboard.writeText(text).then(() => {
          const orig = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = orig; }, 1500);
        });
      }
      window.__copyEdmLink = copyText;

      const SITE_URLS = {
        hk: 'https://hk.megaman.cc',
        international: 'https://megaman.cc',
        uk: 'https://uk.megaman.cc',
      };
      const SITE_LABELS = {
        hk: 'HK',
        international: 'Global',
        uk: 'UK',
      };

      async function loadRecentEdms() {
        const tbody = document.getElementById('edmListBody');
        try {
          const res = await fetch('/api/edms?sort=-updatedAt&limit=20&depth=0', { credentials: 'include' });
          const data = await res.json();
          const docs = data.docs || [];
          if (docs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="color:#64748b;">No eDMs uploaded yet.</td></tr>';
            return;
          }
          tbody.innerHTML = docs.map((doc) => {
            const sites = Array.isArray(doc.sites) && doc.sites.length ? doc.sites : ['hk'];
            const primarySite = sites.includes('hk') ? 'hk' : sites[0];
            const url = (SITE_URLS[primarySite] || SITE_URLS.hk) + '/edm' + doc.path;
            const badges = sites.map((s) => '<span class="badge">' + (SITE_LABELS[s] || s) + '</span>').join('');
            return '<tr>' +
              '<td><strong>' + escapeHtml(doc.title || 'Untitled') + '</strong></td>' +
              '<td style="font-family:monospace;">' + escapeHtml('/edm' + doc.path) + '</td>' +
              '<td>' + badges + '</td>' +
              '<td class="link-url">' + escapeHtml(url) + '</td>' +
              '<td><div class="link-actions">' +
                '<button type="button" class="btn-mini" onclick="window.__copyEdmLink(' + JSON.stringify(url) + ', this)">Copy Link</button>' +
                '<a class="btn-mini blue" href="' + escapeHtml(url) + '" target="_blank" rel="noreferrer">Open</a>' +
                '<a class="btn-mini" href="/admin/collections/edms/' + encodeURIComponent(doc.id) + '">Edit</a>' +
              '</div></td>' +
            '</tr>';
          }).join('');
        } catch (err) {
          tbody.innerHTML = '<tr><td colspan="5" style="color:#ef4444;">Failed to load eDMs list.</td></tr>';
        }
      }

      function escapeHtml(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      }

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const selectedSites = Array.from(document.querySelectorAll('input[name="sites"]:checked')).map((el) => el.value);
        if (selectedSites.length === 0) {
          alert('Please select at least one target site.');
          return;
        }
        if (!zipInput.files[0]) {
          alert('Please choose a ZIP file.');
          return;
        }

        const fd = new FormData();
        fd.append('zip', zipInput.files[0]);
        fd.append('path', pathInput.value.trim());
        fd.append('title', document.getElementById('edmTitle').value.trim());
        fd.append('sites', selectedSites.join(','));

        submitBtn.disabled = true;
        submitBtn.textContent = 'Uploading assets & publishing eDM...';
        resultBox.style.display = 'none';
        resultBox.classList.remove('error');

        try {
          const res = await fetch('/api/edms/upload', {
            method: 'POST',
            body: fd,
            credentials: 'include',
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || 'Upload failed.');
          }

          const linksHtml = (data.links || []).map((l) =>
            '<div class="link-card">' +
              '<div>' +
                '<div style="font-size:11px;font-weight:700;color:#475569;text-transform:uppercase;">' + escapeHtml(l.label) + '</div>' +
                '<div class="link-url">' + escapeHtml(l.url) + '</div>' +
              '</div>' +
              '<div class="link-actions">' +
                '<button type="button" class="btn-mini" onclick="window.__copyEdmLink(' + JSON.stringify(l.url) + ', this)">Copy Link</button>' +
                '<a class="btn-mini blue" href="' + escapeHtml(l.url) + '" target="_blank" rel="noreferrer">Open Preview</a>' +
              '</div>' +
            '</div>'
          ).join('');

          resultBox.innerHTML =
            '<div style="font-weight:700;color:#166534;">Published "' + escapeHtml(data.title) + '" (' + data.assetsUploaded + ' assets uploaded, ' + data.replacedCount + ' HTML URLs updated)</div>' +
            linksHtml +
            (data.warnings && data.warnings.length ? '<div style="margin-top:10px;font-size:12px;color:#b45309;">Warnings: ' + escapeHtml(data.warnings.join('; ')) + '</div>' : '');
          resultBox.style.display = 'block';
          loadRecentEdms();
        } catch (err) {
          resultBox.classList.add('error');
          resultBox.innerHTML = '<strong>Error:</strong> ' + escapeHtml(err.message);
          resultBox.style.display = 'block';
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Upload ZIP & Generate eDM Link';
        }
      });

      loadRecentEdms();
    })();
  </script>
</body>
</html>`;
