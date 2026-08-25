// State
let wishlist = JSON.parse(localStorage.getItem('auto_crafted_wishlist')) || [];
let compareList = JSON.parse(localStorage.getItem('auto_crafted_compare')) || [];
let currentFilters = { minPrice: 0, maxPrice: 1000, fuelType: 'All', bodyType: 'All' };
let currentCarDetailsId = null;

// Initialize Lucide Icons
lucide.createIcons();

// DOM Elements
const mobileBtn = document.getElementById('mobile-menu-btn');
const mobileNav = document.getElementById('mobile-nav');
const navLinks = document.querySelectorAll('.nav-link, .back-link, .brand, .footer-links a');
const pageSections = document.querySelectorAll('.page-section');

// Navigation Logic
navLinks.forEach(link => {
  if(link.hasAttribute('data-page')) {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const pageId = link.getAttribute('data-page');
      navigateTo(pageId);
      mobileNav.style.display = 'none'; // Close mobile menu on click
      window.scrollTo(0, 0);
    });
  }
});

mobileBtn.addEventListener('click', () => {
  mobileNav.style.display = mobileNav.style.display === 'none' ? 'flex' : 'none';
});

function navigateTo(pageId, carId = null) {
  // Update active links
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  document.querySelectorAll(`.nav-link[data-page="${pageId}"]`).forEach(l => l.classList.add('active'));

  // Hide all sections
  pageSections.forEach(section => {
    section.style.display = 'none';
    section.classList.remove('active');
  });

  // Show target section
  const target = document.getElementById(`page-${pageId}`);
  if (target) {
    target.style.display = 'block';
    target.classList.add('active');
  }

  // Page specific logic
  if (pageId === 'details' && carId) {
    currentCarDetailsId = carId;
    renderDetails(carId);
  } else if (pageId === 'compare') {
    renderCompare();
  } else if (pageId === 'wishlist') {
    renderWishlist();
  }
}

// Global UI updaters
function updateBadges() {
  const wCount = wishlist.length;
  const cCount = compareList.length;
  
  document.getElementById('wishlist-badge').style.display = wCount > 0 ? 'inline-block' : 'none';
  document.getElementById('wishlist-badge').innerText = wCount;
  document.getElementById('mobile-wishlist-badge').style.display = wCount > 0 ? 'inline-block' : 'none';
  document.getElementById('mobile-wishlist-badge').innerText = wCount;

  document.getElementById('compare-badge').style.display = cCount > 0 ? 'inline-block' : 'none';
  document.getElementById('compare-badge').innerText = cCount;
  document.getElementById('mobile-compare-badge').style.display = cCount > 0 ? 'inline-block' : 'none';
  document.getElementById('mobile-compare-badge').innerText = cCount;
}

// State toggles
function toggleWishlist(carId) {
  const car = cars.find(c => c.id === carId);
  if (!car) return;
  
  const index = wishlist.findIndex(c => c.id === carId);
  if (index > -1) {
    wishlist.splice(index, 1);
  } else {
    wishlist.push(car);
  }
  localStorage.setItem('auto_crafted_wishlist', JSON.stringify(wishlist));
  updateBadges();
  
  // Re-render active views
  if(document.getElementById('page-home').classList.contains('active')) renderHome();
  if(document.getElementById('page-wishlist').classList.contains('active')) renderWishlist();
  if(document.getElementById('page-details').classList.contains('active')) renderDetails(currentCarDetailsId);
}

function toggleCompare(carId) {
  const car = cars.find(c => c.id === carId);
  if (!car) return;
  
  const index = compareList.findIndex(c => c.id === carId);
  if (index > -1) {
    compareList.splice(index, 1);
  } else {
    if (compareList.length >= 4) {
      alert("You can compare up to 4 cars at a time.");
      return;
    }
    compareList.push(car);
  }
  localStorage.setItem('auto_crafted_compare', JSON.stringify(compareList));
  updateBadges();
  
  // Re-render active views
  if(document.getElementById('page-home').classList.contains('active')) renderHome();
  if(document.getElementById('page-compare').classList.contains('active')) renderCompare();
  if(document.getElementById('page-details').classList.contains('active')) renderDetails(currentCarDetailsId);
}

