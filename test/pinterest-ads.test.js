// Runs the compiled node's execute() for the Pinterest Ad operations and checks
// the HTTP request each one sends: the documented route and field names, the
// ad account in the X-Ads-Account-Id header (never in the URL), paused by
// default, amounts in micro-currency, and nothing deleted without Confirm Delete.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const root = path.join(__dirname, '..');
const { UploadPost } = require(path.join(root, 'dist/nodes/UploadPost/UploadPost.node.js'));

const run = async (params) => {
	const calls = [];
	const ctx = {
		getInputData: () => [{ json: {} }],
		getNodeParameter: (name, _itemIndex, fallback) => {
			if (Object.prototype.hasOwnProperty.call(params, name)) return params[name];
			if (fallback !== undefined) return fallback;
			throw new Error(`missing parameter ${name}`);
		},
		getNode: () => ({ id: 'node-1', name: 'Upload Post', type: 'uploadPost', typeVersion: 1 }),
		getExecutionId: () => 'exec-1',
		helpers: {
			httpRequestWithAuthentication: async (_credential, options) => {
				calls.push(options);
				return { success: true };
			},
		},
	};
	await new UploadPost().getNodeType(1).execute.call(ctx);
	assert.equal(calls.length, 1);
	return calls[0];
};

const API = 'https://api.upload-post.com/api/uploadposts/ads/pinterest';
const ads = (operation, extra = {}) => run({ resource: 'pinterestAds', operation, ...extra });
const ACCOUNT = { pinterestAdsAccountId: '549755885175' };
const header = (req) => req.headers?.['X-Ads-Account-Id'];

test('the resource and its operations are offered', () => {
	const props = new UploadPost().getNodeType(1).description.properties;
	const resource = props.find((p) => p.name === 'resource');
	assert.ok(resource.options.some((o) => o.value === 'pinterestAds'));
	const ops = props.find((p) => p.name === 'operation' && p.displayOptions.show.resource.includes('pinterestAds'));
	assert.equal(ops.options.length, 26);
	const names = ops.options.map((o) => o.name);
	assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)), 'operations sorted by name');
});

test('create campaign: paused by default, daily spend cap in micro-currency, account in the header', async () => {
	const req = await ads('createCampaign', { ...ACCOUNT, pinterestAdsName: 'Spring sale', pinterestAdsObjective: 'AWARENESS', pinterestAdsDailySpendCap: 12.5 });
	assert.equal(req.method, 'POST');
	assert.equal(req.url, `${API}/campaigns`);
	assert.equal(header(req), '549755885175');
	assert.equal(req.qs, undefined, 'never the ad account id in the URL');
	assert.deepEqual(req.body, { status: 'PAUSED', name: 'Spring sale', objective_type: 'AWARENESS', daily_spend_cap: 12500000 });
});

test('create ad group and ad, with the profile in the query and extra fields', async () => {
	const group = await ads('createAdGroup', {
		pinterestAdsProfile: 'my-profile',
		pinterestAdsCampaignId: 'c1',
		pinterestAdsName: 'ES',
		pinterestAdsBillableEvent: 'CLICKTHROUGH',
		pinterestAdsBid: 0.8,
		pinterestAdsCountries: 'es, mx',
		pinterestAdsFields: '{"auto_targeting_enabled": false}',
	});
	assert.equal(group.url, `${API}/ad-groups`);
	assert.deepEqual(group.qs, { profile_username: 'my-profile' });
	assert.equal(header(group), undefined);
	assert.deepEqual(group.body, {
		status: 'PAUSED', campaign_id: 'c1', name: 'ES', billable_event: 'CLICKTHROUGH', targeting_spec: { GEO: ['ES', 'MX'] },
		bid_in_micro_currency: 800000, auto_targeting_enabled: false,
	});
	const ad = await ads('createAd', { pinterestAdsAdGroupId: 'g1', pinterestAdsPinId: '813', pinterestAdsCreativeType: 'VIDEO', pinterestAdsStatus: 'ACTIVE' });
	assert.equal(ad.url, `${API}/ads`);
	assert.deepEqual(ad.body, { status: 'ACTIVE', ad_group_id: 'g1', pin_id: '813', creative_type: 'VIDEO' });
});

