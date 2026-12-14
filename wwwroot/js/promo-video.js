/* =====================================================================
   Estudio de video promocional.
   Dibuja una animación por escenas en <canvas> con los datos del cliente
   (portada, perfil, servicios, galería y llamada a la acción) y la graba con
   MediaRecorder (MP4 si el navegador lo admite, si no WebM). La música se
   sintetiza con Web Audio, así que no hay archivos ni servicios externos.
   ===================================================================== */
(function () {
    'use strict';
    const D = window.VIDEO_DATA;
    if (!D) return;

    const FORMATS = { '9x16': [1080, 1920], '1x1': [1080, 1080], '4x5': [1080, 1350], '16x9': [1920, 1080] };
    const $ = id => document.getElementById(id);
    const canvas = $('vCanvas');
    const ctx = canvas.getContext('2d');

    // Textos editables (prellenados con los datos del cliente).
    $('vTagline').value = D.tagline || '';
    $('vCtaTitle').value = D.ctaTitle || '';
    $('vCtaButton').value = D.ctaButton || 'Contáctanos';
    $('vContact').value = D.contact || '';
    $('vLocation').value = D.location || '';
    // Cambiar de plantilla o de origen de datos recarga el estudio conservando formato y duración.
    const PREFS = 'promoVideoPrefs';
    function savePrefs() {
        try {
            sessionStorage.setItem(PREFS, JSON.stringify({
                fmt: document.querySelector('input[name=vfmt]:checked').value, dur: $('vDur').value,
                style: $('vStyle').value, music: $('vMusic').checked, subs: $('vSubs').checked, devices: $('vDevices').checked
            }));
        } catch { /* almacenamiento no disponible */ }
    }
    try {
        const p = JSON.parse(sessionStorage.getItem(PREFS) || 'null');
        if (p) {
            const r = document.querySelector(`input[name=vfmt][value="${p.fmt}"]`); if (r) r.checked = true;
            $('vDur').value = p.dur; $('vStyle').value = p.style; $('vMusic').checked = p.music; $('vSubs').checked = p.subs;
            if (typeof p.devices === 'boolean') $('vDevices').checked = p.devices;
        }
    } catch { /* sin preferencias */ }
    // ------------------------------------------------------------------
    // Cierre con el contacto del estudio (QR de Instagram).
    // En los videos de plantillas también reemplaza la marca ficticia del ejemplo.
    // ------------------------------------------------------------------
    const AG = window.VIDEO_AGENCY || null;
    const IS_DEMO = !!window.VIDEO_IS_DEMO;
    const agencyOn = () => !!AG && $('vAgency').checked;
    const ORIG = { brand: D.brand, profession: D.profession, initials: D.initials, domain: D.domain };
    function applyAgency() {
        const on = agencyOn();
        if (IS_DEMO) {
            const list = (AG && AG.forWhom || []).map(x => x.toLowerCase());
            const forWhom = list.length > 1 ? list.slice(0, -1).join(', ') + ' y ' + list[list.length - 1] : (list[0] || 'profesionales');
            D.brand = on ? AG.name : ORIG.brand;
            D.profession = on ? `Sitios web para ${forWhom}` : ORIG.profession;
            D.initials = on ? AG.name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() : ORIG.initials;
            D.domain = on ? 'www.tusitio.com' : ORIG.domain;
        }
        $('vCtaTitle').value = on ? AG.ctaTitle : D.ctaTitle || '';
        $('vCtaButton').value = on ? AG.ctaButton : D.ctaButton || 'Contáctanos';
        $('vContact').value = on ? '@' + AG.handle : D.contact || '';
        $('vLocation').value = on ? AG.ctaText : D.location || '';
    }
    applyAgency();

    $('vTemplate').addEventListener('change', e => {
        savePrefs();
        location.href = window.VIDEO_TEMPLATE_URL.replace('__T__', encodeURIComponent(e.target.value));
    });
    $('vSource')?.addEventListener('change', e => { savePrefs(); location.href = e.target.value; });
    document.querySelectorAll('a[href*="/Video"]').forEach(a => a.addEventListener('click', savePrefs));

    // ------------------------------------------------------------------
    // Utilidades
    // ------------------------------------------------------------------
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
    const easeInOut = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    /** Progreso 0..1 de una animación que empieza en `start` y dura `dur` (en fracción de escena). */
    const ap = (t, start, dur) => easeOut((t - start) / dur);
    const hexToRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const rgba = (h, a) => { const [r, g, b] = hexToRgb(h); return `rgba(${r},${g},${b},${a})`; };
    const C = D.colors;

    const images = {};
    function loadImage(src) {
        if (!src) return Promise.resolve(null);
        if (images[src]) return Promise.resolve(images[src]);
        return new Promise(res => {
            const img = new Image();
            img.onload = () => { images[src] = img; res(img); };
            img.onerror = () => res(null);
            img.src = src;
        });
    }

    let W = 1080, H = 1920, U = 1; // U = unidad relativa (1 en 1080 px)
    const portrait = () => H > W * 1.1;
    const landscape = () => W > H * 1.1;
    const headFont = (size, weight = 700, italic = false) => `${italic ? 'italic ' : ''}${weight} ${Math.round(size * U)}px ${D.fonts.headingStack}`;
    const bodyFont = (size, weight = 400) => `${weight} ${Math.round(size * U)}px ${D.fonts.bodyStack}`;

    /** Imagen tipo "object-fit: cover" con efecto Ken Burns (zoom y desplazamiento). */
    function drawCover(img, x, y, w, h, zoom = 1, panX = 0, panY = 0) {
        if (!img) { ctx.fillStyle = C.primary; ctx.fillRect(x, y, w, h); return; }
        const r = Math.max(w / img.width, h / img.height) * zoom;
        const iw = img.width * r, ih = img.height * r;
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        ctx.drawImage(img, x + (w - iw) / 2 + panX * (iw - w) / 2, y + (h - ih) / 2 + panY * (ih - h) / 2, iw, ih);
        ctx.restore();
    }

    function roundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function wrap(text, maxW, font, maxLines = 6) {
        ctx.font = font;
        const words = String(text || '').split(/\s+/).filter(Boolean);
        const lines = [];
        let line = '';
        for (const w of words) {
            const test = line ? line + ' ' + w : w;
            if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
        }
        if (line) lines.push(line);
        if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] += '…'; }
        return lines;
    }

    /** Texto en varias líneas. Devuelve la coordenada y final. */
    function text(lines, x, y, font, color, lh, align = 'left', alpha = 1, dx = 0) {
        ctx.save();
        ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'top';
        ctx.globalAlpha *= alpha;
        lines.forEach((l, i) => ctx.fillText(l, x + dx, y + i * lh));
        ctx.restore();
        return y + lines.length * lh;
    }

    /** Texto que se ajusta automáticamente para caber en el ancho/alto indicado. */
    function fitText(str, maxW, maxH, size, minSize, fontFn, maxLines = 4) {
        let s = size, lines;
        do {
            lines = wrap(str, maxW, fontFn(s), maxLines);
            if (lines.length * s * 1.15 * U <= maxH) break;
            s -= 4;
        } while (s > minSize);
        return { lines, size: s, lh: s * 1.15 * U };
    }

    // ------------------------------------------------------------------
    // Escenas: cada una recibe t (0..1 dentro de la escena)
    // ------------------------------------------------------------------
    const S = () => style;
    let style = D.style;

    function overlayFor(kind) {
        if (kind === 'elegante') {
            const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .2, W / 2, H / 2, Math.max(W, H) * .75);
            g.addColorStop(0, rgba(C.primary, .45)); g.addColorStop(1, rgba(C.primary, .92));
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        } else if (kind === 'dinamico') {
            const g = ctx.createLinearGradient(0, 0, W, H);
            g.addColorStop(0, rgba(C.primary, .92)); g.addColorStop(.6, rgba(C.primary, .55)); g.addColorStop(1, rgba(C.accent, .35));
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        } else {
            ctx.fillStyle = rgba(C.primary, .35); ctx.fillRect(0, 0, W, H);
        }
    }

    function monogram(cx, cy, r, alpha) {
        ctx.save();
        ctx.globalAlpha *= alpha;
        ctx.fillStyle = C.accent;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.onAccent; ctx.font = headFont(r / U * .8); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(D.initials || '', cx, cy + r * .04);
        ctx.restore();
    }

    // ------------------------------------------------------------------
    // Escenas con el sitio real dentro de una computadora y un celular
    // ------------------------------------------------------------------
    const shade = (h, k) => { const [r, g, b] = hexToRgb(h).map(v => Math.round(v * (1 - k))); return `rgb(${r},${g},${b})`; };

    /** Fondo con degradado, marca y titular; devuelve el área libre para el dispositivo. */
    function deviceStage(t, title) {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, C.primary); g.addColorStop(1, shade(C.primary, .45));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.fillStyle = C.accent; ctx.globalAlpha *= .14;
        ctx.beginPath(); ctx.arc(W * (.9 - .05 * t), H * .1, Math.max(W, H) * .3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.fillStyle = '#ffffff'; ctx.globalAlpha *= .07;
        ctx.beginPath(); ctx.arc(W * .05, H * (.95 - .04 * t), Math.max(W, H) * .32, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const pad = 80 * U, a1 = ap(t, 0, .25), a2 = ap(t, .08, .3);
        const elegant = S() === 'elegante';
        const tFont = s => headFont(s, elegant ? 500 : 800, elegant);
        if (landscape()) {
            const tw = W * .34;
            let y = H * .34;
            ctx.save(); ctx.globalAlpha *= a1; ctx.fillStyle = C.accent; ctx.fillRect(pad, y, 70 * U * a1, 8 * U); ctx.restore();
            y = text(wrap(D.brand.toUpperCase(), tw, bodyFont(28, 800), 2), pad, y + 34 * U, bodyFont(28, 800), C.onPrimary, 38 * U, 'left', a1 * .85);
            const tl = fitText(title, tw, H * .35, 76, 40, tFont, 3);
            text(tl.lines, pad, y + 20 * U, tFont(tl.size), C.onPrimary, tl.lh, 'left', a2, (1 - a2) * -60 * U);
            return { x: pad + tw + 60 * U, y: pad, w: W - tw - pad * 2 - 60 * U, h: H - pad * 2 };
        }
        let y = portrait() ? H * .085 : 70 * U;
        ctx.save(); ctx.globalAlpha *= a1; ctx.fillStyle = C.accent; ctx.fillRect(pad, y, 70 * U * a1, 8 * U); ctx.restore();
        y = text(wrap(D.brand.toUpperCase(), W - pad * 2, bodyFont(30, 800), 1), pad, y + 30 * U, bodyFont(30, 800), C.onPrimary, 40 * U, 'left', a1 * .85);
        const tl = fitText(title, W - pad * 2, 200 * U, portrait() ? 76 : 64, 40, tFont, 2);
        y = text(tl.lines, pad, y + 14 * U, tFont(tl.size), C.onPrimary, tl.lh, 'left', a2, (1 - a2) * -60 * U);
        const bottom = portrait() ? H * .06 : 50 * U;
        return { x: pad * .6, y: y + 40 * U, w: W - pad * 1.2, h: H - y - 40 * U - bottom };
    }

    function deviceShadow() {
        ctx.shadowColor = 'rgba(0,0,0,.4)';
        ctx.shadowBlur = 60 * U;
        ctx.shadowOffsetY = 26 * U;
    }

    // ---------- navegación simulada ----------
    // SITE.desktop / SITE.mobile = { img, k (px de imagen por px CSS), cssW, lay, strip }
    let SITE = { desktop: null, mobile: null };
    const DUR = {}; // duración en segundos de cada escena (la fija timeline)

    /** Pinta el viewport del sitio con desplazamiento `scroll` (px CSS) dentro del rectángulo de pantalla. */
    function drawViewport(site, x, y, w, h, scroll) {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, h);
        if (!site) return;
        const s = w / site.cssW, k = site.k;
        const sy = scroll * k, sh = Math.min(h / s * k, site.img.height - sy);
        if (sh > 0) ctx.drawImage(site.img, 0, sy, site.img.width, sh, x, y, w, sh / k * s);
        // Encabezado pegajoso: se queda arriba al bajar por la página.
        const st = site.lay.sticky;
        if (st && site.strip && scroll > st.pageTop - st.cssTop) {
            ctx.drawImage(site.strip, 0, 0, site.strip.width, site.strip.height, x, y + st.cssTop * s, w, st.height * s);
        }
        // Botón flotante de WhatsApp.
        if (site.lay.wa) {
            const r = 29 * s, cx = x + w - (20 + 29) * s, cy = y + h - (20 + 29) * s;
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 12 * s; ctx.shadowOffsetY = 5 * s;
            ctx.fillStyle = '#25d366'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            ctx.save();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * s;
            ctx.beginPath(); ctx.arc(cx, cy, r * .48, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx - r * .38, cy + r * .3); ctx.lineTo(cx - r * .5, cy + r * .55); ctx.lineTo(cx - r * .18, cy + r * .45); ctx.stroke();
            ctx.restore();
        }
    }

    /** Paradas de la navegación: posiciones de scroll de cada sección (máx. n, siempre termina en la última). */
    function navStops(site, vpH, n) {
        const lay = site.lay;
        const maxScroll = Math.max(0, site.cssH - vpH);
        const st = lay.sticky, cover = st ? Math.max(0, st.height + st.cssTop) : 0;
        let list = lay.sections.map(s => ({ id: s.id, y: clamp(s.top - cover, 0, maxScroll) }))
            .filter((s, i, arr) => s.y > 40 && (i === 0 || s.y - arr[i - 1].y > 60));
        if (!list.length) list = [{ id: '', y: Math.min(maxScroll, vpH * .9) }, { id: '', y: maxScroll }];
        if (list.length > n) {
            const pick = [];
            for (let i = 0; i < n; i++) pick.push(list[Math.round(i * (list.length - 1) / (n - 1))]);
            list = pick.filter((s, i, arr) => arr.indexOf(s) === i);
        }
        return list;
    }

    /** Posición en el viewport (px CSS) de un punto del encabezado según el scroll actual. */
    function headerPoint(site, p, scroll) {
        const st = site.lay.sticky;
        if (st && scroll > st.pageTop - st.cssTop && p.y >= st.pageTop && p.y <= st.pageTop + st.height)
            return { x: p.x, y: p.y - st.pageTop + st.cssTop };
        return { x: p.x, y: p.y - scroll };
    }

    /**
     * Estado de la navegación en t (0..1): scroll, puntero y clic.
     * En escritorio el puntero va al enlace del menú, hace clic y la página baja a la sección;
     * en el celular el dedo desliza hacia arriba.
     */
    function navState(site, vpH, t, n, mobile) {
        const stops = navStops(site, vpH, n);
        const start = .12, end = .96;
        const seg = (end - start) / stops.length;
        let scroll = 0, prev = 0;
        let pointer = { x: site.cssW * (mobile ? .5 : .62), y: vpH * (mobile ? .7 : .55) };
        let click = 0, touch = 0;
        for (let i = 0; i < stops.length; i++) {
            const s0 = start + i * seg;
            const u = clamp((t - s0) / seg);
            if (t < s0) break;
            const link = !mobile && site.lay.links[stops[i].id];
            const lp = link ? headerPoint(site, link, prev) : null;
            const usable = lp && lp.y > 0 && lp.y < vpH;
            if (usable) {
                const from = pointer;
                const m = easeInOut(u / .35);
                pointer = { x: from.x + (lp.x - from.x) * m, y: from.y + (lp.y - from.y) * m };
                if (u > .35 && u < .55) click = 1 - (u - .35) / .2;
                scroll = prev + (stops[i].y - prev) * easeInOut((u - .42) / .45);
                if (u >= .42) pointer = headerPoint(site, link, scroll);
            } else if (mobile) {
                const m = clamp((u - .1) / .7);
                scroll = prev + (stops[i].y - prev) * easeInOut(m);
                touch = m > 0 && m < 1 ? Math.sin(m * Math.PI) : 0;
                pointer = { x: site.cssW * .55, y: vpH * (.78 - .45 * easeInOut(m)) };
            } else {
                scroll = prev + (stops[i].y - prev) * easeInOut((u - .15) / .7);
                pointer = { x: site.cssW * .62, y: vpH * .55 };
            }
            prev = stops[i].y;
            if (u < 1) break;
            scroll = prev;
        }
        return { scroll, pointer, click, touch };
    }

    function drawCursor(x, y, size, click) {
        if (click > 0) {
            ctx.save();
            ctx.globalAlpha *= click * .7;
            ctx.strokeStyle = C.accent; ctx.lineWidth = 4 * U;
            ctx.beginPath(); ctx.arc(x, y, size * (1.6 - click), 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }
        ctx.save();
        ctx.translate(x, y); ctx.scale(size / 24, size / 24);
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.lineTo(5.5, 17); ctx.lineTo(9.5, 26); ctx.lineTo(13, 24.5); ctx.lineTo(9, 16); ctx.lineTo(16, 16); ctx.closePath();
        ctx.fillStyle = '#111827'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
        ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 4;
        ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
        ctx.restore();
    }

    function drawTouch(x, y, r, a) {
        if (a <= 0) return;
        ctx.save();
        ctx.globalAlpha *= a * .85;
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.strokeStyle = 'rgba(17,24,39,.35)'; ctx.lineWidth = 2 * U;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    function browserFrame(site, x, y, w, sh, t, url) {
        const bar = w * .045, h = bar + sh, r = 16 * U;
        ctx.save(); deviceShadow(); ctx.fillStyle = '#ffffff'; roundRect(x, y, w, h, r); ctx.fill(); ctx.restore();
        ctx.save();
        roundRect(x, y, w, h, r); ctx.clip();
        ctx.fillStyle = '#eef0f3'; ctx.fillRect(x, y, w, bar);
        ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
            ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + bar * .6 + i * bar * .45, y + bar / 2, bar * .14, 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = '#ffffff'; roundRect(x + w * .22, y + bar * .22, w * .56, bar * .56, bar * .28); ctx.fill();
        ctx.fillStyle = '#6b7280'; ctx.font = `500 ${Math.round(bar * .34)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(url || 'www.tusitio.com', x + w / 2, y + bar / 2, w * .5);
        if (site) {
            const s = w / site.cssW, vpH = sh / s;
            const n = clamp(Math.round((DUR.desktop || 5) / 1.5), 2, 5);
            const st = navState(site, vpH, t, n, false);
            ctx.beginPath(); ctx.rect(x, y + bar, w, sh); ctx.clip();
            drawViewport(site, x, y + bar, w, sh, st.scroll);
            drawCursor(x + st.pointer.x * s, y + bar + st.pointer.y * s, Math.max(26 * U, w * .028), st.click);
        } else drawViewport(null, x, y + bar, w, sh, 0);
        ctx.restore();
    }

    function phoneFrame(site, x, y, w, h, b, t) {
        ctx.save(); deviceShadow(); ctx.fillStyle = '#0b0b0f'; roundRect(x, y, w, h, w * .14); ctx.fill(); ctx.restore();
        ctx.save();
        const sx = x + b, sy = y + b, sw = w - b * 2, sh = h - b * 2;
        roundRect(sx, sy, sw, sh, w * .11); ctx.clip();
        if (site) {
            const s = sw / site.cssW, vpH = sh / s;
            const n = clamp(Math.round((DUR.mobile || 4.5) / 1.4), 2, 5);
            const st = navState(site, vpH, t, n, true);
            drawViewport(site, sx, sy, sw, sh, st.scroll);
            drawTouch(sx + st.pointer.x * s, sy + st.pointer.y * s, sw * .07, st.touch);
        } else drawViewport(null, sx, sy, sw, sh, 0);
        ctx.restore();
        ctx.fillStyle = '#0b0b0f'; roundRect(x + w * .36, y + b + 10 * U, w * .28, w * .06, w * .03); ctx.fill();
    }

    /** Captura el sitio completo en escritorio y en celular, con las posiciones del menú y las secciones. */
    let shotsPromise = null;
    function captureSite() {
        if (shotsPromise) return shotsPromise;
        if (!window.SiteCapture || !window.VIDEO_SITE_URL) return (shotsPromise = Promise.resolve(false));
        const SC = window.SiteCapture, url = window.VIDEO_SITE_URL;
        const prev = $('vStatus').textContent;
        $('vStatus').textContent = 'Capturando el sitio para navegarlo en computadora y celular…';
        const grab = async (cssW, cssVH, maxH, ratio) => {
            const page = await SC.open(url, cssW, cssVH);
            try {
                const lay = SC.layout(page);
                lay.wa = !!page.doc.querySelector('.wa-float');
                const cssH = Math.min(lay.pageHeight, maxH);
                const img = await SC.shoot(page, 0, cssH, ratio, false);
                // Encabezados transparentes se vuelven sólidos al hacer scroll (clase "scrolled").
                const solid = page.doc.querySelector('[data-scroll-solid]');
                if (solid && lay.sticky) { solid.classList.add('scrolled'); lay.sticky.height = solid.getBoundingClientRect().height; }
                const strip = lay.sticky ? await SC.shoot(page, lay.sticky.pageTop, lay.sticky.height, ratio, false) : null;
                return { img, strip, lay, cssW, cssH, k: img.width / cssW };
            } finally { SC.close(page); }
        };
        shotsPromise = (async () => {
            try {
                SITE.desktop = await grab(1280, 820, 6500, 1);
                SITE.mobile = await grab(390, 844, 9000, 1.6);
                $('vStatus').textContent = prev;
                return true;
            } catch (e) {
                console.error(e);
                SITE = { desktop: null, mobile: null };
                $('vStatus').textContent = 'No se pudo capturar el sitio; el video se genera sin la navegación en dispositivos. ' + (e && e.message ? e.message : '');
                return false;
            }
        })();
        return shotsPromise;
    }
    const devicesOn = () => $('vDevices').checked && !!SITE.desktop && !!SITE.mobile;

    /**
     * Pinta el QR con el color principal de la plantilla. Si el color es claro se oscurece
     * hasta tener contraste suficiente con el fondo blanco, para que siga escaneándose.
     */
    function tintQr(img) {
        if (!img) return null;
        const lum = ([r, g, b]) => {
            const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
            return .2126 * f(r) + .7152 * f(g) + .0722 * f(b);
        };
        let dark = hexToRgb(C.primary);
        // Contraste mínimo ~7:1 con blanco (luminancia relativa ≤ 0.1).
        for (let i = 0; i < 20 && lum(dark) > .1; i++) dark = dark.map(v => Math.round(v * .85));
        const cv = document.createElement('canvas');
        cv.width = img.width; cv.height = img.height;
        const c = cv.getContext('2d');
        c.drawImage(img, 0, 0);
        try {
            const data = c.getImageData(0, 0, cv.width, cv.height);
            const p = data.data;
            for (let i = 0; i < p.length; i += 4) {
                const k = (p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114) / 255; // 0 = oscuro, 1 = claro
                p[i] = Math.round(dark[0] + (255 - dark[0]) * k);
                p[i + 1] = Math.round(dark[1] + (255 - dark[1]) * k);
                p[i + 2] = Math.round(dark[2] + (255 - dark[2]) * k);
            }
            c.putImageData(data, 0, 0);
        } catch { return img; /* imagen no accesible: se usa tal cual */ }
        return cv;
    }

    /** Cierre: "contáctanos para crear tu sitio" con el QR de Instagram del estudio. */
    function ctaAgency(t) {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, C.primary); g.addColorStop(1, shade(C.primary, .5));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.fillStyle = C.accent; ctx.globalAlpha *= .14;
        ctx.beginPath(); ctx.arc(W * .88, H * .1, Math.max(W, H) * .32 * (.9 + .1 * t), 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(W * .08, H * .95, Math.max(W, H) * .26, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const a1 = ap(t, 0, .25), a2 = ap(t, .12, .3), a3 = ap(t, .25, .3), a4 = ap(t, .4, .3);
        const elegant = S() === 'elegante';
        const tFont = s => headFont(s, elegant ? 500 : 800, elegant);
        const title = $('vCtaTitle').value, button = $('vCtaButton').value;
        const handle = $('vContact').value, sub = $('vLocation').value;

        // Tarjeta blanca con el QR (sin suavizado para que siga siendo legible).
        const qrCard = (cx, cy, size, alpha) => {
            const img = IMG.qr, ratio = img.height / img.width;
            const pad = size * .07, cw = size, ch = (size - pad * 2) * ratio + pad * 2;
            ctx.save();
            ctx.globalAlpha *= alpha;
            ctx.translate(cx, cy); const sc = .85 + .15 * alpha; ctx.scale(sc, sc);
            ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 50 * U; ctx.shadowOffsetY = 20 * U;
            ctx.fillStyle = '#ffffff'; roundRect(-cw / 2, -ch / 2, cw, ch, 28 * U); ctx.fill();
            ctx.shadowColor = 'transparent';
            // Marco con el color de acento de la plantilla.
            const ring = 9 * U;
            ctx.strokeStyle = C.accent; ctx.lineWidth = ring;
            roundRect(-cw / 2 + ring / 2, -ch / 2 + ring / 2, cw - ring, ch - ring, 28 * U - ring / 2); ctx.stroke();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, -cw / 2 + pad, -ch / 2 + pad, cw - pad * 2, ch - pad * 2);
            ctx.restore();
            return ch;
        };
        ctx.font = bodyFont(38, 800);
        const bw = Math.min(W * .8, ctx.measureText(button).width + 110 * U), bh = 96 * U;
        const pill = (cx, y, alpha) => {
            ctx.save(); ctx.globalAlpha *= alpha;
            ctx.font = bodyFont(38, 800);
            const pulse = 1 + .035 * Math.sin(t * Math.PI * 6) * alpha;
            ctx.translate(cx, y + bh / 2); ctx.scale(pulse, pulse);
            ctx.fillStyle = C.accent; roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fill();
            ctx.fillStyle = C.onAccent; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(button, 0, 3 * U, bw - 40 * U);
            ctx.restore();
            return bh;
        };

        if (landscape()) {
            const pad = 110 * U, tw = W * .5;
            const tl = fitText(title, tw, H * .38, 80, 40, tFont, 3);
            let y = H * .2;
            y = text(tl.lines, pad, y, tFont(tl.size), C.onPrimary, tl.lh, 'left', a1, (1 - a1) * -60 * U);
            y += 40 * U;
            y += pill(pad + bw / 2, y, a2) + 40 * U;
            y = text([handle], pad, y, headFont(56, 800), C.onPrimary, 64 * U, 'left', a3);
            text(wrap(sub, tw, bodyFont(32), 2), pad, y + 8 * U, bodyFont(32), rgba(C.onPrimary, .8), 42 * U, 'left', a3);
            qrCard(W * .77, H / 2, H * .55, a4);
            return;
        }

        const pad = 90 * U;
        const qrSize = portrait() ? W * .56 : Math.min(W * .4, H * .36);
        const tl = fitText(title, W - pad * 2, H * (portrait() ? .2 : .18), portrait() ? 88 : 68, 40, tFont, 3);
        const qrH = qrSize * .86 * (IMG.qr.height / IMG.qr.width) + qrSize * .14; // alto de la tarjeta
        const gap = (portrait() ? 56 : 30) * U;
        const blockH = tl.lines.length * tl.lh + gap + 96 * U + gap + qrH + gap + 64 * U + 50 * U;
        let y = Math.max(70 * U, (H - blockH) / 2);
        y = text(tl.lines, W / 2, y, tFont(tl.size), C.onPrimary, tl.lh, 'center', a1, 0);
        y += gap;
        y += pill(W / 2, y, a2) + gap;
        y += qrCard(W / 2, y + qrH / 2, qrSize, a4) + gap * .6;
        y = text([handle], W / 2, y, headFont(portrait() ? 56 : 46, 800), C.onPrimary, (portrait() ? 64 : 54) * U, 'center', a3);
        text(wrap(sub, W - pad * 2, bodyFont(32), 2), W / 2, y + 6 * U, bodyFont(32), rgba(C.onPrimary, .8), 42 * U, 'center', a3);
    }

    const scenes = {
        intro(t) {
            drawCover(IMG.cover, 0, 0, W, H, 1.02 + .12 * t, -.2 + .4 * t, 0);
            overlayFor(S());
            const pad = 90 * U;
            if (S() === 'elegante') {
                const a1 = ap(t, .05, .25), a2 = ap(t, .2, .3), a3 = ap(t, .35, .3);
                monogram(W / 2, H * .36, 70 * U, a1);
                const name = fitText(D.brand, W - pad * 2, H * .2, portrait() ? 104 : 96, 48, s => headFont(s, 500, true), 3);
                let y = text(name.lines, W / 2, H * .36 + 120 * U, headFont(name.size, 500, true), C.onPrimary, name.lh, 'center', a2, 0);
                ctx.save(); ctx.globalAlpha = a3; ctx.fillStyle = C.accent;
                ctx.fillRect(W / 2 - 60 * U * a3, y + 30 * U, 120 * U * a3, 3 * U); ctx.restore();
                text(wrap(D.profession.toUpperCase(), W - pad * 2, bodyFont(30, 600), 2), W / 2, y + 60 * U, bodyFont(30, 600), C.onPrimary, 42 * U, 'center', a3);
            } else if (S() === 'dinamico') {
                // Franja de acento que barre la pantalla.
                const sweep = easeInOut(t / .35);
                ctx.save(); ctx.fillStyle = C.accent; ctx.globalAlpha = .9;
                ctx.translate(W * (-0.6 + 1.6 * sweep), 0); ctx.rotate(-.18);
                ctx.fillRect(-W * .1, -H * .2, 26 * U, H * 1.6); ctx.restore();
                const a1 = ap(t, .15, .25), a2 = ap(t, .25, .3), a3 = ap(t, .4, .3);
                const x = pad, top = portrait() ? H * .5 : H * .3;
                text(wrap(D.profession.toUpperCase(), W - pad * 2, bodyFont(30, 800), 2), x, top, bodyFont(30, 800), C.accent, 40 * U, 'left', a1, (1 - a1) * -80 * U);
                const name = fitText(D.brand, W - pad * 2, H * .3, portrait() ? 128 : 112, 56, s => headFont(s, 800), 3);
                const y = text(name.lines, x, top + 70 * U, headFont(name.size, 800), C.onPrimary, name.lh, 'left', a2, (1 - a2) * -140 * U);
                ctx.save(); ctx.globalAlpha = a3; ctx.fillStyle = C.accent; ctx.fillRect(x, y + 30 * U, 180 * U * a3, 10 * U); ctx.restore();
            } else {
                // Corporativo: panel inferior sólido.
                const ph = (portrait() ? .38 : .44) * H;
                const a1 = ap(t, .05, .3), a2 = ap(t, .25, .3), a3 = ap(t, .4, .3);
                ctx.save(); ctx.fillStyle = C.primary; ctx.globalAlpha = .94;
                ctx.fillRect(0, H - ph * a1, W, ph); ctx.restore();
                ctx.fillStyle = C.accent; ctx.fillRect(0, H - ph * a1, W * a2, 8 * U);
                const x = pad, top = H - ph + 70 * U;
                monogram(x + 50 * U, top + 50 * U, 50 * U, a2);
                const name = fitText(D.brand, W - pad * 2, ph * .45, portrait() ? 96 : 84, 44, s => headFont(s, 700), 3);
                const y = text(name.lines, x, top + 130 * U, headFont(name.size, 700), C.onPrimary, name.lh, 'left', a2);
                text(wrap(D.profession, W - pad * 2, bodyFont(34, 400), 2), x, y + 18 * U, bodyFont(34, 400), C.onPrimary, 44 * U, 'left', a3);
            }
        },

        about(t) {
            const tagline = $('vTagline').value || D.tagline;
            ctx.fillStyle = S() === 'corporativo' ? C.secondary : C.primary;
            ctx.fillRect(0, 0, W, H);
            const fg = S() === 'corporativo' ? C.primaryOnSecondary : C.onPrimary;
            const fgSoft = S() === 'corporativo' ? rgba(C.onSecondary === '#ffffff' ? '#ffffff' : '#16181d', .75) : rgba(C.onPrimary, .8);
            const pad = 90 * U;
            const a1 = ap(t, 0, .3), a2 = ap(t, .15, .3), a3 = ap(t, .3, .3);
            let tx, ty, tw;
            if (landscape()) {
                drawCover(IMG.profile, 0, 0, W * .45 * a1 + 1, H, 1.05 + .05 * t);
                tx = W * .45 + pad; ty = H * .25; tw = W * .55 - pad * 2;
            } else if (S() === 'elegante') {
                const r = (portrait() ? 230 : 170) * U;
                const cy = (portrait() ? H * .28 : H * .27);
                ctx.save(); ctx.globalAlpha = a1;
                ctx.strokeStyle = C.accent; ctx.lineWidth = 4 * U;
                ctx.beginPath(); ctx.arc(W / 2, cy, r + 16 * U, 0, Math.PI * 2 * a1); ctx.stroke();
                ctx.beginPath(); ctx.arc(W / 2, cy, r, 0, Math.PI * 2); ctx.clip();
                drawCover(IMG.profile, W / 2 - r, cy - r, r * 2, r * 2, 1.05 + .05 * t);
                ctx.restore();
                tx = W / 2; ty = cy + r + 80 * U; tw = W - pad * 2;
            } else {
                const ih = (portrait() ? .46 : .42) * H;
                drawCover(IMG.profile, 0, 0, W, ih * a1 + 1, 1.05 + .06 * t);
                if (S() === 'dinamico') { ctx.fillStyle = C.accent; ctx.fillRect(0, ih * a1 - 10 * U, W * a2, 10 * U); }
                tx = pad; ty = ih + 70 * U; tw = W - pad * 2;
            }
            const center = S() === 'elegante' && !landscape();
            const align = center ? 'center' : 'left';
            const room = H - ty - pad;
            const tl = fitText(tagline, tw, room * .55, portrait() ? 80 : 68, 40, s => headFont(s, S() === 'elegante' ? 500 : 800, S() === 'elegante'), 4);
            const y = text(tl.lines, tx, ty, headFont(tl.size, S() === 'elegante' ? 500 : 800, S() === 'elegante'), fg, tl.lh, align, a2, S() === 'dinamico' ? (1 - a2) * 120 * U : 0);
            const desc = wrap(D.description, tw, bodyFont(34), portrait() ? 5 : 3);
            text(desc, tx, y + 34 * U, bodyFont(34), fgSoft, 48 * U, align, a3);
            if (D.years) {
                const by = H - pad - 90 * U;
                if (by > y + 34 * U + desc.length * 48 * U + 40 * U) {
                    ctx.save(); ctx.globalAlpha = ap(t, .45, .3);
                    const bw = 380 * U, bx = center ? W / 2 - bw / 2 : tx;
                    ctx.fillStyle = C.accent; roundRect(bx, by, bw, 90 * U, 45 * U); ctx.fill();
                    ctx.fillStyle = C.onAccent; ctx.font = headFont(38, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(`${D.years}+ años de experiencia`, bx + bw / 2, by + 46 * U, bw - 40 * U);
                    ctx.restore();
                }
            }
        },

        services(t) {
            const list = D.services.slice(0, portrait() ? 5 : 4);
            ctx.fillStyle = C.secondary; ctx.fillRect(0, 0, W, H);
            if (S() === 'dinamico' && IMG.services[0]) {
                ctx.save(); ctx.globalAlpha = .12; drawCover(IMG.services[0], 0, 0, W, H, 1.1 + .1 * t); ctx.restore();
            }
            const pad = 90 * U;
            const fg = C.primaryOnSecondary;
            const soft = C.onSecondary === '#ffffff' ? 'rgba(255,255,255,.78)' : 'rgba(22,24,29,.7)';
            const a0 = ap(t, 0, .2);
            const center = S() === 'elegante';
            let y = (portrait() ? H * .12 : H * .1);
            text([S() === 'elegante' ? 'Servicios' : 'SERVICIOS'], center ? W / 2 : pad, y, bodyFont(30, 800), C.accent, 40 * U, center ? 'center' : 'left', a0);
            const title = fitText(S() === 'elegante' ? '¿Cómo podemos ayudarte?' : 'Lo que hacemos por ti', W - pad * 2, 220 * U, landscape() ? 72 : 80, 44, s => headFont(s, 700, S() === 'elegante'), 2);
            y = text(title.lines, center ? W / 2 : pad, y + 56 * U, headFont(title.size, 700, S() === 'elegante'), fg, title.lh, center ? 'center' : 'left', a0);
            y += 50 * U;
            const available = H - y - pad;
            const cols = landscape() && list.length > 2 ? 2 : 1;
            const rows = Math.ceil(list.length / cols);
            const colW = (W - pad * 2 - (cols - 1) * 40 * U) / cols;
            const rowH = Math.min(available / Math.max(rows, 1), (portrait() ? 300 : landscape() ? 210 : 230) * U);
            y += Math.max(0, (available - rowH * rows) * .4); // centra la lista en el espacio libre
            list.forEach((s, i) => {
                const a = ap(t, .12 + i * (.55 / list.length), .22);
                const col = i % cols, row = Math.floor(i / cols);
                const x = pad + col * (colW + 40 * U), iy = y + row * rowH;
                ctx.save(); ctx.globalAlpha = a;
                const dx = (1 - a) * (S() === 'dinamico' ? 160 : 60) * U;
                ctx.translate(dx, 0);
                if (S() === 'corporativo' || S() === 'dinamico') {
                    ctx.fillStyle = C.onSecondary === '#ffffff' ? 'rgba(255,255,255,.08)' : '#ffffff';
                    roundRect(x, iy, colW, rowH - 22 * U, 22 * U); ctx.fill();
                }
                const r = 36 * U, cx = x + 30 * U + r, cy = iy + 26 * U + r;
                ctx.fillStyle = C.accent; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = C.onAccent; ctx.font = headFont(32, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(String(i + 1).padStart(2, '0'), cx, cy + 2 * U);
                const tx = cx + r + 30 * U, tw = x + colW - tx - 30 * U;
                const tl = wrap(s.title, tw, headFont(44, 700), 2);
                const ey = text(tl, tx, iy + 28 * U, headFont(44, 700), fg, 52 * U);
                const roomDesc = rowH - 22 * U - (ey - iy) - 24 * U;
                if (s.desc && roomDesc > 40 * U) text(wrap(s.desc, tw, bodyFont(30), Math.max(1, Math.floor(roomDesc / (40 * U)))), tx, ey + 6 * U, bodyFont(30), soft, 40 * U);
                ctx.restore();
            });
        },

        gallery(t) {
            const g = IMG.gallery.length ? IMG.gallery : [IMG.cover];
            ctx.fillStyle = C.primary; ctx.fillRect(0, 0, W, H);
            const gap = 16 * U;
            const n = Math.min(g.length, portrait() ? 3 : 4);
            const cells = [];
            if (n === 1) cells.push([0, 0, W, H]);
            else if (portrait()) {
                const h1 = H * .5;
                cells.push([0, 0, W, h1]);
                const rest = n - 1, w2 = (W - gap * (rest - 1)) / rest;
                for (let i = 0; i < rest; i++) cells.push([i * (w2 + gap), h1 + gap, w2, H - h1 - gap]);
            } else {
                const w1 = W * .55;
                cells.push([0, 0, w1, H]);
                const rest = n - 1, h2 = (H - gap * (rest - 1)) / rest;
                for (let i = 0; i < rest; i++) cells.push([w1 + gap, i * (h2 + gap), W - w1 - gap, h2]);
            }
            cells.forEach(([x, y, w, h], i) => {
                const a = ap(t, i * .12, .3);
                ctx.save(); ctx.globalAlpha = a;
                drawCover(g[i % g.length], x, y, w, h, 1.04 + .1 * t, i % 2 ? .3 : -.3, 0);
                ctx.restore();
            });
            // Rótulo
            const a = ap(t, .35, .3);
            const label = 'Conoce nuestro espacio';
            ctx.save(); ctx.globalAlpha = a;
            ctx.font = headFont(52, 700, S() === 'elegante');
            const lw = ctx.measureText(label).width + 80 * U;
            const lx = (W - lw) / 2, ly = H - 200 * U;
            ctx.fillStyle = rgba(C.primary, .9); roundRect(lx, ly, lw, 100 * U, 50 * U); ctx.fill();
            ctx.fillStyle = C.onPrimary; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(label, W / 2, ly + 52 * U);
            ctx.restore();
        },

        desktop(t) {
            const area = deviceStage(t, 'Navega por nuestro sitio web');
            const a = ap(t, 0, .25);
            let fw = area.w;
            if (fw * .645 > area.h) fw = area.h / .645;
            const bar = fw * .045;
            const sh = clamp(area.h - bar, fw * .6, fw * (portrait() ? 1.35 : .75));
            const fx = area.x + (area.w - fw) / 2;
            const fy = area.y + (area.h - sh - bar) / 2 + (1 - a) * 90 * U;
            ctx.save(); ctx.globalAlpha *= a;
            browserFrame(SITE.desktop, fx, fy, fw, sh, t, D.domain);
            ctx.restore();
        },

        mobile(t) {
            const area = deviceStage(t, 'Y también desde tu celular');
            const a = ap(t, 0, .25);
            const ratio = 844 / 390;
            const pw = Math.min(area.w * (landscape() ? .62 : .6), area.h / (ratio * .91 + .09));
            const b = pw * .045;
            const ph = (pw - b * 2) * ratio + b * 2;
            const px = area.x + (area.w - pw) / 2;
            const py = area.y + (area.h - ph) / 2 + (1 - a) * 120 * U;
            ctx.save(); ctx.globalAlpha *= a;
            phoneFrame(SITE.mobile, px, py, pw, ph, b, t);
            ctx.restore();
        },

        cta(t) {
            if (agencyOn() && IMG.qr) return ctaAgency(t);
            ctx.fillStyle = C.primary; ctx.fillRect(0, 0, W, H);
            // Fondo decorativo según el estilo.
            ctx.save();
            if (S() === 'dinamico') {
                ctx.fillStyle = rgba(C.accent, .18);
                ctx.beginPath(); ctx.arc(W * .85, H * .15, Math.max(W, H) * .35 * (0.8 + .2 * t), 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(W * .05, H * .95, Math.max(W, H) * .25, 0, Math.PI * 2); ctx.fill();
            } else if (S() === 'elegante') {
                ctx.strokeStyle = rgba(C.accent, .6); ctx.lineWidth = 3 * U;
                const m = 50 * U; ctx.strokeRect(m, m, W - m * 2, H - m * 2);
            } else {
                ctx.globalAlpha = .18; drawCover(IMG.secondary, 0, 0, W, H, 1.05 + .05 * t);
            }
            ctx.restore();
            const pad = 110 * U;
            const a1 = ap(t, 0, .3), a2 = ap(t, .2, .3), a3 = ap(t, .35, .3), a4 = ap(t, .5, .3);
            const title = fitText($('vCtaTitle').value || D.ctaTitle, W - pad * 2, H * .3, portrait() ? 96 : 80, 44, s => headFont(s, S() === 'elegante' ? 500 : 800, S() === 'elegante'), 4);
            const blockH = title.lines.length * title.lh + 380 * U;
            let y = Math.max(pad, (H - blockH) / 2);
            y = text(title.lines, W / 2, y, headFont(title.size, S() === 'elegante' ? 500 : 800, S() === 'elegante'), C.onPrimary, title.lh, 'center', a1, 0);
            // Botón con pulso.
            const label = $('vCtaButton').value || D.ctaButton;
            ctx.save(); ctx.globalAlpha = a2;
            ctx.font = bodyFont(44, 800);
            const bw = Math.min(W - pad * 2, ctx.measureText(label).width + 140 * U), bh = 120 * U;
            const pulse = 1 + .04 * Math.sin(t * Math.PI * 6) * a2;
            ctx.translate(W / 2, y + 60 * U + bh / 2); ctx.scale(pulse, pulse);
            ctx.fillStyle = C.accent; roundRect(-bw / 2, -bh / 2, bw, bh, S() === 'corporativo' ? 14 * U : bh / 2); ctx.fill();
            ctx.fillStyle = C.onAccent; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(label, 0, 3 * U, bw - 40 * U);
            ctx.restore();
            y += 60 * U + bh + 60 * U;
            const contact = $('vContact').value;
            if (contact) y = text(wrap(contact, W - pad * 2, bodyFont(36, 600), 3), W / 2, y, bodyFont(36, 600), C.onPrimary, 50 * U, 'center', a3);
            const loc = $('vLocation').value;
            if (loc) text(wrap(loc, W - pad * 2, bodyFont(30), 2), W / 2, y + 14 * U, bodyFont(30), rgba(C.onPrimary, .75), 42 * U, 'center', a3);
            // Marca al pie.
            ctx.save(); ctx.globalAlpha = a4;
            monogram(W / 2, H - 150 * U, 44 * U, 1);
            ctx.restore();
            text([D.brand], W / 2, H - 92 * U, headFont(34, 600), C.onPrimary, 40 * U, 'center', a4);
        }
    };

    // ------------------------------------------------------------------
    // Línea de tiempo
    // ------------------------------------------------------------------
    let IMG = { cover: null, profile: null, secondary: null, gallery: [], services: [] };
    function timeline(total) {
        let parts;
        if (devicesOn()) {
            // El video es una navegación por el sitio: computadora y luego celular.
            parts = [['intro', 1.8], ['desktop', 5.6], ['mobile', 4.6], ['cta', 2.2]];
        } else {
            parts = [['intro', 2.2], ['about', 2.2], ['services', 3.2]];
            if (IMG.gallery.length >= 2 && total >= 15) parts.push(['gallery', 1.8]);
            parts.push(['cta', 2.4]);
        }
        const sum = parts.reduce((s, p) => s + p[1], 0);
        let at = 0;
        return parts.map(([name, w]) => { const d = total * w / sum; DUR[name] = d; const s = { name, start: at, dur: d }; at += d; return s; });
    }

    const FADE = 0.45; // segundos de transición entre escenas
    function renderFrame(time, tl, total) {
        ctx.save();
        ctx.clearRect(0, 0, W, H);
        for (let i = 0; i < tl.length; i++) {
            const s = tl[i];
            const end = s.start + s.dur;
            if (time < s.start - FADE || time > end) continue;
            const local = clamp((time - s.start) / s.dur);
            const alpha = i === 0 ? 1 : clamp((time - s.start + FADE) / FADE);
            ctx.save(); ctx.globalAlpha = alpha;
            scenes[s.name](local);
            ctx.restore();
        }
        if ($('vSubs').checked) {
            ctx.save(); ctx.globalAlpha = .7; ctx.font = bodyFont(24, 700);
            ctx.fillStyle = '#ffffff'; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 8 * U;
            ctx.textAlign = 'right'; ctx.textBaseline = 'top';
            ctx.fillText(agencyOn() && IS_DEMO ? '@' + AG.handle : D.brand, W - 40 * U, 40 * U);
            ctx.restore();
        }
        // Fundido de salida al final.
        const out = clamp((time - (total - .35)) / .35);
        if (out > 0) { ctx.fillStyle = `rgba(0,0,0,${out * .6})`; ctx.fillRect(0, 0, W, H); }
        ctx.restore();
    }

    // ------------------------------------------------------------------
    // Música generada (Web Audio): acordes suaves + arpegio
    // ------------------------------------------------------------------
    function buildMusic(ac, dest, total) {
        const master = ac.createGain();
        master.gain.setValueAtTime(0, ac.currentTime);
        master.gain.linearRampToValueAtTime(.22, ac.currentTime + 1);
        master.gain.setValueAtTime(.22, ac.currentTime + total - 1.2);
        master.gain.linearRampToValueAtTime(0, ac.currentTime + total);
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = style === 'dinamico' ? 2600 : 1600;
        master.connect(lp); lp.connect(dest);
        const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
        const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
        const bar = style === 'dinamico' ? 2 : 3;
        for (let t0 = 0, i = 0; t0 < total; t0 += bar, i++) {
            const ch = chords[i % chords.length];
            ch.forEach(n => {
                const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(n);
                const g = ac.createGain();
                const st = ac.currentTime + t0;
                g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(.16, st + .4); g.gain.linearRampToValueAtTime(0, st + bar + .3);
                o.connect(g); g.connect(master); o.start(st); o.stop(st + bar + .4);
            });
            // Arpegio
            const step = style === 'dinamico' ? .25 : .5;
            for (let k = 0; k < bar / step; k++) {
                const n = ch[k % 3] + 12;
                const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(n);
                const g = ac.createGain(); const st = ac.currentTime + t0 + k * step;
                if (st > ac.currentTime + total) break;
                g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(.09, st + .02); g.gain.exponentialRampToValueAtTime(.001, st + step * 1.6);
                o.connect(g); g.connect(master); o.start(st); o.stop(st + step * 1.7);
            }
            if (style === 'dinamico') { // pulso grave
                for (let k = 0; k < bar * 2; k++) {
                    const st = ac.currentTime + t0 + k * .5;
                    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(110, st); o.frequency.exponentialRampToValueAtTime(45, st + .18);
                    const g = ac.createGain(); g.gain.setValueAtTime(.35, st); g.gain.exponentialRampToValueAtTime(.001, st + .22);
                    o.connect(g); g.connect(master); o.start(st); o.stop(st + .25);
                }
            }
        }
    }

    // ------------------------------------------------------------------
    // Preparación, vista previa y grabación
    // ------------------------------------------------------------------
    const fmt = () => document.querySelector('input[name=vfmt]:checked').value;
    const duration = () => +$('vDur').value;

    function applyFormat() {
        [W, H] = FORMATS[fmt()];
        U = Math.min(W, H) / 1080;
        canvas.width = W; canvas.height = H;
        canvas.style.aspectRatio = `${W} / ${H}`;
        $('vInfo').textContent = `${W} × ${H} · ${duration()} s`;
        style = $('vStyle').value === 'auto' ? D.style : $('vStyle').value;
    }

    async function prepare() {
        const list = D.images;
        IMG = {
            qr: tintQr(await loadImage(AG && AG.qr)),
            cover: await loadImage(list.cover),
            profile: await loadImage(list.profile),
            secondary: await loadImage(list.secondary),
            gallery: (await Promise.all((list.gallery || []).map(loadImage))).filter(Boolean),
            services: (await Promise.all((list.services || []).map(loadImage))).filter(Boolean),
        };
        try {
            await Promise.all([
                document.fonts.load(`700 40px "${D.fonts.heading}"`), document.fonts.load(`italic 500 40px "${D.fonts.heading}"`),
                document.fonts.load(`400 40px "${D.fonts.body}"`), document.fonts.load(`800 40px "${D.fonts.body}"`)
            ]);
        } catch { /* sin conexión: fuentes de respaldo */ }
    }

    let anim = null, busy = false;
    function play(onFrame, onEnd) {
        cancelAnimationFrame(anim);
        applyFormat();
        const total = duration();
        const tl = timeline(total);
        const t0 = performance.now();
        const loop = now => {
            const time = (now - t0) / 1000;
            renderFrame(Math.min(time, total), tl, total);
            onFrame?.(time / total);
            if (time < total) anim = requestAnimationFrame(loop); else onEnd?.();
        };
        anim = requestAnimationFrame(loop);
    }

    function still() {
        applyFormat();
        const total = duration();
        renderFrame(total * .08, timeline(total), total);
    }

    function pickMime(withAudio) {
        const list = withAudio
            ? ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
            : ['video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
        return list.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
    }

    async function record() {
        if (busy) return;
        if (!window.MediaRecorder || !canvas.captureStream) {
            $('vStatus').textContent = 'Tu navegador no permite grabar video. Usa Chrome o Edge actualizados.';
            return;
        }
        busy = true;
        $('vRecord').disabled = true; $('vPlay').disabled = true;
        if ($('vDevices').checked) await captureSite();
        $('vProgressWrap').classList.remove('d-none');
        applyFormat();
        const total = duration();
        const stream = canvas.captureStream(30);
        let ac = null;
        if ($('vMusic').checked) {
            ac = new (window.AudioContext || window.webkitAudioContext)();
            await ac.resume();
            const dest = ac.createMediaStreamDestination();
            buildMusic(ac, dest, total);
            dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
        }
        const mime = pickMime(!!ac);
        const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: 10_000_000, audioBitsPerSecond: 160_000 });
        const chunks = [];
        rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        rec.onstop = () => {
            ac?.close();
            const type = rec.mimeType || mime || 'video/webm';
            const ext = type.includes('mp4') ? 'mp4' : 'webm';
            const blob = new Blob(chunks, { type });
            const url = URL.createObjectURL(blob);
            const name = `${D.slug || 'video'}-${fmt()}-${total}s.${ext}`;
            const a = $('vDownload'); a.href = url; a.download = name;
            a.click();
            $('vVideo').src = url;
            $('vResult').classList.remove('d-none');
            $('vResultInfo').textContent = `${name} · ${(blob.size / 1048576).toFixed(1)} MB · ${W}×${H}` +
                (ext === 'webm' ? ' · Formato WebM: si una red social no lo acepta, conviértelo a MP4 o usa Chrome/Edge recientes.' : '');
            $('vStatus').textContent = 'Video generado y descargado.';
            $('vProgressWrap').classList.add('d-none');
            $('vRecord').disabled = false; $('vPlay').disabled = false;
            busy = false;
        };
        rec.start(250);
        $('vStatus').textContent = 'Grabando… mantén esta pestaña visible.';
        play(p => { $('vProgress').style.width = `${Math.min(100, p * 100).toFixed(0)}%`; },
            () => setTimeout(() => rec.state !== 'inactive' && rec.stop(), 150));
    }

    $('vPlay').addEventListener('click', async () => {
        if ($('vDevices').checked) { $('vPlay').disabled = true; await captureSite(); $('vPlay').disabled = false; }
        play();
    });
    $('vAgency').addEventListener('change', () => { applyAgency(); cancelAnimationFrame(anim); if (!busy) still(); });
    $('vDevices').addEventListener('change', () => {
        savePrefs();
        cancelAnimationFrame(anim);
        if ($('vDevices').checked) captureSite().then(() => { if (!busy) still(); }); else still();
    });
    $('vRecord').addEventListener('click', record);
    document.querySelectorAll('input[name=vfmt], #vDur, #vStyle').forEach(el => el.addEventListener('change', () => { cancelAnimationFrame(anim); still(); }));
    ['vTagline', 'vCtaTitle', 'vCtaButton', 'vContact', 'vLocation', 'vSubs'].forEach(id => $(id).addEventListener('input', () => { if (!busy) still(); }));

    prepare().then(() => {
        still();
        window.__promo = { renderFrame, timeline, applyFormat, scenes, site: () => SITE };
        if ($('vDevices').checked) captureSite().then(() => { if (!busy) still(); });
    });
})();
