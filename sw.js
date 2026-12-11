
self.addEventListener("fetch", event => {

    console.log("FETCH:", event.request.url);

    const url = new URL(event.request.url);

    // Identify a songbook index page:
    // /songbook/moderne/
    // /songbook/moderne/index.html
    const indexMatch = url.pathname.match(
        /^\/songbook\/([^/]+)\/(?:index\.html)?$/
    );

    // INDEX PAGE - NETWORK FIRST
    if (indexMatch) {

        const book = indexMatch[1];
        const cacheName = `songbook-${book}-v1`;

        const cacheKey = new URL(
            `${book}/index.html`,
            self.registration.scope
        ).href;

        event.respondWith((async () => {

            const cache = await caches.open(cacheName);

            try {

                // Avoid using the browser's HTTP cache
                const response = await fetch(
                    new Request(event.request, { cache: "no-store" })
                );

                if (response.ok) {
                    await cache.put(cacheKey, response.clone());
                    console.log("INDEX FROM NETWORK - CACHE UPDATED");
                }

                return response;

            } catch (error) {

                console.log("INDEX OFFLINE - USING CACHE");

                const cached = await cache.match(cacheKey);

                if (cached) return cached;

                throw error;
            }

        })());

        return;
    }


    // SONG LIST JSON - NETWORK FIRST
    const listMatch = url.pathname.match(
        /^\/songbook\/([^/]+)\/json\/list\.json$/
    );

    if (listMatch) {

        const book = listMatch[1];
        const cacheName = `songbook-${book}-v1`;

        event.respondWith((async () => {

            const cache = await caches.open(cacheName);

            try {

                const response = await fetch(
                    new Request(event.request, { cache: "no-store" })
                );

                if (response.ok) {
                    await cache.put(event.request, response.clone());
                    console.log("LIST JSON FROM NETWORK - CACHE UPDATED");
                }

                return response;

            } catch (error) {

                console.log("LIST JSON OFFLINE - USING CACHE");

                const cached = await cache.match(event.request);

                if (cached) return cached;

                throw error;
            }

        })());

        return;
    }


    // SONGS.HTML?ID=... - EXISTING CACHE-FIRST BEHAVIOR
    if (url.pathname.endsWith("/songs.html")) {

        event.respondWith(
            caches.match(event.request.url.split("?")[0])
                .then(response => {

                    if (response) {
                        console.log("SONGS FROM CACHE");
                        return response;
                    }

                    console.log("SONGS FROM NETWORK");
                    return fetch(event.request);

                })
        );

        return;
    }


    // ALL OTHER FILES - EXISTING CACHE-FIRST BEHAVIOR
    event.respondWith(

        caches.match(event.request)

            .then(response => {

                if (response) {
                    return response;
                }

                return fetch(event.request);

            })

    );

});
