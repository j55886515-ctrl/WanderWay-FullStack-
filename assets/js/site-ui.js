/* Shared navigation injector.
   Keeps the original page content and CSS intact while giving every page the
   same compact header, active-page indication and mobile menu. */
(function (global) {
    'use strict';

    const PAGE = (global.location.pathname || '').split('/').pop() || 'index.html';
    const AUTH_PAGES = ['login.html', 'signup.html'];
    const isAuthPage = AUTH_PAGES.indexOf(PAGE) !== -1;

    const links = [
        { href: 'index.html', label: 'Home', key: 'index.html' },
        { href: 'destinations.html', label: 'Explore', key: 'destinations.html', children: [
            { href: 'paris.html', label: 'Paris' },
            { href: 'bali.html', label: 'Bali' },
            { href: 'south-korea.html', label: 'South Korea' },
            { href: 'thailand.html', label: 'Thailand' },
            { href: 'travel-guide.html', label: 'Travel Guide' }
        ] },
        { href: 'packages.html', label: 'Packages', key: 'packages.html' },
        { href: 'smart-planner.html', label: 'Smart Planner', key: 'smart-planner.html' },
        { href: 'travel-tools.html', label: 'Travel Tools', key: 'travel-tools.html', children: [
            { href: 'flights.html', label: 'Flights' },
            { href: 'stays.html', label: 'Stays' },
            { href: 'tour-guides.html', label: 'Tour Guides' }
        ] },
        { href: 'my-trips.html', label: 'Wishlist', key: 'my-trips.html' }
    ];

    function topLevelKey(key) {
        if (['paris.html', 'bali.html', 'south-korea.html', 'thailand.html', 'travel-guide.html'].indexOf(key) !== -1) {
            return 'destinations.html';
        }
        if (['flights.html', 'stays.html', 'tour-guides.html'].indexOf(key) !== -1) {
            return 'travel-tools.html';
        }
        return key;
    }

    function buildLink(item, activeKey) {
        const active = item.key && topLevelKey(activeKey) === item.key ? ' active' : '';
        if (!item.children) {
            return '<a class="' + active.trim() + '" href="' + item.href + '">' + item.label + '</a>';
        }
        const childLinks = item.children.map(function (child) {
            const childActive = activeKey === child.href ? ' class="active"' : '';
            return '<a ' + childActive + ' href="' + child.href + '">' + child.label + '</a>';
        }).join('');
        const summaryClass = active ? ' class="active"' : '';
        return '<details><summary' + summaryClass + '>' + item.label + '</summary><div class="ww-dropdown">' + childLinks + '</div></details>';
    }

    function buildHeader() {
        const activeKey = PAGE === '' ? 'index.html' : PAGE;
        const nav = links.map(function (item) { return buildLink(item, activeKey); }).join('');

        let auth = '';
        if (isAuthPage) {
            auth = '<div class="ww-auth-nav">' +
                '<a class="ww-nav-login" id="loginNav" href="login.html">Login</a>' +
                '<a class="ww-nav-signup" id="signupNav" href="signup.html">Sign Up</a>' +
                '</div>';
        } else {
            auth = '<div class="ww-auth-nav">' +
                '<span class="ww-welcome" id="welcomeUser" hidden></span>' +
                '<a class="ww-nav-profile" id="profileNav" href="profile.html" hidden>Profile</a>' +
                '<a class="ww-nav-login" id="loginNav" href="login.html">Login</a>' +
                '<a class="ww-nav-signup" id="signupNav" href="signup.html">Sign Up</a>' +
                '<button type="button" class="ww-nav-logout" id="logoutBtn" hidden>Logout</button>' +
                '</div>';
        }

        const header = document.createElement('header');
        header.className = 'ww-site-header';
        header.setAttribute('aria-label', 'Primary navigation');
                header.innerHTML =
            '<a class="ww-brand" href="index.html" aria-label="WanderWay home">Wander<span>Way</span></a>' +
            '<button type="button" class="ww-nav-toggle" aria-label="Toggle navigation" aria-expanded="false" aria-controls="ww-primary-nav">☰</button>' +
            '<div class="ww-nav-wrap"><nav class="ww-nav" id="ww-primary-nav">' + nav + '</nav>' + auth + '</div>';
        return header;
    }

    function addFooter() {
        if (document.querySelector('footer')) return;
        const footer = document.createElement('footer');
        footer.className = 'ww-simple-footer';
        footer.innerHTML = '<div><a class="ww-footer-brand" href="index.html" aria-label="WanderWay home">Wander<span>Way</span></a></div>' +
            '<div>Travel exploration, made simple.</div>' +
            '<div><a href="contact.html">Contact</a><a href="travel-guide.html">Travel Guide</a><a href="index.html">Home</a></div>';
        document.body.appendChild(footer);
    }

    function init() {
        if (!document.body || document.querySelector('.ww-site-header')) return;

        if (['login.html', 'signup.html', 'contact.html', 'profile.html'].indexOf(PAGE) !== -1) {
            document.body.classList.add('ww-auth-layout');
        }

        const oldHeader = document.querySelector('header');
        if (oldHeader) oldHeader.classList.add('ww-legacy-header');
        document.body.insertBefore(buildHeader(), document.body.firstChild);

        const header = document.querySelector('.ww-site-header');
        const toggle = header.querySelector('.ww-nav-toggle');
        function closeMobileNav() {
            header.classList.remove('is-open');
            toggle.setAttribute('aria-expanded', 'false');
            toggle.textContent = '☰';
        }

        function closeDropdowns(except) {
            header.querySelectorAll('.ww-nav details[open]').forEach(function (item) {
                if (except && item === except) return;
                item.removeAttribute('open');
            });
        }

        toggle.addEventListener('click', function () {
            const open = header.classList.toggle('is-open');
            toggle.setAttribute('aria-expanded', String(open));
            toggle.textContent = open ? '×' : '☰';
            if (!open) closeDropdowns();
        });

        header.querySelectorAll('.ww-nav details').forEach(function (item) {
            item.addEventListener('toggle', function () {
                if (!item.open) return;
                closeDropdowns(item);
            });
        });

        header.addEventListener('click', function (event) {
            const link = event.target.closest('a');
            if (link) {
                closeDropdowns();
                closeMobileNav();
            }
        });

        document.addEventListener('click', function (event) {
            if (!header.contains(event.target)) {
                closeDropdowns();
                closeMobileNav();
            }
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' || event.key === 'Esc') {
                closeDropdowns();
                closeMobileNav();
            }
        });

        global.addEventListener('pageshow', function () {
            closeDropdowns();
            closeMobileNav();
        });

        addFooter();
        global.dispatchEvent(new CustomEvent('wanderway:nav-ready'));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})(window);