// Card Generator
function createCarCardHTML(car) {
  const inWishlist = wishlist.some(c => c.id === car.id);
  const inCompare = compareList.some(c => c.id === car.id);
  
  return `
    <div class="car-card glass-panel">
      <div class="car-image-container">
        <img src="${car.image}" alt="${car.name}" class="car-image" loading="lazy" />
        ${car.featured ? '<span class="featured-badge">Featured</span>' : ''}
        <button class="action-btn ${inWishlist ? 'active' : ''}" onclick="toggleWishlist(${car.id})" title="Wishlist">
          <i data-lucide="heart" ${inWishlist ? 'fill="var(--primary)"' : ''}></i>
        </button>
      </div>
      <div class="car-info">
        <div class="car-tags">
          <span class="tag"><i data-lucide="car-front"></i> ${car.type}</span>
          <span class="tag"><i data-lucide="fuel"></i> ${car.fuelOptions.join(', ')}</span>
        </div>
        <h3 class="car-name" onclick="navigateTo('details', ${car.id})">${car.name}</h3>
        <div class="car-price-row">
          <div>
            <p class="price-label">Price Range</p>
            <p class="car-price text-gradient">${car.priceRange}</p>
          </div>
        </div>
        <div class="car-actions">
          <button class="btn btn-outline btn-full" onclick="navigateTo('details', ${car.id})">View Details</button>
          <button class="btn btn-icon ${inCompare ? 'btn-primary' : 'btn-outline'}" onclick="toggleCompare(${car.id})" title="Compare">
            <i data-lucide="scale"></i>
          </button>
        </div>
      </div>
    </div>
  `;
}

// Rendering Logic
function renderHome() {
  // Featured Cars
  const featuredGrid = document.getElementById('featured-grid');
  const featuredHTML = cars.filter(c => c.featured).map(createCarCardHTML).join('');
  featuredGrid.innerHTML = featuredHTML;

  // Filtered Cars
  const inventoryGrid = document.getElementById('inventory-grid');
  const filtered = cars.filter(car => {
    const priceMatch = (car.minPrice <= currentFilters.maxPrice && car.maxPrice >= currentFilters.minPrice);
    const fuelMatch = currentFilters.fuelType === 'All' || car.fuelOptions.includes(currentFilters.fuelType);
    const bodyMatch = currentFilters.bodyType === 'All' || car.type === currentFilters.bodyType;
    return priceMatch && fuelMatch && bodyMatch;
  });

  document.getElementById('results-count').innerText = `Showing ${filtered.length} results`;
  
  if (filtered.length > 0) {
    inventoryGrid.innerHTML = filtered.map(createCarCardHTML).join('');
  } else {
    inventoryGrid.innerHTML = `
      <div class="no-results glass-panel" style="grid-column: 1/-1">
        <h3>No vehicles found</h3>
        <p>Try adjusting your filters to see more results.</p>
      </div>
    `;
  }
  lucide.createIcons();
}

function renderWishlist() {
  const container = document.getElementById('wishlist-content');
  if (wishlist.length === 0) {
    container.innerHTML = `
      <div class="empty-state glass-panel" style="text-align: center; padding: 80px 24px; grid-column: 1/-1;">
        <h3>Your wishlist is currently empty</h3>
        <p style="margin: 16px 0">Browse our inventory and click the heart icon to save vehicles.</p>
        <button class="btn btn-primary" onclick="navigateTo('home')">Explore Vehicles</button>
      </div>
    `;
  } else {
    container.innerHTML = wishlist.map(createCarCardHTML).join('');
  }
  lucide.createIcons();
}

