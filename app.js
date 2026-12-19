'use strict';

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const apiRoutes = require('./routes');
const { getSessionUserForGate } = require('./middleware/auth');
const { apiNotFound, errorHandler } = require('./middleware/error');

function createApp() {
    const app = express();
    app.disable('x-powered-by');

    // The existing frontend uses inline scripts and remote imagery, so CSP is
    // left disabled to avoid changing how those pages behave.
    app.use(helmet({ contentSecurityPolicy: false }));

    app.use(cors({
        origin(origin, callback) {
            if (!origin || env.allowedOrigins.includes(origin)) return callback(null, true);
            return callback(null, false);
        },
        credentials: true
    }));

    app.use(express.json({ limit: '100kb' }));
    app.use(cookieParser());

    app.use('/api/v1', apiRoutes);
    app.use('/api', apiNotFound);

    // The original project has no favicon. Avoid a browser-default 404 without
    // adding or changing any visual asset.
    app.get('/favicon.ico', (req, res) => res.status(204).end());

    // Never expose backend source files or environment files through static
    // hosting, even though the backend folder sits next to the frontend files.
    app.use('/backend', (req, res) => res.status(404).end());
    app.use('/node_modules', (req, res) => res.status(404).end());

    const frontendRoot = path.resolve(__dirname, '..');

    // Login-first gate for HTML pages. Static assets (css/js/images/fonts) remain
    // publicly available so the auth pages render correctly.
    const PUBLIC_HTML = new Set(['/login.html', '/signup.html']);
    function safeNextPath(value) {
        const next = String(value || '');
        if (!next.startsWith('/') || next.startsWith('//')) return '/index.html';
        if (next.startsWith('/api/') || next.startsWith('/backend') || next.startsWith('/node_modules')) return '/index.html';
        if (!/^\/[A-Za-z0-9._~/%-]*$/.test(next)) return '/index.html';
        return next;
    }

    app.use(async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();

        const pathname = decodeURIComponent((req.path || '/').split('?')[0]);
        const isRoot = pathname === '/' || pathname === '/index.html';
        const isHtmlPage = isRoot || pathname.toLowerCase().endsWith('.html');
        if (!isHtmlPage) return next();

        const user = await getSessionUserForGate(req);
        const isPublicAuthPage = PUBLIC_HTML.has(pathname.toLowerCase());

        if (user && isPublicAuthPage) {
            const destination = safeNextPath(req.query.next);
            return res.redirect(destination === '/login.html' || destination === '/signup.html' ? '/index.html' : destination);
        }

        if (!user && !isPublicAuthPage) {
            const requested = (req.originalUrl && req.originalUrl.startsWith('/')) ? req.originalUrl : pathname;
            const nextPath = safeNextPath(requested);
            if (isRoot) return res.redirect('/login.html');
            return res.redirect('/login.html?next=' + encodeURIComponent(nextPath));
        }

        return next();
    });

    app.use(express.static(frontendRoot, { index: 'index.html', dotfiles: 'deny' }));

    app.use((req, res) => res.status(404).type('text').send('Page not found'));
    app.use(errorHandler);

    return app;
}

module.exports = { createApp };
