const API_BASE = 'api';

// -------- API HELPERS --------
async function apiRequest(path, options = {}) {
    const config = {
        credentials: 'same-origin',
        ...options,
    };
    config.headers = {
        Accept: 'application/json',
        ...(options.headers || {}),
    };
    if (config.body && !(config.body instanceof FormData)) {
        config.headers['Content-Type'] = config.headers['Content-Type'] || 'application/json';
    }

    let response;
    try {
        response = await fetch(`${API_BASE}/${path}`, config);
    } catch (error) {
        throw new Error('Network error. Please check your connection.');
    }

    const contentType = response.headers.get('content-type') || '';
    const body = contentType.includes('application/json') ? await response.json() : await response.text();

    if (!response.ok) {
        const message = typeof body === 'string' ? body : body?.error;
        throw new Error(message || `Request failed (${response.status})`);
    }

    return body;
}

// -------- GENERIC UI HELPERS --------
function setButtonLoading(button, isLoading) {
    if (!button) return;
    const btnText = button.querySelector('.btn-text');
    const spinner = button.querySelector('.loading-spinner');
    button.disabled = isLoading;
    if (btnText) {
        btnText.style.display = isLoading ? 'none' : '';
    }
    if (spinner) {
        spinner.style.display = isLoading ? 'inline-block' : 'none';
    }
}

function setErrorMessage(element, message = '') {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle('is-visible', Boolean(message));
}

function setFormMessage(element, message = '', variant = 'info') {
    if (!element) return;
    element.textContent = message;
    element.classList.remove('success', 'error', 'info', 'is-visible');
    if (message) {
        element.classList.add(variant, 'is-visible');
    }
}

function showFieldError(fieldId, message) {
    const errorEl = document.getElementById(`${fieldId}Error`);
    const inputEl = document.getElementById(fieldId);
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.add('is-visible');
    }
    if (inputEl) {
        inputEl.classList.add('input-error');
    }
}

function clearFieldError(fieldId) {
    const errorEl = document.getElementById(`${fieldId}Error`);
    const inputEl = document.getElementById(fieldId);
    if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.remove('is-visible');
    }
    if (inputEl) {
        inputEl.classList.remove('input-error');
    }
}

function clearFieldErrors(fieldIds = []) {
    fieldIds.forEach(clearFieldError);
}

function renderState(container, message, variant = 'loading') {
    if (!container) return;
    const spinner = variant === 'loading' ? '<div class="loading-spinner"></div>' : '';
    container.innerHTML = `
        <div class="info-state ${variant}">
            ${spinner}
            <p>${message}</p>
        </div>
    `;
}