function renderCompare() {
  const container = document.getElementById('compare-content');
  if (compareList.length === 0) {
    container.innerHTML = `
      <div class="empty-state glass-panel">
        <h3>No vehicles selected for comparison</h3>
        <p>Add vehicles from the inventory to compare their specifications.</p>
        <button class="btn btn-primary" style="margin-top: 24px" onclick="navigateTo('home')">Browse Inventory</button>
      </div>
    `;
  } else {
    let headerHTML = '';
    let bodyHTML = '';
    let engHTML = '';
    let milHTML = '';
    let fuelHTML = '';
    let seatHTML = '';
    let safeHTML = '';

    compareList.forEach(car => {
      headerHTML += `
        <th class="car-col">
          <button class="remove-btn" onclick="toggleCompare(${car.id})"><i data-lucide="trash-2"></i></button>
          <div class="car-img-sm"><img src="${car.image}" alt="${car.name}" /></div>
          <h4>${car.name}</h4>
          <p class="price text-gradient">${car.priceRange}</p>
          <button class="btn btn-outline" style="padding: 8px 16px; font-size: 0.85rem; margin-top: 12px;" onclick="navigateTo('details', ${car.id})">Details</button>
        </th>
      `;
      bodyHTML += `<td>${car.type}</td>`;
      engHTML += `<td>${car.specs.engine}</td>`;
      milHTML += `<td>${car.specs.mileage}</td>`;
      fuelHTML += `<td>${car.fuelOptions.join(', ')}</td>`;
      seatHTML += `<td>${car.specs.seating}</td>`;
      safeHTML += `<td>${car.specs.safety}</td>`;
    });

    if (compareList.length < 4) {
      headerHTML += `<th class="add-col"><div class="add-car-placeholder" onclick="navigateTo('home')"><i data-lucide="plus" style="width:32px;height:32px;"></i><p>Add Car</p></div></th>`;
      bodyHTML += `<td></td>`;
      engHTML += `<td></td>`;
      milHTML += `<td></td>`;
      fuelHTML += `<td></td>`;
      seatHTML += `<td></td>`;
      safeHTML += `<td></td>`;
    }

    container.innerHTML = `
      <div class="compare-table-wrapper glass-panel">
        <table class="compare-table">
          <thead>
            <tr>
              <th class="feature-col">Features</th>
              ${headerHTML}
            </tr>
          </thead>
          <tbody>
            <tr><td class="feature-name">Body Type</td>${bodyHTML}</tr>
            <tr><td class="feature-name">Engine</td>${engHTML}</tr>
            <tr><td class="feature-name">Mileage</td>${milHTML}</tr>
            <tr><td class="feature-name">Fuel Type</td>${fuelHTML}</tr>
            <tr><td class="feature-name">Seating</td>${seatHTML}</tr>
            <tr><td class="feature-name">Safety</td>${safeHTML}</tr>
          </tbody>
        </table>
      </div>
    `;
  }
  lucide.createIcons();
}

