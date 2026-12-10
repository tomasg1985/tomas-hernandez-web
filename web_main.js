const projectSections = {
    web: document.getElementById('web-projects'),
    ecommerce: document.getElementById('ecommerce-projects'),
    landings: document.getElementById('landings-projects'),
    software: document.getElementById('software-projects'),
    uxui: document.getElementById('uxui-projects'),
    ai: document.getElementById('ai-projects')
};

const searchInput = document.getElementById('project-search-input');
const keywordSearchInput = document.getElementById('keyword-search-input');
const showAllProjectsButton = document.getElementById('show-all-projects');
const popularityFilter = document.querySelector('.popularity');
const technologyFilter = document.querySelector('.tech-stack');

let allProjects = [];
const expandedProjectSections = new Set();

function getCurrentLang() {
    return window.i18n?.getLang() || 'es';
}

function t(key, fallback = '') {
    const val = window.i18n?.t(key);
    return val && val !== key ? val : fallback;
}

function getLocalizedValue(item, field, fallback = '') {
    const lang = getCurrentLang();
    return (
        item?.i18n?.[lang]?.[field] ??
        item?.[field] ??
        item?.i18n?.es?.[field] ??
        fallback
    );
}

function shouldShowCondition(project) {
    const visibility = project?.show_condition;
    if (visibility === undefined || visibility === null) return true;
    return visibility === true
        || (typeof visibility === 'string' && visibility.toLowerCase() === 'true');
}

function initializeProjectSectionReveal() {
    const main = document.querySelector('.portfolio-showcase-main-info');
    const buttonContainer = main?.querySelector('.view-more-container');
    const button = buttonContainer?.querySelector('.view-more-btn');
    const rows = Array.from(main?.querySelectorAll('.work-showcase-gallery') || [])
        .map(gallery => [gallery.previousElementSibling, gallery, gallery.nextElementSibling])
        .filter(row => row[0]?.querySelector('.showcase-container')
            && row[2]?.classList.contains('project-section-more'));
    const hiddenRows = rows.slice(4);

    if (!buttonContainer || !button || hiddenRows.length === 0) {
        if (buttonContainer) buttonContainer.hidden = true;
        return;
    }

    hiddenRows.flat().forEach(element => {
        element.hidden = true;
    });

    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
        const isExpanded = button.getAttribute('aria-expanded') === 'true';
        hiddenRows.flat().forEach(element => {
            element.hidden = isExpanded;
        });
        button.setAttribute('aria-expanded', String(!isExpanded));
        button.childNodes[0].textContent = isExpanded
            ? t('nav.view_more', 'Ver más')
            : t('nav.view_less', 'Ver menos');
    });
}

initializeProjectSectionReveal();

const sectionRevealControl = document.querySelector('.view-more-container');
let sectionRevealHiddenBeforeFiltering = null;

function getInitialProjectLimit() {
    if (window.matchMedia('(max-width: 992px)').matches) return 2;
    if (window.matchMedia('(max-width: 1200px)').matches) return 3;
    if (window.matchMedia('(max-width: 1500px)').matches) return 4;
    return 5;
}

let renderedInitialProjectLimit = getInitialProjectLimit();

function normalizeSearchText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function updateMoreProjectsControl(section, projectCount) {
    const control = document.querySelector(
        `.view-more-link[data-project-section="${section}"]`
    );
    if (!control) {
        return;
    }

    const initialProjectLimit = getInitialProjectLimit();
    const hiddenCount = Math.max(projectCount - initialProjectLimit, 0);
    const isExpanded = hiddenCount > 0 && expandedProjectSections.has(section);
    control.dataset.hiddenCount = String(hiddenCount);
    control.textContent = isExpanded
        ? t('nav.view_less_projects', 'ver menos proyectos')
        : `${t('nav.view_more_projects', 'ver mas proyectos')} (${hiddenCount})`;
    control.setAttribute('aria-expanded', String(isExpanded));
    control.classList.toggle('is-disabled', hiddenCount === 0 && !isExpanded);
}

