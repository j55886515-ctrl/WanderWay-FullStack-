

function searchDestination() {

    let searchValue = document.getElementById("searchInput").value.trim();

    if (searchValue === "") {
        alert("Please enter a destination!");
        return;
    }

    window.location.href = "destinations.html?search=" + encodeURIComponent(searchValue);

}


window.addEventListener("DOMContentLoaded", function() {

    // Dropdown toggles are CSS-driven; prevent the placeholder # link from
    // jumping to the top of the page while preserving the existing menu.
    document.querySelectorAll('a.dropdown-toggle[href="#"]').forEach(function(link) {
        link.addEventListener("click", function(event) { event.preventDefault(); });
    });

    let params = new URLSearchParams(window.location.search);
    let searchValue = params.get("search");

    if (searchValue) {

        let cards = document.querySelectorAll(".destinations .destination-card");
        let found = false;

        cards.forEach(function(card) {

            let country = card.querySelector("h2").textContent.toLowerCase();

            if (country === searchValue.toLowerCase()) {
                card.style.display = "block";
                found = true;
            }
            else {
                card.style.display = "none";
            }

        });

        if (!found) {
            alert("Destination not found!");
            cards.forEach(function(card) {
                card.style.display = "block";
            });
        }

    }

});

// Navigation is kept in sync with the authenticated backend user by auth-ui.js.

// Feedback Form
const feedbackForm = document.getElementById("feedbackForm");
const userReviewContainer = document.getElementById("userReviewContainer");

function displayFeedbacks(feedbacks) {

    if (!userReviewContainer) return;

    userReviewContainer.innerHTML = "";

    feedbacks.forEach(function(feedback) {

        const reviewCard = document.createElement("div");
        reviewCard.className = "review-card";

        const stars = document.createElement("span");
        stars.textContent = "★".repeat(feedback.rating) +
            "☆".repeat(5 - feedback.rating);

        const message = document.createElement("p");
        message.textContent = feedback.message;

        const name = document.createElement("h3");
        name.textContent = feedback.name || "Traveller";

        reviewCard.appendChild(stars);
        reviewCard.appendChild(message);
        reviewCard.appendChild(name);

        userReviewContainer.appendChild(reviewCard);

    });

}

async function loadFeedbacks() {
    try {
        const data = await WanderWayAPI.feedback.list();
        displayFeedbacks(data.feedbacks);
    } catch (error) {
        // Keep any reviews already on screen when the backend is temporarily
        // offline; never replace them with an empty list.
    }
}

loadFeedbacks();

if (feedbackForm) {

    feedbackForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("feedbackName").value.trim();
        const rating = Number(document.getElementById("feedbackRating").value);
        const message = document.getElementById("feedbackMessage").value.trim();

        if (feedbackForm.dataset.submitting === "true") return;
        feedbackForm.dataset.submitting = "true";

        try {
            await WanderWayAPI.feedback.submit({
                name: name,
                rating: rating,
                message: message
            });

            await loadFeedbacks();
            feedbackForm.reset();

            alert("Thank you for your feedback!");
        } catch (error) {
            alert(WanderWayAPI.helpers.formatError(error));
        } finally {
            delete feedbackForm.dataset.submitting;
        }

    });

}
