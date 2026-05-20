'use strict';

/* ══════════════════════════════════════════════════════════════
   CONFIGURAÇÃO
══════════════════════════════════════════════════════════════ */
const CFG = {
    totalSlides:    10,
    autoPlayMs:     5000,     // intervalo do autoplay (ms)
    swipeMinPx:     48,       // distância mínima para swipe
    resumeDelay:    600,      // ms antes de retomar após interação
};

/* ══════════════════════════════════════════════════════════════
   REFERÊNCIAS DOM
══════════════════════════════════════════════════════════════ */
const navbar      = document.getElementById('navbar');
const heroScroll  = document.getElementById('heroScroll');
const gallery     = document.getElementById('gallery');
const hdrEl       = document.getElementById('galleryHeader');

const carousel    = document.getElementById('carousel');
const slides      = carousel.querySelectorAll('.slide');
const dots        = carousel.querySelectorAll('.dot');
const prevBtn     = document.getElementById('prevBtn');
const nextBtn     = document.getElementById('nextBtn');
const counterCurr = document.getElementById('counterCurr');
const progressFill= document.getElementById('progressFill');

/* ══════════════════════════════════════════════════════════════
   ESTADO
══════════════════════════════════════════════════════════════ */
let current       = 0;
let autoPlayId    = null;
let isPlaying     = true;
let resumeTimerId = null;
let touchStartX   = 0;

/* ══════════════════════════════════════════════════════════════
   UTILITÁRIOS
══════════════════════════════════════════════════════════════ */
function pad(n) {
    return String(n).padStart(2, '0');
}

function mod(n, m) {
    return ((n % m) + m) % m;
}

/* Reinicia animação Ken Burns no slide ativado */
function resetKenBurns(slide) {
    const inner = slide.querySelector('.slide-inner');
    inner.style.animation = 'none';
    void inner.offsetWidth;   // força reflow para reiniciar
    inner.style.animation = '';
}

/* ══════════════════════════════════════════════════════════════
   BARRA DE PROGRESSO
══════════════════════════════════════════════════════════════ */
function startProgress() {
    progressFill.style.transition = 'none';
    progressFill.style.width = '0%';
    void progressFill.offsetWidth;
    progressFill.style.transition = `width ${CFG.autoPlayMs}ms linear`;
    progressFill.style.width = '100%';
}

function stopProgress() {
    progressFill.style.transition = 'none';
    progressFill.style.width = '0%';
}

/* ══════════════════════════════════════════════════════════════
   LÓGICA DO CARROSSEL
══════════════════════════════════════════════════════════════ */
function goTo(index) {
    const from = current;
    current = mod(index, CFG.totalSlides);
    if (from === current) return;

    /* Desativa slide anterior */
    slides[from].classList.remove('active');
    dots[from].classList.remove('dot--active');
    dots[from].setAttribute('aria-selected', 'false');

    /* Ativa novo slide */
    resetKenBurns(slides[current]);
    slides[current].classList.add('active');
    dots[current].classList.add('dot--active');
    dots[current].setAttribute('aria-selected', 'true');
    counterCurr.textContent = pad(current + 1);

    if (isPlaying) startProgress();
}

function next() { goTo(current + 1); }
function prev() { goTo(current - 1); }

/* ── AutoPlay ─────────────────────────── */
function startAutoPlay() {
    stopAutoPlay();
    autoPlayId = setInterval(next, CFG.autoPlayMs);
    startProgress();
    isPlaying = true;
}

function stopAutoPlay() {
    clearInterval(autoPlayId);
    autoPlayId = null;
    isPlaying = false;
    stopProgress();
}

/* Retoma autoplay após delay (evita retomada imediata após swipe) */
function scheduleResume() {
    clearTimeout(resumeTimerId);
    resumeTimerId = setTimeout(startAutoPlay, CFG.resumeDelay);
}

/* ══════════════════════════════════════════════════════════════
   EVENTOS DO CARROSSEL
══════════════════════════════════════════════════════════════ */

/* Botões de seta */
prevBtn.addEventListener('click', () => { prev(); scheduleResume(); });
nextBtn.addEventListener('click', () => { next(); scheduleResume(); });

/* Indicadores (dots) */
dots.forEach(dot => {
    dot.addEventListener('click', () => {
        const idx = parseInt(dot.dataset.index, 10);
        if (idx !== current) goTo(idx);
        scheduleResume();
    });
});

/* Swipe / Touch */
carousel.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].clientX;
    clearTimeout(resumeTimerId);
    stopAutoPlay();
}, { passive: true });

carousel.addEventListener('touchend', e => {
    const delta = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(delta) >= CFG.swipeMinPx) {
        delta > 0 ? next() : prev();
    }
    scheduleResume();
}, { passive: true });

/* Pausa ao passar o mouse (desktop) */
carousel.addEventListener('mouseenter', () => {
    clearTimeout(resumeTimerId);
    if (isPlaying) stopAutoPlay();
});

carousel.addEventListener('mouseleave', () => {
    startAutoPlay();
});

/* Teclado */
document.addEventListener('keydown', e => {
    const inCarousel = carousel.matches(':hover') ||
                       document.activeElement.closest('#carousel');
    if (!inCarousel) return;

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        next();
        scheduleResume();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        prev();
        scheduleResume();
    } else if (e.key === ' ') {
        e.preventDefault();
        isPlaying ? stopAutoPlay() : startAutoPlay();
    }
});

/* ══════════════════════════════════════════════════════════════
   NAVBAR — EFEITO AO ROLAR
══════════════════════════════════════════════════════════════ */
function onScroll() {
    navbar.classList.toggle('is-scrolled', window.scrollY > 40);
}

window.addEventListener('scroll', onScroll, { passive: true });

/* ══════════════════════════════════════════════════════════════
   BOTÃO SCROLL DO HERO
══════════════════════════════════════════════════════════════ */
if (heroScroll && gallery) {
    heroScroll.addEventListener('click', () => {
        gallery.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
}

/* ══════════════════════════════════════════════════════════════
   ANIMAÇÃO DE ENTRADA — CABEÇALHO DA GALERIA
══════════════════════════════════════════════════════════════ */
if (hdrEl) {
    const io = new IntersectionObserver(
        entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12 }
    );
    io.observe(hdrEl);
}

/* ══════════════════════════════════════════════════════════════
   INICIALIZAÇÃO
══════════════════════════════════════════════════════════════ */
onScroll();       // verifica posição inicial do scroll
startAutoPlay();  // inicia autoplay
