
const loginForm = document.getElementById("loginForm");

function safeNextPath(value) {
    const next = String(value || "");
    if (!next.startsWith("/") || next.startsWith("//")) return "index.html";
    if (next.startsWith("/api/") || next.startsWith("/backend") || next.startsWith("/node_modules")) return "index.html";
    if (next.indexOf("login.html") !== -1 || next.indexOf("signup.html") !== -1) return "index.html";
    return next;
}

(async function redirectIfAlreadyLoggedIn() {
    try {
        await WanderWayAPI.auth.me();
        const next = new URLSearchParams(window.location.search).get("next");
        window.location.replace(safeNextPath(next));
    } catch (error) {
        // Not logged in - stay on login page.
    }
})();

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const message = document.getElementById("loginMessage");

    if (email === "" || password === "") {
        message.textContent = "Please fill in all fields.";
        message.style.color = "red";
        return;
    }

    if (loginForm.dataset.submitting === "true") return;
    loginForm.dataset.submitting = "true";

    message.textContent = "Logging in…"
    message.style.color = "gray";

    try {
        await WanderWayAPI.auth.login({ email: email, password: password });
        message.textContent = "Login successful! Redirecting…"
        message.style.color = "green";

        const next = new URLSearchParams(window.location.search).get("next");
        setTimeout(function () {
            window.location.href = safeNextPath(next);
        }, 600);
    } catch (error) {
        message.textContent = WanderWayAPI.helpers.formatError(error);
        message.style.color = "red";
        delete loginForm.dataset.submitting;
    }
});

function togglePassword(inputId, button) {
    const passwordInput = document.getElementById(inputId);

    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        button.textContent = "Hide";
    } else {
        passwordInput.type = "password";
        button.textContent = "Show";
    }
}

function showForgotMessage(event) {
    event.preventDefault();

    const message = document.getElementById("forgotMessage");

    message.textContent = "For account help, please send a message through our Contact Form.";
    message.style.color = "#6b3fa0";
}