test('updates send only what changes; status actions per level', async () => {
	const rename = await ads('updateCampaign', { ...ACCOUNT, pinterestAdsCampaignId: 'c1', pinterestAdsOptionalName: 'New name' });
	assert.deepEqual([rename.method, rename.url, rename.body], ['PATCH', `${API}/campaigns/c1`, { name: 'New name' }]);
	await assert.rejects(ads('updateAd', { pinterestAdsAdId: 'a1' }), /Nothing to change/);
	const budget = await ads('updateAdGroup', { pinterestAdsAdGroupId: 'g1', pinterestAdsAdGroupBudget: 20 });
	assert.deepEqual(budget.body, { budget_in_micro_currency: 20000000, budget_type: 'DAILY' });
	for (const [operation, url] of [
		['pauseCampaign', 'campaigns/c1/pause'],
		['resumeAdGroup', 'ad-groups/g1/resume'],
		['archiveAd', 'ads/a1/archive'],
	]) {
		const req = await ads(operation, { ...ACCOUNT, pinterestAdsCampaignId: 'c1', pinterestAdsAdGroupId: 'g1', pinterestAdsAdId: 'a1' });
		assert.deepEqual([req.method, req.url, header(req)], ['POST', `${API}/${url}`, '549755885175']);
	}
});

test('lists, insights and pins use Pinterest filters', async () => {
	const list = await ads('listAds', {
		...ACCOUNT, pinterestAdsStatuses: ['ACTIVE', 'PAUSED'], pinterestAdsFilterAdGroupIds: 'g1, g2', pinterestAdsPageSize: 50, pinterestAdsBookmark: 'b1',
	});
	assert.equal(list.url, `${API}/ads`);
	assert.deepEqual(list.qs, { entity_statuses: 'ACTIVE,PAUSED', ad_group_ids: 'g1, g2', bookmark: 'b1', page_size: 50 });
	const report = await ads('getInsights', { pinterestAdsLevel: 'campaign', pinterestAdsIds: 'c1, c2', pinterestAdsGranularity: 'TOTAL', pinterestAdsStartDate: '2026-11-25' });
	assert.equal(report.url, `${API}/insights`);
	assert.deepEqual(report.qs, { level: 'campaign', ids: 'c1,c2', start_date: '2026-11-25', granularity: 'TOTAL' });
	await assert.rejects(ads('getInsights', { pinterestAdsLevel: 'account', pinterestAdsIds: 'c1' }), /Ad Account level/);
	await assert.rejects(ads('getInsights', { pinterestAdsLevel: 'ad' }), /IDs is required/);
	const pins = await ads('listPins', { ...ACCOUNT, pinterestAdsPageSize: 100 });
	assert.deepEqual([pins.url, pins.qs, header(pins)], [`${API}/pins`, { page_size: 100 }, '549755885175']);
});

test('call api: Pinterest paths, list bodies, deletes only with Confirm Delete', async () => {
	const geo = await ads('callApi', { pinterestAdsMethod: 'GET', pinterestAdsEndpoint: 'resources/targeting/GEO', pinterestAdsQuery: '{"page_size": 50}' });
	assert.deepEqual([geo.method, geo.url, geo.qs], ['GET', `${API}/api/resources/targeting/GEO`, { page_size: 50 }]);
	const bulk = await ads('callApi', { ...ACCOUNT, pinterestAdsMethod: 'POST', pinterestAdsEndpoint: 'keywords', pinterestAdsBody: '{"parent_id": "g1", "keywords": [{"value": "linen", "match_type": "PHRASE"}]}' });
	assert.deepEqual([bulk.url, bulk.body, header(bulk)], [`${API}/api/keywords`, { parent_id: 'g1', keywords: [{ value: 'linen', match_type: 'PHRASE' }] }, '549755885175']);
	const list = await ads('callApi', { pinterestAdsMethod: 'PATCH', pinterestAdsEndpoint: 'campaigns', pinterestAdsBody: '[{"id": "c1", "name": "x"}]' });
	assert.deepEqual(list.body, [{ id: 'c1', name: 'x' }], 'a list body goes as a list');
	await assert.rejects(ads('callApi', { pinterestAdsMethod: 'DELETE', pinterestAdsEndpoint: 'customer_lists/7' }), /Confirm Delete/);
	const gone = await ads('callApi', { pinterestAdsMethod: 'DELETE', pinterestAdsEndpoint: 'customer_lists/7', pinterestAdsConfirmDelete: true });
	assert.deepEqual([gone.method, gone.url, gone.qs], ['DELETE', `${API}/api/customer_lists/7`, { confirm: true }]);
	const ops = await ads('listApiOperations');
	assert.equal(ops.url, `${API}/api`);
});

test('connect link and disconnect', async () => {
	const link = await ads('getConnectLink', { pinterestAdsProfile: 'my-profile' });
	assert.deepEqual([link.method, link.url, link.body], ['POST', `${API}/connect`, { profile_username: 'my-profile' }]);
	const gone = await ads('disconnectAccount', { pinterestAdsDisconnectId: '549755885175', pinterestAdsUnlinkProfile: 'my-profile' });
	assert.equal(gone.method, 'DELETE');
	assert.equal(gone.url, `${API}/accounts/549755885175`);
	assert.deepEqual(gone.qs, { profile_username: 'my-profile' });
	assert.equal(header(gone), undefined);
});
