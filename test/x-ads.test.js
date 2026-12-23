// Runs the compiled node's execute() for the X Ad operations and checks the
// HTTP request each one sends: the documented route and field names, the ad
// account in the X-Ads-Account-Id header (never in the URL), paused by default,
// amounts in micros, one request per item and nothing deleted without Confirm
// Delete.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { NodeHelpers } = require('n8n-workflow');

const root = path.join(__dirname, '..');
const { UploadPost } = require(path.join(root, 'dist/nodes/UploadPost/UploadPost.node.js'));

const node = new UploadPost();
const properties = node.getNodeType(2).description.properties;
const typeVersion2 = { id: 'n', name: 'Upload Post', type: 'uploadPost', typeVersion: 2, position: [0, 0], parameters: {} };

// Parameters go through n8n's own resolution: defaults, and only the fields the
// operation shows.
const send = async (operation, extra = {}, answer = async () => ({ success: true })) => {
	const calls = [];
	const params = NodeHelpers.getNodeParameters(properties, { resource: 'xAds', operation, ...extra }, true, false, typeVersion2);
	const ctx = {
		getInputData: () => [{ json: {} }],
		getNodeParameter: (name, _itemIndex, fallback) => {
			if (Object.prototype.hasOwnProperty.call(params, name)) return params[name];
			if (fallback !== undefined) return fallback;
			throw new Error(`missing parameter ${name}`);
		},
		getNode: () => typeVersion2,
		getExecutionId: () => 'exec-1',
		helpers: {
			httpRequestWithAuthentication: async (_credential, options) => {
				calls.push(options);
				return answer();
			},
		},
	};
	const run = node.getNodeType(2).execute.call(ctx);
	return { calls, run };
};
const ads = async (operation, extra) => {
	const { calls, run } = await send(operation, extra);
	await run;
	assert.equal(calls.length, 1);
	return calls[0];
};

const API = 'https://api.upload-post.com/api/uploadposts/ads/x';
const ACCOUNT = { xAdsAccountId: '18ce54abc1d' };
const header = (req) => req.headers?.['X-Ads-Account-Id'];
const criteria = (...rows) => ({ xAdsTargeting: { criterion: rows } });
const forX = (p) => p.displayOptions?.show?.resource?.includes('xAds');
const operations = properties.find((p) => p.name === 'operation' && forX(p)).options;
const field = (name, operation) => properties.find((p) => p.name === name && forX(p) && p.displayOptions.show.operation?.includes(operation));

