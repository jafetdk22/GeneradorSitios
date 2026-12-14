/* =====================================================================
   Motor cinematográfico: capa de movimiento de las plantillas "cinema".
   - Un solo reloj: el ticker de GSAP mueve Lenis (autoRaf:false), ScrollTrigger
     y el render de Three.js. Sin requestAnimationFrame propios.
   - Solo se animan transform y opacity (y clip-path en revelados puntuales).
   - Modo estático (sin animación) si: prefers-reduced-motion, ?static=1
     (capturas y miniaturas) o no cargaron GSAP/ScrollTrigger. El HTML ya es
     el estado final, así que todo el contenido queda visible.
   ===================================================================== */
(function () {
    'use strict';
    const html = document.documentElement;
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const params = new URLSearchParams(location.search);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let lenis = null;

    // ------------------------------------------------------------------
    // Comportamiento básico (también en modo estático)
    // ------------------------------------------------------------------
    function setupMenu() {
        const nav = $('.cn-nav-overlay');
        if (!nav) return;
        const btn = $('.cn-menu-btn', nav);
        const set = open => {
            nav.classList.toggle('is-open', open);
            btn.setAttribute('aria-expanded', String(open));
            $('.cn-menu-txt', btn).textContent = open ? 'Cerrar' : 'Menú';
            if (lenis) open ? lenis.stop() : lenis.start();
            if (open) setTimeout(() => $('.cn-menu a', nav)?.focus(), 350);
        };
        btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { set(false); btn.focus(); } });
        $$('.cn-menu a', nav).forEach(a => a.addEventListener('click', () => set(false)));
    }

    function setupDialogs() {
        $$('[data-dialog]').forEach(a => a.addEventListener('click', e => {
            const d = document.getElementById(a.dataset.dialog);
            if (d && d.showModal) { e.preventDefault(); d.showModal(); }
        }));
        $$('dialog [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
        $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
    }

    function setupLightbox() {
        const box = $('#cn-lightbox');
        if (!box || !box.showModal) return;
        const img = $('img', box);
        $$('img[data-lightbox]').forEach(el => el.addEventListener('click', () => {
            img.src = el.currentSrc || el.src; img.alt = el.alt || '';
            box.showModal();
        }));
        box.addEventListener('close', () => img.removeAttribute('src'));
    }

    function setupForm() {
        $$('[data-contact-form]').forEach(form => form.addEventListener('submit', e => {
            e.preventDefault();
            const err = $('.cn-form-error', form);
            if (!form.checkValidity()) { err.hidden = false; return; }
            err.hidden = true;
            const d = new FormData(form);
            const text = `Hola, soy ${d.get('nombre')}.` + (d.get('telefono') ? ` Tel: ${d.get('telefono')}.` : '') + `\n${d.get('mensaje')}`;
            if (form.dataset.wa) window.open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
            else if (form.dataset.mail) location.href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent('Solicitud de información')}&body=${encodeURIComponent(text)}`;
            form.reset();
        }));
    }

    setupMenu(); setupDialogs(); setupLightbox(); setupForm();

    function goStatic() {
        html.classList.add('cn-static');
        $$('.cn-intro').forEach(el => el.remove());
    }

    function start() {
        if (reduce || params.has('static') || !window.gsap || !window.ScrollTrigger) { goStatic(); try { initFx(false); } catch (e) { } return; }
        html.classList.add('cn-live');
        try { run(); } catch (e) { console.error(e); goStatic(); }
    }

    // ------------------------------------------------------------------
    // Utilidades de texto
    // ------------------------------------------------------------------
    /** Divide un elemento en palabras con máscara (.cn-w > .cn-wi) conservando el texto accesible. */
    function splitWords(el) {
        if (el.dataset.splitDone) return $$('.cn-wi', el);
        const text = el.textContent.trim().replace(/\s+/g, ' ');
        el.setAttribute('aria-label', text);
        el.innerHTML = text.split(' ').map(w => `<span class="cn-w" aria-hidden="true"><span class="cn-wi">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></span>`).join(' ');
        el.dataset.splitDone = '1';
        return $$('.cn-wi', el);
    }

    /** Palabras sueltas (sin máscara) para el manifiesto que se ilumina con el scroll. */
    function splitPlain(el) {
        const text = el.textContent.trim().replace(/\s+/g, ' ');
        el.setAttribute('aria-label', text);
        el.innerHTML = text.split(' ').map(w => `<span class="cn-word" aria-hidden="true">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join(' ');
        return $$('.cn-word', el);
    }

    // ------------------------------------------------------------------
    // Experiencia
    // ------------------------------------------------------------------
    function run() {
        const gsap = window.gsap, ST = window.ScrollTrigger;
        gsap.registerPlugin(ST);
        gsap.defaults({ ease: 'expo.out', duration: 1.2 });

        // Lenis movido por el ticker de GSAP: un único reloj para todo.
        if (window.Lenis) {
            lenis = new window.Lenis({ autoRaf: false, lerp: 0.085, smoothWheel: true });
            gsap.ticker.add(t => lenis.raf(t * 1000));
            gsap.ticker.lagSmoothing(0);
            lenis.on('scroll', ST.update);
            $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
                const id = a.getAttribute('href');
                if (id.length < 2) return;
                const target = document.getElementById(id.slice(1));
                if (!target) return;
                e.preventDefault();
                lenis.scrollTo(target, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
                history.replaceState(null, '', id);
            }));
        }

        const intro = $('.cn-intro');
        const heroTl = buildHero(gsap, ST);
        if (intro) {
            lenis?.stop();
            intro.style.animation = 'none';
            playIntro(gsap, intro).then(() => { intro.remove(); lenis?.start(); heroTl.play(); });
        } else {
            heroTl.play();
        }

        // Escenas en orden de aparición (los ScrollTrigger se refrescan en ese orden).
        heroScroll(gsap);
        dive(gsap);
        lockup(gsap);
        focusLines(gsap);
        zoomGallery(gsap);
        stepsList(gsap, window.ScrollTrigger);
        manifesto(gsap);
        horizontal(gsap, ST);
        stack(gsap);
        hoverList(gsap);
        draw(gsap);
        reel(gsap);
        spotlight();
        reveals(gsap, ST);
        counters(gsap);
        chrome(gsap, ST);
        particles(gsap);
        orbit(gsap);
        commerce(gsap, ST);
        initFx(true);

        // Las fuentes y las imágenes cambian las alturas: un refresco al terminar de cargar.
        const refresh = () => ST.refresh();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
        window.addEventListener('load', refresh, { once: true });

        window.__cnCleanup = () => { ST.getAll().forEach(t => t.kill()); lenis?.destroy(); };
    }

    // ------------------------------------------------------------------
    // Colección "Scroll inmersivo" (s01–s12)
    // ------------------------------------------------------------------
    /** Inmersión: la cámara atraviesa tres escenas (exterior → plano en perspectiva → interior). */
    function dive(gsap) {
        const hero = $('[data-dive]');
        if (!hero) return;
        const scenes = $$('[data-dive-scene]', hero);
        const dots = $$('[data-dive-dot]', hero);
        if (scenes.length < 3) return;
        const [s1, s2, s3] = scenes;
        const img = s => $('img', s), cap = s => $('.cn-dive-cap', s);
        const mm = gsap.matchMedia();
        mm.add('(min-width: 0px)', () => {
            hero.classList.add('is-pinned');
            gsap.set(s2, { opacity: 0, clipPath: 'inset(30% 28% 30% 28% round 28px)', rotationX: 52, scale: .9, transformOrigin: '50% 60%' });
            gsap.set(s3, { clipPath: 'circle(0% at 50% 55%)' });
            gsap.set(img(s3), { scale: 1.35 });
            gsap.set([cap(s2), cap(s3)], { opacity: 0, y: 40 });
            const setDot = i => dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
            const tl = gsap.timeline({
                defaults: { ease: 'none' },
                scrollTrigger: {
                    trigger: $('.cn-dive-stage', hero), start: 'top top', end: '+=260%', pin: true, scrub: 1,
                    onUpdate: s => setDot(s.progress < .4 ? 0 : s.progress < .78 ? 1 : 2)
                }
            });
            // Escena 1 → 2: la foto se acerca hasta "atravesarla" y aparece el plano inclinado.
            tl.to(img(s1), { scale: 2.6 }, 0)
              .to(cap(s1), { opacity: 0, y: -60, duration: .4 }, 0)
              .to(s1, { opacity: 0, duration: .35 }, .65)
              .to(s2, { opacity: 1, duration: .25 }, .3)
              .to(s2, { clipPath: 'inset(0% 0% 0% 0% round 0px)', rotationX: 0, scale: 1, duration: .75 }, .3)
              .to(cap(s2), { opacity: 1, y: 0, duration: .3 }, .85)
            // Escena 2 → 3: entramos al interior a través de un círculo que se abre.
              .to(img(s2), { scale: 1.9, duration: 1 }, 1.25)
              .to(cap(s2), { opacity: 0, y: -60, duration: .3 }, 1.25)
              .to(s3, { clipPath: 'circle(75% at 50% 55%)', duration: .8 }, 1.45)
              .to(img(s3), { scale: 1, duration: 1 }, 1.45)
              .to(cap(s3), { opacity: 1, y: 0, duration: .35 }, 2.05)
              .to({}, { duration: .3 });
            return () => hero.classList.remove('is-pinned');
        });
    }

    /** Logotipo con producto: las palabras se separan y la foto crece hasta llenar la pantalla. */
    function lockup(gsap) {
        const hero = $('[data-lockup]');
        if (!hero) return;
        const stage = $('.cn-lock-stage', hero), media = $('[data-lock-media]', hero);
        const a = $('[data-lock-a]', hero), b = $('[data-lock-b]', hero), meta = $('.cn-lock-meta', hero), eyebrow = $('.cn-lock-eyebrow', hero);
        // Si hay intro (cortina/contador), la entrada espera a que termine para verse.
        const wait = $('.cn-intro') ? 2.4 : 0;
        gsap.from([a, b], { yPercent: 110, opacity: 0, duration: 1.4, stagger: .12, ease: 'expo.out', delay: wait + .2 });
        gsap.from(media, { scale: 0, rotation: -8, duration: 1.4, ease: 'expo.out', delay: wait + .45 });
        // Medidas relativas al escenario (anclado arriba): la foto viaja al centro de la pantalla mientras crece.
        const box = () => {
            const r = media.getBoundingClientRect(), s = stage.getBoundingClientRect();
            return { w: media.offsetWidth, h: media.offsetHeight, cx: r.left + r.width / 2 - s.left, cy: r.top + r.height / 2 - s.top };
        };
        const fill = () => { const m = box(); return Math.max(window.innerWidth / m.w, window.innerHeight / m.h) * 1.08; };
        const toX = () => window.innerWidth / 2 - box().cx;
        const toY = () => window.innerHeight / 2 - box().cy;
        gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: stage, start: 'top top', end: '+=130%', pin: true, scrub: 1, invalidateOnRefresh: true } })
            .to(a, { xPercent: -140, opacity: 0 }, 0)
            .to(b, { xPercent: 140, opacity: 0 }, 0)
            .to([meta, eyebrow], { opacity: 0, y: 40, duration: .4 }, 0)
            .to(media, { x: toX, y: toY, scale: fill, borderRadius: 0, boxShadow: 'none' }, 0)
            .fromTo($('img', media), { scale: 1.15 }, { scale: 1 }, 0);
    }

    /** Líneas que pasan de desenfocadas a nítidas con el scroll. */
    function focusLines(gsap) {
        $$('[data-focus]').forEach(el => gsap.fromTo(el,
            { opacity: .12, filter: 'blur(14px)', scale: 1.05 },
            { opacity: 1, filter: 'blur(0px)', scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 55%', scrub: true } }));
    }

    /** Galería con zoom de profundidad (solo escritorio y tableta). */
    function zoomGallery(gsap) {
        const scales = [4, 5, 6, 5, 6, 8, 9];
        $$('[data-zoomg]').forEach(sec => {
            const mm = gsap.matchMedia();
            mm.add('(min-width: 861px)', () => {
                sec.classList.add('is-pinned');
                const items = $$('[data-zg]', sec);
                const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: $('.cn-zg-stage', sec), start: 'top top', end: 'bottom bottom', scrub: true } });
                items.forEach((it, i) => tl.fromTo(it, { scale: 1 }, { scale: scales[i % scales.length] }, 0));
                return () => { sec.classList.remove('is-pinned'); gsap.set(items, { clearProps: 'transform' }); };
            });
        });
    }

    /** Tres pasos que se marcan conforme avanza el scroll. */
    function stepsList(gsap, ST) {
        $$('[data-steps]').forEach(sec => {
            const steps = $$('[data-step]', sec), count = $('[data-steps-count]', sec);
            const set = n => { steps.forEach((s, i) => s.classList.toggle('is-done', i < n)); if (count) count.textContent = n; };
            set(0);
            ST.create({ trigger: $('.cn-steps-card', sec), start: 'top 75%', end: 'bottom 35%', onUpdate: s => set(Math.min(steps.length, Math.floor(s.progress * (steps.length + .999)))), onLeave: () => set(steps.length) });
            gsap.from($('.cn-pill-glow', sec), { scale: .85, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: $('.cn-steps-final', sec), start: 'top 85%', once: true } });
        });
    }

    function playIntro(gsap, intro) {
        return new Promise(resolve => {
            const tl = gsap.timeline({ onComplete: resolve });
            if (intro.classList.contains('cn-intro-leader')) {
                const num = $('[data-leader]', intro), sweep = $('.cn-leader-sweep', intro);
                [3, 2, 1].forEach((n, i) => {
                    tl.call(() => { num.textContent = n; }, null, i * .62)
                      .fromTo(sweep, { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: .6, ease: 'none' }, i * .62);
                });
                tl.to(intro, { opacity: 0, duration: .5, ease: 'power2.out' }, '+=0.05');
            } else if (intro.classList.contains('cn-intro-counter')) {
                const num = $('[data-intro-count]', intro), obj = { v: 0 };
                tl.to(obj, { v: 100, duration: 1.5, ease: 'power2.inOut', onUpdate: () => { num.textContent = Math.round(obj.v); } })
                  .to($('.cn-intro-bar span', intro), { scaleX: 1, duration: 1.5, ease: 'power2.inOut' }, 0)
                  .to(intro, { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, '+=0.15');
            } else {
                const brand = $('.cn-intro-brand', intro);
                tl.from(brand, { opacity: 0, y: 30, duration: .9 })
                  .to(brand, { opacity: 0, duration: .5, ease: 'power2.in' }, '+=0.35')
                  .to($('.cn-curtain-a', intro), { yPercent: -100, duration: 1.2, ease: 'expo.inOut' }, '-=0.1')
                  .to($('.cn-curtain-b', intro), { yPercent: 100, duration: 1.2, ease: 'expo.inOut' }, '<');
            }
        });
    }

    /** Entrada del héroe (pausada hasta que termina la intro). */
    function buildHero(gsap) {
        const hero = $('[data-hero]');
        const tl = gsap.timeline({ paused: true });
        if (!hero) return tl;
        const title = $('[data-split="hero"]', hero);
        const words = title ? splitWords(title) : [];
        const items = $$('[data-hero-item]', hero);
        const media = $('[data-hero-media] img, [data-split-media] img, .cn-mq-card', hero);
        const bars = $$('.cn-letterbox span', hero);
        gsap.set(words, { yPercent: 115 });
        gsap.set(items, { opacity: 0, y: 30 });
        if (bars.length) gsap.set(bars, { scaleY: 1 });
        if (media) gsap.set(media, { scale: 1.22 });
        if (hero.classList.contains('cn-hero-split')) gsap.set('[data-split-media]', { clipPath: 'inset(0 100% 0 0)' });
        if (hero.classList.contains('cn-hero-marquee')) gsap.set('.cn-mq-row', { opacity: 0 });

        if (bars.length) tl.to(bars, { scaleY: .35, duration: 1.6, ease: 'expo.inOut' }, 0);
        if (hero.classList.contains('cn-hero-split')) tl.to('[data-split-media]', { clipPath: 'inset(0 0% 0 0)', duration: 1.6, ease: 'expo.inOut' }, 0);
        if (hero.classList.contains('cn-hero-marquee')) tl.to('.cn-mq-row', { opacity: 1, duration: 1.4, stagger: .15 }, 0);
        if (media) tl.to(media, { scale: 1, duration: 2.4, ease: 'expo.out' }, 0);
        tl.to(words, { yPercent: 0, duration: 1.3, stagger: .055 }, .35);
        tl.to(items, { opacity: 1, y: 0, duration: 1.1, stagger: .1 }, .8);
        return tl;
    }

    /** Efectos del héroe ligados al scroll. */
    function heroScroll(gsap) {
        const hero = $('[data-hero]');
        if (!hero) return;
        if (hero.classList.contains('cn-hero-mask')) {
            gsap.to('[data-hero-media] img', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
            gsap.to('.cn-hero-mask .cn-hero-inner', { y: -90, opacity: .25, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
            gsap.to('.cn-letterbox span', { scaleY: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '30% top', scrub: true } });
        }
        if (hero.classList.contains('cn-hero-window')) {
            // Momento firma: la foto pasa de una ventana pequeña a pantalla completa.
            const stage = $('.cn-window-stage', hero), win = $('[data-window]', hero), text = $('.cn-window-text', hero);
            const mm = gsap.matchMedia();
            mm.add({ wide: '(min-width: 861px)', narrow: '(max-width: 860px)' }, ctx => {
                const start = ctx.conditions.wide ? 'inset(31% 36% 31% 36% round 22px)' : 'inset(26% 14% 30% 14% round 16px)';
                gsap.set(win, { clipPath: start });
                gsap.timeline({ scrollTrigger: { trigger: stage, start: 'top top', end: '+=110%', pin: true, scrub: 1 } })
                    .to(win, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none' }, 0)
                    .fromTo($('img', win), { scale: 1.25 }, { scale: 1, ease: 'none' }, 0)
                    .to(text, { scale: 1.12, opacity: 0, ease: 'none' }, .25);
            });
        }
        if (hero.classList.contains('cn-hero-split')) {
            gsap.to('[data-split-media] img', { yPercent: 10, scale: 1.08, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
            gsap.to('.cn-split-text', { y: -70, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
        }
        if (hero.classList.contains('cn-hero-marquee')) {
            $$('[data-mq]').forEach(row => gsap.to(row, { xPercent: 18 * +row.dataset.mq, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .6 } }));
            const card = $('[data-tilt]');
            if (card && fine) {
                const rx = gsap.quickTo(card, 'rotationX', { duration: .8, ease: 'power3' }), ry = gsap.quickTo(card, 'rotationY', { duration: .8, ease: 'power3' });
                gsap.set(card, { transformPerspective: 900 });
                hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - .5) * 14); rx(-((e.clientY - r.top) / r.height - .5) * 10); });
                hero.addEventListener('pointerleave', () => { rx(0); ry(0); });
            }
        }
    }

    /** Manifiesto: cada palabra se enciende al avanzar (scrub, reversible). */
    function manifesto(gsap) {
        $$('[data-words]').forEach(el => {
            const words = splitPlain(el);
            gsap.set(words, { opacity: .16 });
            gsap.to(words, { opacity: 1, stagger: .5, ease: 'none', scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 40%', scrub: true } });
        });
    }

    /** Servicios en horizontal: se fija la sección y el carrusel avanza con el scroll (escritorio). */
    function horizontal(gsap) {
        $$('.cn-hscroll').forEach(sec => {
            const track = $('[data-htrack]', sec);
            const mm = gsap.matchMedia();
            mm.add('(min-width: 861px)', () => {
                sec.classList.add('is-pinned');
                const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
                gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true } });
                return () => sec.classList.remove('is-pinned');
            });
        });
    }

    /** Tarjetas apiladas: la anterior se aleja cuando llega la siguiente. */
    function stack(gsap) {
        const cards = $$('.cn-stack-card');
        cards.forEach((card, i) => {
            const next = cards[i + 1];
            if (!next) return;
            // Opaca en todo momento: se aleja (escala) y se oscurece con una capa propia, nunca se vuelve transparente.
            const st = { trigger: next, start: 'top bottom', end: 'top 20%', scrub: true };
            gsap.to(card, { scale: .92, ease: 'none', scrollTrigger: st });
            gsap.to(card.querySelector('.cn-stack-dim'), { opacity: .55, ease: 'none', scrollTrigger: { ...st } });
        });
    }

    /** Lista de servicios con imagen que sigue al cursor (solo puntero fino). */
    function hoverList(gsap) {
        if (!fine) return;
        $$('.cn-hoverlist').forEach(sec => {
            const fig = $('.cn-hl-float', sec), img = $('img', fig);
            const xTo = gsap.quickTo(fig, 'x', { duration: .6, ease: 'power3' }), yTo = gsap.quickTo(fig, 'y', { duration: .6, ease: 'power3' });
            sec.addEventListener('pointermove', e => { xTo(e.clientX + 24); yTo(e.clientY - 160); });
            $$('.cn-hl-row', sec).forEach(row => {
                row.addEventListener('pointerenter', () => { img.src = row.dataset.img; sec.classList.add('is-hovering'); });
                row.addEventListener('pointerleave', () => sec.classList.remove('is-hovering'));
            });
        });
    }

    /** Trayectoria: la línea se dibuja con el scroll. */
    function draw(gsap) {
        $$('[data-draw]').forEach(list => {
            const line = $('.cn-draw-line span', list);
            gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: list, start: 'top 70%', end: 'bottom 60%', scrub: true } });
        });
    }

    /** Tira de película que avanza con el scroll. */
    function reel(gsap) {
        $$('[data-reel]').forEach(strip => {
            const track = $('.cn-reel-track', strip);
            gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: strip, start: 'top bottom', end: 'bottom top', scrub: .8 } });
        });
    }

    /** Foco de luz que sigue al cursor. */
    function spotlight() {
        $$('[data-spot]').forEach(sec => {
            let raf = 0, x = 50, y = 40;
            sec.addEventListener('pointermove', e => {
                const r = sec.getBoundingClientRect();
                x = (e.clientX - r.left) / r.width * 100; y = (e.clientY - r.top) / r.height * 100;
                if (!raf) raf = requestAnimationFrame(() => { sec.style.setProperty('--mx', x + '%'); sec.style.setProperty('--my', y + '%'); raf = 0; });
            });
        });
    }

    /** Revelados genéricos: títulos por palabras, bloques y recortes de imagen. */
    function reveals(gsap, ST) {
        $$('[data-split]:not([data-split="hero"])').forEach(el => {
            const words = splitWords(el);
            gsap.fromTo(words, { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: .045, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
        });
        $$('[data-clip]').forEach(el => {
            gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 80%', once: true } });
        });
        $$('[data-parallax]').forEach(el => {
            const v = parseFloat(el.dataset.parallax) || 0;
            gsap.fromTo(el, { yPercent: -v * 50 }, { yPercent: v * 50, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
        });
        const blocks = $$('[data-reveal]');
        gsap.set(blocks, { opacity: 0, y: 40 });
        ST.batch(blocks, { start: 'top 88%', once: true, onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 1.1, stagger: .08, overwrite: true }) });
        // Créditos del pie: suben como en el cine.
        $$('[data-credits] > div').forEach(d => gsap.fromTo(d, { opacity: 0, y: 50 }, { opacity: 1, y: 0, ease: 'none', scrollTrigger: { trigger: d, start: 'top 95%', end: 'top 70%', scrub: true } }));
    }

    /** Cifras que cuentan desde cero, conservando sufijos como "+" o "%". */
    function counters(gsap) {
        $$('[data-count]').forEach(el => {
            const m = el.textContent.trim().match(/^(\d+)(.*)$/);
            if (!m) return;
            const end = +m[1], suffix = m[2], obj = { v: 0 };
            el.textContent = '0' + suffix;
            gsap.to(obj, { v: end, duration: 2, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onUpdate: () => { el.textContent = Math.round(obj.v) + suffix; } });
        });
    }

    /** Barra de progreso, menú que se oculta al bajar, cursor y botones magnéticos. */
    function chrome(gsap, ST) {
        const bar = $('.cn-progress span');
        if (bar) ST.create({ start: 0, end: 'max', onUpdate: s => gsap.set(bar, { scaleX: s.progress }) });
        const nav = $('.cn-nav:not(.cn-nav-dock)');
        if (nav) ST.create({ start: 160, end: 'max', onUpdate: s => { if (!nav.classList.contains('is-open')) gsap.to(nav, { yPercent: s.direction === 1 ? -110 : 0, duration: .5, ease: 'power3.out', overwrite: true }); } });

        if (!fine) return;
        const cur = $('.cn-cursor');
        if (cur) {
            const dot = $('.cn-cursor-dot', cur), ring = $('.cn-cursor-ring', cur);
            const dx = gsap.quickTo(dot, 'x', { duration: .12, ease: 'power3' }), dy = gsap.quickTo(dot, 'y', { duration: .12, ease: 'power3' });
            const rx = gsap.quickTo(ring, 'x', { duration: .5, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .5, ease: 'power3' });
            window.addEventListener('pointermove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
            document.addEventListener('pointerover', e => cur.classList.toggle('is-hover', !!e.target.closest('a, button, [data-lightbox], .cn-hl-row, input, textarea')));
        }
        $$('[data-magnetic]').forEach(el => {
            const x = gsap.quickTo(el, 'x', { duration: .6, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: .6, ease: 'power3' });
            el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .25); y((e.clientY - r.top - r.height / 2) * .35); });
            el.addEventListener('pointerleave', () => { x(0); y(0); });
        });
    }

    /** Campo de partículas WebGL (Three.js) que reacciona al cursor y al scroll. */
    function particles(gsap) {
        const canvas = $('[data-particles]');
        if (!canvas) return;
        import('three').then(THREE => {
            const mobile = window.innerWidth <= 768;
            const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(55, 1, .1, 100);
            camera.position.z = 6;
            const css = getComputedStyle(document.body);
            const accent = new THREE.Color(css.getPropertyValue('--c-accent').trim() || '#c9a24b');
            const ink = new THREE.Color(document.body.dataset.tone === 'light' ? '#1a1a1a' : '#f1ece4');
            const N = mobile ? 2600 : 7000;
            const pos = new Float32Array(N * 3), seed = new Float32Array(N);
            for (let i = 0; i < N; i++) {
                // Esfera de Fibonacci ligeramente deformada.
                const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996323;
                const rad = 2.4 + (Math.random() - .5) * .35;
                pos[i * 3] = Math.cos(th) * r * rad; pos[i * 3 + 1] = y * rad; pos[i * 3 + 2] = Math.sin(th) * r * rad;
                seed[i] = Math.random();
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
            const uni = { uTime: { value: 0 }, uMouse: { value: new THREE.Vector2() }, uScroll: { value: 0 }, uA: { value: accent }, uB: { value: ink }, uSize: { value: (mobile ? 2.2 : 2.6) * renderer.getPixelRatio() } };
            const mat = new THREE.ShaderMaterial({
                uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
                vertexShader: `uniform float uTime; uniform vec2 uMouse; uniform float uScroll; uniform float uSize; attribute float aSeed; varying float vSeed; varying float vDepth;
                    void main(){ vec3 p = position; float w = sin(p.y*2.2 + uTime*.6 + aSeed*6.28)*.12; p += normalize(p)*w; p *= 1.0 + uScroll*.9;
                    p.xy += uMouse*.35*(0.4+aSeed); vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; vDepth = -mv.z; vSeed = aSeed; gl_PointSize = uSize*(0.6+aSeed)*(6.0/-mv.z); }`,
                fragmentShader: `uniform vec3 uA; uniform vec3 uB; varying float vSeed; varying float vDepth;
                    void main(){ float d = length(gl_PointCoord-.5); if(d>.5) discard; float a = smoothstep(.5,.0,d); vec3 col = mix(uB, uA, step(.72, vSeed)); gl_FragColor = vec4(col, a*.85*clamp(9.0/vDepth*.6,.25,1.)); }`
            });
            const pts = new THREE.Points(geo, mat);
            scene.add(pts);
            const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
            resize();
            let t0;
            window.addEventListener('resize', () => { clearTimeout(t0); t0 = setTimeout(resize, 80); });
            const mouse = { x: 0, y: 0 }, sm = { x: 0, y: 0, s: 0 };
            window.addEventListener('pointermove', e => { mouse.x = e.clientX / window.innerWidth * 2 - 1; mouse.y = -(e.clientY / window.innerHeight * 2 - 1); }, { passive: true });
            let visible = true;
            window.ScrollTrigger.create({ trigger: canvas.parentElement, start: 'top top', end: 'bottom top', onToggle: s => { visible = s.isActive; }, onUpdate: s => { sm.target = s.progress; } });
            gsap.ticker.add((time) => {
                if (!visible) return;
                // Valores suavizados (lerp) antes de llegar al shader.
                sm.x += (mouse.x - sm.x) * .06; sm.y += (mouse.y - sm.y) * .06; sm.s += ((sm.target || 0) - sm.s) * .05;
                uni.uTime.value = time; uni.uMouse.value.set(sm.x, sm.y); uni.uScroll.value = sm.s;
                pts.rotation.y = time * .06 + sm.x * .25; pts.rotation.x = sm.y * .15;
                renderer.render(scene, camera);
            });
            html.classList.add('cn-3d');
        }).catch(() => { /* sin WebGL o sin conexión: queda el degradado de respaldo */ });
    }

    // ------------------------------------------------------------------
    // Efectos de partículas en Canvas 2D (burbujas, vapor, brasas, pétalos, polvo de proyector).
    // Sin dependencias: en modo vivo usan el ticker de GSAP; en modo estático dibujan un fotograma.
    // ------------------------------------------------------------------
    function initFx(live) {
        $$('[data-fx]').forEach(canvas => {
            const kind = canvas.dataset.fx, hero = canvas.closest('[data-hero]') || canvas.parentElement;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            const css = getComputedStyle(document.body);
            const accent = css.getPropertyValue('--c-accent').trim() || '#f5c04a';
            const ink = css.getPropertyValue('--cn-ink').trim() || '#f4efe6';
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            let W = 0, H = 0, parts = [];
            const pointer = { x: -9999, y: -9999, vx: 0, active: false };
            const rnd = (a, b) => a + Math.random() * (b - a);

            const make = (initial) => {
                const p = { seed: Math.random() };
                if (kind === 'fizz') { p.r = Math.random() < .22 ? rnd(6, 16) : rnd(1.4, 6); p.x = rnd(0, W); p.y = initial ? rnd(0, H) : H + p.r + rnd(0, 40); p.vy = -rnd(.35, 1.6) * (1 + p.r / 8); p.ph = rnd(0, 6.28); }
                else if (kind === 'steam') { p.x = W / 2 + rnd(-W * .14, W * .14); p.y = initial ? rnd(H * .2, H) : H + rnd(0, 60); p.r = rnd(40, 110); p.vy = -rnd(.25, .7); p.life = initial ? rnd(0, 1) : 0; p.ph = rnd(0, 6.28); }
                else if (kind === 'embers') { p.x = rnd(0, W); p.y = initial ? rnd(0, H) : H + rnd(0, 30); p.r = rnd(.8, 2.6); p.vy = -rnd(.6, 2.2); p.vx = rnd(-.3, .3); p.ph = rnd(0, 6.28); }
                else if (kind === 'petals') { p.x = rnd(-50, W + 50); p.y = initial ? rnd(0, H) : -rnd(10, 60); p.w = rnd(7, 15); p.h = p.w * rnd(.5, .7); p.vy = rnd(.5, 1.4); p.rot = rnd(0, 6.28); p.vr = rnd(-.03, .03); p.ph = rnd(0, 6.28); }
                else { p.x = W / 2 + rnd(-W * .35, W * .35); p.y = rnd(0, H); p.r = rnd(.5, 1.8); p.vx = rnd(-.15, .15); p.vy = rnd(-.12, .12); }
                return p;
            };
            const counts = { fizz: 1 / 3600, steam: 1 / 26000, embers: 1 / 9000, petals: 1 / 16000, dust: 1 / 5000 };
            const resize = () => {
                W = canvas.clientWidth; H = canvas.clientHeight;
                canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                const n = Math.min(kind === 'fizz' ? 420 : 320, Math.round(W * H * (counts[kind] || 1 / 8000)));
                parts = Array.from({ length: n }, () => make(true));
            };

            const step = (t) => {
                ctx.clearRect(0, 0, W, H);
                if (kind === 'embers') { const g = ctx.createLinearGradient(0, H, 0, H * .45); g.addColorStop(0, accent + '55'); g.addColorStop(1, 'transparent'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
                ctx.globalCompositeOperation = (kind === 'petals') ? 'source-over' : 'lighter';
                for (let i = 0; i < parts.length; i++) {
                    const p = parts[i];
                    const dx = p.x - pointer.x, dy = p.y - pointer.y, d2 = dx * dx + dy * dy;
                    const near = pointer.active && d2 < 140 * 140;
                    if (kind === 'fizz') {
                        p.y += p.vy; p.x += Math.sin(t * 2 + p.ph) * .35;
                        if (near) { const f = (1 - Math.sqrt(d2) / 140) * 3; p.x += dx / 140 * f; p.y += dy / 140 * f; }
                        if (p.y < -20) Object.assign(p, make(false));
                        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283);
                        ctx.strokeStyle = 'rgba(255,255,255,' + (.25 + p.seed * .45) + ')'; ctx.lineWidth = 1; ctx.stroke();
                        ctx.beginPath(); ctx.arc(p.x - p.r * .35, p.y - p.r * .35, Math.max(.6, p.r * .28), 0, 6.283);
                        ctx.fillStyle = p.seed > .7 ? accent : 'rgba(255,255,255,.75)'; ctx.fill();
                    } else if (kind === 'steam') {
                        p.life += .0026; p.y += p.vy; p.x += Math.sin(t * .6 + p.ph) * .4 + pointer.vx * .02; p.r += .12;
                        if (p.life > 1 || p.y < -p.r) Object.assign(p, make(false));
                        const a = Math.sin(p.life * Math.PI) * .07;
                        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
                        g.addColorStop(0, 'rgba(255,248,236,' + a + ')'); g.addColorStop(1, 'rgba(255,248,236,0)');
                        ctx.fillStyle = g; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
                    } else if (kind === 'embers') {
                        p.y += p.vy; p.x += p.vx + Math.sin(t * 3 + p.ph) * .4;
                        if (near) { p.x += dx / 140 * 2.2; }
                        if (p.y < -10) Object.assign(p, make(false));
                        const fl = .55 + Math.sin(t * 12 + p.ph) * .45;
                        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.6, 0, 6.283); ctx.fillStyle = accent + '22'; ctx.fill();
                        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = 'rgba(255,' + Math.round(150 + fl * 90) + ',80,' + (.5 + fl * .5) + ')'; ctx.fill();
                    } else if (kind === 'petals') {
                        p.y += p.vy; p.x += Math.sin(t + p.ph) * .8 + (near ? dx / 140 * 2.5 : 0) + pointer.vx * .015; p.rot += p.vr;
                        if (p.y > H + 30) Object.assign(p, make(false));
                        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
                        ctx.beginPath(); ctx.ellipse(0, 0, p.w, p.h * Math.abs(Math.cos(t + p.ph)) + 1, 0, 0, 6.283);
                        ctx.fillStyle = p.seed > .5 ? accent : 'rgba(255,240,244,.85)'; ctx.globalAlpha = .55 + p.seed * .4; ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
                    } else {
                        p.x += p.vx + Math.sin(t * .5 + p.seed * 9) * .08; p.y += p.vy;
                        if (p.y < 0) p.y = H; if (p.y > H) p.y = 0; if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
                        const inBeam = Math.abs(p.x - W / 2) < (p.y / H) * W * .32 + 20;
                        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = 'rgba(255,246,220,' + (inBeam ? .7 : .12) + ')'; ctx.fill();
                    }
                }
                ctx.globalCompositeOperation = 'source-over';
                pointer.vx *= .9;
            };

            resize();
            if (!live) { for (let k = 0; k < 40; k++) step(k / 30); return; }

            let visible = true, t0, last = 0;
            new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(hero);
            window.addEventListener('resize', () => { clearTimeout(t0); t0 = setTimeout(resize, 120); });
            hero.addEventListener('pointermove', e => {
                const r = canvas.getBoundingClientRect();
                const x = e.clientX - r.left, y = e.clientY - r.top;
                pointer.vx = x - (pointer.x < -1000 ? x : pointer.x); pointer.x = x; pointer.y = y; pointer.active = true;
                hero.style.setProperty('--gx', (x / r.width * 100) + '%'); hero.style.setProperty('--gy', (y / r.height * 100) + '%');
            });
            hero.addEventListener('pointerleave', () => { pointer.active = false; pointer.x = pointer.y = -9999; });
            if (kind === 'fizz') {
                // Un clic o toque suelta una ráfaga de burbujas.
                hero.addEventListener('pointerdown', e => {
                    const r = canvas.getBoundingClientRect();
                    for (let k = 0; k < 26; k++) { const p = make(false); p.x = e.clientX - r.left + rnd(-20, 20); p.y = e.clientY - r.top + rnd(-10, 10); p.r = rnd(1.2, 4); p.vy = -rnd(1.5, 4); parts.push(p); }
                    if (parts.length > 560) parts.splice(0, parts.length - 560);
                });
            }
            window.gsap.ticker.add(time => { if (!visible || time - last < 1 / 62) return; last = time; step(time); });
        });
    }

    /** Escenas comerciales: intro de película, neón, tipografía cinética, rastro, manchas, tarjetas, arrastre. */
    function commerce(gsap, ST) {
        // Neón: el letrero parpadea al encenderse.
        const neon = $('[data-neon]');
        if (neon) gsap.timeline({ delay: .6 }).set(neon, { opacity: 0 }).to(neon, { opacity: 1, duration: .05 }, .1).to(neon, { opacity: .2, duration: .05 }, .22)
            .to(neon, { opacity: 1, duration: .05 }, .34).to(neon, { opacity: .4, duration: .05 }, .5).to(neon, { opacity: 1, duration: .3 }, .62);

        // Tipografía cinética: líneas que entran desde los lados y se inclinan con la velocidad del scroll.
        const lines = $$('[data-kin]');
        if (lines.length) {
            lines.forEach(l => gsap.from(l, { xPercent: 40 * +l.dataset.kin, opacity: 0, duration: 1.6, ease: 'expo.out', delay: .3 }));
            lines.forEach(l => gsap.to(l, { xPercent: -14 * +l.dataset.kin, ease: 'none', scrollTrigger: { trigger: l.closest('section'), start: 'top top', end: 'bottom top', scrub: .5 } }));
            const skew = gsap.quickTo(lines, 'skewX', { duration: .5, ease: 'power3' });
            ST.create({ onUpdate: s => skew(gsap.utils.clamp(-14, 14, s.getVelocity() / -180)) });
        }

        // Rastro de imágenes que siguen al cursor.
        const trail = $('[data-trail]');
        if (trail) {
            const pics = trail.dataset.trail.split('|').filter(Boolean), layer = $('.cn-trail-layer', trail);
            if (!fine) trail.classList.add('is-touch');
            else {
                let lx = -999, ly = -999, k = 0, alive = 0;
                trail.addEventListener('pointermove', e => {
                    const r = trail.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
                    if (Math.hypot(x - lx, y - ly) < 90 || alive > 10) return;
                    lx = x; ly = y; alive++;
                    const img = document.createElement('img');
                    img.className = 'cn-trail-img'; img.alt = ''; img.src = pics[k++ % pics.length];
                    layer.appendChild(img);
                    gsap.set(img, { x, y, xPercent: -50, yPercent: -50, scale: .6, rotation: gsap.utils.random(-12, 12) });
                    gsap.timeline({ onComplete: () => { img.remove(); alive--; } })
                        .to(img, { scale: 1, duration: .6, ease: 'expo.out' })
                        .to(img, { opacity: 0, scale: .85, y: '+=40', duration: .7, ease: 'power2.in' }, .55);
                });
            }
        }

        // Manchas: una sigue al cursor y se fusiona con las demás.
        $$('.cn-hero-blobs').forEach(sec => {
            const b = $('.cn-blob-cursor', sec);
            if (!b || !fine) return;
            const x = gsap.quickTo(b, 'x', { duration: .9, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: .9, ease: 'power3' });
            sec.addEventListener('pointermove', e => { const r = sec.getBoundingClientRect(); x(e.clientX - r.left); y(e.clientY - r.top); sec.classList.add('is-active'); });
            sec.addEventListener('pointerleave', () => sec.classList.remove('is-active'));
        });

        // Tarjetas que se inclinan hacia el cursor, con brillo.
        if (fine) $$('[data-tilt-card]').forEach(card => {
            const rx = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3' }), ry = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3' });
            card.addEventListener('pointermove', e => {
                const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
                ry((px - .5) * 14); rx(-(py - .5) * 12);
                card.style.setProperty('--sx', px * 100 + '%'); card.style.setProperty('--sy', py * 100 + '%');
            });
            card.addEventListener('pointerleave', () => { rx(0); ry(0); });
        });

        // Marquesina de especialidades ligada al scroll.
        $$('[data-skmq]').forEach(row => gsap.to(row, { xPercent: 22 * +row.dataset.skmq, ease: 'none', scrollTrigger: { trigger: row.closest('section'), start: 'top bottom', end: 'bottom top', scrub: .6 } }));

        // Galería para arrastrar con inercia (también con la rueda horizontal y el teclado, de forma nativa).
        $$('[data-drag]').forEach(view => {
            view.setAttribute('data-lenis-prevent-horizontal', '');
            let down = false, startX = 0, startL = 0, lastX = 0, v = 0, moved = false;
            view.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; startX = lastX = e.clientX; startL = view.scrollLeft; v = 0; gsap.killTweensOf(view); view.classList.add('is-dragging'); view.setPointerCapture(e.pointerId); });
            view.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - startX; if (Math.abs(dx) > 4) moved = true; v = e.clientX - lastX; lastX = e.clientX; view.scrollLeft = startL - dx; });
            const up = () => { if (!down) return; down = false; view.classList.remove('is-dragging'); gsap.to(view, { scrollLeft: view.scrollLeft - v * 14, duration: .9, ease: 'power3.out' }); };
            view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
            view.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
        });
    }

    /** Objeto 3D brillante que gira con el scroll y se inclina hacia el cursor (Three.js). */
    function orbit(gsap) {
        const canvas = $('[data-orbit]');
        if (!canvas) return;
        import('three').then(THREE => {
            const mobile = window.innerWidth <= 860;
            const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
            const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
            camera.position.set(0, 0, 9);
            const accent = new THREE.Color(getComputedStyle(document.body).getPropertyValue('--c-accent').trim() || '#5b8cff');
            const mat = new THREE.MeshStandardMaterial({ color: accent, metalness: .55, roughness: .22 });
            const mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(1.5, .48, 220, 32, 2, 3), mat);
            scene.add(mesh);
            scene.add(new THREE.AmbientLight(0xffffff, .35));
            const l1 = new THREE.PointLight(0xffffff, 60, 30); l1.position.set(5, 4, 6); scene.add(l1);
            const l2 = new THREE.PointLight(accent.clone().offsetHSL(.35, 0, 0), 50, 30); l2.position.set(-6, -3, 4); scene.add(l2);
            const l3 = new THREE.PointLight(0xff66cc, 30, 30); l3.position.set(0, -6, -4); scene.add(l3);
            const place = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); mesh.position.x = w > 860 ? 2.4 : 0; mesh.position.y = w > 860 ? 0 : 1.6; mesh.scale.setScalar(w > 860 ? 1 : .72); };
            place();
            let t0; window.addEventListener('resize', () => { clearTimeout(t0); t0 = setTimeout(place, 100); });
            const m = { x: 0, y: 0 }, s = { x: 0, y: 0, p: 0, target: 0 };
            window.addEventListener('pointermove', e => { m.x = e.clientX / window.innerWidth - .5; m.y = e.clientY / window.innerHeight - .5; }, { passive: true });
            let visible = true;
            window.ScrollTrigger.create({ trigger: canvas.parentElement, start: 'top top', end: 'bottom top', onToggle: st => { visible = st.isActive; }, onUpdate: st => { s.target = st.progress; } });
            gsap.ticker.add(time => {
                if (!visible) return;
                s.x += (m.x - s.x) * .06; s.y += (m.y - s.y) * .06; s.p += (s.target - s.p) * .06;
                mesh.rotation.x = time * .25 + s.y * .8 + s.p * 2.2; mesh.rotation.y = time * .35 + s.x * 1.2 + s.p * 3;
                renderer.render(scene, camera);
            });
            html.classList.add('cn-3d');
        }).catch(() => { /* sin WebGL: queda el degradado */ });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
