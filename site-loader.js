const siteLoader = document.querySelector("#site-loader");

if (siteLoader) {
    const minimumDisplayTime = 450;
    const startedAt = performance.now();

    const hideSiteLoader = () => {
        const remainingTime = Math.max(0, minimumDisplayTime - (performance.now() - startedAt));

        window.setTimeout(() => {
            siteLoader.classList.add("is-hidden");
            siteLoader.setAttribute("aria-hidden", "true");
            document.body.removeAttribute("aria-busy");
            window.setTimeout(() => siteLoader.remove(), 400);
        }, remainingTime);
    };

    if (document.readyState === "complete") {
        hideSiteLoader();
    } else {
        window.addEventListener("load", hideSiteLoader, { once: true });
    }
}
