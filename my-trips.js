/* Saved trips and wishlist view backed by MongoDB. */
(function (global) {
    'use strict';

    const API = global.WanderWayAPI;

    function escapeHtml(value) {
        return String(value === undefined || value === null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function inr(value) {
        const number = Number(value) || 0;
        return '₹' + number.toLocaleString('en-IN');
    }

    function renderTrips(trips, container) {
        if (!trips.length) {
            container.innerHTML = '<p class="ww-empty">No saved trips yet. Generate a plan in the Smart Planner and save it here.</p>';
            return;
        }
        container.innerHTML = trips.map(function (trip) {
            const itinerary = trip.itinerary || {};
            return `
                <div class="ww-list-card">
                    <h3>${escapeHtml(itinerary.title || trip.destination)}</h3>
                    <p><strong>Destination:</strong> ${escapeHtml(trip.destination)}</p>
                    <p><strong>Duration:</strong> ${escapeHtml(trip.duration)} days · <strong>Travellers:</strong> ${escapeHtml(trip.travelers)}</p>
                    <p><strong>Estimated total:</strong> ${escapeHtml(inr(trip.estimatedExpenses && trip.estimatedExpenses.total))}</p>
                    <div class="ww-actions">
                        <button type="button" class="ww-secondary-btn" data-open="${escapeHtml(trip._id)}">Open Trip</button>
                        <button type="button" class="ww-secondary-btn outline" data-delete="${escapeHtml(trip._id)}">Delete</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function renderWishlist(items, container) {
        if (!items.length) {
            container.innerHTML = '<p class="ww-empty">Your wishlist is empty. Save destinations from the Destinations page.</p>';
            return;
        }
        container.innerHTML = items.map(function (item) {
            return `
                <div class="ww-list-card">
                    ${item.image ? '<img src="' + escapeHtml(item.image) + '" alt="" style="width:100%;border-radius:8px;margin-bottom:10px;">' : ''}
                    <h3>${escapeHtml(item.name || item.destination)}</h3>
                    <p>${escapeHtml(item.description)}</p>
                    <div class="ww-actions">
                        <a class="ww-secondary-btn outline" href="smart-planner.html?destination=${encodeURIComponent(item.destination)}">Plan This Trip</a>
                        <button type="button" class="ww-secondary-btn outline" data-wish-remove="${escapeHtml(item._id)}">Remove</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function renderDetail(trip, container) {
        const itinerary = trip.itinerary || {};
        const expenses = itinerary.expenses || {};
        const days = Array.isArray(itinerary.days) ? itinerary.days : [];

        container.innerHTML = `
            <h2>${escapeHtml(itinerary.title || trip.destination)}</h2>
            <p>${escapeHtml(itinerary.summary || '')}</p>
            ${trip.source === 'fallback' ? '<p class="ww-notice">Here is your travel plan.</p>' : ''}
            <div class="ww-list">
                ${days.map(function (day) {
                    return `<div class="ww-list-card">
                        <h3>Day ${escapeHtml(day.day)} — ${escapeHtml(day.title)}</h3>
                        <p><strong>Places:</strong> ${escapeHtml((day.places || []).join(', '))}</p>
                        <p><strong>Activities:</strong> ${escapeHtml((day.activities || []).join(' '))}</p>
                        <p><strong>Food:</strong> ${escapeHtml(day.mealSuggestion)}</p>
                        <p>${escapeHtml(day.tip)}</p>
                    </div>`;
                }).join('')}
            </div>
            <h2>Estimated Expenses</h2>
            <p>Accommodation: ${escapeHtml(inr(expenses.accommodation))} · Food: ${escapeHtml(inr(expenses.food))}</p>
            <p>Local transport: ${escapeHtml(inr(expenses.localTransport))} · Activities: ${escapeHtml(inr(expenses.activities))}</p>
            <p><strong>Total: ${escapeHtml(inr(expenses.total))}</strong> (${escapeHtml(inr(expenses.perPerson))} per person)</p>
            <p class="ww-notice">${escapeHtml(itinerary.budgetNote || 'Planning estimates only; actual costs may vary.')}</p>
            <div class="ww-actions"><button type="button" class="ww-secondary-btn" id="wwPrintTrip">Print / Save as PDF</button></div>
        `;

        const printButton = document.getElementById('wwPrintTrip');
        if (printButton) printButton.addEventListener('click', function () { global.print(); });
    }

    document.addEventListener('DOMContentLoaded', async function () {
        const tripsContainer = document.getElementById('tripsList');
        const wishlistContainer = document.getElementById('wishlistList');
        const detailContainer = document.getElementById('tripDetail');
        const message = document.getElementById('myTripsMessage');
        if (!tripsContainer || !API) return;

        async function load() {
            try {
                const [tripsData, wishlistData] = await Promise.all([API.trips.list(), API.wishlist.list()]);
                renderTrips(tripsData.trips, tripsContainer);
                renderWishlist(wishlistData.items, wishlistContainer);
            } catch (error) {
                if (error.status === 401) {
                    global.location.href = 'login.html';
                    return;
                }
                API.helpers.setMessage(message, API.helpers.formatError(error), true);
            }
        }

        tripsContainer.addEventListener('click', async function (event) {
            const openId = event.target.getAttribute('data-open');
            const deleteId = event.target.getAttribute('data-delete');
            if (openId) {
                try {
                    const data = await API.trips.get(openId);
                    renderDetail(data.trip, detailContainer);
                    detailContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } catch (error) {
                    API.helpers.setMessage(message, API.helpers.formatError(error), true);
                }
            }
            if (deleteId) {
                if (!global.confirm('Delete this saved trip?')) return;
                try {
                    await API.trips.remove(deleteId);
                    detailContainer.innerHTML = '';
                    API.helpers.setMessage(message, 'Saved trip deleted.', false);
                    await load();
                } catch (error) {
                    API.helpers.setMessage(message, API.helpers.formatError(error), true);
                }
            }
        });

        wishlistContainer.addEventListener('click', async function (event) {
            const removeId = event.target.getAttribute('data-wish-remove');
            if (!removeId) return;
            try {
                await API.wishlist.remove(removeId);
                await load();
            } catch (error) {
                API.helpers.setMessage(message, API.helpers.formatError(error), true);
            }
        });

        await load();
    });
})(window);
