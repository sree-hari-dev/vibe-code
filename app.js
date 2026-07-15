/**
 * Momentum - Application Controller
 * Orchestrates navigation, screen states, dynamic canvas map rendering,
 * animations, and dashboard synchronization.
 */

// Global State
const state = {
    currentScreen: 'screen-home',
    mode: 'taxi', // 'taxi' or 'rental'
    selectedVehicle: 'economy', // 'economy', 'premium', 'bike'
    walletBalance: 124.50,
    tripsCompleted: 18,
    co2Saved: 42.8,
    activeTripTimer: null,
    carPositionIndex: 0,
    carAnimationInterval: null,
    bookingStatus: 'idle', // 'idle', 'searching', 'active', 'arrived', 'completed'
    rentalDurationDays: 3,
    rentalDailyRate: 120,
    termsAccepted: false
};

// Simulation Logs on Desktop Dashboard
function logSimulation(message, type = 'info') {
    const logContainer = document.getElementById('simulation-logs');
    if (!logContainer) return;
    
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const logItem = document.createElement('div');
    logItem.className = 'py-1.5 px-3 rounded text-xs font-mono mb-2 flex items-start gap-2 transition-all duration-300 transform translate-x-0';
    
    if (type === 'success') {
        logItem.className += ' bg-green-500/10 text-green-400 border-l-2 border-green-500';
    } else if (type === 'warning') {
        logItem.className += ' bg-yellow-500/10 text-yellow-400 border-l-2 border-yellow-500';
    } else if (type === 'error') {
        logItem.className += ' bg-red-500/10 text-red-400 border-l-2 border-red-500';
    } else {
        logItem.className += ' bg-blue-500/10 text-blue-400 border-l-2 border-blue-500';
    }
    
    logItem.innerHTML = `<span class="opacity-50">[${time}]</span> <span>${message}</span>`;
    logContainer.insertBefore(logItem, logContainer.firstChild);
    
    // Limit log length
    if (logContainer.children.length > 15) {
        logContainer.removeChild(logContainer.lastChild);
    }
}

// Router System
function navigateTo(screenId, direction = 'forward') {
    if (state.currentScreen === screenId) return;
    
    const current = document.getElementById(state.currentScreen);
    const target = document.getElementById(screenId);
    
    if (!target) return;
    
    // Set transitions
    if (direction === 'forward') {
        if (current) {
            current.classList.remove('active');
            current.classList.add('slide-left');
        }
        target.classList.remove('slide-left', 'slide-right');
        target.classList.add('active');
    } else {
        if (current) {
            current.classList.remove('active');
            current.classList.add('slide-right');
        }
        target.classList.remove('slide-left', 'slide-right');
        target.classList.add('active');
    }
    
    // Update State
    state.currentScreen = screenId;
    
    // Sync UI elements
    updateDashboardSync(screenId);
    
    // Trigger screen-specific initializers
    if (screenId === 'screen-select-vehicle') {
        initSelectVehicleScreen();
    } else if (screenId === 'screen-active-trip') {
        initActiveTripScreen();
    } else if (screenId === 'screen-rental-details') {
        initRentalDetailsScreen();
    }
    
    logSimulation(`Navigated to ${target.getAttribute('data-title') || screenId}`, 'info');
}

