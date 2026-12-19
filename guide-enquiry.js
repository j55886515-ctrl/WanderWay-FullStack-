/*
 * Keeps the existing "Plan a Trip" links working exactly as before while
 * recording a guide enquiry in MongoDB. The request is fire-and-forget so it
 * never delays page navigation.
 */
(function (global) {
    'use strict';

    const API = global.WanderWayAPI;

    document.addEventListener('DOMContentLoaded', function () {
        const list = document.querySelector('.guide-list');
        if (!list || !API) return;

        list.addEventListener('click', function (event) {
            const link = event.target.closest('.guide-card a[href="smart-planner.html"]');
            if (!link) return;

            const card = link.closest('.guide-card');
            const nameNode = card.querySelector('.guide-info h3');
            const locationNode = card.querySelector('.guide-location');
            const priceNode = card.querySelector('.guide-pricing strong');

            const user = global.WanderWayAuthUI ? global.WanderWayAuthUI.getCurrentUser() : null;
            const payload = {
                guideName: nameNode ? nameNode.textContent.trim() : '',
                guideLocation: locationNode ? locationNode.textContent.trim() : '',
                fullDayRate: priceNode ? priceNode.textContent.trim() : '',
                contactName: user ? user.name : '',
                contactEmail: user ? user.email : '',
                message: 'Plan a Trip enquiry from the Tour Guides page.'
            };

            function recordFailure() {
                try {
                    sessionStorage.setItem(
                        'wwGuideEnquiryNotice',
                        'Your guide enquiry could not be saved. Please contact us directly.'
                    );
                } catch (storageError) { /* Navigation must still proceed. */ }
            }

            try {
                fetch(API.baseUrl() + '/enquiries/guides/enquiries', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify(payload),
                    keepalive: true
                }).catch(recordFailure);
            } catch (error) {
                recordFailure();
            }
        });
    });
})(window);
