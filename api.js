/*
 * WanderWay API client.
 * Single integration layer for every existing page. It uses an HttpOnly cookie
 * for authentication and never stores tokens or passwords in the browser.
 */
(function (global) {
    'use strict';

    function resolveBaseUrl() {
        if (global.WANDERWAY_API_BASE) {
            return String(global.WANDERWAY_API_BASE).replace(/\/$/, '');
        }
        if (global.location && global.location.protocol === 'file:') {
            return 'http://localhost:5000/api/v1';
        }
        if (global.location) {
            // Express serves the frontend and API from the same origin. Live
            // Server (5500/5501) is the exception: there the API stays on 5000.
            const devServerPorts = ['5500', '5501'];
            if (devServerPorts.indexOf(global.location.port) !== -1) {
                return 'http://localhost:5000/api/v1';
            }
            return String(global.location.origin).replace(/\/$/, '') + '/api/v1';
        }
        return 'http://localhost:5000/api/v1';
    }

    class ApiError extends Error {
        constructor(status, message, details) {
            super(message);
            this.name = 'ApiError';
            this.status = status;
            this.details = details;
        }
    }

    function friendlyDetails(details) {
        if (!details) return '';
        if (Array.isArray(details)) {
            return details.map(function (item) {
                return item.message || String(item);
            }).join(' ');
        }
        if (typeof details === 'object') {
            return Object.values(details).join(' ');
        }
        return String(details);
    }

    async function request(path, options) {
        const config = options || {};
        const headers = Object.assign({}, config.headers || {});
        const hasBody = config.body !== undefined && config.body !== null;
        if (hasBody) headers['Content-Type'] = 'application/json';

        let response;
        try {
            response = await fetch(resolveBaseUrl() + path, {
                method: config.method || 'GET',
                headers: headers,
                body: hasBody ? JSON.stringify(config.body) : undefined,
                credentials: 'include'
            });
        } catch (error) {
            throw new ApiError(0, 'Unable to reach the WanderWay server. Please check that the backend is running.');
        }

        let payload;
        try {
            payload = await response.json();
        } catch (error) {
            throw new ApiError(response.status, 'The server returned an unexpected response.');
        }

        if (!response.ok) {
            const apiMessage = payload && payload.error && payload.error.message;
            let message = apiMessage || 'The request could not be completed.';
            const details = friendlyDetails(payload && payload.error && payload.error.details);
            if (details) message += ' ' + details;
            throw new ApiError(response.status, message, payload && payload.error && payload.error.details);
        }

        return payload.data;
    }

    function post(path, body, options) {
        return request(path, Object.assign({ method: 'POST', body: body }, options || {}));
    }

    function put(path, body, options) {
        return request(path, Object.assign({ method: 'PUT', body: body }, options || {}));
    }

    function del(path, options) {
        return request(path, Object.assign({ method: 'DELETE' }, options || {}));
    }

    function withQuery(path, params) {
        const query = new URLSearchParams();
        Object.keys(params || {}).forEach(function (key) {
            if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
                query.append(key, params[key]);
            }
        });
        const string = query.toString();
        return string ? path + '?' + string : path;
    }

    const api = {
        baseUrl: resolveBaseUrl,
        request: request,
        ApiError: ApiError,
        auth: {
            signup: function (data) { return post('/auth/signup', data); },
            login: function (data) { return post('/auth/login', data); },
            logout: function () { return post('/auth/logout'); },
            me: function () { return request('/auth/me'); }
        },
        profile: {
            get: function () { return request('/profile'); },
            update: function (data) { return put('/profile', data); }
        },
        planner: {
            generate: function (data) { return post('/planner/generate', data); }
        },
        trips: {
            list: function () { return request('/trips'); },
            get: function (id) { return request('/trips/' + encodeURIComponent(id)); },
            save: function (data) { return post('/trips', data); },
            remove: function (id) { return del('/trips/' + encodeURIComponent(id)); }
        },
        wishlist: {
            list: function () { return request('/wishlist'); },
            add: function (data) { return post('/wishlist', data); },
            remove: function (id) { return del('/wishlist/' + encodeURIComponent(id)); },
            removeByDestination: function (destination) {
                return del(withQuery('/wishlist', { destination: destination }));
            }
        },
        contact: {
            send: function (data) { return post('/contact', data); }
        },
        feedback: {
            list: function () { return request('/feedback'); },
            submit: function (data) { return post('/feedback', data); }
        },
        flights: {
            search: function (params) { return request(withQuery('/enquiries/flights/search', params)); },
            enquire: function (data) { return post('/enquiries/flights/enquiries', data); }
        },
        stays: {
            search: function (params) { return request(withQuery('/enquiries/stays/search', params)); },
            enquire: function (data) { return post('/enquiries/stays/enquiries', data); }
        },
        enquiries: {
            guide: function (data) { return post('/enquiries/guides/enquiries', data); }
        },
        helpers: {
            formatError: function (error) {
                if (error instanceof ApiError && error.status === 0) return error.message;
                if (error && error.message) return error.message;
                return 'Something went wrong. Please try again.';
            },
            setMessage: function (element, message, isError) {
                if (!element) return;
                element.textContent = message || '';
                element.style.color = isError ? '#b3261e' : '#2e7d32';
            },
            submitGuard: function () {
                let busy = false;
                return {
                    begin: function () {
                        if (busy) return false;
                        busy = true;
                        return true;
                    },
                    end: function () { busy = false; }
                };
            }
        }
    };

    global.WanderWayAPI = api;
})(window);
