/* Adds a minimal wishlist control to the existing destination cards. */
(function (global) {
    'use strict';

    const API = global.WanderWayAPI;

    function cardInfo(card) {
        const heading = card.querySelector('h2');
        const image = card.querySelector('img');
        const description = card.querySelector('.card-content p');
        return {
            destination: heading ? heading.textContent.trim() : '',
            name: heading ? heading.textContent.trim() : '',
            image: image ? image.getAttribute('src') || '' : '',
            description: description ? description.textContent.trim() : ''
        };
    }

    async function refreshState(savedItems, buttons) {
        const keys = new Set(savedItems.map(function (item) {
            return String(item.destination).toLowerCase();
        }));
        buttons.forEach(function (entry) {
            const saved = keys.has(entry.info.destination.toLowerCase());
            entry.button.textContent = saved ? 'Saved' : 'Save to Wishlist';
            entry.button.classList.toggle('is-saved', saved);
            entry.button.dataset.saved = saved ? 'true' : 'false';
        });
    }

    document.addEventListener('DOMContentLoaded', async function () {
        const container = document.querySelector('.destinations');
        if (!container || !API) return;

        const entries = Array.from(container.querySelectorAll('.destination-card')).map(function (card) {
            const info = cardInfo(card);
            const target = card.querySelector('.card-content') || card;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'ww-wish-btn';
            button.textContent = 'Save to Wishlist';
            target.appendChild(button);

            button.addEventListener('click', async function () {
                if (button.disabled) return;

                const isSaved = button.dataset.saved === 'true';
                if (isSaved) {
                    button.disabled = true;
                    try {
                        await API.wishlist.removeByDestination(info.destination);
                        button.dataset.saved = 'false';
                        button.textContent = 'Save to Wishlist';
                        button.classList.remove('is-saved');
                    } catch (error) {
                        if (error.status === 401) {
                            global.location.href = 'login.html';
                            return;
                        }
                        global.alert(API.helpers.formatError(error));
                    } finally {
                        button.disabled = false;
                    }
                    return;
                }

                button.disabled = true;
                button.textContent = 'Saving...';
                try {
                    await API.wishlist.add(info);
                    button.dataset.saved = 'true';
                    button.textContent = 'Saved';
                    button.classList.add('is-saved');
                } catch (error) {
                    if (error.status === 401) {
                        global.location.href = 'login.html';
                        return;
                    }
                    button.textContent = 'Save to Wishlist';
                    global.alert(API.helpers.formatError(error));
                } finally {
                    button.disabled = false;
                }
            });

            return { card: card, info: info, button: button };
        });

        try {
            const data = await API.wishlist.list();
            await refreshState(data.items, entries);
        } catch (error) {
            // Visitors who are not logged in simply see the default buttons.
        }
    });
})(window);
