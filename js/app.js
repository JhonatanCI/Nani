/* ============================================================
   app.js — Interacción, scroll, música y cierre
   ============================================================ */

(function () {
  'use strict';

  const C = window.CONTENT;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Convierte *texto* en cursiva y escapa lo demás */
  function rich(text) {
    const safe = String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return safe.replace(/\*(.+?)\*/g, '<em>$1</em>');
  }

  const pad2 = (n) => String(n).padStart(2, '0');

  /* ============================================================
     1. Pintar el contenido editable
     ============================================================ */
  function renderContent() {
    const msgs = Array.isArray(C.messages) ? C.messages : [];
    const messagesEl = $('#messages');

    messagesEl.innerHTML = msgs.map((m, i) => {
      const text = typeof m === 'string' ? m : m.text;
      return `
        <section class="message" data-layout="story" aria-label="Mensaje ${i + 1}">
          <article class="card" data-reveal>
            <header class="card-head">
              <span class="mono card-head__index">${pad2(i + 1)} — Para ti</span>
              <span class="mono card-head__tag">ramo.js</span>
            </header>
            <p class="message__text">${rich(text).replace(/\n/g, '<br>')}</p>
            <div class="message__ornament" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 21V9"/><path d="M12 12c-4 0-6.8-2.5-7.3-6.5 3 0 5.6 1.1 7.3 3.8 1.7-2.7 4.3-3.8 7.3-3.8-.5 4-3.3 6.5-7.3 6.5Z"/>
              </svg>
            </div>
          </article>
        </section>`;
    }).join('');

    // Etiqueta de la sección Estrella (numeración automática)
    const estrellaLabel = $('#estrella-label');
    if (estrellaLabel) estrellaLabel.textContent = `${pad2(msgs.length + 1)} — ${C.estrella.label}`;

    // Texto de Estrella
    const estrellaText = $('#estrella-text');
    if (estrellaText) {
      const lines = String(C.estrella.text).split('\n');
      estrellaText.innerHTML = lines.map((line, i) => {
        const last = i === lines.length - 1;
        return `<span class="line${last ? ' line--last' : ''}">${rich(line)}</span>`;
      }).join('');
    }

    // Datos del reproductor
    const artistEl = $('.player__artist');
    if (artistEl) artistEl.textContent = C.estrella.artist;
    const spotify = $('#spotify-link');
    if (spotify) spotify.href = C.estrella.spotifyUrl;

    // Hero
    const caption = $('.hero__caption');
    if (caption) caption.innerHTML = rich(C.hero.caption);
    const cue = $('.scroll-cue__text');
    if (cue) cue.textContent = C.hero.scroll;

    // Portada y cierre
    const coverTitle = $('#cover-title');
    if (coverTitle) coverTitle.textContent = `Para ${C.name},`;
    const finalKicker = $('.final .kicker');
    if (finalKicker) finalKicker.textContent = C.final.kicker;
    const finalTitle = $('#final-title');
    if (finalTitle) finalTitle.innerHTML = rich(C.final.title || 'Tengo algo que *preguntarte...*');
    const btnAsk = $('#btn-ask');
    if (btnAsk) btnAsk.textContent = C.final.button;
    const cardLabel = $('.final__card-label');
    if (cardLabel) cardLabel.textContent = C.final.cardLabel;
    const cardText = $('.final__card-text');
    if (cardText) cardText.textContent = C.final.card;
    const finalFoot = $('.final__foot');
    if (finalFoot) finalFoot.textContent = C.final.foot;
  }

  /* ============================================================
     2. Escenario del ramo
     ============================================================ */
  let scene = null;
  const stageCanvas = $('#stage');
  if (stageCanvas && window.BouquetScene) {
    scene = new window.BouquetScene(stageCanvas);
  }

  /* ============================================================
     3. Música: intro (loop) + Estrella con exclusión mutua
     ============================================================ */
  const intro = new Audio('assets/audio/youre-so-dark-loop.mp3');
  intro.loop = true;
  intro.preload = 'auto';
  intro.volume = 0.62;

  const estrellaAudio = $('#estrella-audio');
  const introToggle = $('#intro-toggle');
  const player = $('#player');
  const estrellaToggle = $('#estrella-toggle');
  const estrellaRange = $('#estrella-range');
  const estrellaCurrent = $('#estrella-current');
  const estrellaDuration = $('#estrella-duration');
  const playerStatus = $('#player-status');
  const playerHint = $('#player-hint');
  const spotifyLink = $('#spotify-link');

  const fmt = (sec) => {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  let introWanted = false; // el usuario quiere la intro sonando
  let estrellaStarted = false;

  function syncIntroUI() {
    const playing = !intro.paused && !intro.ended;
    document.body.classList.toggle('is-intro-playing', playing);
    if (introToggle) {
      introToggle.setAttribute('aria-pressed', String(playing));
      introToggle.setAttribute('aria-label', playing ? 'Pausar música de fondo' : 'Reanudar música de fondo');
    }
  }

  function playIntro() {
    introWanted = true;
    if (estrellaAudio && !estrellaAudio.paused) estrellaAudio.pause();
    const p = intro.play();
    if (p && typeof p.then === 'function') {
      p.catch(() => {
        introWanted = false;
        syncIntroUI();
      });
    }
  }

  function pauseIntro() {
    introWanted = false;
    intro.pause();
    syncIntroUI();
  }

  intro.addEventListener('play', syncIntroUI);
  intro.addEventListener('pause', syncIntroUI);

  introToggle.addEventListener('click', () => {
    if (intro.paused) playIntro();
    else pauseIntro();
  });

  function syncEstrellaUI(playing) {
    player.classList.toggle('is-playing', playing);
    estrellaToggle.setAttribute('aria-pressed', String(playing));
    estrellaToggle.setAttribute('aria-label', playing ? 'Pausar Estrella' : 'Reproducir Estrella');
    if (playing) {
      playerStatus.textContent = 'Sonando ahora';
      playerHint.textContent = 'La música de fondo está en pausa mientras escuchas esto.';
    } else if (estrellaStarted) {
      playerStatus.textContent = estrellaAudio.ended ? 'Hasta aquí, por ahora' : 'En pausa';
      playerHint.textContent = 'Puedes volver a darle play cuando quieras.';
    } else {
      playerStatus.textContent = 'Escúchala aquí';
      playerHint.textContent = 'Al darle play, la música de fondo se pausa.';
    }
  }

  function playEstrella() {
    estrellaStarted = true;
    // La intro siempre se pausa al reproducir Estrella
    if (!intro.paused) pauseIntro();
    const p = estrellaAudio.play();
    if (p && typeof p.then === 'function') {
      p.catch(() => syncEstrellaUI(false));
    }
  }

  function pauseEstrella() {
    estrellaAudio.pause();
  }

  estrellaToggle.addEventListener('click', () => {
    if (estrellaAudio.paused) playEstrella();
    else pauseEstrella();
  });

  estrellaAudio.addEventListener('play', () => syncEstrellaUI(true));
  estrellaAudio.addEventListener('pause', () => syncEstrellaUI(false));
  estrellaAudio.addEventListener('ended', () => {
    estrellaStarted = true;
    syncEstrellaUI(false);
  });

  function updateEstrellaProgress() {
    const dur = estrellaAudio.duration;
    if (isFinite(dur) && dur > 0) {
      estrellaDuration.textContent = fmt(dur);
      const pct = (estrellaAudio.currentTime / dur) * 100;
      if (!rangeDragging) {
        estrellaRange.value = String(Math.round(pct * 10));
        estrellaRange.style.setProperty('--p', pct + '%');
      }
    }
    estrellaCurrent.textContent = fmt(estrellaAudio.currentTime);
  }

  let rangeDragging = false;
  estrellaAudio.addEventListener('loadedmetadata', () => {
    estrellaDuration.textContent = fmt(estrellaAudio.duration);
    estrellaRange.max = '1000';
  });
  estrellaAudio.addEventListener('durationchange', updateEstrellaProgress);
  estrellaAudio.addEventListener('timeupdate', updateEstrellaProgress);

  function seekFromRange() {
    const dur = estrellaAudio.duration;
    if (!isFinite(dur) || dur <= 0) return;
    const frac = Number(estrellaRange.value) / 1000;
    estrellaAudio.currentTime = frac * dur;
    estrellaRange.style.setProperty('--p', (frac * 100) + '%');
    estrellaCurrent.textContent = fmt(estrellaAudio.currentTime);
  }
  estrellaRange.addEventListener('pointerdown', () => { rangeDragging = true; });
  window.addEventListener('pointerup', () => {
    if (rangeDragging) {
      rangeDragging = false;
      seekFromRange();
    }
  });
  estrellaRange.addEventListener('input', () => {
    const frac = Number(estrellaRange.value) / 1000;
    estrellaRange.style.setProperty('--p', (frac * 100) + '%');
    const dur = estrellaAudio.duration;
    if (isFinite(dur) && dur > 0) estrellaCurrent.textContent = fmt(frac * dur);
  });
  estrellaRange.addEventListener('change', seekFromRange);

  // Abrir en Spotify: pausa la música de fondo (y Estrella si estaba sonando aquí)
  if (spotifyLink) {
    spotifyLink.addEventListener('click', () => {
      if (!intro.paused) pauseIntro();
      if (!estrellaAudio.paused) estrellaAudio.pause();
    });
  }

  // Si la pestaña se oculta, pausamos la intro para no dejar música perdida
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!intro.paused) intro.pause();
      if (!estrellaAudio.paused) estrellaAudio.pause();
    }
  });

  /* ============================================================
     4. Portada y apertura
     ============================================================ */
  const cover = $('#cover');
  const btnOpen = $('#btn-open');
  let opened = false;

  function openBouquet() {
    if (opened) return;
    opened = true;

    playIntro();

    document.body.classList.remove('is-locked');
    document.body.classList.add('is-open');
    cover.classList.add('is-leaving');
    cover.setAttribute('aria-hidden', 'true');
    if (btnOpen) btnOpen.blur();

    window.setTimeout(() => {
      cover.hidden = true;
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }, reducedMotion ? 20 : 1200);

    if (scene) {
      scene.startAssembly(() => {
        document.body.classList.add('is-assembled');
      });
    } else {
      document.body.classList.add('is-assembled');
    }

    if (window.ScrollTrigger) {
      window.setTimeout(() => window.ScrollTrigger.refresh(), 60);
    }
  }

  if (btnOpen) btnOpen.addEventListener('click', openBouquet);

  // Si por alguna razón la página se abre ya con scroll (recarga a mitad), no bloquear
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ============================================================
     5. Scroll: reveals y cambio de layout del ramo
     ============================================================ */
  function initScroll() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    // Revelado de tarjetas y textos
    $$('[data-reveal]').forEach((el) => {
      if (reducedMotion) return;
      gsap.fromTo(el,
        { autoAlpha: 0, y: 34 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.05,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            // Lo que está al final de la página debe revelarse aunque no llegue al 86 %
            start: el.closest('.final') ? 'top bottom' : 'top 86%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    });

    // Cambio de layout del ramo según la sección visible
    const sections = $$('[data-layout]');
    sections.forEach((sec) => {
      const name = sec.dataset.layout;
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 58%',
        end: 'bottom 42%',
        onEnter: () => scene && scene.setLayout(name),
        onEnterBack: () => scene && scene.setLayout(name),
      });
    });

    // Parallax muy leve de las tarjetas en escritorio
    if (!reducedMotion && window.matchMedia('(min-width: 900px)').matches) {
      $$('.card, .estrella-card').forEach((card) => {
        gsap.fromTo(card, { yPercent: 2.2 }, {
          yPercent: -2.2,
          ease: 'none',
          scrollTrigger: {
            trigger: card,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        });
      });
    }
  }

  /* ============================================================
     6. Cierre
     ------------------------------------------------------------
     "Tengo algo que preguntarte..." + botón "¿Qué es?".
     Al pulsarlo aparece una tarjeta: "Mejor te lo digo en persona."
     ============================================================ */
  const btnAsk = $('#btn-ask');
  const askWrap = $('.final__ask');
  const finalCard = $('#final-card');

  if (btnAsk && finalCard) {
    btnAsk.addEventListener('click', () => {
      btnAsk.setAttribute('aria-expanded', 'true');
      if (askWrap) askWrap.hidden = true;
      finalCard.hidden = false;

      // Pétalos morados suaves al descubrir la tarjeta
      if (scene) scene.releasePetals();

      if (window.gsap && !reducedMotion) {
        gsap.fromTo(finalCard,
          { autoAlpha: 0, y: 18, scale: 0.97 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.75, ease: 'power3.out' }
        );
      }

      window.setTimeout(() => {
        finalCard.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
      }, 90);
    });
  }

  /* ============================================================
     7. Arranque
     ============================================================ */
  document.documentElement.classList.remove('no-js');
  renderContent();
  initScroll();
  syncIntroUI();
  syncEstrellaUI(false);

  // Acceso de solo lectura para pruebas automatizadas
  window.__ramo = { intro, estrellaAudio, scene, openBouquet };
})();