function updateProjectCarouselButtons(carousel) {
    const track = carousel.querySelector('.showcase-cards-container');
    const previousButton = carousel.querySelector('.project-carousel-arrow-prev');
    const nextButton = carousel.querySelector('.project-carousel-arrow-next');
    const maxScrollLeft = track.scrollWidth - track.clientWidth;

    previousButton.disabled = track.scrollLeft <= 1;
    nextButton.disabled = track.scrollLeft >= maxScrollLeft - 1;
}

function initializeProjectCarousel(projectsShowcase) {
    const carousel = projectsShowcase.querySelector('.project-section-carousel.has-arrows');
    if (!carousel) {
        return;
    }

    const track = carousel.querySelector('.showcase-cards-container');
    const previousButton = carousel.querySelector('.project-carousel-arrow-prev');
    const nextButton = carousel.querySelector('.project-carousel-arrow-next');

    previousButton.addEventListener('click', () => {
        track.scrollBy({ left: -track.clientWidth, behavior: 'smooth' });
    });
    nextButton.addEventListener('click', () => {
        track.scrollBy({ left: track.clientWidth, behavior: 'smooth' });
    });
    track.addEventListener('scroll', () => {
        window.requestAnimationFrame(() => updateProjectCarouselButtons(carousel));
    }, { passive: true });
    updateProjectCarouselButtons(carousel);
}

function showProjectCards(projects, section, showEmptyMessage) {
    const projectsShowcase = projectSections[section];

    if (!projectsShowcase) {
        throw new Error(`No se encontró la sección para los proyectos: ${section}`);
    }

    updateMoreProjectsControl(section, projects.length);

    if (projects.length === 0) {
        projectsShowcase.innerHTML = showEmptyMessage
            ? `<p>${t('nav.no_projects_found', 'No se encontraron proyectos.')}</p>`
            : '';
        return;
    }

    const initialProjectLimit = getInitialProjectLimit();
    const isExpanded = projects.length > initialProjectLimit && expandedProjectSections.has(section);
    projectsShowcase.innerHTML = `
        <div class="project-section-carousel${projects.length > 1 ? ' has-arrows' : ''}${isExpanded ? ' is-expanded' : ''}">
            ${projects.length > 1 ? `
                <button class="project-carousel-arrow project-carousel-arrow-prev" type="button" aria-label="${t('nav.prev_project', 'Proyecto anterior')}">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg>
                </button>
            ` : ''}
            <div class="showcase-cards-container">
            ${projects.map((project, index) => {
                const rating = projectRatings.getSummary(project, 'web');
                const ratingLabel = projectRatings.formatAverage(rating.average);
                const ratingCount = projectRatings.getCountLabel(rating.count);
                const ratingScope = rating.synced
                    ? t('nav.rating_global', 'global')
                    : t('nav.rating_local', 'local');
                const pluralSuffix = rating.count === 1 ? '' : (getCurrentLang() === 'en' ? 's' : 'es');
                const localCountLabel = `${ratingCount} ${ratingScope}${pluralSuffix}`;
                const localizedTag = getLocalizedValue(project, 'project_tag');
                const localizedCondition = getLocalizedValue(project, 'condition');
                const conditionHtml = shouldShowCondition(project)
                    ? `<p class="new-tag ${portfolioFilters.getConditionClass(localizedCondition)}">${localizedCondition}</p>`
                    : '';
                const localizedTitle = getLocalizedValue(project, 'title');
                const localizedDescription = getLocalizedValue(project, 'description');
                const localizedPublished = getLocalizedValue(project, 'published');
                const localizedTechTags = getLocalizedValue(project, 'tech_tags', project.tech_tags);

                return `
            <div class="card${index >= initialProjectLimit ? ' project-card-overflow' : ''}">
                <div class="rate-condition-container">
                    <div class="condition-tag">
                        <p class="category">${localizedTag}</p>
                        ${conditionHtml}
                    </div>
                    <div class="rating">
                        <p class="rating-stars">
                            <span class="rating-score">${ratingLabel}</span>
                            <span class="stars" aria-hidden="true">${projectRatings.getStarsHtml(rating.average)}</span>
                        </p>
                        <p class="rating-count">${localCountLabel}</p>
                    </div>
                </div>

                <div class="project-main-card-content">
                    <h4 class="project-main-title">${localizedTitle}</h4>
                    <p class="project-main-description">${localizedDescription}</p>
                </div>

                <div class="languages-tag-container">
                    ${(Array.isArray(localizedTechTags) ? localizedTechTags : []).map(tag => `<span class="language-tag">${tag}</span>`).join('')}
                </div>

                <div class="card-footer">
                    <p class="card-published">${localizedPublished}</p>
                    <button class="project-like-button card-project-like" type="button" aria-label="${t('nav.like_project_aria', 'Me gusta este proyecto')}" aria-pressed="false">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z"/></svg>
                        <span data-project-like-label>${t('nav.like_label', 'Me gusta')}</span>
                        <span class="project-like-count" data-project-like-count>0</span>
                    </button>
                    <div class="card-actions">
                        <a class="project-details-link" href="portfolio-details.html?id=${encodeURIComponent(project.id)}&type=web&section=${encodeURIComponent(project.section)}" data-project-id="${project.id}" data-portfolio-type="web" data-project-section="${project.section}">
                            <button class="preview-link" type="button">${t('nav.view_details', 'Ver detalles')}</button>
                        </a>
                        <a href="${project.view_project}" target="_blank" rel="noopener noreferrer">
                            <button class="github-link" type="button">${t('nav.view_more_btn', 'Ver más')}<svg class="view-more-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></button>
                        </a>
                    </div>
                </div>
            </div>
            `;
            }).join('')}
            </div>
            ${projects.length > 1 ? `
                <button class="project-carousel-arrow project-carousel-arrow-next" type="button" aria-label="${t('nav.next_project', 'Proyecto siguiente')}">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"></path></svg>
                </button>
            ` : ''}
        </div>
    `;

    projectsShowcase.querySelectorAll('.card-project-like').forEach((button, index) => {
        projectLikes.bindButton(button, projects[index], 'web');
    });

    projectsShowcase.querySelectorAll('.project-details-link').forEach(link => {
        link.addEventListener('click', () => {
            localStorage.setItem('selectedProjectId', link.dataset.projectId);
            localStorage.setItem('selectedPortfolioType', link.dataset.portfolioType);
            localStorage.setItem('selectedProjectSection', link.dataset.projectSection);
        });
    });

    initializeProjectCarousel(projectsShowcase);
}

