const { neon } = require('@neondatabase/serverless');

const allowedTypes = new Set(['web', 'design']);
const visitorIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function sendJson(response, status, body) {
    response.statusCode = status;
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store, max-age=0');
    response.end(JSON.stringify(body));
}

function readBody(request) {
    if (request.body && typeof request.body === 'object') return request.body;
    if (typeof request.body === 'string') return JSON.parse(request.body);
    return {};
}

function validateIdentity(type, section, projectId, visitorId) {
    return allowedTypes.has(type)
        && typeof section === 'string'
        && section.trim().length > 0
        && section.length <= 100
        && typeof projectId === 'string'
        && projectId.trim().length > 0
        && projectId.length <= 100
        && typeof visitorId === 'string'
        && visitorIdPattern.test(visitorId);
}

async function getProjectFeedback(sql, type, visitorId) {
    return sql`
        with project_keys as (
            select project_section, project_id
            from public.project_ratings
            where project_type = ${type}
            union
            select project_section, project_id
            from public.project_likes
            where project_type = ${type}
        ), rating_summary as (
            select
                project_section,
                project_id,
                round(avg(rating)::numeric, 1) as average_rating,
                count(*) as rating_count,
                max(rating) filter (where visitor_id = ${visitorId}::uuid) as visitor_rating
            from public.project_ratings
            where project_type = ${type}
            group by project_section, project_id
        ), like_summary as (
            select
                project_section,
                project_id,
                count(*) filter (where liked) as like_count,
                coalesce(bool_or(liked) filter (where visitor_id = ${visitorId}::uuid), false) as visitor_liked
            from public.project_likes
            where project_type = ${type}
            group by project_section, project_id
        )
        select
            keys.project_section,
            keys.project_id,
            ratings.average_rating,
            coalesce(ratings.rating_count, 0) as rating_count,
            coalesce(likes.like_count, 0) as like_count,
            ratings.visitor_rating,
            coalesce(likes.visitor_liked, false) as visitor_liked
        from project_keys as keys
        left join rating_summary as ratings
            on ratings.project_section = keys.project_section
            and ratings.project_id = keys.project_id
        left join like_summary as likes
            on likes.project_section = keys.project_section
            and likes.project_id = keys.project_id
    `;
}

module.exports = async function handler(request, response) {
    if (request.method !== 'GET' && request.method !== 'POST') {
        response.setHeader('Allow', 'GET, POST');
        return sendJson(response, 405, { error: 'Método no permitido.' });
    }

    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        return sendJson(response, 503, { error: 'La integración con Neon todavía no está configurada.' });
    }

    try {
        const sql = neon(connectionString);
        const body = request.method === 'POST' ? readBody(request) : {};
        const params = new URL(request.url, 'https://vercel.local').searchParams;
        const type = request.method === 'GET' ? params.get('type') : body.type;
        const visitorId = request.method === 'GET' ? params.get('visitor_id') : body.visitor_id;

        if (!allowedTypes.has(type) || !visitorIdPattern.test(visitorId || '')) {
            return sendJson(response, 400, { error: 'El portfolio o el identificador del visitante no es válido.' });
        }

        if (request.method === 'GET') {
            const feedback = await getProjectFeedback(sql, type, visitorId);
            return sendJson(response, 200, { feedback });
        }

        const section = body.section;
        const projectId = String(body.project_id ?? '');
        if (!validateIdentity(type, section, projectId, visitorId)) {
            return sendJson(response, 400, { error: 'Los datos del proyecto o del visitante no son válidos.' });
        }

        if (body.action === 'rating') {
            if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
                return sendJson(response, 400, { error: 'La calificación debe ser un número del 1 al 5.' });
            }

            await sql`
                insert into public.project_ratings (
                    project_type, project_section, project_id, visitor_id, rating
                ) values (
                    ${type}, ${section}, ${projectId}, ${visitorId}::uuid, ${body.rating}
                )
                on conflict (project_type, project_section, project_id, visitor_id)
                do update set rating = excluded.rating, updated_at = now()
            `;
        } else if (body.action === 'like') {
            if (typeof body.liked !== 'boolean') {
                return sendJson(response, 400, { error: 'El estado del Me gusta no es válido.' });
            }

            await sql`
                insert into public.project_likes (
                    project_type, project_section, project_id, visitor_id, liked
                ) values (
                    ${type}, ${section}, ${projectId}, ${visitorId}::uuid, ${body.liked}
                )
                on conflict (project_type, project_section, project_id, visitor_id)
                do update set liked = excluded.liked, updated_at = now()
            `;
        } else {
            return sendJson(response, 400, { error: 'Acción no válida.' });
        }

        const feedback = await getProjectFeedback(sql, type, visitorId);
        return sendJson(response, 200, { feedback });
    } catch (error) {
        console.error('No se pudo procesar la interacción del proyecto:', error.message);
        return sendJson(response, 500, { error: 'No se pudo guardar o leer la interacción del proyecto.' });
    }
};
