/* Keeps the existing navigation in sync with the authenticated backend user. */
(function (global) {
    'use strict';

    let currentUser = null;

    function byId(id) {
        return document.getElementById(id);
    }

    function updateNavigation(user) {
        const loginNav = byId('loginNav');
        if (!loginNav) return;

        const signupNav = byId('signupNav');
        const welcomeUser = byId('welcomeUser');
        const logoutBtn = byId('logoutBtn');
        const profileNav = byId('profileNav');

        if (user) {
            loginNav.hidden = true;
            if (signupNav) signupNav.hidden = true;
            if (welcomeUser) {
                welcomeUser.hidden = false;
                welcomeUser.textContent = 'Welcome, ' + user.name;
            }
            if (logoutBtn) logoutBtn.hidden = false;
            if (profileNav) profileNav.hidden = false;
        } else {
            loginNav.hidden = false;
            if (signupNav) signupNav.hidden = false;
            if (welcomeUser) welcomeUser.hidden = true;
            if (logoutBtn) logoutBtn.hidden = true;
            if (profileNav) profileNav.hidden = true;
        }
    }

    function isAuthPage() {
        const path = (global.location.pathname || '').toLowerCase();
        return path === '/login.html' || path === '/signup.html';
    }

    async function refresh() {
        try {
            const data = await global.WanderWayAPI.auth.me();
            currentUser = data.user;
        } catch (error) {
            currentUser = null;
        }
        updateNavigation(currentUser);
        global.dispatchEvent(new CustomEvent('wanderway:auth', { detail: { user: currentUser } }));

        // Server-side gate is the main protection. This is a small client-side
        // fallback for expired sessions on already-open protected pages.
        if (!currentUser && !isAuthPage()) {
            const next = encodeURIComponent(global.location.pathname + global.location.search);
            global.location.replace('login.html?next=' + next);
        }
        return currentUser;
    }

    document.addEventListener('DOMContentLoaded', function () {
        refresh();

        const logoutBtn = byId('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async function () {
                try {
                    await global.WanderWayAPI.auth.logout();
                } catch (error) {
                    // Even if the network fails, reflect the local intent to log out.
                }
                currentUser = null;
                updateNavigation(null);
                global.location.replace('login.html');
            });
        }
    });

    global.WanderWayAuthUI = {
        refresh: refresh,
        updateNavigation: updateNavigation,
        getCurrentUser: function () { return currentUser; }
    };
})(window);