// Renderizado de las tarjetas de proyectos de acuerdo a las busquedas en los inputs
function renderProjects() {
    const projectTerm = normalizeSearchText(searchInput.value);
    const keywordTerm = normalizeSearchText(keywordSearchInput.value);
    const popularity = popularityFilter.value;
    const technology = technologyFilter.value;
    const hasActiveFilters = Boolean(
        projectTerm
        || keywordTerm
        || popularity !== 'default'
        || technology !== 'default'
    );
    const visibleProjects = allProjects.filter(project => {
        const localizedTitle = getLocalizedValue(project, 'title');
        const localizedDescription = getLocalizedValue(project, 'description');
        const localizedTag = getLocalizedValue(project, 'project_tag');
        const localizedCondition = getLocalizedValue(project, 'condition');
        const localizedPublished = getLocalizedValue(project, 'published');
        const localizedKeywords = getLocalizedValue(project, 'keywords', project.keywords);
        const localizedTechTags = getLocalizedValue(project, 'tech_tags', project.tech_tags);

        const searchableText = normalizeSearchText([
            project.title,
            localizedTitle,
            project.description,
            localizedDescription,
            project.project_tag,
            localizedTag,
            project.condition,
            localizedCondition,
            project.published,
            localizedPublished,
            project.section,
            ...(Array.isArray(localizedKeywords) ? localizedKeywords : []),
            ...(Array.isArray(localizedTechTags) ? localizedTechTags : [])
        ].join(' '));
        const keywords = normalizeSearchText(
            Array.isArray(localizedKeywords) ? localizedKeywords.join(' ') : ''
        );
        const techTags = [
            ...(Array.isArray(project.tech_tags) ? project.tech_tags : []),
            ...(Array.isArray(localizedTechTags) ? localizedTechTags : [])
        ];

        return (!projectTerm || searchableText.includes(projectTerm))
            && (!keywordTerm || keywords.includes(keywordTerm))
            && window.portfolioFilters.matches(project, {
                popularity,
                technology,
                rating: projectRatings.getSummary(project, 'web').average,
                techTags
            });
    });

    Object.keys(projectSections).forEach(section => {
        const sectionProjects = visibleProjects.filter(project => project.section === section);
        window.portfolioFilters.setSectionVisibility(
            projectSections[section],
            hasActiveFilters ? sectionProjects.length > 0 : null
        );
        showProjectCards(sectionProjects, section, !hasActiveFilters);
    });

    window.portfolioFilters.setEmptyResultsState(
        document.querySelector('.filter-section-container'),
        hasActiveFilters && visibleProjects.length === 0,
        t('nav.no_projects_found', 'No se encontraron proyectos.')
    );

    if (sectionRevealControl) {
        if (hasActiveFilters) {
            if (sectionRevealHiddenBeforeFiltering === null) {
                sectionRevealHiddenBeforeFiltering = sectionRevealControl.hidden;
            }
            sectionRevealControl.hidden = true;
        } else if (sectionRevealHiddenBeforeFiltering !== null) {
            sectionRevealControl.hidden = sectionRevealHiddenBeforeFiltering;
            sectionRevealHiddenBeforeFiltering = null;
        }
    }
}

