const certificationDetails = document.getElementById('details-conainer');
const detailStatus = document.getElementById('details-status');
const detailsContent = document.getElementById('details-content');

let currentCertification = null;

/* ---------- Utilidades ---------- */

function getCurrentLang() {
    return window.i18n?.getLang() || 'es';
}

function escapeHTML(value = '') {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function showStatus(message) {
    detailStatus.textContent = message;
    detailStatus.hidden = false;
    detailsContent.innerHTML = '';
}

function getCertificationId() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id') || localStorage.getItem('selectedCertificationId');
}

/* ---------- Render ---------- */

function renderCertificationDetails(certification) {
    const lang = getCurrentLang();
    const details = certification.details;

    // Certificados que todavía no tienen datos de detalle cargados
    if (!details || !details.cover) {
        showStatus('Los detalles de este certificado todavía no están disponibles.');
        return;
    }

    const text = details.i18n?.[lang] ?? details.i18n?.es ?? {};
    const gallery = (details.gallery ?? []).filter(Boolean);
    const areas = details.areas ?? [];
    const images = [details.cover, ...gallery];
    const hasGallery = images.length > 1;
    const endDate = details.end_date || text.end_fallback || '--';
    const title = certification.i18n?.[lang]?.title ?? certification.title;

    detailStatus.hidden = true;
    document.title = `${title} | Certificaciones`;

    detailsContent.innerHTML = `
        <div class="certrificate-showcase">
            <div class="certificate-viewer">
                ${images.length > 1 ? `
                    <button class="certificate-arrow certificate-arrow-prev" type="button" aria-label="Imagen anterior">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
                    </button>` : ''}
                <img class="main-certificate" id="main-certificate-image"
                    src="${escapeHTML(images[0])}" alt="${escapeHTML(title)}">
                ${images.length > 1 ? `
                    <button class="certificate-arrow certificate-arrow-next" type="button" aria-label="Imagen siguiente">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
                    </button>` : ''}
            </div>

            ${hasGallery ? `
                <div class="certificate-dots" role="tablist" aria-label="Imágenes del certificado">
                    ${images.map((_, i) => `
                        <button class="certificate-dot${i === 0 ? ' is-active' : ''}" type="button"
                                data-index="${i}" aria-label="Ver imagen ${i + 1}"></button>
                    `).join('')}
                </div>` : ''}
            ${hasGallery ? `
            <div class="gallery-showcase">
                ${images.map((src, i) => `
                    <img class="main-certificate gallery-thumb${i === 0 ? ' is-active' : ''}"
                        data-index="${i}" src="${escapeHTML(src)}"
                        alt="${escapeHTML(title)} ${i + 1}" loading="lazy">
                `).join('')}
            </div>`:''}
        </div>

        <div class="certrificate-technical-review">
            <div class="tecnical-section">
                <img class="tech-review-image" src="./assets/icons/calendar.png" alt="">
                <div class="tecnical-content">
                    <p class="tecnical-title">${escapeHTML(text.duration_label)}</p>
                    <p class="duration-time">${escapeHTML(details.duration_value)}</p>
                    <p class="program-description">${escapeHTML(text.duration_description)}</p>
                    <div class="duration-dates-container">
                        <p class="start-date">${escapeHTML(text.start_label)} ${escapeHTML(details.start_date)}</p>
                        <p class="end-date">${escapeHTML(text.end_label)} ${escapeHTML(endDate)}</p>
                    </div>
                </div>
            </div>

            <h3 class="certificate-headline">${escapeHTML(text.headline)}</h3>
            <h3 class="certificate-program-description-title">${escapeHTML(text.topics_title)}</h3>

            ${areas.map(area => {
                const a = area[lang] ?? area.es ?? {};
                return `
                <div class="tecnical-section">
                    <img class="tech-review-image" src="${escapeHTML(area.icon)}" alt="">
                    <div class="tecnical-content">
                        <p class="tecnical-title">${escapeHTML(text.area_label)}</p>
                        <p class="area-title">${escapeHTML(a.title)}</p>
                        <p class="program-description">${escapeHTML(a.description)}</p>
                    </div>
                </div>`;
            }).join('')}
        </div>
    `;

    // Click en una miniatura -> la muestra como imagen principal
    let currentIndex = 0;
    const mainImage = document.getElementById('main-certificate-image');
    const dots = detailsContent.querySelectorAll('.certificate-dot');
    const thumbs = detailsContent.querySelectorAll('.gallery-thumb');

    function showImage(index) {
        currentIndex = (index + images.length) % images.length; // vuelve al inicio/final
        mainImage.src = images[currentIndex];
        mainImage.alt = `${title} ${currentIndex + 1}`;

        dots.forEach((dot, i) => dot.classList.toggle('is-active', i === currentIndex));
        thumbs.forEach((thumb, i) => thumb.classList.toggle('is-active', i === currentIndex));
    }

    detailsContent.querySelector('.certificate-arrow-prev')
        ?.addEventListener('click', () => showImage(currentIndex - 1));
    detailsContent.querySelector('.certificate-arrow-next')
        ?.addEventListener('click', () => showImage(currentIndex + 1));

    dots.forEach(dot => dot.addEventListener('click', () => showImage(Number(dot.dataset.index))));
    thumbs.forEach(thumb => thumb.addEventListener('click', () => showImage(Number(thumb.dataset.index))));
}

/* ---------- Carga de datos ---------- */

async function obtainCertificatesDetails() {
    if (!certificationDetails) {
        console.error('No se encontró el contenedor de detalles del certificado.');
        return;
    }

    const id = getCertificationId();
    if (!id) {
        showStatus('No se indicó qué certificado mostrar.');
        return;
    }

    try {
        const response = await fetch('certifications.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const certifications = await response.json();

        currentCertification = certifications.find(c => String(c.id) === String(id));
        if (!currentCertification) {
            showStatus('No se encontró el certificado solicitado.');
            return;
        }

        renderCertificationDetails(currentCertification);
    } catch (error) {
        console.error('Error al cargar el detalle del certificado:', error);
        showStatus('No se pudo cargar el certificado. Intentá nuevamente.');
    }
}

/* ---------- Eventos ---------- */

// Re-renderiza al cambiar ES/EN (i18n.js debe disparar 'languagechange')
window.addEventListener('languagechange', () => {
    if (currentCertification) renderCertificationDetails(currentCertification);
});

obtainCertificatesDetails();