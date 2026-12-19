/* Connects the contact form to the backend message store. */
(function (global) {
    'use strict';

    const API = global.WanderWayAPI;

    document.addEventListener('DOMContentLoaded', function () {
        const form = document.getElementById('contactForm');
        if (!form || !API) return;
        const message = document.getElementById('contactMessage');
        const guard = API.helpers.submitGuard();

        form.addEventListener('submit', async function (event) {
            event.preventDefault();
            if (!guard.begin()) return;

            const data = {
                name: document.getElementById('contactName').value.trim(),
                email: document.getElementById('contactEmail').value.trim(),
                subject: document.getElementById('contactSubject').value.trim(),
                message: document.getElementById('contactText').value.trim()
            };

            API.helpers.setMessage(message, 'Sending your message…', false);
            try {
                await API.contact.send(data);
                API.helpers.setMessage(message, 'Thank you for contacting us. Your message has been saved.', false);
                form.reset();
            } catch (error) {
                API.helpers.setMessage(message, API.helpers.formatError(error), true);
            } finally {
                guard.end();
            }
        });
    });
})(window);