// Eventos para los inputs de busqueda de campos keywords y busuqeda en tiempo real
searchInput.addEventListener('input', renderProjects);
keywordSearchInput.addEventListener('input', renderProjects);
popularityFilter.addEventListener('change', renderProjects);
technologyFilter.addEventListener('change', renderProjects);

document.querySelectorAll('.view-more-link[data-project-section]').forEach(control => {
    control.addEventListener('click', event => {
        event.preventDefault();
        const section = control.dataset.projectSection;
        const hiddenCount = Number(control.dataset.hiddenCount || 0);

        if (hiddenCount === 0) {
            return;
        }

        if (expandedProjectSections.has(section)) {
            expandedProjectSections.delete(section);
        } else {
            expandedProjectSections.add(section);
        }
        renderProjects();
    });
});

window.addEventListener('resize', () => {
    const nextInitialProjectLimit = getInitialProjectLimit();
    if (nextInitialProjectLimit !== renderedInitialProjectLimit) {
        renderedInitialProjectLimit = nextInitialProjectLimit;
        renderProjects();
    }
    document.querySelectorAll('.project-section-carousel.has-arrows').forEach(updateProjectCarouselButtons);
});

window.addEventListener('languagechange', () => {
    if (allProjects.length) {
        renderProjects();
    }
});

showAllProjectsButton.addEventListener('click', () => {
    searchInput.value = '';
    keywordSearchInput.value = '';
    popularityFilter.value = 'default';
    technologyFilter.value = 'default';
    renderProjects();
});

// Obtener projectos del json local
async function obtainProducts() {
    try {
        const responseLocal = await fetch('web_portfolio.json');
        const localProjects = await responseLocal.json();

        allProjects = [...localProjects];
        window.portfolioFilters.populateTechnologyOptions(technologyFilter, allProjects);
        await projectRatings.loadSummaries(allProjects, 'web');

        renderProjects();
    } catch (error) {
        console.log('Error al cargar los proyectos:', error);
    }
}

obtainProducts();

window.addEventListener('pageshow', async event => {
    if (event.persisted && allProjects.length) {
        await projectRatings.loadSummaries(allProjects, 'web');
        renderProjects();
    }
});

window.addEventListener('storage', event => {
    if (event.key && (
        event.key.startsWith('portfolio-project-ratings-v1:')
        || event.key.startsWith('portfolio-project-likes-v1:')
    )) {
        renderProjects();
    }
});

