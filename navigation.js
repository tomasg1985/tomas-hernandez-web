const navigationToggle = document.querySelector(".nav-toggle");
const primaryNavigation = document.querySelector("#primary-navigation");

const THEME_STORAGE_KEY = "portfolio-theme";
const themeQuery = window.matchMedia("(prefers-color-scheme: dark)");

function getInitialTheme() {
    try {
        const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
    } catch (error) {}
    return themeQuery.matches ? "dark" : "light";
}

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document.querySelectorAll(".logo-header[data-logo-light][data-logo-dark]").forEach((logo) => {
        logo.src = theme === "dark" ? logo.dataset.logoDark : logo.dataset.logoLight;
    });
    document.querySelectorAll("[data-theme-button]").forEach((button) => {
        const isDark = theme === "dark";
        button.setAttribute("aria-pressed", String(isDark));
        button.setAttribute("aria-label", isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
        button.title = isDark ? "Modo claro" : "Modo oscuro";
        button.innerHTML = isDark
            ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>'
            : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/></svg>';
    });
}

applyTheme(getInitialTheme());

document.addEventListener("DOMContentLoaded", () => {
    const navbar = document.querySelector(".navbar-main");
    const primaryNavigation = document.querySelector("#primary-navigation");
    if (navbar && primaryNavigation && !document.querySelector(".site-theme-switch")) {
        const themeControl = document.createElement("div");
        themeControl.className = "theme-switch site-theme-switch";
        themeControl.setAttribute("role", "group");
        themeControl.setAttribute("aria-label", "Tema");

        const themeButton = document.createElement("button");
        themeButton.type = "button";
        themeButton.dataset.themeButton = "";
        themeButton.className = "theme-toggle";
        themeControl.append(themeButton);
        primaryNavigation.append(themeControl);
    }

    applyTheme(document.documentElement.dataset.theme);

    document.querySelectorAll("[data-theme-button]").forEach((button) => {
        button.addEventListener("click", () => {
            const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
            try { localStorage.setItem(THEME_STORAGE_KEY, nextTheme); } catch (error) {}
            applyTheme(nextTheme);
        });
    });
});

if (navigationToggle && primaryNavigation) {
    const setMenuOpen = (isOpen) => {
        navigationToggle.setAttribute("aria-expanded", String(isOpen));
        navigationToggle.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
        primaryNavigation.classList.toggle("is-open", isOpen);
        document.body.classList.toggle("menu-open", isOpen);
    };

    navigationToggle.addEventListener("click", () => {
        const isOpen = navigationToggle.getAttribute("aria-expanded") === "true";
        setMenuOpen(!isOpen);

        if (!isOpen) {
            const firstLink = primaryNavigation.querySelector("a");
            if (firstLink) firstLink.focus();
        }
    });

    primaryNavigation.addEventListener("click", (event) => {
        if (event.target instanceof Element && event.target.closest("a")) {
            setMenuOpen(false);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && navigationToggle.getAttribute("aria-expanded") === "true") {
            setMenuOpen(false);
            navigationToggle.focus();
        }
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 992 && navigationToggle.getAttribute("aria-expanded") === "true") {
            setMenuOpen(false);
        }
    });
}

const whatsappButton = document.createElement('a');
whatsappButton.id = 'floating-whatsapp-button';
whatsappButton.className = 'floating-whatsapp-button';
whatsappButton.href = 'https://wa.me/541164782619';
whatsappButton.target = '_blank';
whatsappButton.rel = 'noopener noreferrer';
whatsappButton.setAttribute('aria-label', 'Contactar por WhatsApp');
whatsappButton.title = 'Contactar por WhatsApp';
whatsappButton.innerHTML = `
    <img src="./assets/icons/whatsapp-01.png">
`;
document.body.append(whatsappButton);
