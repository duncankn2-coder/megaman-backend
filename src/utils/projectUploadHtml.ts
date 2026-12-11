export const projectUploadHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Project ZIP Uploader - Megaman CMS</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      padding: 36px 20px;
      line-height: 1.5;
    }
    .container { max-width: 980px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }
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
    @media (max-width: 720px) { .grid-2 { grid-template-columns: 1fr; } }
    .field { margin-bottom: 18px; }
    label.field-label { display: block; font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 6px; }
    .hint { font-size: 12px; color: #64748b; margin-top: 5px; }
    input[type="text"], select, textarea {
      width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px;
      font-size: 14px; color: #0f172a; background: #fff; font-family: inherit;
    }
    textarea.code-area {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      line-height: 1.45;
    }
    input[type="text"]:focus, select:focus, textarea:focus {
      outline: none; border-color: #005288; box-shadow: 0 0 0 3px rgba(0, 82, 136, 0.12);
    }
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
    .preview-box {
      display: none; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px;
      padding: 16px; margin-bottom: 18px;
    }
    .preview-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #005288; margin-bottom: 10px; }
    .preview-list { list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: #334155; }
    .preview-list code { background: #e2e8f0; padding: 2px 6px; border-radius: 4px; font-size: 12px; }
    .pill-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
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
    .link-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .btn-mini {
      padding: 6px 10px; font-size: 12px; font-weight: 600; border-radius: 6px;
      border: 1px solid #cbd5e1; background: #fff; color: #1e293b; cursor: pointer; text-decoration: none;
    }
    .btn-mini:hover { background: #f1f5f9; }
    .btn-mini.blue { background: #005288; border-color: #005288; color: #fff; }
    .btn-mini.blue:hover { background: #003c64; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
    th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; }
    .badge {
      display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px;
      font-weight: 600; background: #e0f2fe; color: #0369a1; margin-right: 4px;
    }
    details summary { cursor: pointer; font-size: 13px; font-weight: 600; color: #005288; margin-bottom: 8px; }
    a.login-link { color: #991b1b; font-weight: 700; text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>Project ZIP Uploader</h1>
        <p class="subtitle">Drop a project ZIP (images + .txt narrative). Images, Gallery rows, and an HTML5 module are prepared and published automatically.</p>
      </div>
      <div class="nav-links">
        <a class="btn-secondary" href="/admin/collections/projects">Manage Projects</a>
        <a class="btn-secondary" href="/admin">Back to CMS Admin</a>
      </div>
    </div>

    <div class="card">
      <h2>Upload &amp; Auto-Publish Project</h2>
      <form id="projectForm">
        <div class="field">
          <label class="field-label">Project ZIP File (.zip)</label>
          <label class="dropzone" id="dropzone">
            <input type="file" id="zipFile" accept=".zip,application/zip" required />
            <div class="dropzone-title">Click to choose a Project .zip file or drag and drop here</div>
            <div class="dropzone-file" id="fileLabel">Recommended under 4 MB per ZIP (contains banner/square images + .txt text file)</div>
          </label>
          <div class="hint" id="parseStatus">Select a ZIP file to automatically inspect images, title, location, description, and HTML5 layout.</div>
        </div>

        <div class="preview-box" id="previewBox">
          <div class="preview-title">Detected Images &amp; Gallery Rows</div>
          <ul class="preview-list" id="previewList"></ul>
        </div>

        <div class="grid-2">
          <div class="field">
            <label class="field-label" for="projectTitle">Project Title</label>
            <input type="text" id="projectTitle" name="title" placeholder="e.g. ALTO" required />
          </div>
          <div class="field">
            <label class="field-label" for="projectSlug">URL Slug</label>
            <input type="text" id="projectSlug" name="slug" placeholder="e.g. alto" required />
            <div class="hint">If this slug already exists, publishing updates that existing project cleanly.</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label class="field-label" for="projectLocation">Location</label>
            <input type="text" id="projectLocation" name="location" placeholder="e.g. Hong Kong, China" required />
          </div>
          <div class="field">
            <label class="field-label" for="applicationType">Application Type</label>
            <select id="applicationType" name="applicationType">
              <option value="hospitality">Hospitality</option>
              <option value="retail">Retail</option>
              <option value="residential">Residential</option>
              <option value="commercial">Commercial</option>
            </select>
          </div>
        </div>

        <div class="field">
          <label class="field-label">Display on Sites</label>
          <div class="sites-row">
            <label class="site-chip"><input type="checkbox" name="sites" value="international" checked /> Global Site (megaman.cc)</label>
            <label class="site-chip"><input type="checkbox" name="sites" value="hk" checked /> Hong Kong Site (hk.megaman.cc)</label>
            <label class="site-chip"><input type="checkbox" name="sites" value="uk" checked /> UK Site (uk.megaman.cc)</label>
          </div>
        </div>

        <div class="field">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
            <label class="field-label" for="projectDesc" style="margin-bottom:0;">Project Description</label>
            <div class="pill-row" id="langToggleBar" style="display:none;">
              <button type="button" class="btn-mini" id="useEnDescBtn">Use English Text</button>
              <button type="button" class="btn-mini" id="useZhDescBtn">Use 繁體中文</button>
            </div>
          </div>
          <textarea id="projectDesc" name="description" rows="6" placeholder="Project overview and narrative paragraphs..."></textarea>
          <div class="hint">Supports Markdown hyperlinks, e.g. [Learn more](/products) or [Website](https://example.com).</div>
        </div>

        <div class="field">
          <label class="site-chip" style="margin-bottom:10px;">
            <input type="checkbox" id="includeHtml5" checked />
            <span>Include HTML5 Content Module (with highlights, detected products &amp; EN/繁中 toggle)</span>
          </label>
          <details id="htmlDetails">
            <summary>View / Edit Generated HTML5 Code</summary>
            <textarea id="htmlCodeInput" class="code-area" rows="10" placeholder="HTML5 code will be generated automatically when you select a ZIP..."></textarea>
          </details>
        </div>

        <button type="submit" class="btn-primary" id="submitBtn">Upload ZIP &amp; Publish Project</button>
        <div class="result-box" id="resultBox"></div>
      </form>
    </div>

    <div class="card">
      <h2>Recently Published Projects</h2>
      <div style="overflow-x:auto;">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Slug</th>
              <th>Location</th>
              <th>Sites</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="projectListBody">
            <tr><td colspan="5" style="color:#64748b;">Loading projects...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <script>
    (function () {
      const form = document.getElementById('projectForm');
      const dropzone = document.getElementById('dropzone');
      const zipInput = document.getElementById('zipFile');
      const fileLabel = document.getElementById('fileLabel');
      const parseStatus = document.getElementById('parseStatus');
      const previewBox = document.getElementById('previewBox');
      const previewList = document.getElementById('previewList');
      const titleInput = document.getElementById('projectTitle');
      const slugInput = document.getElementById('projectSlug');
      const locationInput = document.getElementById('projectLocation');
      const appTypeSelect = document.getElementById('applicationType');
      const descInput = document.getElementById('projectDesc');
      const langToggleBar = document.getElementById('langToggleBar');
      const useEnDescBtn = document.getElementById('useEnDescBtn');
      const useZhDescBtn = document.getElementById('useZhDescBtn');
      const includeHtml5Input = document.getElementById('includeHtml5');
      const htmlCodeInput = document.getElementById('htmlCodeInput');
      const submitBtn = document.getElementById('submitBtn');
      const resultBox = document.getElementById('resultBox');

      let parsedEnDesc = '';
      let parsedZhDesc = '';
      let slugManuallyEdited = false;

      function escapeHtml(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      }

      function slugify(str) {
        return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      }

      titleInput.addEventListener('input', () => {
        if (!slugManuallyEdited) {
          slugInput.value = slugify(titleInput.value);
        }
      });
      slugInput.addEventListener('input', () => {
        slugManuallyEdited = slugInput.value.trim().length > 0;
      });

      useEnDescBtn.addEventListener('click', () => {
        if (parsedEnDesc) descInput.value = parsedEnDesc;
      });
      useZhDescBtn.addEventListener('click', () => {
        if (parsedZhDesc) descInput.value = parsedZhDesc;
      });

      async function previewZipFile(file) {
        if (!file) return;
        const sizeMb = file.size / (1024 * 1024);
        fileLabel.textContent = file.name + ' (' + sizeMb.toFixed(2) + ' MB)';
        if (sizeMb > 4.2) {
          parseStatus.style.color = '#b45309';
          parseStatus.textContent = 'Warning: ZIP is ' + sizeMb.toFixed(2) + ' MB. Vercel functions cap uploads around 4.5 MB.';
        } else {
          parseStatus.style.color = '#005288';
          parseStatus.textContent = 'Inspecting ZIP contents...';
        }

        const fd = new FormData();
        fd.append('zip', file);

        try {
          const res = await fetch('/api/projects/upload?mode=preview', {
            method: 'POST',
            body: fd,
            credentials: 'include',
          });
          if (res.status === 401) {
            parseStatus.style.color = '#991b1b';
            parseStatus.innerHTML = 'Unauthorized (401). Please <a class="login-link" href="/admin">log in to CMS Admin</a> first, then refresh this page.';
            return;
          }
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || 'Failed to inspect ZIP.');
          }

          titleInput.value = data.title || '';
          slugInput.value = data.slug || '';
          slugManuallyEdited = false;
          locationInput.value = data.location || '';
          appTypeSelect.value = data.applicationType || 'hospitality';
          parsedEnDesc = data.enDescription || '';
          parsedZhDesc = data.zhDescription || '';
          descInput.value = parsedEnDesc || parsedZhDesc || '';
          langToggleBar.style.display = parsedEnDesc && parsedZhDesc ? 'flex' : 'none';
          htmlCodeInput.value = data.htmlCode || '';

          const lines = [];
          if (data.bannerImage) {
            lines.push('<li><strong>Banner Image:</strong> <code>' + escapeHtml(data.bannerImage.name) + '</code> (' + data.bannerImage.width + 'x' + data.bannerImage.height + ')</li>');
          }
          if (data.listImage) {
            lines.push('<li><strong>List View Image:</strong> <code>' + escapeHtml(data.listImage.name) + '</code> (' + data.listImage.width + 'x' + data.listImage.height + ')</li>');
          }
          (data.contentRows || []).forEach((row, idx) => {
            lines.push(
              '<li><strong>Row ' + (idx + 1) + ' (' + escapeHtml(row.layoutType) + '):</strong> <code>' +
              escapeHtml(row.leftImage) + '</code>' +
              (row.rightImage ? ' + <code>' + escapeHtml(row.rightImage) + '</code>' : '') +
              '</li>'
            );
          });
          if (Array.isArray(data.detectedProducts) && data.detectedProducts.length) {
            lines.push('<li><strong>Detected Products:</strong> ' + data.detectedProducts.map((p) => '<span class="badge">' + escapeHtml(p) + '</span>').join(' ') + '</li>');
          }
          previewList.innerHTML = lines.join('');
          previewBox.style.display = 'block';

          parseStatus.style.color = '#166534';
          parseStatus.textContent = 'Ready! Found ' + (data.images ? data.images.length : 0) + ' image(s), ' +
            (data.contentRows ? data.contentRows.length : 0) + ' gallery row(s)' +
            (parsedZhDesc ? ' (EN + 繁體中文 detected).' : '.');
        } catch (err) {
          parseStatus.style.color = '#991b1b';
          parseStatus.textContent = 'Preview error: ' + (err && err.message ? err.message : String(err));
        }
      }

      zipInput.addEventListener('change', () => {
        if (zipInput.files.length > 0) previewZipFile(zipInput.files[0]);
      });

      dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
          zipInput.files = e.dataTransfer.files;
          previewZipFile(e.dataTransfer.files[0]);
        }
      });

      window.__copyProjectLink = function (text, btn) {
        navigator.clipboard.writeText(text).then(() => {
          const orig = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = orig; }, 1500);
        });
      };

      const SITE_URLS = {
        international: 'https://megaman.cc',
        hk: 'https://hk.megaman.cc',
        uk: 'https://uk.megaman.cc',
      };
      const SITE_LABELS = {
        international: 'Global',
        hk: 'HK',
        uk: 'UK',
      };

      async function loadRecentProjects() {
        const tbody = document.getElementById('projectListBody');
        try {
          const res = await fetch('/api/projects?sort=-updatedAt&limit=15&depth=0', { credentials: 'include' });
          const data = await res.json();
          const docs = data.docs || [];
          if (docs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="color:#64748b;">No projects yet.</td></tr>';
            return;
          }
          tbody.innerHTML = docs.map((doc) => {
            const sites = Array.isArray(doc.sites) && doc.sites.length ? doc.sites : ['international'];
            const primarySite = sites.includes('international') ? 'international' : sites[0];
            const url = (SITE_URLS[primarySite] || SITE_URLS.international) + '/projects/' + encodeURIComponent(doc.slug || doc.id);
            const badges = sites.map((s) => '<span class="badge">' + (SITE_LABELS[s] || s) + '</span>').join('');
            return '<tr>' +
              '<td><strong>' + escapeHtml(doc.title || 'Untitled') + '</strong></td>' +
              '<td style="font-family:monospace;">' + escapeHtml(doc.slug || '') + '</td>' +
              '<td>' + escapeHtml(doc.location || '') + '</td>' +
              '<td>' + badges + '</td>' +
              '<td><div class="link-actions">' +
                '<button type="button" class="btn-mini" onclick="window.__copyProjectLink(' + JSON.stringify(url) + ', this)">Copy Link</button>' +
                '<a class="btn-mini blue" href="' + escapeHtml(url) + '" target="_blank" rel="noreferrer">Open</a>' +
                '<a class="btn-mini" href="/admin/collections/projects/' + encodeURIComponent(doc.id) + '">Edit</a>' +
              '</div></td>' +
            '</tr>';
          }).join('');
        } catch (err) {
          tbody.innerHTML = '<tr><td colspan="5" style="color:#ef4444;">Failed to load projects list.</td></tr>';
        }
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
        fd.append('title', titleInput.value.trim());
        fd.append('slug', slugInput.value.trim());
        fd.append('location', locationInput.value.trim());
        fd.append('applicationType', appTypeSelect.value);
        fd.append('sites', selectedSites.join(','));
        fd.append('description', descInput.value.trim());
        fd.append('includeHtml5', includeHtml5Input.checked ? 'true' : 'false');
        fd.append('htmlCode', htmlCodeInput.value);

        submitBtn.disabled = true;
        submitBtn.textContent = 'Uploading images & publishing project...';
        resultBox.style.display = 'none';
        resultBox.classList.remove('error');

        try {
          const res = await fetch('/api/projects/upload', {
            method: 'POST',
            body: fd,
            credentials: 'include',
          });
          if (res.status === 401) {
            throw new Error('Unauthorized (401). Please log in to CMS Admin (/admin) first.');
          }
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || 'Publish failed.');
          }

          const linksHtml = (data.links || []).map((l) =>
            '<div class="link-card">' +
              '<div>' +
                '<div style="font-size:11px;font-weight:700;color:#475569;text-transform:uppercase;">' + escapeHtml(l.label) + '</div>' +
                '<div class="link-url">' + escapeHtml(l.url) + '</div>' +
              '</div>' +
              '<div class="link-actions">' +
                '<button type="button" class="btn-mini" onclick="window.__copyProjectLink(' + JSON.stringify(l.url) + ', this)">Copy Link</button>' +
                '<a class="btn-mini blue" href="' + escapeHtml(l.url) + '" target="_blank" rel="noreferrer">Open Preview</a>' +
              '</div>' +
            '</div>'
          ).join('');

          resultBox.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
              '<div style="font-weight:700;color:#166534;">' +
                escapeHtml((data.action === 'updated' ? 'Updated ' : 'Published ') + '"' + data.title + '"') +
                ' (' + data.imagesUploaded + ' images uploaded, ' + data.contentRowsCount + ' gallery rows' + (data.hasHtml5 ? ', HTML5 module' : '') + ')' +
              '</div>' +
              '<a class="btn-mini" href="' + escapeHtml(data.adminUrl || ('/admin/collections/projects/' + data.id)) + '">Edit in CMS Admin</a>' +
            '</div>' +
            linksHtml +
            (data.warnings && data.warnings.length ? '<div style="margin-top:10px;font-size:12px;color:#b45309;">Warnings: ' + escapeHtml(data.warnings.join('; ')) + '</div>' : '');
          resultBox.style.display = 'block';
          loadRecentProjects();
        } catch (err) {
          resultBox.classList.add('error');
          resultBox.innerHTML = '<strong>Error:</strong> ' + escapeHtml(err && err.message ? err.message : String(err));
          resultBox.style.display = 'block';
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Upload ZIP & Publish Project';
        }
      });

      loadRecentProjects();
    })();
  </script>
</body>
</html>`;