// Sync with Desktop Dashboard
function updateDashboardSync(screenId) {
    const statusText = document.getElementById('dashboard-app-status');
    const statusIndicator = document.getElementById('dashboard-status-indicator');
    const activeRouteCard = document.getElementById('dashboard-active-route-card');
    
    // Balance widgets
    document.querySelectorAll('.widget-balance').forEach(el => el.innerText = `$${state.walletBalance.toFixed(2)}`);
    document.querySelectorAll('.widget-trips').forEach(el => el.innerText = state.tripsCompleted);
    document.querySelectorAll('.widget-co2').forEach(el => el.innerText = `${state.co2Saved.toFixed(1)} kg`);

    if (screenId === 'screen-home') {
        statusText.innerText = 'Home Screen';
        statusIndicator.className = 'w-2.5 h-2.5 rounded-full bg-green-500';
        activeRouteCard.classList.add('hidden');
    } else if (screenId === 'screen-select-vehicle') {
        statusText.innerText = 'Selecting Vehicle';
        statusIndicator.className = 'w-2.5 h-2.5 rounded-full bg-yellow-500 status-glow-active';
        activeRouteCard.classList.add('hidden');
    } else if (screenId === 'screen-rental-details') {
        statusText.innerText = 'Configuring Rental';
        statusIndicator.className = 'w-2.5 h-2.5 rounded-full bg-blue-500';
        activeRouteCard.classList.add('hidden');
    } else if (screenId === 'screen-active-trip') {
        statusText.innerText = 'Trip in Progress';
        statusIndicator.className = 'w-2.5 h-2.5 rounded-full bg-red-500 status-glow-active';
        activeRouteCard.classList.remove('hidden');
        
        // Update details in the dashboard active route card
        document.getElementById('dash-driver-name').innerText = 'Marcus Henderson';
        document.getElementById('dash-vehicle-info').innerText = 'Black Tesla Model 3 (KRA 451)';
    }
}

// Screen Initializer: Select Vehicle
function initSelectVehicleScreen() {
    logSimulation('Loading interactive routing map...', 'info');
    
    // Draw Select Vehicle Map
    const canvas = document.getElementById('select-vehicle-map-canvas');
    if (canvas) {
        drawStaticMap(canvas, true);
    }
    
    // Reset selected option styling
    selectVehicleCard(state.selectedVehicle);
}

// Select a vehicle card in Selection Screen
function selectVehicleCard(type) {
    state.selectedVehicle = type;
    
    const vehicles = ['economy', 'premium', 'bike'];
    vehicles.forEach(v => {
        const card = document.getElementById(`vehicle-card-${v}`);
        if (!card) return;
        
        if (v === type) {
            card.className = 'group flex items-center p-4 bg-blue-500/10 rounded-2xl border-2 border-primary transition-all duration-300 cursor-pointer shadow-sm';
            // Show checkmark
            const indicator = card.querySelector('.selection-indicator');
            if (indicator) {
                indicator.innerHTML = '<span class="material-symbols-outlined text-primary text-2xl">check_circle</span>';
            }
        } else {
            card.className = 'group flex items-center p-4 bg-white hover:bg-surface-container-low rounded-2xl border-2 border-transparent transition-all duration-200 cursor-pointer';
            const indicator = card.querySelector('.selection-indicator');
            if (indicator) {
                indicator.innerHTML = '';
            }
        }
    });
    
    // Calculate simulated price
    let price = "$12.50";
    if (type === 'premium') price = "$24.00";
    if (type === 'bike') price = "$8.20";
    
    logSimulation(`Selected ride category: ${type.toUpperCase()} (${price})`, 'info');
}

