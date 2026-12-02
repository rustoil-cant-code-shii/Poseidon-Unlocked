console.log("Poseidon: proxy.js loaded.");

import EpoxyTransport from "/epoxy/index.mjs";

console.log("Poseidon: epoxy transport imported.");

async function getServiceWorker() {
    console.log("Poseidon: registering service worker...");
    const registration = await navigator.serviceWorker.register("/sw.js");
    console.log("Poseidon: service worker registered, waiting for ready...");
    await navigator.serviceWorker.ready;
    console.log("Poseidon: service worker ready.");
    return navigator.serviceWorker.controller ?? registration.active;
}

try {
    const { Controller } = $scramjetController;

    const wispUrl =
    (location.protocol === "https:" ? "wss://" : "ws://") +
    location.host +
    "/wisp/";

    const serviceworker = await getServiceWorker();
    console.log("Poseidon: got service worker, creating controller...");

    const controller = new Controller({
        serviceworker,
        transport: new EpoxyTransport({ wisp: wispUrl })
    });

    console.log("Poseidon: controller created, waiting for it...");
    await controller.wait();

    window.poseidonProxy = {
        controller,
        createFrame(iframe) {
            return controller.createFrame(iframe);
        }
    };

    console.log("Poseidon: Scramjet controller ready.");
    window.dispatchEvent(new Event("poseidon-proxy-ready"));
} catch (error) {
    console.error("Poseidon: Scramjet failed to start.", error);
    window.poseidonProxyError = error;
}
