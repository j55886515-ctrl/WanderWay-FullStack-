const tripType = document.getElementById("tripType");
const returnDateField = document.getElementById("returnDateField");

tripType.addEventListener("change", function() {
    if (tripType.value === "Round Trip") {
        returnDateField.hidden = false;
    } else {
        returnDateField.hidden = true;
        document.getElementById("returnDate").value = "";
    }
});

function escapeHtml(value) {
    return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const flightForm = document.getElementById("flightSearchForm");
const results = document.getElementById("flightResults");
const flightMessage = document.getElementById("flightMessage");

let lastSearch = null;
let lastFlights = [];

flightForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const from = document.getElementById("fromCity").value.trim();
    const to = document.getElementById("toCity").value.trim();
    const date = document.getElementById("departureDate").value;
    const passengersText = document.getElementById("passengerCount").value;

    const selectedTrip = tripType.value;
    const returnDate = document.getElementById("returnDate").value;

    if (!from || !to || !date) {
        alert("Please fill in all flight details.");
        return;
    }

    if (from.toLowerCase() === to.toLowerCase()) {
        alert("Departure and destination cities must be different.");
        return;
    }
    if (selectedTrip === "Round Trip" && !returnDate) {
        alert("Please select your return date.");
        return;
    }

    if (selectedTrip === "Round Trip" && returnDate <= date) {
        alert("Return date must be after departure date.");
        return;
    }

    if (flightForm.dataset.submitting === "true") return;
    flightForm.dataset.submitting = "true";
    WanderWayAPI.helpers.setMessage(flightMessage, "Searching sample flight options…", false);

    const passengers = parseInt(passengersText, 10) || 1;

    try {
        const data = await WanderWayAPI.flights.search({
            from: from,
            to: to,
            tripType: selectedTrip,
            departureDate: date,
            returnDate: returnDate,
            passengers: passengers
        });

        lastSearch = data.query;
        lastFlights = data.results;
        const flights = data.results;

        results.innerHTML = `
            <div class="flight-results-heading">
                <h2>Flight Options: ${escapeHtml(from)} → ${escapeHtml(to)}</h2>
                <p>${escapeHtml(selectedTrip)} | Departure: ${escapeHtml(date)} | ${escapeHtml(passengersText)}</p>
                ${selectedTrip === "Round Trip" ? `<p>Return: ${escapeHtml(returnDate)}</p>` : ""}
                <p class="demo-notice">${escapeHtml(data.notice)}</p>
            </div>

            <div class="flight-results-grid">
                ${flights.map((flight, index) => `
                    <div class="flight-result-card">
                        <h3>✈️ ${escapeHtml(flight.airline)}</h3>
                        <div class="flight-times">
                            <div>
                                <h4>${escapeHtml(flight.departure)}</h4>
                                <p>${escapeHtml(from)}</p>
                            </div>
                            <span>→</span>
                            <div>
                                <h4>${escapeHtml(flight.arrival)}</h4>
                                <p>${escapeHtml(to)}</p>
                            </div>
                        </div>
                        <p class="flight-duration">${escapeHtml(flight.duration)}</p>
                        <h3 class="flight-price">${escapeHtml(flight.price)}</h3>
                        <button type="button" class="ww-enquire-btn" data-flight-index="${index}">Enquire</button>
                    </div>
                `).join("")}
            </div>
        `;

        WanderWayAPI.helpers.setMessage(flightMessage, "", false);
        results.scrollIntoView({ behavior: "smooth" });
    } catch (error) {
        results.innerHTML = "";
        WanderWayAPI.helpers.setMessage(flightMessage, WanderWayAPI.helpers.formatError(error), true);
    } finally {
        delete flightForm.dataset.submitting;
    }
});

results.addEventListener("click", async function(event) {
    const button = event.target.closest("[data-flight-index]");
    if (!button || !lastSearch) return;

    const flight = lastFlights[Number(button.dataset.flightIndex)];
    if (!flight) return;

    const user = window.WanderWayAuthUI ? window.WanderWayAuthUI.getCurrentUser() : null;
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = "Sending…";

    try {
        await WanderWayAPI.flights.enquire({
            from: lastSearch.from,
            to: lastSearch.to,
            tripType: lastSearch.tripType,
            departureDate: lastSearch.departureDate,
            returnDate: lastSearch.returnDate,
            passengers: lastSearch.passengers,
            selectedFlight: flight.airline,
            contactName: user ? user.name : "",
            contactEmail: user ? user.email : ""
        });
        WanderWayAPI.helpers.setMessage(flightMessage, "Your flight enquiry has been saved. No booking has been made.", false);
        button.textContent = "✓ Enquired";
    } catch (error) {
        WanderWayAPI.helpers.setMessage(flightMessage, WanderWayAPI.helpers.formatError(error), true);
        button.disabled = false;
        button.textContent = "Enquire";
    }
});