// Screen Initializer: Active Trip Screen
function initActiveTripScreen() {
    logSimulation('Initializing driver GPS connection...', 'warning');
    state.bookingStatus = 'active';
    
    // Clear previous animations
    if (state.carAnimationInterval) clearInterval(state.carAnimationInterval);
    state.carPositionIndex = 0;
    
    const canvas = document.getElementById('active-trip-map-canvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const routePoints = [
        { x: 50, y: 350 }, // Starting point (Driver)
        { x: 90, y: 310 },
        { x: 130, y: 260 },
        { x: 190, y: 240 },
        { x: 230, y: 200 },
        { x: 290, y: 210 },
        { x: 330, y: 170 }, // Pickup point (User)
    ];
    
    // Animate Driver on the Map
    state.carAnimationInterval = setInterval(() => {
        if (state.carPositionIndex < routePoints.length - 1) {
            state.carPositionIndex++;
            drawActiveTripMap(canvas, routePoints, state.carPositionIndex);
            
            // Calculate eta
            const remaining = routePoints.length - 1 - state.carPositionIndex;
            const etaBadge = document.getElementById('trip-eta-text');
            const dashEtaBadge = document.getElementById('dash-eta-text');
            
            if (remaining > 3) {
                if (etaBadge) etaBadge.innerHTML = 'Arriving in <span class="text-primary font-bold">2 mins</span>';
                if (dashEtaBadge) dashEtaBadge.innerText = '2 mins';
            } else if (remaining > 0) {
                if (etaBadge) etaBadge.innerHTML = 'Arriving in <span class="text-primary font-bold">1 min</span>';
                if (dashEtaBadge) dashEtaBadge.innerText = '1 min';
            } else {
                if (etaBadge) etaBadge.innerHTML = '<span class="text-green-500 font-bold">Driver Arrived</span>';
                if (dashEtaBadge) dashEtaBadge.innerText = 'Arrived';
                state.bookingStatus = 'arrived';
                logSimulation('Driver Marcus Henderson has arrived at your location!', 'success');
                clearInterval(state.carAnimationInterval);
                
                // Prompt simulated trip complete after 5 seconds
                setTimeout(completeSimulatedTrip, 4000);
            }
        }
    }, 2000);
    
    // Draw initial state
    drawActiveTripMap(canvas, routePoints, 0);
}

// Complete Simulated Trip
function completeSimulatedTrip() {
    if (state.currentScreen !== 'screen-active-trip') return;
    
    logSimulation('Trip complete! Processing payment...', 'info');
    
    let price = 12.50;
    if (state.selectedVehicle === 'premium') price = 24.00;
    if (state.selectedVehicle === 'bike') price = 8.20;
    
    if (state.walletBalance >= price) {
        state.walletBalance -= price;
        state.tripsCompleted += 1;
        state.co2Saved += (state.selectedVehicle === 'bike' ? 1.8 : 0.8);
        
        logSimulation(`Paid $${price.toFixed(2)} from Wallet. New Balance: $${state.walletBalance.toFixed(2)}`, 'success');
        logSimulation(`Trip Completed Successfully. Thank you for riding with Momentum!`, 'success');
        
        // Show success alert
        alert(`Trip Completed!\nCost: $${price.toFixed(2)} was deducted from your wallet.\nThank you for riding with Momentum.`);
        
        // Return to home
        navigateTo('screen-home', 'backward');
    } else {
        logSimulation('Insufficient funds in wallet! Charge applied to card ending in 4242.', 'warning');
        state.tripsCompleted += 1;
        alert('Trip Completed! Charged $' + price.toFixed(2) + ' to your primary Visa card.');
        navigateTo('screen-home', 'backward');
    }
}

// Screen Initializer: Rental Details
function initRentalDetailsScreen() {
    logSimulation('Loading vehicle rental details...', 'info');
    initTeslaGallery();
    calculateRentalPrice();
    
    // Reset terms toggle
    const toggle = document.getElementById('termsToggle');
    const reserveBtn = document.getElementById('reserveBtn');
    if (toggle && reserveBtn) {
        toggle.checked = false;
        reserveBtn.disabled = true;
        reserveBtn.className = 'w-full bg-gray-400 text-white font-headline-md py-4 rounded-xl shadow-lg cursor-not-allowed h-[56px] flex items-center justify-center gap-2';
        reserveBtn.innerHTML = '<span>Reserve Now</span><span class="material-symbols-outlined">arrow_forward</span>';
    }
}