const LINE_ITEM = {
	xAdsCampaignId: 'hx7k2',
	xAdsDailyBudget: 10,
	xAdsStartTime: '2027-01-01T00:00:00Z',
	xAdsEndTime: '2027-01-08T00:00:00Z',
};
const BOOST = { xAdsPostIds: '1990000000000000001', xAdsDailyBudget: 10, xAdsEndTime: '2027-01-08T00:00:00Z' };
// What an operation needs besides the ids, to reach every route.
const NEEDED = {
	xAdsGrantId: 'g_9xK2', xAdsConnectId: '18ce54abc1d', xAdsDisconnectId: '18ce54abc1d', xAdsCampaignId: 'hx7k2', xAdsLineItemId: 'm4p9z',
	xAdsPromotedPostId: '9d2rw', xAdsTargetingId: 'ta81c', xAdsAudienceId: '2k9fz', xAdsLeadFormId: '7c1e4f20-1a2b', xAdsName: 'Spring sale',
	xAdsText: 'Hello', xAdsUsers: '[{"email": "ana@example.com"}]', xAdsEntityIds: 'hx7k2', xAdsConfirmDelete: true, ...LINE_ITEM, ...BOOST,
	...criteria({ type: 'LOCATION', value: '0123456789abcdef' }),
};
const ROUTES = [
	['getConnectLink', 'POST', '/connect'],
	['listGrantAccounts', 'GET', '/grants/g_9xK2/accounts'],
	['listAccounts', 'GET', '/accounts'],
	['connectAccount', 'POST', '/accounts'],
	['disconnectAccount', 'DELETE', '/accounts/18ce54abc1d'],
	['getAccount', 'GET', '/account'],
	['getAccountAccess', 'GET', '/account/access'],
	['listFundingInstruments', 'GET', '/funding-instruments'],
	['listPromotableUsers', 'GET', '/promotable-users'],
	['boostPost', 'POST', '/boost'],
	['listCampaigns', 'GET', '/campaigns'],
	['createCampaign', 'POST', '/campaigns'],
	['getCampaign', 'GET', '/campaigns/hx7k2'],
	['updateCampaign', 'PATCH', '/campaigns/hx7k2', { xAdsOptions: { name: 'New name' } }],
	['deleteCampaign', 'DELETE', '/campaigns/hx7k2'],
	['pauseCampaign', 'POST', '/campaigns/hx7k2/pause'],
	['resumeCampaign', 'POST', '/campaigns/hx7k2/resume'],
	['listLineItems', 'GET', '/line-items'],
	['createLineItem', 'POST', '/line-items'],
	['getLineItem', 'GET', '/line-items/m4p9z'],
	['updateLineItem', 'PATCH', '/line-items/m4p9z', { xAdsOptions: { name: 'New name' } }],
	['deleteLineItem', 'DELETE', '/line-items/m4p9z'],
	['pauseLineItem', 'POST', '/line-items/m4p9z/pause'],
	['resumeLineItem', 'POST', '/line-items/m4p9z/resume'],
	['listPromotedPosts', 'GET', '/promoted-posts'],
	['promotePost', 'POST', '/promoted-posts'],
	['deletePromotedPost', 'DELETE', '/promoted-posts/9d2rw'],
	['listPosts', 'GET', '/posts'],
	['createPost', 'POST', '/posts'],
	['listTargeting', 'GET', '/targeting'],
	['addTargeting', 'POST', '/targeting'],
	['deleteTargeting', 'DELETE', '/targeting/ta81c'],
	['searchTargeting', 'GET', '/targeting/options/locations'],
	['getInsights', 'GET', '/insights'],
	['listAudiences', 'GET', '/audiences'],
	['createAudience', 'POST', '/audiences'],
	['getAudience', 'GET', '/audiences/2k9fz'],
	['deleteAudience', 'DELETE', '/audiences/2k9fz'],
	['updateAudienceUsers', 'POST', '/audiences/2k9fz/users'],
	['listLeadForms', 'GET', '/lead-forms'],
	['getLeadForm', 'GET', '/lead-forms/7c1e4f20-1a2b'],
];
const CONNECTION = ['getConnectLink', 'listGrantAccounts', 'listAccounts', 'connectAccount', 'disconnectAccount'];

test('the resource and its operations are offered on version 2; version 1 is unchanged', () => {
	const resource = properties.find((p) => p.name === 'resource');
	assert.ok(resource.options.some((o) => o.value === 'xAds'));
	assert.deepEqual(operations.map((o) => o.value).sort(), ROUTES.map(([op]) => op).sort());
	const names = operations.map((o) => o.name);
	assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)), 'operations sorted by name');
	for (const p of properties.filter((q) => forX(q) && q.type === 'collection')) {
		const labels = p.options.map((o) => o.displayName);
		assert.deepEqual(labels, [...labels].sort((a, b) => a.localeCompare(b)), `${p.displayOptions.show.operation}: fields sorted by name`);
		assert.equal(new Set(p.options.map((o) => o.name)).size, p.options.length, `${p.displayOptions.show.operation}: no repeated field`);
	}
	assert.ok(!JSON.stringify(node.getNodeType(1).description.properties).includes('xAds'));
});

