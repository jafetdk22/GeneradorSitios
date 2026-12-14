/* =====================================================================
   Motor "kit": widgets funcionales sin dependencias.
   Agenda (reservas por día y hora), Vitrina (buscador, favoritos, ficha),
   Cotiza (cotizador por pasos), Celebra (paquete + invitados + extras) y
   Aula (buscador de curso + inscripción). Todo termina en un mensaje de
   WhatsApp (o correo) con la solicitud ya redactada.
   ===================================================================== */
(function () {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const body = document.body;
    const WA = body.dataset.wa, MAIL = body.dataset.mail, BRAND = body.dataset.brand || '';
    const html = document.documentElement;
    const isStatic = new URLSearchParams(location.search).has('static');

    /** Envía la solicitud por WhatsApp (o correo, si no hay número). */
    function send(text) {
        if (WA) window.open(`https://wa.me/${WA}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        else if (MAIL) location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Solicitud desde el sitio web')}&body=${encodeURIComponent(text)}`;
        else location.hash = '#contacto';
    }
    const fail = (form, show) => { const e = $('.k-error', form); if (e) e.hidden = !show; };

    // ---------------------------------------------------------- menú, diálogos, galería
    $$('.k-toggle').forEach(btn => btn.addEventListener('click', () => {
        const hd = btn.closest('.k-hd'), open = !hd.classList.contains('is-open');
        hd.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open));
    }));
    $$('.k-menu a').forEach(a => a.addEventListener('click', () => { const hd = a.closest('.k-hd'); hd?.classList.remove('is-open'); $('.k-toggle', hd)?.setAttribute('aria-expanded', 'false'); }));
    $$('[data-dialog]').forEach(a => a.addEventListener('click', e => { const d = document.getElementById(a.dataset.dialog); if (d?.showModal) { e.preventDefault(); d.showModal(); } }));
    $$('dialog [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
    $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
    const lb = $('#k-lightbox');
    if (lb?.showModal) $$('img[data-lightbox]').forEach(img => img.addEventListener('click', () => { $('img', lb).src = img.currentSrc || img.src; lb.showModal(); }));

    // Aparición suave (no en capturas ni con movimiento reducido).
    if (!isStatic && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        html.classList.add('k-anim');
        const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
        $$('[data-reveal]').forEach(el => io.observe(el));
    }

    // "Agendar / Cotizar / Quiero este": preselecciona la opción en el widget.
    $$('[data-pick]').forEach(a => a.addEventListener('click', () => {
        const v = a.dataset.pick;
        $$(`input[name="servicio"][value="${CSS.escape(v)}"]`).forEach(r => { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); });
        $$('[data-course-select]').forEach(s => { s.value = v; });
    }));

    // Formularios de contacto e inscripción.
    $$('[data-kit-form]').forEach(form => form.addEventListener('submit', e => {
        e.preventDefault();
        if (!form.checkValidity()) { fail(form, true); return; }
        fail(form, false);
        const d = new FormData(form);
        const curso = d.get('curso') ? `\nCurso: ${d.get('curso')}` : '';
        send(`Hola ${BRAND}, soy ${d.get('nombre')}.${d.get('telefono') ? ` Tel: ${d.get('telefono')}.` : ''}${curso}\n${d.get('mensaje')}`);
        form.reset();
    }));

    // ---------------------------------------------------------- AGENDA
    const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    /** Convierte "Lunes a viernes=9:00 – 18:00|Sábado=10:00 – 14:00" en {día: [inicio, fin]} (horas). */
    function parseHours(src) {
        const map = {};
        (src || '').split('|').filter(Boolean).forEach(part => {
            const [daysTxt, timeTxt] = part.split('=');
            const t = (timeTxt || '').match(/(\d{1,2})(?::(\d{2}))?\D+(\d{1,2})(?::(\d{2}))?/);
            if (!t) return;
            const range = [+t[1] + (+t[2] || 0) / 60, +t[3] + (+t[4] || 0) / 60];
            const d = norm(daysTxt), idx = DAYS.map(norm);
            const m = d.match(/(\w+)\s+a\s+(\w+)/);
            if (m && idx.includes(m[1]) && idx.includes(m[2])) {
                let a = idx.indexOf(m[1]), b = idx.indexOf(m[2]);
                for (let i = a; ; i = (i + 1) % 7) { map[i] = range; if (i === b) break; }
            } else idx.forEach((name, i) => { if (d.includes(name)) map[i] = range; });
        });
        if (!Object.keys(map).length) [1, 2, 3, 4, 5].forEach(i => { map[i] = [9, 18]; });
        return map;
    }
    $$('[data-booking]').forEach(form => {
        const hours = parseHours(form.dataset.hours), daysBox = $('[data-days]', form), timesBox = $('[data-times]', form), sum = $('[data-summary]', form);
        let day = null, time = null;
        const fmt = new Intl.DateTimeFormat('es-MX', { weekday: 'short' }), fmtLong = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
        const press = (box, btn) => $$('button', box).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        const update = () => {
            const svc = $('input[name="servicio"]:checked', form)?.value;
            sum.textContent = day && time ? `${svc} · ${fmtLong.format(day)} a las ${time}` : '';
        };
        const renderTimes = () => {
            timesBox.innerHTML = ''; time = null;
            if (!day) { timesBox.innerHTML = '<p class="k-note">Elige primero un día.</p>'; return; }
            const [a, b] = hours[day.getDay()], now = new Date();
            for (let h = Math.ceil(a); h < b; h++) {
                const label = `${h}:00`, btn = document.createElement('button');
                btn.type = 'button'; btn.textContent = label; btn.setAttribute('aria-pressed', 'false');
                const slot = new Date(day); slot.setHours(h, 0, 0, 0);
                btn.disabled = slot < now;
                btn.addEventListener('click', () => { time = label; press(timesBox, btn); update(); });
                timesBox.appendChild(btn);
            }
        };
        daysBox.innerHTML = '';
        const today = new Date(); today.setHours(0, 0, 0, 0);
        for (let i = 0; i < 14; i++) {
            const d = new Date(today); d.setDate(today.getDate() + i);
            const btn = document.createElement('button');
            btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
            btn.setAttribute('aria-label', fmtLong.format(d));
            btn.innerHTML = `<small>${i === 0 ? 'Hoy' : fmt.format(d).replace('.', '')}</small><b>${d.getDate()}</b>`;
            btn.disabled = !hours[d.getDay()];
            btn.addEventListener('click', () => { day = d; press(daysBox, btn); renderTimes(); update(); });
            daysBox.appendChild(btn);
        }
        renderTimes();
        form.addEventListener('change', update);
        form.addEventListener('submit', e => {
            e.preventDefault();
            const d = new FormData(form);
            if (!day || !time || !d.get('nombre')) { fail(form, true); return; }
            fail(form, false);
            send(`Hola ${BRAND}, quiero agendar una cita.\nServicio: ${d.get('servicio')}\nDía: ${fmtLong.format(day)}\nHora: ${time}\nNombre: ${d.get('nombre')}${d.get('telefono') ? `\nTeléfono: ${d.get('telefono')}` : ''}`);
        });
    });

    // ---------------------------------------------------------- VITRINA
    $$('[data-catalog]').forEach(cat => {
        const items = $$('[data-item]', cat), grid = $('[data-items]', cat), q = $('[data-q]', cat), sort = $('[data-sort]', cat);
        const favBtn = $('[data-fav-filter]', cat), favCount = $('[data-fav-count]', cat), count = $('[data-count]', cat), empty = $('[data-empty]', cat);
        const key = 'kfav:' + (body.dataset.template || '') + ':' + BRAND;
        let favs = []; try { favs = JSON.parse(localStorage.getItem(key) || '[]'); } catch { favs = []; }
        const save = () => { try { localStorage.setItem(key, JSON.stringify(favs)); } catch { } };
        let onlyFav = false;
        const apply = () => {
            const term = norm(q.value.trim());
            let shown = 0;
            items.forEach(it => {
                const ok = (!term || norm(it.dataset.text).includes(term)) && (!onlyFav || favs.includes(it.dataset.name));
                it.hidden = !ok; if (ok) shown++;
            });
            count.textContent = `${shown} ${shown === 1 ? 'resultado' : 'resultados'}`;
            empty.hidden = shown > 0;
            favCount.textContent = favs.length;
        };
        const ask = name => `Hola ${BRAND}, me interesa: ${name}. ¿Sigue disponible y cuál es el precio?`;
        items.forEach(it => {
            const fav = $('[data-fav]', it), name = it.dataset.name;
            fav.setAttribute('aria-pressed', String(favs.includes(name)));
            fav.addEventListener('click', () => {
                favs = favs.includes(name) ? favs.filter(f => f !== name) : [...favs, name];
                fav.setAttribute('aria-pressed', String(favs.includes(name))); save(); apply();
            });
            $('[data-ask]', it).addEventListener('click', e => { e.preventDefault(); send(ask(name)); });
            $('[data-open]', it).addEventListener('click', () => {
                const sheet = $('[data-sheet]', cat);
                if (!sheet?.showModal) { send(ask(name)); return; }
                $('[data-sheet-title]', sheet).textContent = name;
                $('[data-sheet-text]', sheet).textContent = $('p', it).textContent;
                $('[data-sheet-img]', sheet).src = $('img', it).src;
                const a = $('[data-sheet-ask]', sheet); a.href = '#'; a.onclick = e => { e.preventDefault(); send(ask(name)); };
                sheet.showModal();
            });
        });
        q.addEventListener('input', apply);
        favBtn.addEventListener('click', () => { onlyFav = !onlyFav; favBtn.setAttribute('aria-pressed', String(onlyFav)); apply(); });
        sort.addEventListener('change', () => {
            const list = [...items];
            if (sort.value) list.sort((a, b) => a.dataset.name.localeCompare(b.dataset.name, 'es') * (sort.value === 'az' ? 1 : -1));
            else list.sort((a, b) => a.dataset.i - b.dataset.i);
            list.forEach(it => grid.appendChild(it));
        });
        // Buscador del héroe: lleva el término al catálogo.
        $$('[data-jump-search]').forEach(f => f.addEventListener('submit', e => {
            e.preventDefault(); q.value = $('input', f).value; apply();
            cat.scrollIntoView({ behavior: 'smooth', block: 'start' }); q.focus({ preventScroll: true });
        }));
        apply();
    });

    // ---------------------------------------------------------- COTIZA
    $$('[data-quote]').forEach(form => {
        const panels = $$('[data-step]', form), bar = $('[data-progress]', form), label = $('[data-step-label]', form), sum = $('[data-summary]', form);
        const unit = form.dataset.unit || '', size = $('[data-size]', form), out = $('[data-size-out]', form);
        let step = 0;
        const data = () => Object.fromEntries(new FormData(form));
        const show = i => {
            step = Math.max(0, Math.min(panels.length - 1, i));
            panels.forEach((p, k) => p.classList.toggle('is-active', k === step));
            form.classList.toggle('is-first', step === 0); form.classList.toggle('is-last', step === panels.length - 1);
            bar.style.width = ((step + 1) / panels.length * 100) + '%';
            label.textContent = `Paso ${step + 1} de ${panels.length}`;
            if (step === panels.length - 1) { const d = data(); sum.textContent = `${d.servicio} · ${d.tipo} · ${d.tamano} ${unit} · ${d.frecuencia}${d.destino ? ` · ${d.zona || '?'} → ${d.destino}` : ''}`; }
            $('legend', panels[step])?.focus?.();
        };
        size?.addEventListener('input', () => { out.textContent = `${size.value} ${unit}`; });
        $('[data-next]', form).addEventListener('click', () => show(step + 1));
        $('[data-prev]', form).addEventListener('click', () => show(step - 1));
        form.addEventListener('change', e => { if (e.target.name === 'servicio') show(0); });
        form.addEventListener('submit', e => {
            e.preventDefault();
            const d = data();
            if (!d.nombre) { fail(form, true); return; }
            fail(form, false);
            send(`Hola ${BRAND}, quiero una cotización.\nServicio: ${d.servicio}\nEspacio: ${d.tipo}\nTamaño: ${d.tamano} ${unit}\nFrecuencia: ${d.frecuencia}${d.zona ? `\n${d.destino ? 'Origen' : 'Zona'}: ${d.zona}` : ''}${d.destino ? `\nDestino: ${d.destino}` : ''}${d.fecha ? `\nFecha: ${d.fecha}` : ''}\nNombre: ${d.nombre}`);
        });
        show(0);
    });

    // ---------------------------------------------------------- CELEBRA
    $$('[data-events]').forEach(form => {
        const guests = $('[data-guests]', form), out = $('[data-guests-out]', form), sum = $('[data-summary]', form);
        const update = () => {
            const d = new FormData(form), extras = d.getAll('extras');
            out.textContent = guests.value;
            sum.textContent = `${d.get('paquete')} · ${guests.value} invitados${d.get('fecha') ? ' · ' + d.get('fecha') : ''}${extras.length ? ' · + ' + extras.join(', ') : ''}`;
        };
        form.addEventListener('input', update); form.addEventListener('change', update);
        form.addEventListener('submit', e => {
            e.preventDefault();
            const d = new FormData(form);
            if (!d.get('nombre')) { fail(form, true); return; }
            fail(form, false);
            const extras = d.getAll('extras');
            send(`Hola ${BRAND}, quiero consultar disponibilidad.\nPaquete: ${d.get('paquete')}\nInvitados: ${d.get('invitados')}${d.get('fecha') ? `\nFecha: ${d.get('fecha')}` : ''}${extras.length ? `\nExtras: ${extras.join(', ')}` : ''}\nNombre: ${d.get('nombre')}`);
        });
        // Barra del héroe: copia fecha e invitados al configurador.
        $$('[data-jump]').forEach(bar => bar.addEventListener('submit', e => {
            e.preventDefault();
            $$('[data-sync]', bar).forEach(inp => { const t = form.elements[inp.dataset.sync]; if (t && inp.value) t.value = inp.value; });
            update(); $(bar.dataset.jump)?.scrollIntoView({ behavior: 'smooth' });
        }));
        update();
    });

    // ---------------------------------------------------------- Diseños propios
    // Barra de agenda inferior que se despliega (f01); los enlaces a #reservar la abren.
    $$('[data-dock-toggle]').forEach(btn => {
        const dock = btn.closest('form');
        const set = open => { dock.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); };
        btn.addEventListener('click', () => set(!dock.classList.contains('is-open')));
        $$('a[href="#reservar"]').forEach(a => a.addEventListener('click', () => set(true)));
    });
    // Comparador antes / después (f09).
    $$('[data-compare]').forEach(box => {
        const r = $('[data-compare-range]', box);
        if (r) r.addEventListener('input', () => box.style.setProperty('--pos', r.value + '%'));
    });
    // Calculadora de ahorro solar (f11). Estimación referencial: hasta 95 % del recibo; ~1 panel por cada $450 bimestrales.
    $$('[data-solar]').forEach(box => {
        const bill = $('[data-solar-bill]', box), out = $('[data-solar-bill-out]', box), save = $('[data-solar-save]', box), panels = $('[data-solar-panels]', box), arc = $('[data-solar-arc]', box);
        const money = n => '$' + Math.round(n).toLocaleString('es-MX');
        const calc = () => {
            const v = +bill.value;
            out.textContent = money(v); save.textContent = money(v * 6 * .95); panels.textContent = Math.max(2, Math.ceil(v / 450));
            if (arc) arc.style.strokeDashoffset = String(100 - Math.min(100, 10 + (v - +bill.min) / (+bill.max - +bill.min) * 90));
        };
        bill.addEventListener('input', calc); calc();
    });

    // ---------------------------------------------------------- AULA
    $$('[data-finder]').forEach(form => {
        const courses = (form.dataset.courses || '').split('|').filter(Boolean), out = $('[data-result]', form), enroll = $('[data-enroll]', form);
        const pick = () => {
            const d = new FormData(form), i = ((+d.get('q1') || 0) * 7 + (+d.get('q2') || 0) * 3) % Math.max(1, courses.length);
            out.textContent = courses[i] || '';
            return courses[i];
        };
        form.addEventListener('change', pick);
        enroll.addEventListener('click', () => {
            const c = pick(), d = new FormData(form);
            $$('[data-course-select]').forEach(s => { s.value = c; });
            const msg = $('[data-enroll-form] textarea');
            if (msg) msg.value = `Quiero inscribirme a ${c}. Horario preferido: ${d.get('q3')}.`;
        });
        pick();
    });
})();
