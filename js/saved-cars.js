'use strict';

/* ============================================================
   CarVault — Saved Cars Page JavaScript
   Features:
   - Synchronized header, navbar, and mobile navigation
   - LocalStorage management for saved cars ("carvault_saved_cars")
   - Initial 3 saved luxury vehicles pre-populated with PKR prices:
     1. Porsche 911 Carrera GTS — PKR 78,500,000
     2. BMW M5 Competition — PKR 54,000,000
     3. Audi e-tron GT Quattro — PKR 46,200,000
   - Dynamic counter: "Saved Cars (N)"
   - Card removal with smooth CSS transition & count update
   - Dashed-border empty state container with "Browse Cars" CTA
     and restore sample vehicles functionality
   - Full dark-obsidian vehicle specification modal
   - 100% strictly PKR-only pricing (ZERO dollar signs)
   ============================================================ */

/* ── 1. FALLBACK STUDIO SVG BUILDER ────────────────────────── */
function buildFallbackCarImage(label) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 540" role="img" aria-label="${label}">
      <defs>
        <radialGradient id="studioLight" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#2a2e36"/>
          <stop offset="65%" stop-color="#1c1e22"/>
          <stop offset="100%" stop-color="#141517"/>
        </radialGradient>
        <radialGradient id="carShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#000000" stop-opacity="0.6"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="900" height="540" fill="url(#studioLight)"/>
      <ellipse cx="450" cy="380" rx="360" ry="24" fill="url(#carShadow)"/>
      <path d="M180 340 L240 250 Q285 200 375 198 L545 198 Q620 202 675 254 L760 272 Q780 286 774 340 Z"
            fill="#1c1e22" stroke="#eab308" stroke-width="4"/>
      <circle cx="305" cy="342" r="44" fill="#141517" stroke="#eab308" stroke-width="5"/>
      <circle cx="620" cy="342" r="44" fill="#141517" stroke="#eab308" stroke-width="5"/>
      <circle cx="305" cy="342" r="16" fill="#eab308"/>
      <circle cx="620" cy="342" r="16" fill="#eab308"/>
      <text x="450" y="455" text-anchor="middle" fill="#ffffff" font-family="'Plus Jakarta Sans', Manrope, sans-serif" font-size="28" font-weight="800">${label}</text>
      <text x="450" y="490" text-anchor="middle" fill="#eab308" font-family="'DM Sans', sans-serif" font-size="16" letter-spacing="2">CARVAULT LUXURY COLLECTION · ISLAMABAD, PAKISTAN</text>
    </svg>
  `.trim();
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

/* ── 2. PRE-POPULATED 3 SAVED VEHICLES (PKR PRICING ONLY) ──── */
const INITIAL_SAVED_CARS = [
  {
    id          : 'porsche-911-gts',
    name        : 'Porsche 911 Carrera GTS',
    category    : 'Performance Coupe',
    year        : 2026,
    pricePKR    : 78500000,
    priceDisplay: 'PKR 78,500,000',
    image       : 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1000&q=85',
    alt         : 'Porsche 911 Carrera GTS in Agate Grey Metallic with aerodynamic pack',
    engine      : '3.0L Twin-Turbocharged Boxer 6 (473 hp / 570 Nm)',
    transmission: '8-Speed Porsche Doppelkupplung (PDK)',
    mileage     : '1,200 km · Delivery Mileage',
    showroom    : 'Islamabad Showroom (Sector F-7 / Blue Area)',
    acceleration: '0–100 km/h in 3.4 seconds',
    topSpeed    : '311 km/h',
    overview    : 'Finished in iconic Agate Grey with Race-Tex interior accents. Features the Sport Chrono Package with steering wheel mode switch, PASM sports suspension lowered by 10mm, sports exhaust system with twin black tailpipes, and 20/21-inch Turbo S satin black center-lock alloy wheels.'
  },
  {
    id          : 'bmw-m5-comp',
    name        : 'BMW M5 Competition',
    category    : 'High-Performance Executive',
    year        : 2026,
    pricePKR    : 54000000,
    priceDisplay: 'PKR 54,000,000',
    image       : 'https://images.unsplash.com/photo-1652890058094-a3fe8ead30fa?auto=format&fit=crop&w=1000&q=85',
    alt         : 'BMW M5 Competition executive sports sedan in Donington Silver Metallic',
    engine      : '4.4L TwinPower Turbocharged V8 (617 hp / 750 Nm)',
    transmission: '8-Speed M Steptronic with Drivelogic',
    mileage     : '2,800 km · Verified Provenance',
    showroom    : 'Lahore Showroom (Gulberg III)',
    acceleration: '0–100 km/h in 3.3 seconds',
    topSpeed    : '305 km/h (M Driver Package)',
    overview    : 'Presented in Donington Silver Metallic over Full Merino Black Leather. Equipped with M xDrive all-wheel drive with switchable 2WD track mode, Bowers & Wilkins Diamond surround sound system, carbon fibre roof, and adaptive M suspension.'
  },
  {
    id          : 'audi-etron-gt',
    name        : 'Audi e-tron GT Quattro',
    category    : 'Grand Tourer EV',
    year        : 2026,
    pricePKR    : 46200000,
    priceDisplay: 'PKR 46,200,000',
    image       : 'https://images.unsplash.com/photo-1655126275641-21e114342284?auto=format&fit=crop&w=1000&q=85',
    alt         : 'Audi e-tron GT Quattro electric grand tourer in Kemora Gray',
    engine      : 'Dual Synchronous Electric Motors (522 hp / 93.4 kWh Battery)',
    transmission: '2-Speed Rear / 1-Speed Front Automatic Drive',
    mileage     : '650 km · Showroom Condition',
    showroom    : 'Islamabad Showroom (Sector F-7 / Blue Area)',
    acceleration: '0–100 km/h in 4.1 seconds',
    topSpeed    : '245 km/h',
    overview    : 'Finished in Kemora Gray Metallic with fine Nappa leather sports seats pro. Featuring 800V fast-charging architecture (5% to 80% charge in 22.5 mins), matrix LED headlights with Audi laser light, and adaptive 3-chamber air suspension with controlled damping.'
  }
];

const LOCAL_STORAGE_KEY = 'carvault_saved_cars';

/* ── 3. UTILITY FUNCTIONS ───────────────────────────────────── */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = String(str ?? '');
  return div.innerHTML;
}

function formatPricePKR(amount) {
  const num = Math.round(Number(amount) || 0);
  return 'PKR ' + num.toLocaleString('en-US');
}

function showToast(message) {
  const existing = document.querySelector('.sc-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'sc-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.innerHTML = `<span class="sc-toast-icon">✓</span> ${escapeHtml(message)}`;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(12px)';
    setTimeout(() => toast.remove(), 320);
  }, 2600);
}

/* ── 4. LOCALSTORAGE OPERATIONS ─────────────────────────────── */
function loadSavedCars() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      // First load: pre-populate with the 3 sample vehicles
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_SAVED_CARS));
      return [...INITIAL_SAVED_CARS];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      // Check if any initial cars have outdated or broken image URLs in localStorage
      let hasUpdates = false;
      const updatedCars = parsed.map((car) => {
        const initialMatch = INITIAL_SAVED_CARS.find((c) => c.id === car.id);
        if (initialMatch) {
          const isOutdatedOrBroken =
            !car.image ||
            car.image.startsWith('[') ||
            car.image.includes('photo-1614200187524-dc4b892acf16') ||
            car.image.includes('photo-1555215695-3004980ad54e') ||
            car.image !== initialMatch.image;

          if (isOutdatedOrBroken) {
            hasUpdates = true;
            return {
              ...car,
              image: initialMatch.image,
              alt: initialMatch.alt,
              overview: initialMatch.overview || car.overview
            };
          }
        }
        return car;
      });

      if (hasUpdates) {
        saveCarsToStorage(updatedCars);
      }
      return updatedCars;
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_SAVED_CARS));
    return [...INITIAL_SAVED_CARS];
  } catch (err) {
    console.warn('CarVault: Error reading from localStorage', err);
    return [...INITIAL_SAVED_CARS];
  }
}

function saveCarsToStorage(carsArray) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(carsArray));
  } catch (err) {
    console.warn('CarVault: Error saving to localStorage', err);
  }
}

function restoreInitialCars() {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_SAVED_CARS));
  renderSavedCars();
  showToast('Restored 3 sample vehicles to your saved collection.');
}

/* ── 5. UPDATE HEADING COUNT ───────────────────────────────── */
function updateSavedCarsCount(count) {
  const countEl = document.getElementById('saved-cars-count');
  if (countEl) {
    countEl.textContent = String(count);
  }
  // Also update document title dynamic count
  document.title = `Saved Cars (${count}) | CarVault`;
}

/* ── 6. RENDER CARD HTML ───────────────────────────────────── */
function buildCarCardHtml(car) {
  const safeId    = escapeHtml(car.id);
  const safeName  = escapeHtml(car.name);
  const safeImage = escapeHtml(car.image);
  const safeAlt   = escapeHtml(car.alt || car.name);
  const safeBadge = escapeHtml(car.category || 'Luxury Fleet');
  const priceText = formatPricePKR(car.pricePKR);
  const engineTxt = escapeHtml(car.engine ? car.engine.split('(')[0].trim() : 'Premium Engine');
  const milesTxt  = escapeHtml(car.mileage ? car.mileage.split('·')[0].trim() : 'Showroom Delivery');

  return `
    <article class="sc-card" id="card-${safeId}" role="article" aria-labelledby="title-${safeId}">
      <!-- 1. Top Vehicle Image -->
      <div class="sc-card-image-box">
        <span class="sc-card-badge">${safeBadge}</span>
        <img
          src="${safeImage}"
          alt="${safeAlt}"
          class="sc-card-image"
          loading="lazy"
          onerror="this.onerror=null;this.src=buildFallbackCarImage('${safeName}')"
        />
      </div>

      <!-- Card Body -->
      <div class="sc-card-body">
        <!-- 2. Car Name (bold white heading) -->
        <h2 class="sc-card-name" id="title-${safeId}">${safeName}</h2>

        <!-- Quick specs chips -->
        <div class="sc-card-specs-row">
          <span class="sc-spec-pill">${engineTxt}</span>
          <span class="sc-spec-dot">·</span>
          <span class="sc-spec-pill">${milesTxt}</span>
        </div>

        <!-- 3. Price strictly in PKR ONLY (NO dollar signs) -->
        <div class="sc-card-price-row">
          <div class="sc-card-price-label">Transparent Price</div>
          <div class="sc-card-price">${priceText}</div>
        </div>

        <!-- 4. Two Action Buttons per Card -->
        <div class="sc-card-actions">
          <button
            type="button"
            class="sc-btn-details"
            data-action="details"
            data-id="${safeId}"
            aria-label="View specifications for ${safeName}"
          >
            Details
          </button>
          <button
            type="button"
            class="sc-btn-remove"
            data-action="remove"
            data-id="${safeId}"
            aria-label="Remove ${safeName} from saved cars"
          >
            Remove
          </button>
        </div>
      </div>
    </article>
  `.trim();
}

/* ── 7. RENDER EMPTY STATE (Dashed Container Verbatim) ──────── */
function buildEmptyStateHtml() {
  return `
    <div class="sc-empty-state" role="region" aria-label="No saved cars notice">
      <div class="sc-empty-icon" aria-hidden="true">✦</div>
      <h2 class="sc-empty-title">No saved cars yet</h2>
      <p class="sc-empty-desc">
        Your shortlist is currently empty. Explore our bespoke luxury fleet in Islamabad
        and save your favorite vehicles for quick comparison and private test drives.
      </p>
      <div class="sc-empty-actions">
        <a href="offers.html" class="sc-empty-browse-btn">
          Browse Cars &rarr;
        </a>
        <button type="button" id="restoreSampleCarsBtn" class="sc-empty-restore-btn">
          Restore sample vehicles
        </button>
      </div>
    </div>
  `.trim();
}

/* ── 8. MAIN RENDER FUNCTION ───────────────────────────────── */
function renderSavedCars() {
  const container = document.getElementById('saved-cars-container');
  if (!container) return;

  const cars = loadSavedCars();
  updateSavedCarsCount(cars.length);

  if (cars.length === 0) {
    container.innerHTML = buildEmptyStateHtml();

    const restoreBtn = document.getElementById('restoreSampleCarsBtn');
    if (restoreBtn) {
      restoreBtn.addEventListener('click', () => {
        restoreInitialCars();
      });
    }
  } else {
    container.innerHTML = `
      <div class="sc-grid" id="saved-cars-grid" role="list">
        ${cars.map((car) => buildCarCardHtml(car)).join('')}
      </div>
    `;
  }
}

/* ── 9. REMOVE VEHICLE HANDLER ─────────────────────────────── */
function handleRemoveCar(carId) {
  const cardEl = document.getElementById(`card-${carId}`);
  const cars = loadSavedCars();
  const carToRemove = cars.find((c) => c.id === carId);
  const carName = carToRemove ? carToRemove.name : 'Vehicle';

  if (cardEl) {
    cardEl.classList.add('is-removing');
    setTimeout(() => {
      const updatedCars = cars.filter((c) => c.id !== carId);
      saveCarsToStorage(updatedCars);
      renderSavedCars();
      showToast(`${carName} removed from saved cars`);
    }, 240);
  } else {
    const updatedCars = cars.filter((c) => c.id !== carId);
    saveCarsToStorage(updatedCars);
    renderSavedCars();
    showToast(`${carName} removed from saved cars`);
  }
}

/* ── 10. SPECIFICATION MODAL VIEWER ────────────────────────── */
function openDetailsModal(carId) {
  const cars = loadSavedCars();
  const car = cars.find((c) => c.id === carId);
  if (!car) return;

  const modalBackdrop = document.getElementById('detailsModal');
  const modalTitle    = document.getElementById('modalCarTitle');
  const modalCategory = document.getElementById('modalCarCategory');
  const modalImg      = document.getElementById('modalCarImg');
  const modalPrice    = document.getElementById('modalCarPrice');
  const modalEngine   = document.getElementById('modalCarEngine');
  const modalTrans    = document.getElementById('modalCarTransmission');
  const modalMileage  = document.getElementById('modalCarMileage');
  const modalShowroom = document.getElementById('modalCarShowroom');
  const modalAccel    = document.getElementById('modalCarAccel');
  const modalTopSpeed = document.getElementById('modalCarTopSpeed');
  const modalOverview = document.getElementById('modalCarOverview');

  if (!modalBackdrop) return;

  if (modalTitle) modalTitle.textContent = car.name;
  if (modalCategory) modalCategory.textContent = `${car.year || 2026} · ${car.category || 'Luxury Collection'}`;
  if (modalPrice) modalPrice.textContent = formatPricePKR(car.pricePKR);
  if (modalEngine) modalEngine.textContent = car.engine || 'High-Output Performance';
  if (modalTrans) modalTrans.textContent = car.transmission || 'Automatic Dual-Clutch';
  if (modalMileage) modalMileage.textContent = car.mileage || 'Delivery Mileage';
  if (modalShowroom) modalShowroom.textContent = car.showroom || 'Islamabad Showroom, Pakistan';
  if (modalAccel) modalAccel.textContent = car.acceleration || '0–100 km/h in 3.5s';
  if (modalTopSpeed) modalTopSpeed.textContent = car.topSpeed || '290 km/h';
  if (modalOverview) modalOverview.textContent = car.overview || 'Precision engineered luxury vehicle available for immediate handover.';

  if (modalImg) {
    modalImg.src = car.image;
    modalImg.alt = car.name;
    modalImg.onerror = function () {
      this.onerror = null;
      this.src = buildFallbackCarImage(car.name);
    };
  }

  modalBackdrop.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  const closeBtn = document.getElementById('modalCloseBtn');
  if (closeBtn) closeBtn.focus();
}

function closeDetailsModal() {
  const modalBackdrop = document.getElementById('detailsModal');
  if (!modalBackdrop) return;
  modalBackdrop.classList.add('hidden');
  document.body.style.overflow = '';
}

/* ── 11. INITIALIZATION & EVENT DELEGATION ─────────────────── */
function initSavedCarsPage() {
  // Mobile nav drawer toggle
  const toggleBtn = document.getElementById('menuToggle');
  const navLinks  = document.getElementById('navLinks');
  if (toggleBtn && navLinks) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // Initial render
  renderSavedCars();

  // Event delegation for Details and Remove buttons
  const container = document.getElementById('saved-cars-container');
  if (container) {
    container.addEventListener('click', (e) => {
      const target = e.target.closest('button');
      if (!target) return;

      const action = target.getAttribute('data-action');
      const id = target.getAttribute('data-id');

      if (action === 'details' && id) {
        openDetailsModal(id);
      } else if (action === 'remove' && id) {
        handleRemoveCar(id);
      }
    });
  }

  // Modal close handlers
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalDismissBtn = document.getElementById('modalDismissBtn');
  const modalBackdrop = document.getElementById('detailsModal');

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeDetailsModal);
  }
  if (modalDismissBtn) {
    modalDismissBtn.addEventListener('click', closeDetailsModal);
  }
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) {
        closeDetailsModal();
      }
    });
  }

  // Escape key closes modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = document.getElementById('detailsModal');
      if (modal && !modal.classList.contains('hidden')) {
        closeDetailsModal();
      }
    }
  });
}

// DOM ready hook
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSavedCarsPage);
} else {
  initSavedCarsPage();
}