test('every operation calls its route once, with the ad account in the header and the profile in the query', async () => {
	for (const [operation, method, route, extra] of ROUTES) {
		const req = await ads(operation, { ...NEEDED, ...ACCOUNT, xAdsProfile: 'my-profile', ...extra });
		assert.deepEqual([req.method, req.url], [method, `${API}${route}`], operation);
		const named = !CONNECTION.includes(operation);
		assert.equal(header(req), named ? '18ce54abc1d' : undefined, `${operation}: account header`);
		assert.equal(req.qs?.profile_username, named ? 'my-profile' : undefined, `${operation}: profile`);
		assert.ok(!('account_id' in (req.qs ?? {})), `${operation}: never the ad account in the URL`);
	}
});

test('create campaign: paused by default, total budget in micros and no daily budget', async () => {
	const req = await ads('createCampaign', { ...ACCOUNT, xAdsName: 'Spring sale', xAdsOptions: { totalBudget: 100.5, dailyBudget: 10 } });
	assert.deepEqual(req.body, { name: 'Spring sale', status: 'PAUSED', total_budget_amount_local_micro: 100500000 });
	assert.equal(req.qs, undefined);
	assert.equal(field('xAdsDailyBudget', 'createCampaign'), undefined, 'a campaign does not offer a daily budget');
	const options = field('xAdsOptions', 'createCampaign').options.map((o) => o.name);
	assert.ok(!options.includes('dailyBudget'));
	assert.match(operations.find((o) => o.value === 'createCampaign').description, /no daily budget, which goes on each line item/);
	const active = await ads('createCampaign', { xAdsName: 'Now', xAdsStatus: 'ACTIVE' });
	assert.equal(active.body.status, 'ACTIVE');
});

test('create line item: the fields X requires, the daily budget always', async () => {
	const req = await ads('createLineItem', {
		...ACCOUNT, ...LINE_ITEM, xAdsObjective: 'FOLLOWERS', xAdsProductType: 'PROMOTED_ACCOUNT', xAdsPlacements: ['TWITTER_TIMELINE', 'TWITTER_SEARCH'],
		xAdsOptions: { name: 'Week 1', bid: 0.8, bidStrategy: 'TARGET', totalBudget: 50, frequencyCap: 3, durationInDays: 7, extraFields: '{"standard_delivery": false}' },
	});
	assert.deepEqual(req.body, {
		campaign_id: 'hx7k2', objective: 'FOLLOWERS', product_type: 'PROMOTED_ACCOUNT', placements: ['TWITTER_TIMELINE', 'TWITTER_SEARCH'],
		daily_budget_amount_local_micro: 10000000, start_time: '2027-01-01T00:00:00Z', end_time: '2027-01-08T00:00:00Z', status: 'PAUSED',
		name: 'Week 1', bid_amount_local_micro: 800000, bid_strategy: 'TARGET', total_budget_amount_local_micro: 50000000,
		frequency_cap: 3, duration_in_days: 7, standard_delivery: false,
	});
	await assert.rejects(ads('createLineItem', { ...LINE_ITEM, xAdsDailyBudget: 0 }), /Daily Budget must be greater than 0/);
	await assert.rejects(ads('createLineItem', { ...LINE_ITEM, xAdsEndTime: '' }), /End Time is required/);
	await assert.rejects(ads('createLineItem', { ...LINE_ITEM, xAdsOptions: { totalBudget: 0 } }), /Total Budget must be greater than 0/);
	await assert.rejects(ads('createLineItem', { ...LINE_ITEM, xAdsOptions: { extraFields: '[1]' } }), /must be a JSON object/);
});