// Dynamic Price Calculation
function calculateRentalPrice() {
    const pickupInput = document.getElementById('pickup-time');
    const dropoffInput = document.getElementById('dropoff-time');
    
    if (!pickupInput || !dropoffInput) return;
    
    const pickup = new Date(pickupInput.value);
    const dropoff = new Date(dropoffInput.value);
    
    if (isNaN(pickup.getTime()) || isNaN(dropoff.getTime())) return;
    
    const diffTime = dropoff - pickup;
    const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    
    state.rentalDurationDays = diffDays;
    
    const dailyRate = 120.00;
    const totalRate = dailyRate * diffDays;
    const insurance = 15.00 * diffDays;
    const serviceFee = 12.50;
    const grandTotal = totalRate + insurance + serviceFee;
    
    // Update summary UI elements
    document.getElementById('summary-days-label').innerText = `Daily Rate ($120 x ${diffDays} day${diffDays > 1 ? 's' : ''})`;
    document.getElementById('summary-days-price').innerText = `$${totalRate.toFixed(2)}`;
    document.getElementById('summary-insurance-price').innerText = `$${insurance.toFixed(2)}`;
    document.getElementById('summary-total-price').innerText = `$${grandTotal.toFixed(2)}`;
    
    logSimulation(`Updated rental duration to ${diffDays} day${diffDays > 1 ? 's' : ''}. Total: $${grandTotal.toFixed(2)}`, 'info');
}

// Handle terms acceptance
function handleTermsToggle(checked) {
    state.termsAccepted = checked;
    const reserveBtn = document.getElementById('reserveBtn');
    if (!reserveBtn) return;
    
    if (checked) {
        reserveBtn.disabled = false;
        reserveBtn.className = 'w-full bg-primary text-on-primary hover:bg-blue-600 active:scale-[0.98] transition-all font-headline-md py-4 rounded-xl shadow-lg h-[56px] flex items-center justify-center gap-2 cursor-pointer';
    } else {
        reserveBtn.disabled = true;
        reserveBtn.className = 'w-full bg-gray-400 text-white font-headline-md py-4 rounded-xl shadow-lg cursor-not-allowed h-[56px] flex items-center justify-center gap-2';
    }
}

// Handle Reserve Click
function handleReserveClick() {
    if (!state.termsAccepted) return;
    
    const reserveBtn = document.getElementById('reserveBtn');
    if (!reserveBtn) return;
    
    logSimulation('Processing Tesla S Rental Reservation...', 'warning');
    
    reserveBtn.innerHTML = `
        <svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span>Processing...</span>
    `;
    
    setTimeout(() => {
        reserveBtn.className = 'w-full bg-green-600 text-white font-headline-md py-4 rounded-xl shadow-lg h-[56px] flex items-center justify-center gap-2';
        reserveBtn.innerHTML = `
            <span class="material-symbols-outlined">check_circle</span>
            <span>Reserved Successfully!</span>
        `;
        
        logSimulation('Reservation completed! Tesla Model S Plaid booked.', 'success');
        
        setTimeout(() => {
            alert('Reservation Confirmed!\nYour Tesla Model S is booked. Pickup instructions have been sent to your email.');
            navigateTo('screen-home', 'backward');
        }, 1200);
    }, 1800);
}

