/* Adds editable profile details and links to the saved user pages. */
(function (global) {
    'use strict';

    const API = global.WanderWayAPI;

    document.addEventListener('DOMContentLoaded', async function () {
        const container = document.querySelector('.profile-details');
        if (!container || !API) return;

        container.insertAdjacentHTML('afterend', `
            <div class="ww-inline-form ww-form" id="wwProfileEdit">
                <h3>Edit Your Details</h3>
                <label for="wwProfileName">Name</label>
                <input id="wwProfileName" type="text" maxlength="80">
                <label for="wwPhone">Phone</label>
                <input id="wwPhone" type="text" maxlength="30">
                <label for="wwCity">City</label>
                <input id="wwCity" type="text" maxlength="80">
                <label for="wwCountry">Country</label>
                <input id="wwCountry" type="text" maxlength="80">
                <label for="wwBio">About you</label>
                <textarea id="wwBio" rows="3" maxlength="600"></textarea>
                <label for="wwPreferences">Travel preferences (comma separated)</label>
                <input id="wwPreferences" type="text" maxlength="300">
                <p class="ww-message" id="wwProfileMessage"></p>
                <button type="button" class="ww-secondary-btn" id="wwProfileSave">Save Changes</button>
            </div>
            <div class="ww-top-links">
                <a href="my-trips.html">Saved Trips &amp; Wishlist →</a>
                <a href="contact.html">Contact Form →>
            </div>
        `);

        const message = document.getElementById('wwProfileMessage');
        const nameInput = document.getElementById('wwProfileName');
        const phoneInput = document.getElementById('wwPhone');
        const cityInput = document.getElementById('wwCity');
        const countryInput = document.getElementById('wwCountry');
        const bioInput = document.getElementById('wwBio');
        const preferencesInput = document.getElementById('wwPreferences');
        const saveButton = document.getElementById('wwProfileSave');

        async function load() {
            try {
                const data = await API.profile.get();
                nameInput.value = data.user.name || '';
                phoneInput.value = data.profile.phone || '';
                cityInput.value = data.profile.city || '';
                countryInput.value = data.profile.country || '';
                bioInput.value = data.profile.bio || '';
                preferencesInput.value = (data.profile.travelPreferences || []).join(', ');
            } catch (error) {
                if (error.status === 401) {
                    global.location.href = 'login.html';
                    return;
                }
                API.helpers.setMessage(message, API.helpers.formatError(error), true);
            }
        }

        saveButton.addEventListener('click', async function () {
            if (saveButton.disabled) return;
            saveButton.disabled = true;
            API.helpers.setMessage(message, 'Saving your changes…', false);
            try {
                const data = await API.profile.update({
                    name: nameInput.value.trim(),
                    phone: phoneInput.value.trim(),
                    city: cityInput.value.trim(),
                    country: countryInput.value.trim(),
                    bio: bioInput.value.trim(),
                    travelPreferences: preferencesInput.value.split(',').map(function (item) { return item.trim(); }).filter(Boolean)
                });
                document.getElementById('profileName').textContent = data.user.name;
                document.getElementById('profileEmail').textContent = data.user.email;
                API.helpers.setMessage(message, 'Your profile has been updated.', false);
            } catch (error) {
                API.helpers.setMessage(message, API.helpers.formatError(error), true);
            } finally {
                saveButton.disabled = false;
            }
        });

        await load();
    });
})(window);