test('boost: post ids as text, targeting criteria, paused unless Status is Active', async () => {
	const req = await ads('boostPost', {
		...ACCOUNT, ...BOOST, xAdsPostIds: '1990000000000000001, 1990000000000000002',
		...criteria({ type: 'LOCATION', value: '0123456789abcdef' }, { type: 'UNORDERED_KEYWORD', value: ' casino ', operator: 'NE' }),
		xAdsOptions: { totalBudget: 50, name: 'Launch post', placements: ['ALL_ON_TWITTER'], idempotencyKey: 'boost-1' },
	});
	assert.deepEqual(req.body, {
		post_ids: ['1990000000000000001', '1990000000000000002'], objective: 'ENGAGEMENTS', daily_budget_amount_local_micro: 10000000,
		end_time: '2027-01-08T00:00:00Z', status: 'PAUSED',
		targeting: [
			{ targeting_type: 'LOCATION', targeting_value: '0123456789abcdef', operator_type: 'EQ' },
			{ targeting_type: 'UNORDERED_KEYWORD', targeting_value: 'casino', operator_type: 'NE' },
		],
		name: 'Launch post', placements: ['ALL_ON_TWITTER'], total_budget_amount_local_micro: 50000000, idempotency_key: 'boost-1',
	});
	const plain = await ads('boostPost', { ...BOOST, xAdsStatus: 'ACTIVE' });
	assert.equal(plain.body.status, 'ACTIVE');
	assert.ok(!('targeting' in plain.body), 'no empty targeting list');
	await assert.rejects(ads('boostPost', { ...BOOST, xAdsPostIds: '' }), /Post IDs is required/);
	await assert.rejects(ads('boostPost', { ...BOOST, xAdsDailyBudget: 0 }), /Daily Budget must be greater than 0/);
});

test('status: paused by default, and Active says that it starts spending', () => {
	for (const operation of ['boostPost', 'createCampaign', 'createLineItem']) {
		const status = field('xAdsStatus', operation);
		assert.equal(status.default, 'PAUSED');
		assert.match(status.options.find((o) => o.value === 'ACTIVE').description, /starts spending/);
		assert.match(status.description, /starts spending/);
	}
	for (const operation of ['resumeCampaign', 'resumeLineItem']) {
		assert.match(operations.find((o) => o.value === operation).description, /Starts spending/);
	}
});

test('the descriptions carry the rules X applies', () => {
	const description = (name, operation) => field(name, operation).description;
	assert.match(description('xAdsDailyBudget', 'createLineItem'), /always requires it on the line item/);
	assert.match(description('xAdsObjective', 'createLineItem'), /share the same objective/);
	assert.match(description('xAdsObjective', 'createLineItem'), /Followers needs Product Type Promoted Account/);
	assert.match(description('xAdsProductType', 'createLineItem'), /PROMOTED_ACCOUNT/);
	for (const operation of ['boostPost', 'addTargeting']) assert.match(description('xAdsTargeting', operation), /worldwide/);
	assert.match(description('xAdsQuery', 'searchTargeting'), /in English/);
	assert.match(description('xAdsLocationType', 'searchTargeting'), /location_type=COUNTRIES/);
	const all = JSON.stringify(properties.filter(forX));
	for (const word of [/not generally available/i, /allow-?list/i, /x_ads_disabled/, /switch/i]) assert.doesNotMatch(all, word);
});

test('updates send only what changes, and fail with nothing to change', async () => {
	const campaign = await ads('updateCampaign', { ...ACCOUNT, xAdsCampaignId: 'hx7k2', xAdsOptions: { totalBudget: 80, idempotencyKey: 'k1' } });
	assert.deepEqual(campaign.body, { total_budget_amount_local_micro: 80000000, idempotency_key: 'k1' });
	const lineItem = await ads('updateLineItem', { xAdsLineItemId: 'm4p9z', xAdsOptions: { dailyBudget: 15 } });
	assert.deepEqual(lineItem.body, { daily_budget_amount_local_micro: 15000000 });
	const emptied = await ads('updateCampaign', { xAdsCampaignId: 'hx7k2', xAdsOptions: { extraFields: '{"total_budget_amount_local_micro": null}' } });
	assert.deepEqual(emptied.body, { total_budget_amount_local_micro: null });
	await assert.rejects(ads('updateLineItem', { xAdsLineItemId: 'm4p9z' }), /Nothing to change/);
	await assert.rejects(ads('updateCampaign', { xAdsCampaignId: 'hx7k2', xAdsOptions: { idempotencyKey: 'k1' } }), /Nothing to change/);
});

