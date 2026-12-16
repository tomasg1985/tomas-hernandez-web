const assert = require('node:assert/strict');
const { test } = require('node:test');

const queryCalls = [];
const connections = [];
const feedbackRows = [{
    project_section: 'web',
    project_id: 'sample',
    average_rating: '4.5',
    rating_count: 2,
    like_count: 1,
    visitor_rating: null,
    visitor_liked: true
}];

const neonModulePath = require.resolve('@neondatabase/serverless');
require(neonModulePath);
require.cache[neonModulePath].exports = {
    neon(connectionString) {
        connections.push(connectionString);
        return async (strings, ...values) => {
            const text = strings.join('?');
            queryCalls.push({ text, values });
            return text.includes('with project_keys') ? feedbackRows : [];
        };
    }
};

const handler = require('./project-feedback');
const visitorId = '123e4567-e89b-42d3-a456-426614174000';

function createResponse() {
    return {
        headers: {},
        setHeader(name, value) {
            this.headers[name] = value;
        },
        end(body) {
            this.body = body;
        }
    };
}

async function invoke(request) {
    const response = createResponse();
    await handler(request, response);
    return { ...response, json: JSON.parse(response.body) };
}

test('GET returns feedback from Neon using the configured connection', async () => {
    process.env.DATABASE_URL = 'postgres://test-connection';
    queryCalls.length = 0;
    connections.length = 0;

    const response = await invoke({
        method: 'GET',
        url: `/api/project-feedback?type=web&visitor_id=${visitorId}`
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json.feedback, feedbackRows);
    assert.deepEqual(connections, ['postgres://test-connection']);
    assert.equal(queryCalls.length, 1);
});

for (const action of [
    { action: 'like', liked: true, table: 'project_likes', value: true },
    { action: 'rating', rating: 5, table: 'project_ratings', value: 5 }
]) {
    test(`POST upserts ${action.action} with parameterized values`, async () => {
        process.env.DATABASE_URL = 'postgres://test-connection';
        queryCalls.length = 0;

        const projectId = "sample'); drop table project_likes; --";
        const response = await invoke({
            method: 'POST',
            url: '/api/project-feedback',
            body: {
                action: action.action,
                type: 'web',
                section: 'web',
                project_id: projectId,
                visitor_id: visitorId,
                [action.action === 'like' ? 'liked' : 'rating']: action.value
            }
        });

        assert.equal(response.statusCode, 200);
        assert.deepEqual(response.json.feedback, feedbackRows);
        assert.equal(queryCalls.length, 2);
        assert.match(queryCalls[0].text, new RegExp(`insert into public\\.${action.table}`));
        assert.ok(queryCalls[0].values.includes(projectId));
        assert.ok(queryCalls[0].values.includes(action.value));
        assert.ok(!queryCalls[0].text.includes(projectId));
    });
}

test('returns a configuration error when DATABASE_URL is missing', async () => {
    const previousConnection = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
        const response = await invoke({ method: 'GET', url: '/api/project-feedback' });
        assert.equal(response.statusCode, 503);
        assert.match(response.json.error, /Neon/);
    } finally {
        if (previousConnection) process.env.DATABASE_URL = previousConnection;
    }
});
