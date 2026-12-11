/* 1. INSTALL */
self.addEventListener("install", event => {

    console.log("SW: install");

    self.skipWaiting(); // okamžitá aktivácia

});

/* 2. ACTIVATE */
self.addEventListener("activate", event => {

    console.log("SW: activate");

    event.waitUntil(
        clients.claim() // okamžite preberie kontrolu nad stránkami
    );

});


/* 3. FETCH (tvoja logika, zachovaná) */
self.addEventListener("fetch", event => {

    console.log("FETCH:", event.request.url);

    console.log(
    "MODE:",
    event.request.mode,
    "URL:",
    event.request.url
    );
    
    const url = new URL(event.request.url);



    // INDEX PAGE - network first, cache fallback
    // Applies only to individual songbook index pages.
    const pageMatch = url.pathname.match(
        /\/songbook\/([^/]+)\/(?:index\.html)?$/
    );

    if (pageMatch) {

        const book = pageMatch[1];
        const cacheName = `songbook-${book}-v1`;
        const cacheKey = new URL(
            `${book}/index.html`,
            self.registration.scope
        );

        event.respondWith((async () => {

            const cache = await caches.open(cacheName);

            try {

                const response = await fetch(event.request);

                if (response.ok) {
                    console.log("INDEX PAGE FROM NETWORK");
                    await cache.put(cacheKey, response.clone());
                }

                return response;

            } catch (error) {

                console.log("INDEX PAGE NETWORK FAILED - USING CACHE");

                const cached = await cache.match(cacheKey);

                if (cached) {
                    return cached;
                }

                throw error;
            }

        })());

        return;
    }


    // LIST JSON - network first, but only when requested by index page
    const listMatch = url.pathname.match(
        /\/songbook\/([^/]+)\/json\/list\.json$/
    );

    if (listMatch) {

        const book = listMatch[1];

        event.respondWith((async () => {

            // Identify the page that requested the JSON
            const client = event.clientId
                ? await self.clients.get(event.clientId)
                : null;

            const clientPath = client
                ? new URL(client.url).pathname
                : "";

            const isIndexPage =
                clientPath.endsWith(`/${book}/`) ||
                clientPath.endsWith(`/${book}/index.html`);

            // Other pages retain the original cache-first behavior
            if (!isIndexPage) {
                const cached = await caches.match(event.request);

                if (cached) return cached;

                return fetch(event.request);
            }

            const cache = await caches.open(`songbook-${book}-v1`);

            try {

                const response = await fetch(event.request);

                if (response.ok) {
                    console.log("SONG LIST FROM NETWORK");
                    await cache.put(event.request, response.clone());
                }

                return response;

            } catch (error) {

                console.log("SONG LIST NETWORK FAILED - USING CACHE");

                const cached = await cache.match(event.request);

                if (cached) return cached;

                throw error;
            }

        })());

        return;
    }


    
    // navigácia na songs.html?id=...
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


    // ostatné súbory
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

self.addEventListener("message", async event => {

    if (!event.data || event.data.type !== "DOWNLOAD_OFFLINE")
        return;

    const book = event.data.book;

    try {

        console.log("Downloading:", book);

        const response = await fetch(`${book}/json/list.json`);
        const songs = await response.json();

        let files = [
            `${book}/index.html`,
            `${book}/songs.html`,
            `${book}/json/list.json`,
            "css/style.css",
            "css/index.css",
            "js/index.js",
            "js/songbook.js",
            "spevniky.html"
        ];

        for (const song in songs) {
            files.push(`${book}/songs/${song}.txt`);
        }

        console.log(files);

        const cache = await caches.open(`songbook-${book}-v1`);

        await cache.addAll(files);

        console.log("Offline cache saved.");

        const clientsList = await self.clients.matchAll();

        for (const client of clientsList) {
        client.postMessage({
            type: "DOWNLOAD_FINISHED",
            book: book
        });
}

    }
    catch (err) {

        console.error("DOWNLOAD ERROR:", err);

    }

});