test('deletes send nothing without Confirm Delete', async () => {
	const deletes = ROUTES.filter(([op]) => /^delete/.test(op));
	assert.equal(deletes.length, 5);
	for (const [operation, , route] of deletes) {
		assert.ok(field('xAdsConfirmDelete', operation), `${operation} shows Confirm Delete`);
		const { calls, run } = await send(operation, { ...NEEDED, xAdsConfirmDelete: false });
		await assert.rejects(run, /Confirm Delete/, operation);
		assert.equal(calls.length, 0, `${operation} sent nothing`);
		const req = await ads(operation, NEEDED);
		assert.deepEqual([req.method, req.url, req.qs], ['DELETE', `${API}${route}`, { confirm: true }]);
	}
});

test('a write that fails is not sent again', async () => {
	for (const operation of ['boostPost', 'createCampaign', 'resumeCampaign', 'promotePost']) {
		const { calls, run } = await send(operation, NEEDED, async () => { throw new Error('502 write_outcome_unknown'); });
		await assert.rejects(run, /write_outcome_unknown/);
		assert.equal(calls.length, 1, operation);
	}
	for (const [operation, method] of ROUTES) {
		const offered = Boolean(field('xAdsOptions', operation)?.options.some((o) => o.name === 'idempotencyKey'));
		assert.equal(offered, ['POST', 'PATCH'].includes(method) && !CONNECTION.includes(operation), `${operation}: Idempotency Key`);
	}
});

test('lists and filters go to the query', async () => {
	const lineItems = await ads('listLineItems', {
		...ACCOUNT, xAdsOptions: { campaignIds: 'hx7k2, hx7k3', includeDeleted: true, nameContains: 'sale', sortBy: 'created_at-desc', pageSize: 50, nextPage: 'c1' },
	});
	assert.equal(lineItems.body, undefined);
	assert.deepEqual(lineItems.qs, { campaign_id: 'hx7k2,hx7k3', with_deleted: true, name: 'sale', sort_by: 'created_at-desc', page_size: 50, page_token: 'c1' });
	const posts = await ads('listPosts', { xAdsOptions: { postType: 'organic', ids: '1990000000000000001', includeReplies: true, xUserId: '42' } });
	assert.deepEqual(posts.qs, { type: 'organic', ids: '1990000000000000001', include_mentions_and_replies: true, x_user_id: '42' });
	const targeting = await ads('listTargeting', { xAdsLineItemId: 'm4p9z' });
	assert.deepEqual(targeting.qs, { line_item_id: 'm4p9z' });
});

test('targeting: add criteria, and search values with only the fields of its kind', async () => {
	const add = await ads('addTargeting', { ...ACCOUNT, xAdsLineItemId: 'm4p9z', ...criteria({ type: 'LANGUAGE', value: 'en' }) });
	assert.deepEqual(add.body, { line_item_id: 'm4p9z', criteria: [{ targeting_type: 'LANGUAGE', targeting_value: 'en', operator_type: 'EQ' }] });
	await assert.rejects(ads('addTargeting', { xAdsLineItemId: 'm4p9z' }), /at least one criterion/);
	await assert.rejects(ads('addTargeting', { xAdsLineItemId: 'm4p9z', ...criteria({ type: 'LANGUAGE', value: ' ' }) }), /needs a Value/);
	const country = await ads('searchTargeting', { xAdsQuery: 'Spain' });
	assert.deepEqual([country.url, country.qs], [`${API}/targeting/options/locations`, { q: 'Spain', location_type: 'COUNTRIES' }]);
	const city = await ads('searchTargeting', { xAdsQuery: 'Madrid', xAdsLocationType: '', xAdsCountryCode: 'ES' });
	assert.deepEqual(city.qs, { q: 'Madrid', country_code: 'ES' });
	const stale = { eventsFrom: '2027-01-01T00:00:00Z', countryCodes: 'ES, MX', conversationType: 'x', lang: 'es' };
	const events = await ads('searchTargeting', { xAdsKind: 'events', xAdsQuery: 'Spain', xAdsEventTypes: ['SPORTS', 'HOLIDAY'], xAdsOptions: stale });
	assert.deepEqual([events.url, events.qs], [`${API}/targeting/options/events`, { event_types: 'SPORTS,HOLIDAY', country_codes: 'ES,MX', start_time: '2027-01-01T00:00:00Z' }]);
	await assert.rejects(ads('searchTargeting', { xAdsKind: 'events' }), /Event Types is required/);
});

