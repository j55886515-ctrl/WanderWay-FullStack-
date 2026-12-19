
const plannerForm = document.getElementById("plannerForm");
const resultSection = document.getElementById("resultSection");
const tripResult = document.getElementById("tripResult");
const plannerMessage = document.getElementById("plannerMessage");

const params = new URLSearchParams(window.location.search);
const selectedDestination = params.get("destination");
const destinationSelect = document.getElementById("destination");

if (selectedDestination && destinationSelect) {
    destinationSelect.value = selectedDestination;
}

const travelStyles = {
    adventure: "Adventure & Exploration",
    relaxation: "Relaxation & Beaches",
    culture: "Culture & Heritage",
    nature: "Nature & Mountains",
    city: "City & Shopping"
};

const budgetText = {
    30000: "Under ₹30,000",
    50000: "₹30,000 – ₹50,000",
    100000: "₹50,000 – ₹1,00,000",
    200000: "Above ₹1,00,000"
};

function escapeHtml(value) {
    return String(value === undefined || value === null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function inr(value) {
    return "₹" + (Number(value) || 0).toLocaleString("en-IN");
}

let currentPlan = null;

function renderPlan(result) {
    const itinerary = result.itinerary;
    const expenses = itinerary.expenses || {};

    const itineraryDays = (itinerary.days || []).map(function (day) {
        return `
            <div class="itinerary-day">
                <span class="day-number">DAY ${escapeHtml(day.day)}</span>
                <h4>${escapeHtml(day.title)}</h4>
                <p><strong>Places:</strong> ${escapeHtml((day.places || []).join(", "))}</p>
                <p>${escapeHtml((day.activities || []).join(" "))}</p>
                <p><strong>Local food:</strong> ${escapeHtml(day.mealSuggestion)}</p>
            </div>
        `;
    }).join("");

    tripResult.innerHTML = `
        <div class="trip-result-card">

            <p class="result-tag">YOUR PERSONALIZED TRIP</p>

            <h3>Explore ${escapeHtml(itinerary.destination)}!</h3>

            ${result.notice ? '<p class="ww-notice">Here is your travel plan.</p>' : ""}

            <div class="trip-details">
                <p><strong>Destination:</strong> ${escapeHtml(itinerary.destination)}</p>
                <p><strong>Duration:</strong> ${escapeHtml(itinerary.duration)} Days</p>
                <p><strong>Budget Range:</strong> ${escapeHtml(itinerary.budgetLabel || budgetText[itinerary.budget] || inr(itinerary.budget))}</p>
                <p><strong>Travel Style:</strong> ${escapeHtml(itinerary.travelTypeLabel || travelStyles[itinerary.travelType])}</p>
                <p><strong>Travelers:</strong> ${escapeHtml(itinerary.travelers)}</p>
                <p><strong>Estimated Total:</strong> ${escapeHtml(inr(expenses.total))} (${escapeHtml(inr(expenses.perPerson))} per person)</p>
            </div>

            <div class="itinerary-section">
                <h3>Your Day-by-Day Itinerary</h3>
                ${itineraryDays}
            </div>

            <div class="ww-list-card" style="margin-top:18px;">
                <h4>Estimated Expenses</h4>
                <p>Accommodation: ${escapeHtml(inr(expenses.accommodation))}</p>
                <p>Food: ${escapeHtml(inr(expenses.food))}</p>
                <p>Local transport: ${escapeHtml(inr(expenses.localTransport))}</p>
                <p>Activities: ${escapeHtml(inr(expenses.activities))}</p>
            </div>

            <div class="trip-message">
                <h4>Travel Tips</h4>
                <p>${escapeHtml((itinerary.tips || []).join(" "))}</p>
            </div>

            <p class="budget-note">
                ${escapeHtml(itinerary.budgetNote || "This is a sample itinerary and budget estimate. Actual activities, availability and travel costs may vary.")}
            </p>

            <div class="ww-actions">
                <button type="button" class="print-btn" onclick="window.print()">
                    Print / Save Trip
                </button>
                <button type="button" class="ww-secondary-btn" id="saveTripBtn">Save This Trip</button>
                <a href="my-trips.html" class="ww-secondary-btn outline">Saved Trips &amp; Wishlist</a>
            </div>

        </div>
    `;

    const saveButton = document.getElementById("saveTripBtn");
    if (saveButton) {
        saveButton.addEventListener("click", async function () {
            if (saveButton.disabled) return;
            saveButton.disabled = true;

            try {
                await WanderWayAPI.trips.save({
                    destination: itinerary.destination,
                    duration: itinerary.duration,
                    budget: itinerary.budget,
                    travelType: itinerary.travelType,
                    travelers: itinerary.travelers,
                    itinerary: itinerary,
                    source: result.source
                });
                WanderWayAPI.helpers.setMessage(plannerMessage, "Trip saved to your account.", false);
                saveButton.textContent = "✓ Saved";
            } catch (error) {
                if (error.status === 401) {
                    plannerMessage.innerHTML = 'Please <a href="login.html">log in</a> to save this trip.';
                    plannerMessage.style.color = "#b3261e";
                } else {
                    WanderWayAPI.helpers.setMessage(plannerMessage, WanderWayAPI.helpers.formatError(error), true);
                }
                saveButton.disabled = false;
            }
        });
    }

    resultSection.hidden = false;

    resultSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

plannerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const destination = destinationSelect.value;
    const duration = Number(document.getElementById("duration").value);
    const budget = Number(document.getElementById("budget").value);
    const travelType = document.getElementById("travelType").value;
    const travelers = Number(document.getElementById("travelers").value);

    if (plannerForm.dataset.submitting === "true") return;
    plannerForm.dataset.submitting = "true";

    const submitButton = plannerForm.querySelector("button[type='submit']");
    const originalLabel = submitButton ? submitButton.textContent : "";
    if (submitButton) submitButton.textContent = "Generating your trip…";
    WanderWayAPI.helpers.setMessage(plannerMessage, "Creating your itinerary…", false);

    try {
        const result = await WanderWayAPI.planner.generate({
            destination: destination,
            duration: duration,
            budget: budget,
            travelType: travelType,
            travelers: travelers
        });
        currentPlan = result;
        WanderWayAPI.helpers.setMessage(plannerMessage, "", false);
        renderPlan(result);
    } catch (error) {
        WanderWayAPI.helpers.setMessage(plannerMessage, WanderWayAPI.helpers.formatError(error), true);
    } finally {
        if (submitButton) submitButton.textContent = originalLabel;
        delete plannerForm.dataset.submitting;
    }
});

// Show an honest notice if a "Plan a Trip" enquiry failed while navigating here.
(function showGuideEnquiryNotice() {
    try {
        const notice = sessionStorage.getItem('wwGuideEnquiryNotice');
        if (notice && plannerMessage) {
            WanderWayAPI.helpers.setMessage(plannerMessage, notice, true);
            sessionStorage.removeItem('wwGuideEnquiryNotice');
        }
    } catch (error) { /* Ignore storage restrictions. */ }
})();
