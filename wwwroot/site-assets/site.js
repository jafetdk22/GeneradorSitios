/* Comportamiento común de los sitios generados (sin dependencias además de Bootstrap). */
(function () {
    'use strict';

    // Encabezado transparente: se vuelve sólido al desplazarse.
    const solid = document.querySelector('[data-scroll-solid]');
    if (solid) {
        const onScroll = () => solid.classList.toggle('scrolled', window.scrollY > 40);
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    // Cerrar menús móviles / pantalla completa al elegir una sección.
    document.querySelectorAll('.navbar-collapse a, #nav-main a, .offcanvas a').forEach(a => a.addEventListener('click', () => {
        const collapse = a.closest('.collapse.show');
        if (collapse && window.bootstrap) bootstrap.Collapse.getOrCreateInstance(collapse).hide();
        const off = a.closest('.offcanvas.show');
        if (off && window.bootstrap) bootstrap.Offcanvas.getOrCreateInstance(off).hide();
    }));

    // Galería: visor ampliado.
    const lb = document.getElementById('lightbox');
    if (lb) {
        const img = lb.querySelector('img');
        const close = () => { lb.hidden = true; img.removeAttribute('src'); };
        document.querySelectorAll('img[data-lightbox]').forEach(el => el.addEventListener('click', () => {
            img.src = el.currentSrc || el.src;
            img.alt = el.alt || '';
            lb.hidden = false;
        }));
        lb.addEventListener('click', e => { if (e.target !== img) close(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) close(); });
    }

    // Carruseles horizontales con flechas.
    document.querySelectorAll('[data-scroll-target]').forEach(btn => btn.addEventListener('click', () => {
        const track = document.querySelector(btn.dataset.scrollTarget);
        if (track) track.scrollBy({ left: (+btn.dataset.dir) * track.clientWidth * 0.8, behavior: 'smooth' });
    }));

    // Galería con miniaturas: cambia la imagen principal.
    document.querySelectorAll('[data-thumbs]').forEach(box => {
        const main = box.querySelector('[data-main]');
        box.querySelectorAll('button[data-src]').forEach(b => b.addEventListener('click', () => {
            main.src = b.dataset.src;
            box.querySelectorAll('button[data-src]').forEach(x => x.classList.toggle('active', x === b));
        }));
    });

    // Formulario de contacto: sitio estático → abre WhatsApp o el correo con el mensaje.
    document.querySelectorAll('[data-contact-form]').forEach(form => form.addEventListener('submit', e => {
        e.preventDefault();
        if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
        const d = new FormData(form);
        const text = `Hola, soy ${d.get('nombre')}.` + (d.get('telefono') ? ` Tel: ${d.get('telefono')}.` : '') + `\n${d.get('mensaje')}`;
        if (form.dataset.wa) {
            window.open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        } else if (form.dataset.mail) {
            window.location.href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent('Solicitud de información')}&body=${encodeURIComponent(text)}`;
        }
        form.reset();
    }));

    // Aparición suave de secciones (solo si el navegador lo soporta).
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const items = document.querySelectorAll('.sec .container > *, .cta .container > *');
        const io = new IntersectionObserver(entries => entries.forEach(en => {
            if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        }), { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
        items.forEach(el => {
            if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('reveal'); io.observe(el); }
        });
    }
})();