function renderDetails(carId) {
  const car = cars.find(c => c.id === carId);
  const container = document.getElementById('details-content');
  const inWishlist = wishlist.some(c => c.id === car.id);
  const inCompare = compareList.some(c => c.id === car.id);

  const initialLoan = car.minPrice * 100000 * 0.8;

  container.innerHTML = `
    <div class="details-header">
      <div>
        <h1 class="car-title">${car.name}</h1>
        <p class="car-price-large text-gradient">${car.priceRange}</p>
      </div>
      <div class="details-actions">
        <button class="btn ${inWishlist ? 'btn-primary' : 'btn-outline'}" onclick="toggleWishlist(${car.id})">
          <i data-lucide="heart" ${inWishlist ? 'fill="currentColor"' : ''}></i> ${inWishlist ? 'Saved' : 'Save to Wishlist'}
        </button>
        <button class="btn ${inCompare ? 'btn-primary' : 'btn-outline'}" onclick="toggleCompare(${car.id})">
          <i data-lucide="scale"></i> ${inCompare ? 'Added to Compare' : 'Compare'}
        </button>
      </div>
    </div>
    
    <div class="gallery-section">
      <div class="main-image glass-panel">
        <img src="${car.image}" alt="${car.name}" />
      </div>
      <div class="thumbnails">
        <div class="thumbnail active"><img src="${car.image}" /></div>
        <div class="thumbnail"><img src="${car.image}" style="filter: hue-rotate(15deg)" /></div>
        <div class="thumbnail"><img src="${car.image}" style="transform: scaleX(-1)" /></div>
      </div>
    </div>

    <div class="details-grid">
      <div class="specs-section glass-panel">
        <h2>Specifications</h2>
        <table class="specs-table">
          <tbody>
            <tr><td>Engine Capacity</td><td>${car.specs.engine}</td></tr>
            <tr><td>Mileage</td><td>${car.specs.mileage}</td></tr>
            <tr><td>Seating Capacity</td><td>${car.specs.seating}</td></tr>
            <tr><td>Fuel Type</td><td>${car.fuelOptions.join(', ')}</td></tr>
            <tr><td>Body Type</td><td>${car.type}</td></tr>
            <tr><td>Safety Features</td><td>${car.specs.safety}</td></tr>
          </tbody>
        </table>
        <div class="features-list">
          <h3>Key Features</h3>
          <ul>
            <li><i data-lucide="check-circle-2" style="color:var(--primary);width:16px;"></i> Auto Climate Control</li>
            <li><i data-lucide="check-circle-2" style="color:var(--primary);width:16px;"></i> Touchscreen</li>
            <li><i data-lucide="check-circle-2" style="color:var(--primary);width:16px;"></i> Reverse Camera</li>
            <li><i data-lucide="check-circle-2" style="color:var(--primary);width:16px;"></i> Alloy Wheels</li>
          </ul>
        </div>
      </div>

      <div class="emi-section glass-panel">
        <h2>EMI Calculator</h2>
        <p class="emi-subtitle">Estimate your monthly payments</p>
        <div class="calculator-form">
          <div class="form-group">
            <label>Loan Amount (₹)</label>
            <input type="number" id="emi-amount" class="calc-input" value="${initialLoan}">
            <input type="range" id="emi-amount-slider" class="calc-slider" min="50000" max="${car.maxPrice * 100000}" step="10000" value="${initialLoan}">
          </div>
          <div class="form-group">
            <label>Interest Rate (%)</label>
            <input type="number" id="emi-rate" class="calc-input" value="8.5">
            <input type="range" id="emi-rate-slider" class="calc-slider" min="5" max="15" step="0.1" value="8.5">
          </div>
          <div class="form-group">
            <label>Loan Tenure (Years)</label>
            <div class="tenure-pills">
              <button class="pill" data-years="1">1 Yrs</button>
              <button class="pill" data-years="3">3 Yrs</button>
              <button class="pill active" data-years="5">5 Yrs</button>
              <button class="pill" data-years="7">7 Yrs</button>
            </div>
          </div>
        </div>
        <div class="emi-result">
          <p>Estimated Monthly EMI</p>
          <h3 class="text-gradient" id="emi-total">₹0</h3>
        </div>
        <button class="btn btn-primary" style="width: 100%; margin-top: 24px;" onclick="navigateTo('contact')">Request a Quote</button>
      </div>
    </div>
  `;
  lucide.createIcons();
  setupEmiCalculator();
}

function setupEmiCalculator() {
  const amount = document.getElementById('emi-amount');
  const amountSlider = document.getElementById('emi-amount-slider');
  const rate = document.getElementById('emi-rate');
  const rateSlider = document.getElementById('emi-rate-slider');
  const pills = document.querySelectorAll('.pill');
  const totalDisplay = document.getElementById('emi-total');
  
  let tenure = 5;

  const calculate = () => {
    const P = Number(amount.value);
    const R = (Number(rate.value) / 12) / 100;
    const N = tenure * 12;
    if (P === 0 || R === 0 || N === 0) {
      totalDisplay.innerText = '₹0';
      return;
    }
    const emi = (P * R * Math.pow(1 + R, N)) / (Math.pow(1 + R, N) - 1);
    totalDisplay.innerText = `₹${Math.round(emi).toLocaleString('en-IN')}`;
  };

  // Sync inputs and sliders
  amount.addEventListener('input', () => { amountSlider.value = amount.value; calculate(); });
  amountSlider.addEventListener('input', () => { amount.value = amountSlider.value; calculate(); });
  rate.addEventListener('input', () => { rateSlider.value = rate.value; calculate(); });
  rateSlider.addEventListener('input', () => { rate.value = rateSlider.value; calculate(); });

  pills.forEach(pill => {
    pill.addEventListener('click', () => {
      pills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      tenure = Number(pill.getAttribute('data-years'));
      calculate();
    });
  });

  calculate();
}