function updateStatValue(id, value) {
    const el = document.getElementById(id);
    if (el) {
        el.textContent = value;
    }
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatTime(timeString) {
    if (!timeString) return '';
    const [hours, minutes] = timeString.split(':');
    const date = new Date();
    date.setHours(Number(hours), Number(minutes));
    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
}

// -------- NAVIGATION --------
function initNavigation() {
    const currentPage = document.body.dataset.page;
    document.querySelectorAll('.nav-link[data-page]').forEach(link => {
        const isActive = currentPage && link.dataset.page === currentPage;
        link.classList.toggle('active', !!isActive);
        if (isActive) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });

    document.querySelectorAll('[data-nav-logout]').forEach(button => {
        button.addEventListener('click', handleLogout);
    });
}

// -------- AUTH --------
async function handleLogin(event) {
    event?.preventDefault?.();
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const errorMessage = document.getElementById('errorMessage');
    const loginBtn = document.getElementById('loginBtn');

    const username = usernameInput?.value.trim() || '';
    const password = passwordInput?.value || '';

    setErrorMessage(errorMessage, '');

    if (!username || !password) {
        setErrorMessage(errorMessage, 'Enter your username and password.');
        return;
    }

    try {
        setButtonLoading(loginBtn, true);
        await apiRequest('auth/login.php', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
        window.location.href = 'dashboard.html';
    } catch (error) {
        setErrorMessage(errorMessage, error.message || 'Login failed. Please try again.');
    } finally {
        setButtonLoading(loginBtn, false);
    }
}

async function handleSignup(event) {
    event?.preventDefault?.();
    const usernameInput = document.getElementById('su_username');
    const passwordInput = document.getElementById('su_password');
    const signupBtn = document.getElementById('signupBtn');
    const errorEl = document.getElementById('signupError');
    const successEl = document.getElementById('signupSuccess');

    const username = usernameInput?.value.trim() || '';
    const password = passwordInput?.value || '';

    setErrorMessage(errorEl, '');
    setFormMessage(successEl, '');

    if (username.length < 3) {
        setErrorMessage(errorEl, 'Username must be at least 3 characters.');
        return;
    }
    if (password.length < 6) {
        setErrorMessage(errorEl, 'Password must be at least 6 characters.');
        return;
    }

    try {
        setButtonLoading(signupBtn, true);
        await apiRequest('auth/register.php', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
        setFormMessage(successEl, 'Account created. Redirecting…', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 800);
    } catch (error) {
        setErrorMessage(errorEl, error.message || 'Sign up failed. Please try again.');
    } finally {
        setButtonLoading(signupBtn, false);
    }
}

async function handleLogout() {
    try {
        await apiRequest('auth/logout.php', { method: 'POST' });
    } catch (error) {
        console.error('Failed to logout:', error);
    }
    window.location.href = 'index.html';
}

async function checkAuthentication() {
    try {
        const me = await apiRequest('auth/me.php', { method: 'GET' });
        if (!me?.authenticated) {
            window.location.href = 'index.html';
            return null;
        }
        return me;
    } catch (error) {
        window.location.href = 'index.html';
        return null;
    }
}

async function redirectIfAuthenticated() {
    try {
        const me = await apiRequest('auth/me.php', { method: 'GET' });
        if (me?.authenticated) {
            window.location.href = 'dashboard.html';
        }
    } catch {
        // Ignore - user is likely not authenticated yet
    }
}

// -------- DASHBOARD --------
async function loadDashboardData() {
    const todayList = document.getElementById('todayReservationsList');
    renderState(todayList, 'Loading dashboard…', 'loading');

    try {
        const reservations = await apiRequest('reservations/index.php', { method: 'GET' });
        const today = new Date().toISOString().split('T')[0];
        const todayReservations = reservations.filter(r => r.date === today).slice(0, 5);

        updateStatValue('totalReservations', reservations.length);
        updateStatValue('todayReservations', reservations.filter(r => r.date === today).length);
        updateStatValue('confirmedReservations', reservations.filter(r => r.status === 'confirmed').length);

        displayTodayReservations(todayReservations);
    } catch (error) {
        console.error('Failed to load dashboard data:', error);
        updateStatValue('totalReservations', '--');
        updateStatValue('todayReservations', '--');
        updateStatValue('confirmedReservations', '--');
        renderState(document.getElementById('todayReservationsList'), 'Unable to load dashboard data right now.', 'error');
    }
}

function displayTodayReservations(reservations) {
    const container = document.getElementById('todayReservationsList');
    if (!container) return;

    if (!reservations.length) {
        container.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                    <line x1="16" y1="2" x2="16" y2="6"/>
                    <line x1="8" y1="2" x2="8" y2="6"/>
                    <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                <p>No reservations scheduled for today.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = reservations.map(reservation => `
        <div class="reservation-item">
            <div class="reservation-info">
                <div class="reservation-avatar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                        <circle cx="9" cy="7" r="4"/>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                    </svg>
                </div>
                <div class="reservation-details">
                    <h4>${reservation.customerName}</h4>
                    <p>${reservation.email}</p>
                </div>
            </div>
            <div class="reservation-meta">
                <p>${formatTime(reservation.time)}</p>
                <p>${reservation.partySize} guests</p>
            </div>
        </div>
    `).join('');
}

// -------- RESERVATIONS LIST --------
async function loadReservations() {
    const container = document.getElementById('reservationsContainer');
    const summary = document.getElementById('reservationsSummary');
    renderState(container, 'Loading reservations…', 'loading');
    if (summary) {
        summary.style.display = 'none';
    }

    try {
        const reservations = await apiRequest('reservations/index.php', { method: 'GET' });
        reservations.sort((a, b) => new Date(`${b.date}T${b.time}`) - new Date(`${a.date}T${a.time}`));
        displayReservations(reservations);
        displayReservationsSummary(reservations);
    } catch (error) {
        console.error('Failed to load reservations:', error);
        renderState(container, 'Unable to load reservations. Please try again soon.', 'error');
    }
}

function displayReservations(reservations) {
    const container = document.getElementById('reservationsContainer');
    if (!container) return;

    if (!reservations.length) {
        container.innerHTML = `
            <div class="no-reservations">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                    <line x1="16" y1="2" x2="16" y2="6"/>
                    <line x1="8" y1="2" x2="8" y2="6"/>
                    <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                <h3>No reservations yet</h3>
                <p>Get started by creating your first reservation.</p>
                <a href="add-reservation.html" class="btn tm-btn-primary">Add Your First Reservation</a>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="reservations-table">
            <table>
                <thead>
                    <tr>
                        <th>Customer</th>
                        <th>Date & Time</th>
                        <th>Party Size</th>
                        <th>Table</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${reservations.map(reservation => `
                        <tr>
                            <td>
                                <div class="customer-info">
                                    <div class="customer-avatar">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                                            <circle cx="9" cy="7" r="4"/>
                                            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                                            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                                        </svg>
                                    </div>
                                    <div class="customer-details">
                                        <h4>${reservation.customerName}</h4>
                                        <div class="customer-contact">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                                                <polyline points="22,6 12,13 2,6"/>
                                            </svg>
                                            ${reservation.email}
                                        </div>
                                        <div class="customer-contact">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                                            </svg>
                                            ${reservation.phone}
                                        </div>
                                    </div>
                                </div>
                            </td>
                            <td>
                                <div class="datetime-info">
                                    <p>${formatDate(reservation.date)}</p>
                                    <p>${formatTime(reservation.time)}</p>
                                </div>
                            </td>
                            <td><strong>${reservation.partySize}</strong></td>
                            <td>${reservation.tableNumber ? `Table ${reservation.tableNumber}` : '<span class="text-muted">Auto-assign</span>'}</td>
                            <td>
                                <select
                                    class="status-select status-${reservation.status}"
                                    data-reservation-id="${reservation.id}"
                                    data-current-status="${reservation.status}"
                                >
                                    <option value="confirmed" ${reservation.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                                    <option value="pending" ${reservation.status === 'pending' ? 'selected' : ''}>Pending</option>
                                    <option value="cancelled" ${reservation.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                                </select>
                            </td>
                            <td>
                                <div class="table-actions">
                                    <button class="btn tm-btn-danger" type="button" data-delete-reservation="${reservation.id}" aria-label="Delete reservation">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                            <polyline points="3,6 5,6 21,6"/>
                                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                                            <line x1="10" y1="11" x2="10" y2="17"/>
                                            <line x1="14" y1="11" x2="14" y2="17"/>
                                        </svg>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;

    wireReservationTableEvents(container);
}

function wireReservationTableEvents(container) {
    container.querySelectorAll('.status-select').forEach(select => {
        select.addEventListener('change', event => {
            const target = event.target;
            const reservationId = Number(target.dataset.reservationId);
            const nextStatus = target.value;
            target.disabled = true;
            updateReservationStatus(reservationId, nextStatus, target);
        });
    });

    container.querySelectorAll('[data-delete-reservation]').forEach(button => {
        button.addEventListener('click', () => {
            const reservationId = Number(button.dataset.deleteReservation);
            deleteReservation(reservationId);
        });
    });
}

function displayReservationsSummary(reservations) {
    const summaryContainer = document.getElementById('reservationsSummary');
    if (!summaryContainer) return;

    if (!reservations.length) {
        summaryContainer.style.display = 'none';
        summaryContainer.innerHTML = '';
        return;
    }

    const confirmed = reservations.filter(r => r.status === 'confirmed').length;
    const pending = reservations.filter(r => r.status === 'pending').length;
    const cancelled = reservations.filter(r => r.status === 'cancelled').length;

    summaryContainer.innerHTML = `
        <div class="summary-grid">
            ${renderSummaryCard('Total', reservations.length)}
            ${renderSummaryCard('Confirmed', confirmed)}
            ${renderSummaryCard('Pending', pending)}
            ${renderSummaryCard('Cancelled', cancelled)}
        </div>
    `;
    summaryContainer.style.display = 'block';
}

function renderSummaryCard(label, value) {
    return `
        <div class="summary-card">
            <p class="summary-label">${label}</p>
            <p class="summary-value">${value}</p>
        </div>
    `;
}

async function updateReservationStatus(reservationId, newStatus, selectEl) {
    try {
        await apiRequest(`reservations/index.php?id=${reservationId}`, {
            method: 'PUT',
            body: JSON.stringify({ status: newStatus })
        });
        await loadReservations();
    } catch (error) {
        alert('Error updating reservation status. Please try again.');
        if (selectEl) {
            selectEl.value = selectEl.dataset.currentStatus;
        }
        console.error('Failed to update reservation status:', error);
    } finally {
        if (selectEl) {
            selectEl.disabled = false;
        }
    }
}

async function deleteReservation(reservationId) {
    if (!confirm('Are you sure you want to delete this reservation?')) {
        return;
    }
    try {
        await apiRequest(`reservations/index.php?id=${reservationId}`, { method: 'DELETE' });
        await loadReservations();
    } catch (error) {
        alert('Error deleting reservation. Please try again.');
        console.error('Failed to delete reservation:', error);
    }
}

// -------- ADD RESERVATION --------
function initializeAddReservationForm() {
    const form = document.getElementById('reservationForm');
    const formMessage = document.getElementById('formMessage');
    if (!form) return;

    const today = new Date().toISOString().split('T')[0];
    const dateField = document.getElementById('date');
    if (dateField) {
        dateField.setAttribute('min', today);
        if (!dateField.value) {
            dateField.value = today;
        }
    }

    const watchedFields = ['customerName', 'email', 'phone', 'date', 'time', 'partySize'];
    form.addEventListener('input', event => {
        const targetId = event.target?.id;
        if (watchedFields.includes(targetId)) {
            clearFieldError(targetId);
            setFormMessage(formMessage, '');
        }
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        clearFieldErrors(watchedFields);
        setFormMessage(formMessage, '');

        const formData = collectReservationFormData(form);
        const errors = validateReservationForm(formData);
        if (Object.keys(errors).length) {
            Object.entries(errors).forEach(([field, message]) => showFieldError(field, message));
            return;
        }

        await submitReservation(formData, form, formMessage);
    });
}

function collectReservationFormData(form) {
    return {
        customerName: form.customerName.value.trim(),
        email: form.email.value.trim(),
        phone: form.phone.value.trim(),
        date: form.date.value,
        time: form.time.value,
        partySize: Number(form.partySize.value),
        tableNumber: form.tableNumber.value ? Number(form.tableNumber.value) : null,
        specialRequests: form.specialRequests.value.trim(),
    };
}

function validateReservationForm(data) {
    const errors = {};
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phonePattern = /^[\d\s\-()+]{7,}$/;

    if (!data.customerName) {
        errors.customerName = 'Customer name is required.';
    }
    if (!data.email) {
        errors.email = 'Email is required.';
    } else if (!emailPattern.test(data.email)) {
        errors.email = 'Enter a valid email address.';
    }
    if (!data.phone) {
        errors.phone = 'Phone number is required.';
    } else if (!phonePattern.test(data.phone)) {
        errors.phone = 'Enter a valid phone number.';
    }
    if (!data.date) {
        errors.date = 'Select a reservation date.';
    } else {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const selected = new Date(data.date);
        if (selected < today) {
            errors.date = 'Choose a future date.';
        }
    }
    if (!data.time) {
        errors.time = 'Select a reservation time.';
    }
    if (!data.partySize || data.partySize <= 0) {
        errors.partySize = 'Select the party size.';
    }

    return errors;
}

async function submitReservation(reservationPayload, form, formMessage) {
    const submitBtn = document.getElementById('submitBtn');
    try {
        setButtonLoading(submitBtn, true);
        await apiRequest('reservations/index.php', {
            method: 'POST',
            body: JSON.stringify(reservationPayload)
        });
        setFormMessage(formMessage, 'Reservation created successfully.', 'success');
        form.reset();
        const dateField = document.getElementById('date');
        if (dateField && dateField.getAttribute('min')) {
            dateField.value = dateField.getAttribute('min');
        }
        setTimeout(() => {
            window.location.href = 'reservations.html';
        }, 900);
    } catch (error) {
        console.error('Failed to create reservation:', error);
        setFormMessage(formMessage, error.message || 'Unable to create reservation. Please try again.', 'error');
    } finally {
        setButtonLoading(submitBtn, false);
    }
}

// -------- PAGE INITIALISERS --------
function initLoginPage() {
    redirectIfAuthenticated();
    const form = document.getElementById('loginForm');
    if (form) {
        form.addEventListener('submit', handleLogin);
        form.addEventListener('input', () => setErrorMessage(document.getElementById('errorMessage'), ''));
    }
}

function initSignupPage() {
    redirectIfAuthenticated();
    const form = document.getElementById('signupForm');
    if (form) {
        form.addEventListener('submit', handleSignup);
        form.addEventListener('input', () => {
            setErrorMessage(document.getElementById('signupError'), '');
            setFormMessage(document.getElementById('signupSuccess'), '');
        });
    }
}

async function initDashboardPage() {
    await checkAuthentication();
    await loadDashboardData();
}

async function initReservationsPage() {
    await checkAuthentication();
    await loadReservations();
}

async function initAddReservationPage() {
    await checkAuthentication();
    initializeAddReservationForm();
}

const pageInitializers = {
    login: initLoginPage,
    signup: initSignupPage,
    dashboard: initDashboardPage,
    reservations: initReservationsPage,
    'add-reservation': initAddReservationPage,
};

// -------- BOOTSTRAP APP --------
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    const page = document.body.dataset.page;
    if (page && pageInitializers[page]) {
        pageInitializers[page]();
    }
});
