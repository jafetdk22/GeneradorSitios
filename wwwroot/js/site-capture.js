// Captura de páginas del propio sitio (vistas previas) como imágenes en <canvas>.
// Carga la página en un iframe oculto e inserta html-to-image dentro de él.
// Lo usan las capturas para redes (social-shots.js) y el video (promo-video.js).
window.SiteCapture = (function () {
    const LIB = 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js';
    const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);

    function loadFrame(url, width, height) {
        return new Promise((resolve, reject) => {
            const f = document.createElement('iframe');
            f.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:${height}px;border:0;`;
            f.setAttribute('aria-hidden', 'true');
            f.tabIndex = -1;
            const timer = setTimeout(() => { f.remove(); reject(new Error('La vista previa tardó demasiado.')); }, 30000);
            f.onload = () => { clearTimeout(timer); resolve(f); };
            f.src = url + (url.includes('?') ? '&' : '?') + 'static=1';
            document.body.appendChild(f);
        });
    }

    function injectLib(win) {
        if (win.htmlToImage) return Promise.resolve();
        return new Promise((resolve, reject) => {
            const s = win.document.createElement('script');
            s.src = LIB;
            s.onload = resolve;
            s.onerror = () => reject(new Error('No se pudo cargar la librería de capturas (¿sin internet?).'));
            win.document.head.appendChild(s);
        });
    }

    /** Abre la página en un iframe del ancho indicado y la deja lista para capturar. */
    async function open(url, width, height) {
        const frame = await loadFrame(url, width, height);
        try {
            const win = frame.contentWindow, doc = frame.contentDocument;
            await injectLib(win);
            // Mostrar todo lo que se anima al hacer scroll y quitar transiciones.
            const st = doc.createElement('style');
            st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}.reveal{opacity:1!important;transform:none!important}';
            doc.head.appendChild(st);
            doc.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
            // Las imágenes con loading="lazy" nunca cargan en un iframe fuera de pantalla.
            doc.querySelectorAll('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
            if (doc.fonts && doc.fonts.ready) await wait(doc.fonts.ready, 5000);
            await wait(Promise.all([...doc.images].map(img => img.complete ? null : new Promise(r => { img.addEventListener('load', r); img.addEventListener('error', r); }))), 8000);
            await new Promise(r => setTimeout(r, 400));
            return {
                frame, win, doc, width,
                pageHeight: () => Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight),
                top: el => el.getBoundingClientRect().top + win.scrollY
            };
        } catch (e) {
            frame.remove();
            throw e;
        }
    }

    /**
     * CSS de @font-face con las fuentes incrustadas (data URI). html-to-image no puede leer
     * la hoja de Google Fonts (otro dominio), así que la descargamos nosotros: solo los
     * subconjuntos latin y latin-ext, que cubren el español. Se guarda en memoria por URL.
     */
    const fontCache = new Map();
    const toDataUrl = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
    async function embedSheet(href) {
        const css = await (await fetch(href)).text();
        const blocks = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g)]
            .filter(m => m[1] === 'latin' || m[1] === 'latin-ext')
            .map(m => m[2]);
        const out = await Promise.all((blocks.length ? blocks : css.match(/@font-face\s*\{[^}]*\}/g) || []).map(async face => {
            const url = (face.match(/url\(([^)]+)\)/) || [])[1];
            if (!url) return face;
            try {
                const data = await toDataUrl(await (await fetch(url.replace(/["']/g, ''))).blob());
                return face.replace(url, `"${data}"`);
            } catch { return ''; }
        }));
        return out.join('\n');
    }
    async function fontCss(doc) {
        const links = [...doc.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis.com"]')].map(l => l.href);
        const parts = await Promise.all(links.map(href => {
            if (!fontCache.has(href)) fontCache.set(href, embedSheet(href).catch(() => { fontCache.delete(href); return ''; }));
            return fontCache.get(href);
        }));
        return parts.join('\n');
    }

    /** Captura el recorte vertical [y, y+h) de la página como canvas del documento principal. */
    async function shoot(page, y, h, ratio, hideHeader) {
        const { win, doc, width } = page;
        const fonts = await fontCss(doc);
        const body = doc.body;
        const bg = win.getComputedStyle(body).backgroundColor;
        h = Math.min(h, page.pageHeight());
        y = Math.max(0, Math.min(y, page.pageHeight() - h));
        const src = await win.htmlToImage.toCanvas(body, {
            width, height: h,
            pixelRatio: ratio,
            backgroundColor: bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : '#ffffff',
            style: { transform: `translateY(${-y}px)`, transformOrigin: '0 0', margin: '0' },
            filter: node => {
                if (node.tagName === 'IFRAME' || node.tagName === 'VIDEO') return false;
                // Una imagen sin src apunta a la propia página y rompe la captura.
                if (node.tagName === 'IMG' && !(node.getAttribute('src') || '').trim()) return false;
                return !(hideHeader && node.tagName === 'HEADER' && node.classList && node.classList.contains('hd'));
            },
            imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=',
            // Con fuentes propias se omite la incrustación automática (que falla con Google Fonts).
            ...(fonts ? { fontEmbedCSS: fonts } : { skipFonts: true }),
            cacheBust: false
        });
        // Copiar al documento principal: el lienzo del iframe se pierde al quitar el iframe.
        const copy = document.createElement('canvas');
        copy.width = src.width; copy.height = src.height;
        copy.getContext('2d').drawImage(src, 0, 0);
        return copy;
    }

    function close(page) { if (page && page.frame) page.frame.remove(); }

    const SECTION_IDS = ['perfil', 'servicios', 'especialidades', 'trayectoria', 'galeria', 'contacto'];

    /**
     * Posiciones para simular la navegación: secciones (y en la página), enlaces del menú
     * y el encabezado fijo/pegajoso (si lo hay). Todo en px CSS de la página con scroll 0.
     */
    function layout(page) {
        const { win, doc } = page;
        win.scrollTo(0, 0);
        const sections = SECTION_IDS.map(id => doc.getElementById(id))
            .filter(el => el && el.offsetHeight > 0)
            .map(el => ({ id: el.id, top: page.top(el) }))
            .sort((a, b) => a.top - b.top);

        // Encabezado que se queda visible al hacer scroll (sticky o fixed), excepto barras laterales.
        let sticky = null;
        const header = doc.querySelector('header.hd');
        if (header) {
            const cands = [header, ...header.querySelectorAll('*')].slice(0, 60);
            for (const el of cands) {
                const cs = win.getComputedStyle(el);
                if (cs.position !== 'sticky' && cs.position !== 'fixed') continue;
                const r = el.getBoundingClientRect();
                if (r.height < 10 || r.height > win.innerHeight * .5) break;
                sticky = { pageTop: r.top + win.scrollY, height: r.height, cssTop: cs.position === 'fixed' ? r.top : (parseFloat(cs.top) || 0) };
                break;
            }
        }

        // Enlaces visibles del menú que llevan a una sección.
        const links = {};
        (header || doc).querySelectorAll('a[href*="#"]').forEach(a => {
            const id = (a.getAttribute('href') || '').split('#')[1];
            const r = a.getBoundingClientRect();
            if (!id || links[id] || r.width < 4 || r.height < 4 || win.getComputedStyle(a).visibility === 'hidden') return;
            links[id] = { x: r.left + r.width / 2, y: r.top + win.scrollY + r.height / 2 };
        });

        // Menú hamburguesa (vista móvil).
        let toggler = null;
        const tg = (header || doc).querySelector('.navbar-toggler');
        if (tg) { const r = tg.getBoundingClientRect(); if (r.width > 4) toggler = { x: r.left + r.width / 2, y: r.top + win.scrollY + r.height / 2 }; }

        return { sections, links, sticky, toggler, pageHeight: page.pageHeight(), viewport: win.innerHeight };
    }

    return { open, shoot, close, layout };
})();