[
    {
        "id": 1,
        "section": "web",
        "project_tag": "E-Commerce",
        "condition": "Nuevo",
        "rating": "4/5",
        "title": "TechStore",
        "description": "Plataforma de comercio electrónico moderna orientada a la comercialización de...",
        "published": "Publicado: 8 Dic 2026",
        "in_progress": "false",
        "last_updated": "Actualizado: --",
        "update_note": "Actualizado ...",
        "view_project": "https://tomasg1985.github.io/",
        "tech_tags": ["HTML", "CSS", "JAVASCRIPT", "APIREST"],
        "keywords": ["ecommerce", "e-commerce", "tienda online", "tecnologia", "hardware", "api rest", "carrito de compras", "web"],
        "i18n": {
            "es": {
                "project_tag": "E-Commerce",
                "condition": "Nuevo",
                "title": "TechStore",
                "description": "Plataforma de comercio electrónico moderna orientada a la comercialización de...",
                "published": "Publicado: 8 Dic 2026",
                "keywords": ["ecommerce", "e-commerce", "tienda online", "tecnologia", "hardware", "api rest", "carrito de compras", "web"]
            },
            "en": {
                "project_tag": "E-Commerce",
                "condition": "New",
                "title": "TechStore",
                "description": "Modern e-commerce platform focused on selling...",
                "published": "Published: Dec 8, 2026",
                "keywords": ["ecommerce", "e-commerce", "online store", "technology", "hardware", "rest api", "shopping cart", "web"]
            }
        }
    },
    {
        "id": 2,
        "section": "web",
        "project_tag": "E-Commerce",
        "condition": "En espera",
        "rating": "4/5",
        "title": "EduTech",
        "description": "Plataforma de comercio electrónico enfocada a la venta y distribución de textos...",
        "published": "Publicado: ---",
        "in_progress": "false",
        "last_updated": "Actualizado: --",
        "update_note": "Actualizado ...",
        "view_project": "#",
        "tech_tags": ["HTML", "CSS", "JAVASCRIPT"],
        "keywords": ["ecommerce", "e-commerce", "educacion", "libros", "cursos", "tienda online", "web"],
        "i18n": {
            "es": {
                "project_tag": "E-Commerce",
                "condition": "En espera",
                "title": "EduTech",
                "description": "Plataforma de comercio electrónico enfocada a la venta y distribución de textos...",
                "published": "Publicado: ---",
                "keywords": ["ecommerce", "e-commerce", "educacion", "libros", "cursos", "tienda online", "web"]
            },
            "en": {
                "project_tag": "E-Commerce",
                "condition": "On hold",
                "title": "EduTech",
                "description": "E-commerce platform focused on selling and distributing...",
                "published": "Published: ---",
                "keywords": ["ecommerce", "e-commerce", "education", "books", "courses", "online store", "web"]
            }
        }
    },
    {
        "id": 3,
        "section": "web",
        "project_tag": "E-Commerce",
        "condition": "Nuevo",
        "rating": "4/5",
        "title": "De Portones",
        "description": "Sitio web para una empresa argentina dedicada al rubro de la construcción, empresa...",
        "published": "Publicado: 14 Jul 2025",
        "in_progress": "false",
        "last_updated": "Actualizado: --",
        "update_note": "Actualizado ...",
        "view_project": "https://deportones.com/",
        "tech_tags": ["WORDPRESS", "WOOCOMMERCE"],
        "keywords": ["ecommerce", "e-commerce", "woocommerce", "wordpress", "construccion", "portones", "tienda online", "web"],
        "i18n": {
            "es": {
                "project_tag": "E-Commerce",
                "condition": "Nuevo",
                "title": "De Portones",
                "description": "Sitio web para una empresa argentina dedicada al rubro de la construcción, empresa...",
                "published": "Publicado: 14 Jul 2025",
                "keywords": ["ecommerce", "e-commerce", "woocommerce", "wordpress", "construccion", "portones", "tienda online", "web"]
            },
            "en": {
                "project_tag": "E-Commerce",
                "condition": "New",
                "title": "De Portones",
                "description": "Website for an Argentine company in the construction sector...",
                "published": "Published: Jul 14, 2025",
                "keywords": ["ecommerce", "e-commerce", "woocommerce", "wordpress", "construction", "gates", "online store", "web"]
            }
        }
    },
    {
        "id": 4,
        "section": "web",
        "project_tag": "Sitio Web corporativo",
        "condition": "Nuevo",
        "rating": "4/5",
        "title": "Menelmec Solutions",
        "description": "Sitio web corporativo desarrollado para presentar servicios industriales, montaje eléctrico y proyectos...",
        "published": "Publicado: 4 Oct 2025",
        "in_progress": "false",
        "last_updated": "Actualizado: --",
        "update_note": "Actualizado ...",
        "view_project": "https://menelmec.com.ar/",
        "tech_tags": ["WORDPRESS", "ELEMENTOR"],
        "keywords": ["corporativo", "sitio web", "wordpress", "elementor", "industrial", "servicios", "web"],
        "i18n": {
            "es": {
                "project_tag": "Sitio Web corporativo",
                "condition": "Nuevo",
                "title": "Menelmec Solutions",
                "description": "Sitio web corporativo desarrollado para presentar servicios industriales, montaje eléctrico y proyectos...",
                "published": "Publicado: 4 Oct 2025",
                "keywords": ["corporativo", "sitio web", "wordpress", "elementor", "industrial", "servicios", "web"]
            },
            "en": {
                "project_tag": "Corporate Website",
                "condition": "New",
                "title": "Menelmec Solutions",
                "description": "Corporate website built to showcase industrial services, electrical assembly, and projects...",
                "published": "Published: Oct 4, 2025",
                "keywords": ["corporate", "website", "wordpress", "elementor", "industrial", "services", "web"]
            }
        }
    },
    {
        "id": 5,
        "section": "web",
        "project_tag": "Landing Page",
        "condition": "Nuevo",
        "rating": "4/5",
        "title": "Maquinaria Centro",
        "description": "Landing page realizada para dar a conocer los servicios de esta empresa argentina...",
        "published": "Publicado: 23 Ago 2025",
        "in_progress": "false",
        "last_updated": "Actualizado: --",
        "update_note": "Actualizado ...",
        "view_project": "https://maquinariascentro.com.ar/",
        "tech_tags": ["WORDPRESS", "ELEMENTOR"],
        "keywords": ["landing page", "maquinaria", "alquiler", "autoelevadores", "wordpress", "elementor", "web"],
        "i18n": {
            "es": {
                "project_tag": "Landing Page",
                "condition": "Nuevo",
                "title": "Maquinaria Centro",
                "description": "Landing page realizada para dar a conocer los servicios de esta empresa argentina...",
                "published": "Publicado: 23 Ago 2025",
                "keywords": ["landing page", "maquinaria", "alquiler", "autoelevadores", "wordpress", "elementor", "web"]
            },
            "en": {
                "project_tag": "Landing Page",
                "condition": "New",
                "title": "Maquinaria Centro",
                "description": "Landing page created to showcase the services of this Argentine company...",
                "published": "Published: Aug 23, 2025",
                "keywords": ["landing page", "machinery", "rental", "forklifts", "wordpress", "elementor", "web"]
            }
        }
    },
    {
        "id": 6,
        "section": "software",
        "project_tag": "Software as a Service",
        "condition": "En Proceso",
        "rating": "4/5",
        "title": "Medical CMS",
        "description": "Plataforma SaaS orientada inicialmente al mercado argentino para la gestión...",
        "published": "Publicado: --",
        "in_progress": "false",
        "last_updated": "Actualizado: --",
        "update_note": "Actualizado ...",
        "view_project": "#",
        "tech_tags": ["HTML", "CSS", "JAVASCRIPT", "PYTHON", "POSTGRESQL", "APIREST", "DOCKER"],
        "keywords": ["software", "saas", "software as a service", "salud", "clinica", "consultorio", "gestion medica", "python", "postgresql", "docker"],
        "i18n": {
            "es": {
                "project_tag": "Software as a Service",
                "condition": "En Proceso",
                "title": "Medical CMS",
                "description": "Plataforma SaaS orientada inicialmente al mercado argentino para la gestión...",
                "published": "Publicado: --",
                "keywords": ["software", "saas", "software as a service", "salud", "clinica", "consultorio", "gestion medica", "python", "postgresql", "docker"]
            },
            "en": {
                "project_tag": "Software as a Service",
                "condition": "In Progress",
                "title": "Medical CMS",
                "description": "SaaS platform initially focused on the Argentine market for managing...",
                "published": "Published: --",
                "keywords": ["software", "saas", "software as a service", "health", "clinic", "medical office", "healthcare management", "python", "postgresql", "docker"]
            }
        }
    },
    {
        "id": 7,
        "section": "software",
        "project_tag": "Calculo Data Center",
        "condition": "Nuevo",
        "rating": "4/5",
        "title": "PhysaFlow",
        "description": "PhysaFlow es una aplicación web que ayuda a los operadores de centros de datos a...",
        "published": "Publicado: 20 Ago 2026",
        "in_progress": "false",
        "last_updated": "Actualizado: --",
        "update_note": "Actualizado ...",
        "view_project": "#",
        "tech_tags": ["REACT", "NODEJS", "APIREST", "TAILWIND", "POSTGRESQL", "VITE", "CSS"],
        "keywords": ["software", "data center", "centro de datos", "calculo", "capacidad", "infraestructura", "react", "nodejs", "postgresql"],
        "i18n": {
            "es": {
                "project_tag": "Calculo Data Center",
                "condition": "Nuevo",
                "title": "PhysaFlow",
                "description": "PhysaFlow es una aplicación web que ayuda a los operadores de centros de datos a...",
                "published": "Publicado: 20 Ago 2026",
                "keywords": ["software", "data center", "centro de datos", "calculo", "capacidad", "infraestructura", "react", "nodejs", "postgresql"]
            },
            "en": {
                "project_tag": "Data Center Calculator",
                "condition": "New",
                "title": "PhysaFlow",
                "description": "PhysaFlow is a web application that helps data center operators...",
                "published": "Published: Aug 20, 2026",
                "keywords": ["software", "data center", "calculation", "capacity", "infrastructure", "react", "nodejs", "postgresql"]
            }
        }
    },
    {
        "id": 8,
        "section": "software",
        "project_tag": "Gestión de transporte",
        "condition": "No iniciado",
        "rating": "4/5",
        "title": "NautiFlow",
        "description": "NautiFlow es una plataforma que ayuda a los lancheros del delta de tigre a...",
        "published": "Publicado: --",
        "in_progress": "false",
        "last_updated": "Actualizado: --",
        "update_note": "Actualizado ...",
        "view_project": "#",
        "tech_tags": ["EXPRESS", "NODEJS", "APIREST", "TAILWIND", "JWT", "POSTGRESQL", "VITE", "CSS"],
        "keywords": ["software", "gestion de transporte", "lancheros", "delta", "tigre", "embarcaciones", "backoffice", "nodejs", "postgresql"],
        "i18n": {
            "es": {
                "project_tag": "Gestión de transporte",
                "condition": "No iniciado",
                "title": "NautiFlow",
                "description": "NautiFlow es una plataforma que ayuda a los lancheros del delta de tigre a...",
                "published": "Publicado: --",
                "keywords": ["software", "gestion de transporte", "lancheros", "delta", "tigre", "embarcaciones", "backoffice", "nodejs", "postgresql"]
            },
            "en": {
                "project_tag": "Transport Management",
                "condition": "Not started",
                "title": "NautiFlow",
                "description": "NautiFlow is a platform that helps boat operators in the Tigre Delta...",
                "published": "Published: --",
                "keywords": ["software", "transport management", "boat operators", "delta", "tigre", "vessels", "backoffice", "nodejs", "postgresql"]
            }
        }
    },
    {
        "id": 9,
        "section": "software",
        "project_tag": "Gestión operativa",
        "condition": "No iniciado",
        "rating": "4/5",
        "title": "FitFlow",
        "description": "Plataforma de gestión operativa y seguimiento diseñada para organizar rutinas, clientes y procesos...",
        "published": "Publicado: --",
        "in_progress": "false",
        "last_updated": "Actualizado: --",
        "update_note": "Actualizado ...",
        "view_project": "#",
        "tech_tags": ["EXPRESS", "NODEJS", "APIREST", "TAILWIND", "JWT", "POSTGRESQL", "VITE", "CSS"],
        "keywords": ["software", "gestion operativa", "fitness", "clientes", "rutinas", "web app", "nodejs", "postgresql"],
        "i18n": {
            "es": {
                "project_tag": "Gestión operativa",
                "condition": "No iniciado",
                "title": "FitFlow",
                "description": "Plataforma de gestión operativa y seguimiento diseñada para organizar rutinas, clientes y procesos...",
                "published": "Publicado: --",
                "keywords": ["software", "gestion operativa", "fitness", "clientes", "rutinas", "web app", "nodejs", "postgresql"]
            },
            "en": {
                "project_tag": "Operations Management",
                "condition": "Not started",
                "title": "FitFlow",
                "description": "Operations and tracking platform designed to organize routines, clients, and workflows...",
                "published": "Published: --",
                "keywords": ["software", "operations management", "fitness", "clients", "routines", "web app", "nodejs", "postgresql"]
            }
        }
    },
    {
        "id": 10,
        "section": "uxui",
        "project_tag": "Software as a Service",
        "condition": "No iniciado",
        "rating": "4/5",
        "title": "Medical CMS",
        "description": "Diseño de interfaz y experiencia de usuario para la plataforma SaaS de gestión médica...",
        "published": "Publicado: 15 Mar 2024",
        "in_progress": "false",
        "last_updated": "Actualizado: --",
        "update_note": "Actualizado ...",
        "view_project": "#",
        "tech_tags": ["FIGMA"],
        "keywords": ["ux", "ui", "uxui", "figma", "prototipo", "diseno de interfaz", "experiencia de usuario", "salud", "saas"],
        "i18n": {
            "es": {
                "project_tag": "Software as a Service",
                "condition": "No iniciado",
                "title": "Medical CMS",
                "description": "Diseño de interfaz y experiencia de usuario para la plataforma SaaS de gestión médica...",
                "published": "Publicado: 15 Mar 2024",
                "keywords": ["ux", "ui", "uxui", "figma", "prototipo", "diseno de interfaz", "experiencia de usuario", "salud", "saas"]
            },
            "en": {
                "project_tag": "Software as a Service",
                "condition": "Not started",
                "title": "Medical CMS",
                "description": "UI and UX design for the medical management SaaS platform...",
                "published": "Published: Mar 15, 2024",
                "keywords": ["ux", "ui", "uxui", "figma", "prototype", "interface design", "user experience", "health", "saas"]
            }
        }
    },
    {
        "id": 11,
        "section": "ai",
        "project_tag": "Agentes IA",
        "condition": "En Proceso",
        "rating": "4/5",
        "title": "Agentes para agencia",
        "description": "Sistema multiagente diseñado para la gestión de contenido y la automatización para...",
        "published": "Publicado: --",
        "in_progress": "false",
        "last_updated": "Actualizado: --",
        "update_note": "Actualizado ...",
        "view_project": "#",
        "tech_tags": ["PYTHON", "APIREST", "FASTAPI", "SERPER.DEV"],
        "keywords": ["ia", "inteligencia artificial", "agentes ia", "multiagente", "automatizacion", "contenido", "python", "fastapi"],
        "i18n": {
            "es": {
                "project_tag": "Agentes IA",
                "condition": "En Proceso",
                "title": "Agentes para agencia",
                "description": "Sistema multiagente diseñado para la gestión de contenido y la automatización para...",
                "published": "Publicado: --",
                "keywords": ["ia", "inteligencia artificial", "agentes ia", "multiagente", "automatizacion", "contenido", "python", "fastapi"]
            },
            "en": {
                "project_tag": "AI Agents",
                "condition": "In Progress",
                "title": "Agency AI Agents",
                "description": "Multi-agent system designed for content management and automation for...",
                "published": "Published: --",
                "keywords": ["ai", "artificial intelligence", "ai agents", "multi-agent", "automation", "content", "python", "fastapi"]
            }
        }
    }
]