// Filters Setup
function setupFilters() {
  const priceRanges = [
    { label: 'All Prices', min: 0, max: 1000 },
    { label: 'Under ₹5 Lakh', min: 0, max: 5 },
    { label: '₹5 - ₹10 Lakh', min: 5, max: 10 },
    { label: '₹10 - ₹20 Lakh', min: 10, max: 20 },
    { label: '₹20 - ₹50 Lakh', min: 20, max: 50 },
    { label: 'Above ₹50 Lakh', min: 50, max: 1000 },
  ];
  const fuelTypes = ['All', 'Petrol', 'Diesel', 'CNG', 'Electric'];
  const bodyTypes = ['All', 'Hatchback', 'SUV', 'Compact SUV', 'Pickup Truck', 'Luxury SUV', 'Luxury Sedan'];

  const priceContainer = document.getElementById('filter-price');
  priceRanges.forEach((range, i) => {
    priceContainer.innerHTML += `
      <label class="filter-label">
        <input type="radio" name="price" value="${i}" ${i===0 ? 'checked' : ''}>
        <span class="radio-custom"></span> ${range.label}
      </label>
    `;
  });

  const fuelContainer = document.getElementById('filter-fuel');
  fuelTypes.forEach((type, i) => {
    fuelContainer.innerHTML += `
      <label class="filter-label">
        <input type="radio" name="fuel" value="${type}" ${i===0 ? 'checked' : ''}>
        <span class="radio-custom"></span> ${type}
      </label>
    `;
  });

  const bodyContainer = document.getElementById('filter-body');
  bodyTypes.forEach((type, i) => {
    bodyContainer.innerHTML += `
      <label class="filter-label">
        <input type="radio" name="body" value="${type}" ${i===0 ? 'checked' : ''}>
        <span class="radio-custom"></span> ${type}
      </label>
    `;
  });

  // Listeners
  document.querySelectorAll('input[name="price"]').forEach(el => {
    el.addEventListener('change', (e) => {
      const idx = e.target.value;
      currentFilters.minPrice = priceRanges[idx].min;
      currentFilters.maxPrice = priceRanges[idx].max;
      renderHome();
    });
  });

  document.querySelectorAll('input[name="fuel"]').forEach(el => {
    el.addEventListener('change', (e) => {
      currentFilters.fuelType = e.target.value;
      renderHome();
    });
  });

  document.querySelectorAll('input[name="body"]').forEach(el => {
    el.addEventListener('change', (e) => {
      currentFilters.bodyType = e.target.value;
      renderHome();
    });
  });

  document.getElementById('clear-filters').addEventListener('click', () => {
    currentFilters = { minPrice: 0, maxPrice: 1000, fuelType: 'All', bodyType: 'All' };
    document.querySelector('input[name="price"][value="0"]').checked = true;
    document.querySelector('input[name="fuel"][value="All"]').checked = true;
    document.querySelector('input[name="body"][value="All"]').checked = true;
    renderHome();
  });
}

// Contact Form Setup
function setupContactForm() {
  const select = document.getElementById('contact-car-select');
  cars.forEach(car => {
    const opt = document.createElement('option');
    opt.value = car.name;
    opt.innerText = car.name;
    select.appendChild(opt);
  });

  document.getElementById('contact-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const container = document.getElementById('contact-form-container');
    container.innerHTML = `
      <div class="success-message">
        <div class="success-icon">✓</div>
        <h3>Request Submitted!</h3>
        <p>Thank you for reaching out. One of our specialists will contact you shortly.</p>
        <button class="btn btn-outline" onclick="location.reload()">Return Home</button>
      </div>
    `;
  });
}

// Initialization
function init() {
  updateBadges();
  setupFilters();
  setupContactForm();
  renderHome();
}

init();
