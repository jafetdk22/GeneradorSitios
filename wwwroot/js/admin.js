/* ===== Editor de clientes: listas dinámicas, colores, plantillas, imágenes y vista previa en vivo ===== */
(function () {
    'use strict';
    const form = document.getElementById('clientForm');
    if (!form) return;
    const cfg = window.EDITOR || {};
    const token = () => form.querySelector('input[name="__RequestVerificationToken"]').value;

    // ---------- Pestaña activa (se conserva al guardar) ----------
    document.querySelectorAll('[data-tab]').forEach(b =>
        b.addEventListener('shown.bs.tab', () => { document.getElementById('tabField').value = b.dataset.tab; }));

    // ---------- Listas dinámicas (servicios, skills, experiencia, redes, horarios, enlaces) ----------
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    function reindex(container) {
        const prefix = container.dataset.prefix;
        const re = new RegExp('^' + esc(prefix) + '\\[\\d+\\]');
        container.querySelectorAll('.rep-row').forEach((row, i) => {
            row.querySelectorAll('[name]').forEach(el => { el.name = el.name.replace(re, `${prefix}[${i}]`); });
        });
    }
    document.querySelectorAll('[data-add]').forEach(btn => btn.addEventListener('click', () => {
        const prefix = btn.dataset.add;
        const container = document.querySelector(`.repeater[data-prefix="${prefix}"]`);
        const tpl = document.querySelector(`template[data-for="${prefix}"]`);
        const index = container.querySelectorAll('.rep-row').length;
        container.insertAdjacentHTML('beforeend', tpl.innerHTML.replaceAll('__i__', index));
        container.lastElementChild.querySelector('input,textarea')?.focus();
        schedulePreview();
    }));
    form.addEventListener('click', e => {
        const rm = e.target.closest('.btn-remove');
        if (!rm) return;
        const container = rm.closest('.repeater');
        rm.closest('.rep-row').remove();
        reindex(container);
        schedulePreview();
    });
    form.addEventListener('input', e => {
        if (e.target.type === 'range' && e.target.nextElementSibling?.tagName === 'OUTPUT')
            e.target.nextElementSibling.value = e.target.value;
    });

    // ---------- Colores: HEX, RGB y selector visual sincronizados ----------
    function parseColor(v) {
        v = (v || '').trim();
        let m = v.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
        if (m) {
            let h = m[1];
            if (h.length === 3) h = h.split('').map(c => c + c).join('');
            return '#' + h.toLowerCase();
        }
        m = v.match(/^(?:rgba?\s*\()?\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(?:[, /]\s*[\d.]+\s*)?\)?$/i);
        if (m && [m[1], m[2], m[3]].every(n => +n <= 255))
            return '#' + [m[1], m[2], m[3]].map(n => (+n).toString(16).padStart(2, '0')).join('');
        return null;
    }
    const toRgb = h => `rgb(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)})`;
    const bars = { PrimaryColor: 'bar-p', SecondaryColor: 'bar-s', AccentColor: 'bar-a' };

    document.querySelectorAll('[data-color-field]').forEach(field => {
        const picker = field.querySelector('input[type=color]');
        const text = field.querySelector('input[type=text]');
        const out = field.querySelector('.rgb-out');
        const key = text.name.split('.')[1];
        const apply = hex => {
            picker.value = hex;
            out.textContent = toRgb(hex);
            document.getElementById(bars[key]).style.background = hex;
            text.classList.remove('is-invalid');
        };
        picker.addEventListener('input', () => { text.value = picker.value; apply(picker.value); });
        text.addEventListener('input', () => {
            const hex = parseColor(text.value);
            if (hex) apply(hex); else text.classList.add('is-invalid');
        });
        // Al salir del campo se normaliza a HEX (el servidor también lo hace).
        text.addEventListener('change', () => { const hex = parseColor(text.value); if (hex) text.value = hex; });
    });
    document.querySelectorAll('.palette-btn').forEach(btn => btn.addEventListener('click', () => {
        [['PrimaryColor', btn.dataset.p], ['SecondaryColor', btn.dataset.s], ['AccentColor', btn.dataset.a]].forEach(([k, v]) => {
            const t = form.querySelector(`[name="Design.${k}"]`);
            t.value = v;
            t.dispatchEvent(new Event('input', { bubbles: true }));
        });
    }));

    // ---------- Tipografía ----------
    const useTpl = document.getElementById('useTplFonts');
    const pickers = document.getElementById('fontPickers');
    const syncFonts = () => pickers.classList.toggle('opacity-50', useTpl.checked);
    useTpl.addEventListener('change', syncFonts);
    syncFonts();

    // ---------- Plantillas: anterior / siguiente / aleatoria ----------
    const sel = document.getElementById('templateSelect');
    const desc = document.getElementById('tplDesc');
    const hint = document.getElementById('tplFontsHint');
    const label = document.getElementById('previewLabel');
    function onTemplateChange() {
        const o = sel.selectedOptions[0];
        desc.textContent = o.dataset.desc;
        hint.textContent = `Sugeridas: ${o.dataset.head} / ${o.dataset.body}`;
        label.textContent = `Vista previa en vivo · ${o.textContent}`;
        schedulePreview(0);
    }
    sel.addEventListener('change', onTemplateChange);
    document.getElementById('tplPrev').addEventListener('click', () => {
        const n = sel.options.length;
        sel.selectedIndex = (sel.selectedIndex - 1 + n) % n;
        onTemplateChange();
    });
    document.getElementById('tplNext').addEventListener('click', () => {
        sel.selectedIndex = (sel.selectedIndex + 1) % sel.options.length;
        onTemplateChange();
    });
    document.getElementById('tplRandom').addEventListener('click', async () => {
        try {
            const r = await fetch(`${cfg.randomUrl}?exclude=${encodeURIComponent(sel.value)}`).then(x => x.json());
            sel.value = r.id;
        } catch {
            sel.selectedIndex = Math.floor(Math.random() * sel.options.length);
        }
        onTemplateChange();
    });

    // ---------- CTA: URL personalizada ----------
    const ctaAction = document.getElementById('ctaAction');
    const ctaUrl = document.getElementById('ctaUrlGroup');
    const syncCta = () => ctaUrl.classList.toggle('d-none', ctaAction.value !== 'url');
    ctaAction.addEventListener('change', syncCta);
    syncCta();

    // ---------- Vista previa en vivo (sin guardar) ----------
    const frame = document.getElementById('previewFrame');
    const loading = document.getElementById('previewLoading');
    let timer = null, seq = 0;
    async function refreshPreview() {
        const my = ++seq;
        loading.classList.add('show');
        try {
            const html = await fetch(cfg.liveUrl, { method: 'POST', body: new FormData(form) }).then(r => r.text());
            if (my !== seq) return;
            let scroll = 0;
            try { scroll = frame.contentWindow.scrollY; } catch { }
            frame.onload = () => { try { frame.contentWindow.scrollTo(0, scroll); } catch { } };
            frame.srcdoc = html;
        } finally {
            if (my === seq) loading.classList.remove('show');
        }
    }
    function schedulePreview(delay = 600) {
        clearTimeout(timer);
        timer = setTimeout(refreshPreview, delay);
    }
    const outsideImages = e => !e.target.closest('#imagesPanel');
    form.addEventListener('input', e => { if (outsideImages(e)) schedulePreview(); });
    form.addEventListener('change', e => { if (outsideImages(e)) schedulePreview(); });
    document.getElementById('refreshPreview').addEventListener('click', () => schedulePreview(0));
    document.querySelectorAll('[data-device]').forEach(b => b.addEventListener('click', () => {
        document.querySelectorAll('[data-device]').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        document.getElementById('frameWrap').style.width = b.dataset.device;
    }));
    refreshPreview();

    // ---------- Imágenes (AJAX: no se pierden los cambios del formulario) ----------
    const panel = document.getElementById('imagesPanel');
    if (!panel) return;

    async function post(action, fd) {
        fd.append('id', cfg.clientId);
        fd.append('__RequestVerificationToken', token());
        const r = await fetch(`/Clients/${action}`, { method: 'POST', body: fd });
        if (!r.ok) { alert((await r.text()) || 'Error al procesar la imagen.'); return; }
        panel.innerHTML = await r.text();
        const tabBtn = document.querySelector('[data-tab="images"]');
        if (tabBtn) tabBtn.textContent = `Imágenes (${panel.querySelectorAll('.img-card').length})`;
        schedulePreview(0);
    }
    function updateImage(card, move) {
        const fd = new FormData();
        fd.append('imageId', card.dataset.imageId);
        fd.append('role', card.querySelector('[data-img-field=role]').value);
        fd.append('caption', card.querySelector('[data-img-field=caption]').value);
        if (move) fd.append('move', move);
        post('UpdateImage', fd);
    }
    panel.addEventListener('click', e => {
        const upload = e.target.closest('[data-img-upload]');
        if (upload) {
            const input = panel.querySelector('#imgFiles');
            if (!input.files.length) { input.focus(); return; }
            const fd = new FormData();
            Array.from(input.files).forEach(f => fd.append('files', f));
            fd.append('role', panel.querySelector('#imgRole').value);
            upload.disabled = true;
            upload.textContent = 'Cargando…';
            post('UploadImages', fd);
            return;
        }
        const card = e.target.closest('[data-image-id]');
        if (!card) return;
        if (e.target.closest('[data-img-delete]')) {
            if (!confirm('¿Eliminar esta imagen?')) return;
            const fd = new FormData();
            fd.append('imageId', card.dataset.imageId);
            post('DeleteImage', fd);
        }
        const mv = e.target.closest('[data-img-move]');
        if (mv) updateImage(card, mv.dataset.imgMove);
    });
    panel.addEventListener('change', e => {
        const card = e.target.closest('[data-image-id]');
        if (!card) return;
        if (e.target.matches('[data-img-replace]') && e.target.files.length) {
            const fd = new FormData();
            fd.append('imageId', card.dataset.imageId);
            fd.append('file', e.target.files[0]);
            post('ReplaceImage', fd);
        } else if (e.target.matches('[data-img-field]')) {
            updateImage(card);
        }
    });
})();
