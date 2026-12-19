
function escapeHtml(value) {
    return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const stayForm = document.getElementById("staySearchForm");
const results = document.getElementById("stayResults");
const stayMessage = document.getElementById("stayMessage");

let lastSearch = null;
let lastStays = [];

stayForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const destination = document.getElementById("stayDestination").value.trim();
    const checkIn = document.getElementById("stayCheckIn").value;
    const checkOut = document.getElementById("stayCheckOut").value;
    const guestsText = document.getElementById("stayGuests").value;
    const roomsText = document.getElementById("stayRooms").value;

    if (!destination || !checkIn || !checkOut) {
        alert("Please fill in all required details.");
        return;
    }

    if (checkOut <= checkIn) {
        alert("Check-out date must be after check-in date.");
        return;
    }

    if (stayForm.dataset.submitting === "true") return;
    stayForm.dataset.submitting = "true";
    WanderWayAPI.helpers.setMessage(stayMessage, "Searching sample stays…", false);

    const guests = parseInt(guestsText, 10) || 1;
    const rooms = parseInt(roomsText, 10) || 1;

    try {
        const data = await WanderWayAPI.stays.search({
            destination: destination,
            checkIn: checkIn,
            checkOut: checkOut,
            guests: guests,
            rooms: rooms
        });

        lastSearch = data.query;
        lastStays = data.results;
        const stayTypes = data.results;

        results.innerHTML = `
            <h2>Stays in ${escapeHtml(destination)}</h2>
            <p class="search-summary">
                ${checkIn} to ${checkOut} |
                ${guestsText} | ${roomsText}
            </p>
            <p class="demo-notice">${escapeHtml(data.notice)}</p>

            <div class="dynamic-stay-grid">
                ${stayTypes.map((stay, index) => `
                    <div class="dynamic-stay-card">
                        <img src="${escapeHtml(stay.image)}" alt="${escapeHtml(stay.name)}">
                        <div class="dynamic-stay-info">
                            <h3>${escapeHtml(stay.name)}</h3>
                            <p>${escapeHtml(stay.description)}</p>
                            <span>${escapeHtml(destination)}</span>
                            <h4>${escapeHtml(stay.price)} / night</h4>
                            <p class="stay-rating">⭐ ${escapeHtml(stay.rating)} / 5</p>
                            <button type="button" class="ww-enquire-btn" data-stay-index="${index}">Enquire</button>
                        </div>
                    </div>
                `).join("")}
            </div>
        `;

        WanderWayAPI.helpers.setMessage(stayMessage, "", false);
        results.scrollIntoView({ behavior: "smooth" });
    } catch (error) {
        results.innerHTML = "";
        WanderWayAPI.helpers.setMessage(stayMessage, WanderWayAPI.helpers.formatError(error), true);
    } finally {
        delete stayForm.dataset.submitting;
    }
});

results.addEventListener("click", async function(event) {
    const button = event.target.closest("[data-stay-index]");
    if (!button || !lastSearch) return;

    const stay = lastStays[Number(button.dataset.stayIndex)];
    if (!stay) return;

    const user = window.WanderWayAuthUI ? window.WanderWayAuthUI.getCurrentUser() : null;
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = "Sending…";

    try {
        await WanderWayAPI.stays.enquire({
            destination: lastSearch.destination,
            checkIn: lastSearch.checkIn,
            checkOut: lastSearch.checkOut,
            guests: lastSearch.guests,
            rooms: lastSearch.rooms,
            selectedStay: stay.name,
            contactName: user ? user.name : "",
            contactEmail: user ? user.email : ""
        });
        WanderWayAPI.helpers.setMessage(stayMessage, "Your stay enquiry has been saved. No reservation has been made.", false);
        button.textContent = "✓ Enquired";
    } catch (error) {
        WanderWayAPI.helpers.setMessage(stayMessage, WanderWayAPI.helpers.formatError(error), true);
        button.disabled = false;
        button.textContent = "Enquire";
    }
});