// Active Trip Map Drawer
function drawActiveTripMap(canvas, points, currentIdx) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    // Clear
    ctx.clearRect(0, 0, width, height);
    
    // Draw mockup map details (roads)
    drawBackgroundRoads(ctx, width, height);
    
    // Draw route path
    ctx.beginPath();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([2, 2]); // Dashed line
    
    points.forEach((p, index) => {
        if (index === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.setLineDash([]); // Reset
    
    // Draw Destination (User)
    const userPoint = points[points.length - 1];
    ctx.beginPath();
    ctx.arc(userPoint.x, userPoint.y, 8, 0, 2 * Math.PI);
    ctx.fillStyle = '#1f2937';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    
    // Draw pulse effect around user
    ctx.beginPath();
    ctx.arc(userPoint.x, userPoint.y, 16 + Math.sin(Date.now() / 200) * 4, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(31, 41, 55, 0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Draw Driver (Car)
    const carPos = points[currentIdx];
    ctx.beginPath();
    ctx.arc(carPos.x, carPos.y, 14, 0, 2 * Math.PI);
    ctx.fillStyle = '#2563eb';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    
    // Draw small directional pointer inside car marker
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(carPos.x, carPos.y, 5, 0, 2 * Math.PI);
    ctx.fill();
}

// Static Map Drawer for Selection Screen
function drawStaticMap(canvas, withRoute) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);
    drawBackgroundRoads(ctx, width, height);
    
    if (withRoute) {
        // Draw route from downtown plaza to tower 4
        ctx.beginPath();
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        ctx.moveTo(90, 110);
        ctx.lineTo(160, 110);
        ctx.lineTo(160, 210);
        ctx.lineTo(290, 210);
        ctx.lineTo(290, 320);
        ctx.stroke();
        
        // Start Pin (Downtown Plaza)
        ctx.beginPath();
        ctx.arc(90, 110, 8, 0, 2 * Math.PI);
        ctx.fillStyle = '#2563eb';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        
        // End Pin (Tower 4)
        ctx.beginPath();
        ctx.arc(290, 320, 8, 0, 2 * Math.PI);
        ctx.fillStyle = '#1f2937';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
    }
}

// Helper: Paint generic vector grids for maps
function drawBackgroundRoads(ctx, width, height) {
    // Water bodies
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(0, 0, width, 80);
    ctx.fillRect(300, 400, 100, 100);
    
    // Landmass
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(0, 80, width, height - 80);
    
    // Parks (green blocks)
    ctx.fillStyle = '#dcfce7';
    ctx.fillRect(20, 140, 120, 120);
    ctx.fillRect(180, 260, 100, 120);
    ctx.fillRect(20, 380, 150, 100);
    
    // Road networks (streets)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 24;
    ctx.lineCap = 'square';
    
    const streets = [
        // Horizontal
        { x1: -20, y1: 110, x2: 420, y2: 110 },
        { x1: -20, y1: 210, x2: 420, y2: 210 },
        { x1: -20, y1: 320, x2: 420, y2: 320 },
        { x1: -20, y1: 420, x2: 420, y2: 420 },
        
        // Vertical
        { x1: 90, y1: -20, x2: 90, y2: 520 },
        { x1: 160, y1: -20, x2: 160, y2: 520 },
        { x1: 290, y1: -20, x2: 290, y2: 520 }
    ];
    
    streets.forEach(s => {
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
    });
    
    // Draw subtle grey line markers in streets
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 2;
    streets.forEach(s => {
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
    });
}

// Gallery System: Tesla Slideshow
let galleryTimer = null;
let currentSlide = 0;

function initTeslaGallery() {
    currentSlide = 0;
    updateGalleryUI();
    
    if (galleryTimer) clearInterval(galleryTimer);
    galleryTimer = setInterval(() => {
        currentSlide = (currentSlide + 1) % 3;
        updateGalleryUI();
    }, 4000);
}

function updateGalleryUI() {
    const container = document.getElementById('gallery-container');
    if (!container) return;
    
    container.style.transform = `translateX(-${currentSlide * 100}%)`;
    
    const dots = document.querySelectorAll('.gallery-dot');
    dots.forEach((dot, idx) => {
        if (idx === currentSlide) {
            dot.className = 'gallery-dot active h-2 rounded-full transition-all duration-300 bg-blue-600';
        } else {
            dot.className = 'gallery-dot h-2 w-2 rounded-full bg-white/60 transition-all duration-300';
        }
    });
}

function selectSlide(index) {
    currentSlide = index;
    updateGalleryUI();
    // Reset timer
    initTeslaGallery();
}

// Mode Selection: Taxi / Rental on Home Screen
function handleModeSwitch(mode) {
    state.mode = mode;
    
    const taxiBtn = document.getElementById('mode-taxi');
    const rentalBtn = document.getElementById('mode-rental');
    
    if (mode === 'taxi') {
        taxiBtn.className = 'flex-1 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 bg-primary text-white shadow-md shadow-blue-500/10';
        rentalBtn.className = 'flex-1 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 text-on-surface-variant hover:bg-surface-container-high';
        
        document.getElementById('choose-vehicle-header').innerText = 'Choose Ride';
        logSimulation('Switched mode to Taxi (On-Demand)', 'info');
    } else {
        rentalBtn.className = 'flex-1 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 bg-primary text-white shadow-md shadow-blue-500/10';
        taxiBtn.className = 'flex-1 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 text-on-surface-variant hover:bg-surface-container-high';
        
        document.getElementById('choose-vehicle-header').innerText = 'Choose Rental';
        logSimulation('Switched mode to Hourly/Daily Rentals', 'info');
    }
}

// Interactive Scenario controls from Desktop Showcase
function triggerScenario(scenario) {
    if (scenario === 'traffic') {
        logSimulation('[Scenario] Traffic congestion reported on Downtown Plaza Route!', 'warning');
        if (state.currentScreen === 'screen-active-trip') {
            logSimulation('[Scenario] Driver ETA extended by +5 minutes due to gridlock.', 'warning');
            const etaBadge = document.getElementById('trip-eta-text');
            if (etaBadge) etaBadge.innerHTML = 'Delayed: <span class="text-yellow-600 font-bold">7 mins</span>';
            const dashEtaBadge = document.getElementById('dash-eta-text');
            if (dashEtaBadge) dashEtaBadge.innerText = '7 mins (Traffic)';
            
            // Slow down animation loop
            clearInterval(state.carAnimationInterval);
            initActiveTripScreen(); // resets but we can simulate delay
        } else {
            alert('This scenario can only be activated during an active trip!');
        }
    } else if (scenario === 'promo') {
        logSimulation('[Scenario] Promotional code "MOMENTUM30" applied successfully!', 'success');
        if (state.currentScreen === 'screen-rental-details') {
            const grandTotalEl = document.getElementById('summary-total-price');
            const totalText = grandTotalEl.innerText;
            const originalVal = parseFloat(totalText.replace('$', ''));
            const discounted = originalVal * 0.70;
            
            grandTotalEl.innerHTML = `<span class="text-sm line-through text-on-surface-variant mr-2">$${originalVal.toFixed(2)}</span>$${discounted.toFixed(2)}`;
            logSimulation(`Applied 30% discount to rental total: $${discounted.toFixed(2)}`, 'success');
        } else {
            alert('Promo code applied! Open the Rental Details screen to see the discounted summary pricing.');
        }
    } else if (scenario === 'wallet') {
        state.walletBalance += 50.00;
        document.querySelectorAll('.widget-balance').forEach(el => el.innerText = `$${state.walletBalance.toFixed(2)}`);
        logSimulation(`[Scenario] Added $50.00 to Wallet. New Balance: $${state.walletBalance.toFixed(2)}`, 'success');
        alert(`Wallet topped up!\n$50.00 has been credited to your account.\nNew Balance: $${state.walletBalance.toFixed(2)}`);
    }
}

// DOM Setup
document.addEventListener('DOMContentLoaded', () => {
    logSimulation('Momentum virtual console initialized.', 'success');
    logSimulation('Welcome to Momentum RideShare & Rental Simulation!', 'info');
    
    // Set standard dates for rental details pickup and drop-off
    const pickupInput = document.getElementById('pickup-time');
    const dropoffInput = document.getElementById('dropoff-time');
    
    if (pickupInput && dropoffInput) {
        const now = new Date();
        now.setMinutes(0);
        now.setHours(now.getHours() + 2); // 2 hours from now
        
        const drop = new Date(now);
        drop.setDate(drop.getDate() + 3); // 3 days rental
        
        pickupInput.value = now.toISOString().slice(0, 16);
        dropoffInput.value = drop.toISOString().slice(0, 16);
    }
    
    // Initial sync
    updateDashboardSync('screen-home');
});
