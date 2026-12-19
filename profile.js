
async function loadProfile() {
    try {
        const data = await WanderWayAPI.profile.get();
        document.getElementById("profileName").textContent = data.user.name;
        document.getElementById("profileEmail").textContent = data.user.email;
    } catch (error) {
        if (error.status === 401) {
            window.location.href = "login.html";
        }
    }
}

loadProfile();

const profileLogout = document.getElementById("profileLogout");

profileLogout.addEventListener("click", async function () {
    try {
        await WanderWayAPI.auth.logout();
    } catch (error) {
        // Continue to the home page even if the network request fails.
    }
    window.location.href = "login.html";
});
