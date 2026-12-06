(function (global) {
    const sectionVisibilityStates = new WeakMap();

    function normalize(value) {
        return String(value ?? '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    function getConditionClass(condition) {
        const conditionClasses = {
            nuevo: 'is-new',
            new: 'is-new',
            'en proceso': 'is-in-progress',
            'in progress': 'is-in-progress',
            'no iniciado': 'is-not-started',
            'not started': 'is-not-started',
            'en espera': 'is-on-hold',
            'on hold': 'is-on-hold'
        };

        return conditionClasses[normalize(condition)] || '';
    }

    function getRating(project, rating) {
        if (Number.isFinite(rating)) {
            return rating;
        }

        const parsedRating = Number.parseFloat(String(project?.rating ?? '').split('/')[0]);
        return Number.isFinite(parsedRating) ? parsedRating : null;
    }

    function matches(project, filters) {
        const rating = getRating(project, filters.rating);
        const popularityChecks = {
            'plus-4': score => score > 4,
            'plus-3': score => score > 3,
            'less-3': score => score < 3,
            'plus-2': score => score > 2,
            'less-2': score => score < 2
        };
        const popularity = filters.popularity || 'default';

        if (popularity !== 'default') {
            const check = popularityChecks[popularity];
            if (!check || rating === null || !check(rating)) {
                return false;
            }
        }

        const category = normalize(filters.category || 'default');
        if (category !== 'default' && normalize(project.section) !== category) {
            return false;
        }

        const technology = normalize(filters.technology || 'default');
        if (technology !== 'default') {
            const tags = Array.isArray(filters.techTags) ? filters.techTags : [];
            if (!tags.some(tag => normalize(tag) === technology)) {
                return false;
            }
        }

        return true;
    }

    function setSectionVisibility(section, visible) {
        if (!section) {
            throw new Error('No se encontró la sección para actualizar su visibilidad.');
        }

        let state = sectionVisibilityStates.get(section);
        if (!state) {
            const elements = [
                section.previousElementSibling,
                section,
                section.nextElementSibling
            ].filter((element, index) => {
                if (index === 0) return Boolean(element?.querySelector('.showcase-container'));
                if (index === 2) return Boolean(element?.classList.contains('project-section-more'));
                return true;
            });
            state = { elements: [], isFiltering: false };
            sectionVisibilityStates.set(section, state);
            state.elements = elements.map(element => ({ element, hidden: element.hidden }));
        }

        if (visible === null) {
            if (state.isFiltering) {
                state.elements.forEach(({ element, hidden }) => {
                    element.hidden = hidden;
                });
                state.isFiltering = false;
            }
            return;
        }

        if (!state.isFiltering) {
            state.elements.forEach(entry => {
                entry.hidden = entry.element.hidden;
            });
            state.isFiltering = true;
        }

        state.elements.forEach(({ element }) => {
            element.hidden = !visible;
        });
    }

    function setEmptyResultsState(filterSection, visible, message) {
        if (!filterSection) {
            throw new Error('No se encontró la sección de filtros para mostrar el estado vacío.');
        }

        let emptyState = filterSection.nextElementSibling;
        if (!emptyState?.classList.contains('portfolio-filter-empty-state')) {
            emptyState = document.createElement('div');
            emptyState.className = 'portfolio-filter-empty-state';
            emptyState.setAttribute('role', 'status');
            const icon = document.createElement('span');
            icon.className = 'portfolio-filter-empty-icon';
            icon.setAttribute('aria-hidden', 'true');
            icon.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" focusable="false">
                    <circle cx="10.8" cy="10.8" r="6.8"></circle>
                    <path d="m16 16 5 5M10.8 7.8v4M10.8 15.2v.1"></path>
                </svg>
            `;
            const text = document.createElement('p');
            text.className = 'portfolio-filter-empty-message';
            emptyState.append(icon, text);
            filterSection.insertAdjacentElement('afterend', emptyState);
        }

        emptyState.querySelector('.portfolio-filter-empty-message').textContent = message;
        emptyState.hidden = !visible;
    }

    function populateTechnologyOptions(select, projects) {
        const defaultOption = select.querySelector('option[value="default"]');
        if (!defaultOption) {
            throw new Error('El filtro tecnológico debe incluir una opción predeterminada.');
        }

        const options = new Map();
        projects.forEach(project => {
            const tagGroups = [
                project.tech_tags,
                ...Object.values(project.i18n || {}).map(language => language.tech_tags)
            ];
            tagGroups.forEach(tags => {
                if (!Array.isArray(tags)) return;
                tags.forEach(tag => {
                    const value = normalize(tag);
                    if (value && !options.has(value)) {
                        options.set(value, String(tag).trim());
                    }
                });
            });
        });

        select.replaceChildren(
            defaultOption,
            ...Array.from(options, ([value, label]) => {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = label;
                return option;
            })
        );
    }

    global.portfolioFilters = Object.freeze({
        getConditionClass,
        matches,
        normalize,
        populateTechnologyOptions,
        setEmptyResultsState,
        setSectionVisibility
    });
})(window);
