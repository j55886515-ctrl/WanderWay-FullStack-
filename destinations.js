
const searchInput = document.getElementById("searchInput");
const continentFilter = document.getElementById("continentFilter");
const experienceFilter = document.getElementById("experienceFilter");
const resetButton = document.getElementById("resetFilters");

const cards = document.querySelectorAll(".destination-card");
const resultCount = document.querySelector("#resultCount, .result-count");
const noResults = document.querySelector("#noResults, .no-results");

function filterDestinations() {
    const searchValue = searchInput.value.toLowerCase().trim();
    const selectedContinent = continentFilter.value;
    const selectedExperience = experienceFilter.value;

    let visibleCount = 0;

    cards.forEach(card => {
        const countryName = card.querySelector("h2").textContent.toLowerCase();
        const description = card.querySelector("p").textContent.toLowerCase();

        const continent = card.dataset.continent;
        const experiences = card.dataset.experience
            ? card.dataset.experience.toLowerCase().split(" ")
            : [];

        const matchesSearch =
            countryName.includes(searchValue) ||
            description.includes(searchValue);

        const matchesContinent =
            selectedContinent === "all" ||
            continent === selectedContinent;

        const matchesExperience =
            selectedExperience === "all" ||
            experiences.includes(selectedExperience);

        const shouldShow =
            matchesSearch && matchesContinent && matchesExperience;

        card.style.display = shouldShow ? "" : "none";

        if (shouldShow) {
            visibleCount++;
        }
    });

    if (resultCount) {
        resultCount.textContent =
            `Showing ${visibleCount} of ${cards.length} destinations`;
    }

    if (noResults) {
        noResults.hidden = visibleCount !== 0;
    }
}

searchInput.addEventListener("input", filterDestinations);
continentFilter.addEventListener("change", filterDestinations);
experienceFilter.addEventListener("change", filterDestinations);

resetButton.addEventListener("click", function () {
    searchInput.value = "";
    continentFilter.value = "all";
    experienceFilter.value = "all";

    filterDestinations();
});

// Read values from the URL
const params = new URLSearchParams(window.location.search);

const initialSearch = params.get("search");
const initialExperience = params.get("experience");
const initialContinent = params.get("continent");

// Apply search automatically
if (initialSearch) {
    searchInput.value = initialSearch;
}

// Apply experience filter automatically
if (initialExperience) {
    const availableOptions = Array.from(experienceFilter.options)
        .map(option => option.value);

    if (availableOptions.includes(initialExperience)) {
        experienceFilter.value = initialExperience;
    }
}
// Apply continent filter automatically
if (initialContinent) {
    const availableContinents = Array.from(continentFilter.options)
        .map(option => option.value);

    if (availableContinents.includes(initialContinent)) {
        continentFilter.value = initialContinent;
    }
}
filterDestinations();
