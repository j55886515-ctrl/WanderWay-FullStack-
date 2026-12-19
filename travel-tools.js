
const exchangeRates = {
    INR: 1,
    USD: 0.0117,
    EUR: 0.0108,
    GBP: 0.0092,
    JPY: 1.75
};

function convertCurrency() {

    const amount = Number(document.getElementById("amount").value);
    const from = document.getElementById("fromCurrency").value;
    const to = document.getElementById("toCurrency").value;
    const result = document.getElementById("currencyResult");

    if (!amount || amount <= 0) {
        result.textContent = "Please enter a valid amount.";
        return;
    }

    const converted = amount / exchangeRates[from] * exchangeRates[to];

    result.textContent =
        amount.toLocaleString("en-IN") + " " + from +
        " = " + converted.toFixed(2) + " " + to;
}

const weatherData = {

    Japan: "Spring (March–May) and autumn (September–November) are popular seasons. Enjoy cherry blossoms and colourful autumn landscapes.",

    "South Korea": "Spring (March–May) and autumn (September–November) offer pleasant sightseeing weather.",

    Switzerland: "Summer (June–August) is popular for mountain activities. Winter (December–February) is known for snow experiences.",

    Thailand: "November to February is generally a popular period for comfortable sightseeing.",

    France: "April to June and September to October are popular periods for exploring cities and countryside.",

    Maldives: "November to April is generally a popular period for beach holidays."
};

function showWeather() {

    const place = document.getElementById("weatherPlace").value;
    const result = document.getElementById("weatherResult");

    if (!place) {
        result.textContent = "Please select a destination.";
        return;
    }

    result.textContent = weatherData[place];
}

function calculateBudget() {

    const stay = Number(document.getElementById("stayCost").value);
    const food = Number(document.getElementById("foodCost").value);
    const transport = Number(document.getElementById("transportCost").value);
    const activity = Number(document.getElementById("activityCost").value);

    const fields = [
        "stayCost",
        "foodCost",
        "transportCost",
        "activityCost"
    ];

    const result = document.getElementById("budgetResult");

    const invalid = fields.some(function(id) {
        const input = document.getElementById(id);

        return input.value.trim() === "" ||
            !Number.isFinite(Number(input.value)) ||
            Number(input.value) < 0;
    });

    if (invalid) {
        result.textContent = "Please enter valid amounts in all fields.";
        return;
    }

    const total = stay + food + transport + activity;

    result.textContent =
        "Estimated Total Budget: ₹" +
        total.toLocaleString("en-IN");
}

const packingItems = document.querySelectorAll(
    "#packingList input[type='checkbox']"
);

function updatePackingProgress() {

    const packed = document.querySelectorAll(
        "#packingList input:checked"
    ).length;

    const total = packingItems.length;

    const percentage = (packed / total) * 100;

    document.getElementById("packingProgress").style.width =
        percentage + "%";

    document.getElementById("packingCount").textContent =
        packed + " of " + total + " items packed";
}

packingItems.forEach(function(item) {
    item.addEventListener("change", updatePackingProgress);
});

function resetPacking() {

    packingItems.forEach(function(item) {
        item.checked = false;
    });

    updatePackingProgress();
}

updatePackingProgress();
