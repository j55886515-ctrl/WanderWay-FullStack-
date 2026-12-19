
const budgetFilter = document.getElementById("budgetFilter");
const clearBudget = document.getElementById("clearBudget");
const guideCards = document.querySelectorAll(".guide-card");

function filterGuides() {
    const selectedBudget = budgetFilter.value;

    guideCards.forEach(card => {
        const guidePrice = Number(card.dataset.fullDay);

        if (selectedBudget === "all" || guidePrice < Number(selectedBudget)) {
            card.style.display = "";
        } else {
            card.style.display = "none";
        }
    });
}

budgetFilter.addEventListener("change", filterGuides);

clearBudget.addEventListener("click", function () {
    budgetFilter.value = "all";
    filterGuides();
});
