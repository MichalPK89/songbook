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


//Load fresh data and overwrite cache
self.addEventListener("message", event => {

    if (!event.data || event.data.type !== "REFRESH_LIST")
        return;

    const book = event.data.book;

    event.waitUntil((async () => {

        try {

            console.log("Refreshing song list:", book);

            const listUrl = new URL(
                `${book}/json/list.json`,
                self.registration.scope
            );

            // Download directly from the server
            const response = await fetch(listUrl, {
                cache: "no-store"
            });

            if (!response.ok) {
                throw new Error("Cannot download list.json");
            }

            // Open existing cache
            const cache = await caches.open(
                `songbook-${book}-v1`
            );

            // Overwrite old list.json
            await cache.put(listUrl.href, response);

            console.log("List of Songs was succesfully updated");

            event.source.postMessage({
                type: "REFRESH_LIST_FINISHED",
                book: book
            });

        }
        catch (error) {

            console.error("REFRESH ERROR:", error);

            event.source.postMessage({
                type: "REFRESH_LIST_FAILED",
                message: error.message
            });

        }

    })());

});

