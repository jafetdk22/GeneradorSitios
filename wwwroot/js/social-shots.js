// Capturas para redes sociales (Instagram): toma 3 imágenes de una plantilla
// —portada en escritorio, una sección interior y la vista móvil— y las monta
// en lienzos de 1080 px con marco de navegador / teléfono, listas para descargar.
(function () {
    const FORMATS = {
        post: { w: 1080, h: 1350, label: 'Post 4:5' },
        square: { w: 1080, h: 1080, label: 'Cuadrado 1:1' },
        story: { w: 1080, h: 1920, label: 'Historia 9:16' }
    };

    const modalEl = document.getElementById('shotsModal');
    if (!modalEl) return;
    const modal = new bootstrap.Modal(modalEl);
    const grid = modalEl.querySelector('#shotsGrid');
    const status = modalEl.querySelector('#shotsStatus');
    const titleEl = modalEl.querySelector('#shotsTitle');
    const allBtn = modalEl.querySelector('#shotsAll');
    const formatBtns = modalEl.querySelectorAll('[data-format]');

    let current = null;      // datos de la plantilla activa
    let raw = null;          // capturas sin montar { desktop, section, mobile }
    let slides = [];         // canvases finales
    let format = 'post';
    let runId = 0;

    // ---------- captura (ver site-capture.js) ----------
    const SC = window.SiteCapture;

    async function captureAll(url, id) {
        status.textContent = 'Cargando vista de escritorio…';
        let d = null, m = null;
        try {
            d = await SC.open(url, 1280, 820);
            if (id !== runId) return null;
            status.textContent = 'Capturando portada…';
            const desktop = await SC.shoot(d, 0, 820, 1.5, false);

            status.textContent = 'Capturando una sección…';
            const sec = ['servicios', 'especialidades', 'galeria', 'perfil'].map(x => d.doc.getElementById(x)).find(Boolean);
            const section = await SC.shoot(d, sec ? d.top(sec) : 900, 820, 1.5, true);
            if (id !== runId) return null;

            status.textContent = 'Cargando vista móvil…';
            m = await SC.open(url, 390, 844);
            status.textContent = 'Capturando vista móvil…';
            const mobile = await SC.shoot(m, 0, 844, 2.5, false);
            return { desktop, section, mobile };
        } finally {
            SC.close(d);
            SC.close(m);
        }
    }

    // ---------- montaje de las imágenes ----------
    function rr(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function luminance(hex) {
        const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
        if (!m) return 0;
        const n = parseInt(m[1], 16);
        const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
        return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
    }

    function wrap(ctx, text, maxW) {
        const words = text.split(' '), lines = [];
        let line = '';
        for (const w of words) {
            const t = line ? line + ' ' + w : w;
            if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
        }
        if (line) lines.push(line);
        return lines;
    }

    // Oscurece un color #rrggbb mezclándolo con negro.
    function shade(hex, amt) {
        const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
        if (!m) return '#111827';
        const n = parseInt(m[1], 16);
        const f = v => Math.round(v * (1 - amt)).toString(16).padStart(2, '0');
        return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
    }

    function background(ctx, W, H, c) {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, c.primary);
        g.addColorStop(1, shade(c.primary, .45));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        // Formas decorativas suaves.
        ctx.save();
        ctx.globalAlpha = .12;
        ctx.fillStyle = c.accent;
        ctx.beginPath(); ctx.arc(W * .92, H * .08, W * .32, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = .08;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(W * .05, H * .95, W * .4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // Encabezado de texto; devuelve la y donde termina.
    function header(ctx, W, H, c, kicker, title) {
        const light = luminance(c.primary) < .4;
        const fg = light ? '#ffffff' : '#111827';
        const pad = 80;
        let y = H > 1500 ? 170 : 90;
        ctx.textBaseline = 'top';
        ctx.fillStyle = c.accent;
        rr(ctx, pad, y, 64, 8, 4); ctx.fill();
        y += 30;
        ctx.fillStyle = fg;
        ctx.globalAlpha = .85;
        ctx.font = '600 30px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(kicker.toUpperCase(), pad, y);
        ctx.globalAlpha = 1;
        y += 52;
        const size = H > 1100 ? 66 : 56;
        ctx.font = `800 ${size}px "Segoe UI", system-ui, sans-serif`;
        for (const line of wrap(ctx, title, W - pad * 2).slice(0, 2)) { ctx.fillText(line, pad, y); y += size * 1.12; }
        return { y: y + 20, fg };
    }

    function footer(ctx, W, H, fg, text) {
        ctx.fillStyle = fg;
        ctx.globalAlpha = .75;
        ctx.font = '500 28px "Segoe UI", system-ui, sans-serif';
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'center';
        ctx.fillText(text, W / 2, H - (H > 1500 ? 150 : 56));
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
    }

    function shadow(ctx, on) {
        ctx.shadowColor = on ? 'rgba(0,0,0,.35)' : 'transparent';
        ctx.shadowBlur = on ? 60 : 0;
        ctx.shadowOffsetY = on ? 24 : 0;
    }

    function browser(ctx, img, x, y, w, url) {
        const bar = Math.round(w * .045);
        const h = bar + Math.round(w * img.height / img.width);
        shadow(ctx, true);
        ctx.fillStyle = '#ffffff';
        rr(ctx, x, y, w, h, 18); ctx.fill();
        shadow(ctx, false);
        ctx.save();
        rr(ctx, x, y, w, h, 18); ctx.clip();
        ctx.fillStyle = '#eef0f3';
        ctx.fillRect(x, y, w, bar);
        ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(x + bar * .6 + i * bar * .45, y + bar / 2, bar * .14, 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = '#ffffff';
        rr(ctx, x + w * .22, y + bar * .22, w * .56, bar * .56, bar * .28); ctx.fill();
        ctx.fillStyle = '#6b7280';
        ctx.font = `500 ${Math.round(bar * .32)}px "Segoe UI", system-ui, sans-serif`;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillText(url, x + w / 2, y + bar / 2);
        ctx.textAlign = 'left';
        ctx.drawImage(img, x, y + bar, w, h - bar);
        ctx.restore();
    }

    function phone(ctx, img, x, y, w) {
        const b = Math.round(w * .045);
        const h = Math.round((w - b * 2) * img.height / img.width) + b * 2;
        shadow(ctx, true);
        ctx.fillStyle = '#0b0b0f';
        rr(ctx, x, y, w, h, w * .14); ctx.fill();
        shadow(ctx, false);
        ctx.save();
        rr(ctx, x + b, y + b, w - b * 2, h - b * 2, w * .11); ctx.clip();
        ctx.drawImage(img, x + b, y + b, w - b * 2, h - b * 2);
        ctx.restore();
        ctx.fillStyle = '#0b0b0f';
        rr(ctx, x + w * .36, y + b + 10, w * .28, w * .06, w * .03); ctx.fill();
        return h;
    }

    // Ajusta un marco de proporción `ratio` (alto/ancho) dentro del área disponible.
    function fit(maxW, maxH, ratio) {
        let w = maxW, h = w * ratio;
        if (h > maxH) { h = maxH; w = h / ratio; }
        return { w, h };
    }

    function compose(kind, shot, c, fmt) {
        const { w: W, h: H } = FORMATS[fmt];
        const cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const ctx = cv.getContext('2d');
        background(ctx, W, H, c);
        const texts = {
            desktop: [c.kicker, c.title],
            section: [c.kicker, 'Todo lo que tus clientes necesitan saber'],
            mobile: [c.kicker, 'Se ve perfecto en el celular']
        }[kind];
        const head = header(ctx, W, H, c, texts[0], texts[1]);
        const bottom = H - (H > 1500 ? 230 : 120);
        const avail = bottom - head.y;

        if (kind === 'mobile') {
            const r = (shot.height / shot.width);
            const { w } = fit(W * .52, avail, (r * .91) + .09);
            phone(ctx, shot, (W - w) / 2, head.y + (avail - (w * .91 * r + w * .09)) / 2, w);
        } else {
            const r = shot.height / shot.width + .045;
            const { w, h } = fit(W - 120, avail, r);
            browser(ctx, shot, (W - w) / 2, head.y + (avail - h) / 2, w, c.url);
        }
        footer(ctx, W, H, head.fg, c.footer);
        return cv;
    }

    function render() {
        if (!raw) return;
        slides = ['desktop', 'section', 'mobile'].map(k => compose(k, raw[k], current, format));
        grid.innerHTML = '';
        const names = ['Portada', 'Sección', 'Móvil'];
        slides.forEach((cv, i) => {
            const col = document.createElement('div');
            col.className = 'col-12 col-md-4';
            const prev = document.createElement('img');
            prev.src = cv.toDataURL('image/jpeg', .85);
            prev.className = 'img-fluid rounded border shadow-sm mb-2 w-100';
            prev.alt = names[i];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn-sm btn-light w-100';
            btn.textContent = `⬇ ${i + 1}. ${names[i]}`;
            btn.addEventListener('click', () => download(i));
            col.append(prev, btn);
            grid.appendChild(col);
        });
        allBtn.disabled = false;
        status.textContent = `${slides.length} imágenes · ${FORMATS[format].w}×${FORMATS[format].h} px`;
    }

    function download(i) {
        return new Promise(resolve => slides[i].toBlob(blob => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `${current.file}-${format}-${i + 1}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
            resolve();
        }, 'image/png'));
    }

    allBtn.addEventListener('click', async () => {
        for (let i = 0; i < slides.length; i++) { await download(i); await new Promise(r => setTimeout(r, 350)); }
    });

    formatBtns.forEach(b => b.addEventListener('click', () => {
        format = b.dataset.format;
        formatBtns.forEach(x => x.classList.toggle('active', x === b));
        render();
    }));

    document.addEventListener('click', async e => {
        const btn = e.target.closest('[data-shots]');
        if (!btn) return;
        e.preventDefault();
        const ds = btn.dataset;
        current = {
            url: ds.domain || 'www.tusitio.com',
            kicker: ds.kicker || '',
            title: ds.title || '',
            footer: ds.footer || '',
            file: ds.file || 'captura',
            primary: ds.primary || '#14304f',
            accent: ds.accent || '#f59e0b'
        };
        titleEl.textContent = ds.name || 'Capturas';
        raw = null; slides = [];
        allBtn.disabled = true;
        grid.innerHTML = '<div class="col-12 text-center py-5"><div class="spinner-border text-secondary"></div></div>';
        modal.show();
        const id = ++runId;
        try {
            const shots = await captureAll(ds.shots, id);
            if (!shots || id !== runId) return;
            raw = shots;
            render();
        } catch (err) {
            console.error(err);
            if (id !== runId) return;
            grid.innerHTML = '';
            status.textContent = 'No se pudieron generar las capturas: ' + (err && err.message ? err.message : err);
        }
    });

    modalEl.addEventListener('hidden.bs.modal', () => { runId++; });
})();
