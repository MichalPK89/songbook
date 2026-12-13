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


self.addEventListener("message", event => {

    if (!event.data || event.data.type !== "DOWNLOAD_OFFLINE")
        return;

    const book = event.data.book;

    event.waitUntil((async () => {

        try {

            console.log("Downloading:", book);

            if (!["moderne", "krestanske"].includes(book)) {
                throw new Error("Unknown songbook: " + book);
            }

            const base = self.registration.scope;

            // Download the latest song list
            const listUrl = new URL(
                `${book}/json/list.json`,
                base
            );

            const response = await fetch(listUrl, {
                cache: "no-store"
            });
            
            if (!response.ok) {
                throw new Error("Cannot download list.json: " + response.status);
            }
            
            // Clone response BEFORE reading its JSON
            const listResponse = response.clone();
            
            const songs = await response.json();

            const files = [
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

            // Fetch all files before updating the cache
            const downloaded = [];

            for (const file of files) {

                const fileUrl = new URL(file, base);

                const fileResponse = file === `${book}/json/list.json`
                    ? response
                    : await fetch(fileUrl, { cache: "no-store" });

                if (!fileResponse.ok) {
                    throw new Error(
                        `Failed to download ${file}: ${fileResponse.status}`
                    );
                }

                downloaded.push({
                    url: fileUrl.href,
                    response: fileResponse
                });

                console.log("Downloaded:", file);
            }

            // Update existing cache only after all downloads succeed
            const cache = await caches.open(
                `songbook-${book}-v1`
            );

            for (const file of downloaded) {
                await cache.put(file.url, file.response);
            }

            console.log("Offline cache saved:", book);

            event.source?.postMessage({
                type: "DOWNLOAD_FINISHED",
                book: book
            });

        }
        catch (err) {

            console.error("DOWNLOAD ERROR:", err);

            event.source?.postMessage({
                type: "DOWNLOAD_FAILED",
                book: book,
                message: err.message
            });

        }

    })());

});

