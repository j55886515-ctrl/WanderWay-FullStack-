
const signupForm = document.getElementById("signupForm");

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
        // Not logged in - stay on signup page.
    }
})();

signupForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const message = document.getElementById("signupMessage");

    if (fullName.length < 3) {
        message.textContent = "Please enter your full name.";
        message.style.color = "red";
        return;
    }

    if (password.length < 8) {
        message.textContent = "Password must contain at least 8 characters.";
        message.style.color = "red";
        return;
    }

    if (password !== confirmPassword) {
        message.textContent = "Passwords do not match!";
        message.style.color = "red";
        return;
    }

    if (signupForm.dataset.submitting === "true") return;
    signupForm.dataset.submitting = "true";

    message.textContent = "Creating your account…"
    message.style.color = "gray";

    try {
        await WanderWayAPI.auth.signup({
            name: fullName,
            email: email,
            password: password,
            confirmPassword: confirmPassword
        });

        message.textContent = "Account created successfully! Redirecting…"
        message.style.color = "green";

        const next = new URLSearchParams(window.location.search).get("next");
        setTimeout(function () {
            window.location.href = safeNextPath(next);
        }, 700);
    } catch (error) {
        message.textContent = WanderWayAPI.helpers.formatError(error);
        message.style.color = "red";
        delete signupForm.dataset.submitting;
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