test('posts, promoted posts, audiences and insights', async () => {
	const promoted = await ads('promotePost', { xAdsLineItemId: 'm4p9z', xAdsPostIds: '1990000000000000001' });
	assert.deepEqual(promoted.body, { line_item_id: 'm4p9z', post_ids: ['1990000000000000001'] });
	const post = await ads('createPost', { xAdsText: 'Hello', xAdsOptions: { mediaKeys: '3_1, 3_2', promotedOnly: false } });
	assert.deepEqual(post.body, { text: 'Hello', media_keys: ['3_1', '3_2'], promoted_only: false });
	await assert.rejects(ads('createPost', {}), /Text is required/);
	const users = await ads('updateAudienceUsers', { xAdsAudienceId: '2k9fz', xAdsAudienceAction: 'remove', xAdsUsers: '[{"email": "ana@example.com"}, {"handle": "@example"}]' });
	assert.deepEqual(users.body, { operation: 'remove', users: [{ email: 'ana@example.com' }, { handle: '@example' }] });
	await assert.rejects(ads('updateAudienceUsers', { xAdsAudienceId: '2k9fz', xAdsUsers: '{"email": "ana@example.com"}' }), /must be a JSON list/);
	const report = await ads('getInsights', {
		xAdsLevel: 'LINE_ITEM', xAdsEntityIds: 'm4p9z, m4p9y', xAdsOptions: { start: '2027-01-01', granularity: 'DAY', metricGroups: ['ENGAGEMENT', 'VIDEO'] },
	});
	assert.deepEqual(report.qs, { entity: 'LINE_ITEM', entity_ids: 'm4p9z,m4p9y', start: '2027-01-01', granularity: 'DAY', metric_groups: 'ENGAGEMENT,VIDEO' });
	await assert.rejects(ads('getInsights', {}), /IDs is required/);
	const account = await ads('getInsights', { xAdsLevel: 'ACCOUNT' });
	assert.deepEqual(account.qs, { entity: 'ACCOUNT' });
});

test('connect, connect another account of the sign-in, and disconnect', async () => {
	const link = await ads('getConnectLink', { xAdsLinkProfile: 'my-profile', xAdsRedirectUrl: 'https://example.com/done' });
	assert.deepEqual([link.url, link.body, link.qs], [`${API}/connect`, { profile_username: 'my-profile', redirect_url: 'https://example.com/done' }, undefined]);
	const connected = await ads('connectAccount', { xAdsGrantId: 'g_9xK2', xAdsConnectId: '18ce54abc1d', xAdsLinkProfile: 'client-a', xAdsMakeDefault: true });
	assert.deepEqual(connected.body, { grant_id: 'g_9xK2', account_id: '18ce54abc1d', profile_username: 'client-a', default: true });
	const gone = await ads('disconnectAccount', { xAdsDisconnectId: '18ce54abc1d', xAdsUnlinkProfile: 'my-profile' });
	assert.deepEqual([gone.url, gone.qs, header(gone)], [`${API}/accounts/18ce54abc1d`, { profile_username: 'my-profile' }, undefined]);
});

test('"Manual entry..." is never sent as a profile', async () => {
	for (const [operation, name] of [['listCampaigns', 'xAdsProfile'], ['getConnectLink', 'xAdsLinkProfile'], ['disconnectAccount', 'xAdsUnlinkProfile']]) {
		const { calls, run } = await send(operation, { ...NEEDED, [name]: '__manual_user__' });
		await assert.rejects(run, /Choose a profile/, operation);
		assert.equal(calls.length, 0);
	}
});
