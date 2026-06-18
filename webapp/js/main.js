/* ==========================================================================
   Flixora — Main JS (Navigation, Mobile Menu, Year, Contact Form)
   ========================================================================== */

(function () {
  'use strict';

  // ─── Mobile Menu Toggle ──────────────────────────────────────────────────
  const menuToggle = document.querySelector('.menu-toggle');
  const mainNav    = document.querySelector('.main-nav');

  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', function () {
      const isOpen = mainNav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      menuToggle.textContent = isOpen ? '✕' : '☰';
    });

    // إغلاق القائمة عند النقر على رابط
    mainNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mainNav.classList.remove('open');
        menuToggle.textContent = '☰';
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });

    // إغلاق عند النقر خارجاً
    document.addEventListener('click', (e) => {
      if (!mainNav.contains(e.target) && !menuToggle.contains(e.target)) {
        mainNav.classList.remove('open');
        menuToggle.textContent = '☰';
      }
    });
  }

  // ─── سنة الفوتر التلقائية ────────────────────────────────────────────────
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // ─── Contact Form (Demo - no server) ────────────────────────────────────
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const msg = document.getElementById('form-msg');
      if (msg) {
        msg.textContent = 'شكراً لتواصلك معنا! سنرد على رسالتك في أقرب وقت ممكن.';
        msg.classList.add('visible');
      }
      contactForm.reset();
      setTimeout(() => {
        if (msg) msg.classList.remove('visible');
      }, 6000);
    });
  }

  // ─── Smooth scroll للروابط الداخلية ──────────────────────────────────────
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#' || href.length < 2) return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const offset = 80;
        const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

})();
