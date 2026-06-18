/* ==========================================================================
   Flixora — Reviews JS (Load Reviews, Cards, CinemaPlus Link Injection)
   ========================================================================== */

(function () {
  'use strict';

  const REVIEWS_DATA_URL = '/data/reviews.json';
  const CINEMANA_BASE    = 'https://cinemanaplus.site';
  const CINEMANA_SEARCH  = 'https://cinemanaplus.site/search/';

  // ─── Cache ───────────────────────────────────────────────────────────────
  let cinemanaIndex = null;
  let reviewsCache  = null;

  // ─── جلب فهرس CinemaPlus ────────────────────────────────────────────────
  async function fetchCinemanaIndex() {
    if (cinemanaIndex) return cinemanaIndex;
    try {
      const res = await fetch('https://cinemanaplus.site/search-index.json', {
        cache: 'force-cache'
      });
      if (!res.ok) throw new Error('index fetch failed');
      cinemanaIndex = await res.json();
    } catch (err) {
      console.warn('[Flixora] لم نتمكن من جلب فهرس CinemaPlus:', err.message);
      cinemanaIndex = [];
    }
    return cinemanaIndex;
  }

  /**
   * البحث الذكي عن رابط CinemaPlus
   * الأولوية: tmdb_id ← اسم العمل ← صفحة البحث
   */
  async function getCinemanaUrl(review) {
    const index = await fetchCinemanaIndex();

    // 1) tmdb_id — الأدق
    if (review.tmdb_id && Array.isArray(index)) {
      const match = index.find(e => e && e.tmdb_id === review.tmdb_id);
      if (match && match.url) return CINEMANA_BASE + match.url;
    }

    // 2) مقارنة الأسماء (مرنة)
    const normalize = (str) => (str || '').toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06ff]/g, '');
    const reviewName = normalize(review.title);

    if (reviewName && Array.isArray(index)) {
      const match = index.find(e => {
        if (!e) return false;
        const t = normalize(e.clean_title || e.title || '');
        if (!t) return false;
        return t.includes(reviewName) || reviewName.includes(t);
      });
      if (match && match.url) return CINEMANA_BASE + match.url;
    }

    // 3) Fallback — صفحة بحث
    return CINEMANA_SEARCH + encodeURIComponent(review.title || '');
  }

  // ─── تحميل بيانات المراجعات ─────────────────────────────────────────────
  async function loadReviews() {
    if (reviewsCache) return reviewsCache;
    try {
      const res = await fetch(REVIEWS_DATA_URL);
      if (!res.ok) throw new Error('reviews.json fetch failed');
      reviewsCache = await res.json();
    } catch (err) {
      console.error('[Flixora] فشل تحميل المراجعات:', err);
      reviewsCache = [];
    }
    return reviewsCache;
  }

  // ─── إنشاء بطاقة مراجعة ─────────────────────────────────────────────────
  function createReviewCard(review) {
    return `
      <article class="review-card">
        <a href="/reviews/${review.slug}.html" class="card-link" aria-label="مراجعة ${escapeHtml(review.title)}">
          <div class="card-image">
            <img src="${review.poster}" alt="بوستر ${escapeHtml(review.title)}" loading="lazy" width="300" height="450">
            <span class="card-badge badge-${review.type}">${review.typeLabel}</span>
            <span class="card-rating">${review.rating}/10</span>
          </div>
          <div class="card-body">
            <h3 class="card-title">${escapeHtml(review.title)}</h3>
            <p class="card-year">${review.year}${review.titleAr ? ' • ' + escapeHtml(review.titleAr) : ''}</p>
            <p class="card-excerpt">${escapeHtml(review.excerpt)}</p>
            <div class="film-strip-mini" aria-hidden="true"></div>
          </div>
        </a>
      </article>
    `;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ─── حقن رابط CinemaPlus في صفحة المراجعة ───────────────────────────────
  async function injectCinemanaLink() {
    const btn = document.getElementById('cinemana-cta');
    if (!btn) return;

    const reviewData = {
      title:   btn.dataset.title  || '',
      tmdb_id: btn.dataset.tmdbId ? parseInt(btn.dataset.tmdbId, 10) : null,
    };

    // الحالة الأولية
    btn.classList.add('loading');
    const originalText = btn.textContent.trim() || 'جاري التحميل...';
    btn.textContent = 'جاري تحضير الرابط...';

    // fallback مباشر بعد 6 ثواني في حال فشل الشبكة
    const fallbackTimer = setTimeout(() => {
      if (btn.classList.contains('loading')) {
        btn.href = CINEMANA_SEARCH + encodeURIComponent(reviewData.title);
        btn.textContent = `مشاهدة ${reviewData.title} على CinemaPlus ←`;
        btn.classList.remove('loading');
      }
    }, 6000);

    try {
      const url = await getCinemanaUrl(reviewData);
      btn.href = url;
      btn.textContent = `مشاهدة ${reviewData.title} على CinemaPlus ←`;
    } catch (err) {
      btn.href = CINEMANA_SEARCH + encodeURIComponent(reviewData.title);
      btn.textContent = `البحث عن ${reviewData.title} ←`;
    } finally {
      clearTimeout(fallbackTimer);
      btn.classList.remove('loading');
    }
  }

  // ─── الصفحة الرئيسية ────────────────────────────────────────────────────
  async function initHomepage() {
    const reviews = await loadReviews();
    if (!reviews.length) return;

    const movies = reviews.filter(r => r.type === 'movie');
    const series = reviews.filter(r => r.type === 'series');
    const anime  = reviews.filter(r => r.type === 'anime');
    const latest = [...reviews]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 6);

    const latestGrid = document.getElementById('latest-grid');
    const moviesGrid = document.getElementById('movies-grid');
    const seriesGrid = document.getElementById('series-grid');
    const animeGrid  = document.getElementById('anime-grid');

    if (latestGrid) latestGrid.innerHTML = latest.map(createReviewCard).join('');
    if (moviesGrid) moviesGrid.innerHTML = movies.map(createReviewCard).join('');
    if (seriesGrid) seriesGrid.innerHTML = series.map(createReviewCard).join('');
    if (animeGrid)  animeGrid.innerHTML  = anime.map(createReviewCard).join('');
  }

  // ─── صفحة المراجعة الفردية: مراجعات مشابهة ──────────────────────────────
  async function initRelatedReviews() {
    const relatedGrid = document.getElementById('related-grid');
    if (!relatedGrid) return;

    const currentSlug = relatedGrid.dataset.slug || '';
    const currentType = relatedGrid.dataset.type || '';

    const reviews = await loadReviews();
    if (!reviews.length) return;

    // نفس النوع، استبعاد الحالي، أعلى تقييم
    const related = reviews
      .filter(r => r.type === currentType && r.slug !== currentSlug)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 4);

    // لو ما عندنا 4 من نفس النوع، نكمّل من أنواع أخرى
    if (related.length < 4) {
      const others = reviews
        .filter(r => r.slug !== currentSlug && !related.find(x => x.slug === r.slug))
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 4 - related.length);
      related.push(...others);
    }

    relatedGrid.innerHTML = related.map(createReviewCard).join('');
  }

  // ─── تشغيل حسب الصفحة ───────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    if (document.getElementById('latest-grid'))   initHomepage();
    if (document.getElementById('cinemana-cta'))  injectCinemanaLink();
    if (document.getElementById('related-grid'))  initRelatedReviews();
  });

})();
