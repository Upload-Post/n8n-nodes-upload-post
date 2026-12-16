// Runs the compiled node's execute() for the TikTok Ad area resources (reporting,
// measurement, Smart+, campaign extras, audiences, catalogs, commerce, creative,
// account, Business Center, engagement) and checks the HTTP request each one
// sends: the route, path ids, the ad account in the query string, TikTok's
// fields as given, and Confirm for money and for what cannot be undone.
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
		getNode: () => ({ id: 'node-1', name: 'Upload Post', type: 'uploadPost', typeVersion: 2 }),
		getExecutionId: () => 'exec-1',
		helpers: {
			httpRequestWithAuthentication: async (_credential, options) => {
				calls.push(options);
				return { success: true };
			},
		},
	};
	await new UploadPost().getNodeType(2).execute.call(ctx);
	assert.equal(calls.length, 1);
	return calls[0];
};

const API = 'https://api.upload-post.com/api/uploadposts/ads/tiktok';
const RESOURCES = [
	'tiktokAdsAccount', 'tiktokAdsAdsExtras', 'tiktokAdsAudiences', 'tiktokAdsBusinessCenter', 'tiktokAdsCatalogs',
	'tiktokAdsCommerce', 'tiktokAdsCreative', 'tiktokAdsEngagement', 'tiktokAdsMeasurement', 'tiktokAdsReporting',
	'tiktokAdsSmartPlus',
];

test('one resource per area, on both node versions, with its operations', () => {
	for (const version of [1, 2]) {
		const props = new UploadPost().getNodeType(version).description.properties;
		const resource = props.find((p) => p.name === 'resource');
		const names = resource.options.map((o) => o.name);
		assert.deepEqual([...names].sort((a, b) => a.localeCompare(b)), names, 'resources sorted by name');
		let total = 0;
		const values = new Set();
		for (const r of RESOURCES) {
			assert.ok(resource.options.some((o) => o.value === r), `${r} offered on v${version}`);
			const ops = props.find((p) => p.name === 'operation' && p.displayOptions?.show?.resource?.length === 1 && p.displayOptions.show.resource[0] === r);
			assert.ok(ops && ops.options.length > 5, `${r} has operations`);
			assert.ok(ops.options.some((o) => o.value === ops.default), `${r}: default is one of them`);
			for (const o of ops.options) {
				assert.ok(!values.has(o.value), `${o.value} is unique`);
				values.add(o.value);
				assert.ok(o.action && o.description, `${o.value} has an action and a description`);
			}
			total += ops.options.length;
		}
		assert.ok(total > 350, `every area route is an operation (${total})`);
	}
	const props = new UploadPost().getNodeType(2).description.properties;
	const notice = props.find((p) => p.name === 'tiktokAdsAreaNotice');
	assert.match(notice.displayName, /created paused unless the body sets operation_status ENABLE/);
	assert.match(notice.displayName, /tiktok_ads_spend_ops_disabled/);
	assert.match(notice.displayName, /reconnect_required_for/);
	const reporting = props.find((p) => p.name === 'operation' && p.displayOptions?.show?.resource?.[0] === 'tiktokAdsCommerce');
	const gmv = reporting.options.find((o) => o.value === 'createGmvMaxCampaign');
	assert.match(gmv.description, /Moves or commits money: needs Confirm/);
});

test('reads: path ids, Business Center, lists and objects JSON-encoded, the ad account in the query', async () => {
	const feed = await run({
		resource: 'tiktokAdsCatalogs', operation: 'getCatalogFeed', tiktokAdsAreaCatalogId: 'c1', tiktokAdsAreaFeedId: 'f/1',
		tiktokAdsAreaBcId: 'b1', tiktokAdsAreaAdvertiserId: '7300',
	});
	assert.equal(feed.method, 'GET');
	assert.equal(feed.url, `${API}/catalogs/c1/feeds/f%2F1`);
	assert.deepEqual(feed.qs, { advertiser_id: '7300', bc_id: 'b1' });

	const fatigue = await run({
		resource: 'tiktokAdsReporting', operation: 'getCreativeFatigue', tiktokAdsAreaProfile: 'my-profile',
		tiktokAdsAreaParams: '{"adgroup_id": "g1", "ad_material_ids": ["m1"], "filtering": {"status": "ALL"}}',
	});
	assert.equal(fatigue.url, `${API}/reports/creative-fatigue`);
	assert.deepEqual(fatigue.qs, { profile_username: 'my-profile', adgroup_id: 'g1', ad_material_ids: '["m1"]', filtering: '{"status":"ALL"}' });

	await assert.rejects(run({ resource: 'tiktokAdsCatalogs', operation: 'getCatalogFeed', tiktokAdsAreaCatalogId: 'c1' }), /Feed ID is required/);

	const search = await run({
		resource: 'tiktokAdsAudiences', operation: 'searchLocationTargeting',
		tiktokAdsAreaParams: '{"objective_type": "REACH", "keywords": ["Madrid"]}', tiktokAdsAreaConfirm: true,
	});
	assert.equal(search.method, 'POST', 'a search that only reads is a POST');
	assert.deepEqual(search.body, { objective_type: 'REACH', keywords: ['Madrid'] }, 'no confirm on a read');
});

test('writes: TikTok fields as given (the API creates paused), idempotency key', async () => {
	const req = await run({
		resource: 'tiktokAdsSmartPlus', operation: 'createSmartPlusCampaign', tiktokAdsAreaAdvertiserId: '7300',
		tiktokAdsAreaParams: '{"objective_type": "WEB_CONVERSIONS", "campaign_name": "Sales"}', tiktokAdsAreaIdempotencyKey: 'spc-1',
	});
	assert.equal(req.method, 'POST');
	assert.equal(req.url, `${API}/smart-plus/campaigns`);
	assert.deepEqual(req.qs, { advertiser_id: '7300' });
	assert.deepEqual(req.body, { objective_type: 'WEB_CONVERSIONS', campaign_name: 'Sales', idempotency_key: 'spc-1' });

	const pause = await run({ resource: 'tiktokAdsSmartPlus', operation: 'pauseSmartPlusCampaign', tiktokAdsAreaCampaignId: 'c1' });
	assert.equal(pause.url, `${API}/smart-plus/campaigns/c1/pause`);
	assert.deepEqual(pause.body, {});
});

test('what cannot be undone and money operations need Confirm', async () => {
	await assert.rejects(
		run({ resource: 'tiktokAdsCatalogs', operation: 'deleteCatalog', tiktokAdsAreaCatalogId: 'c1', tiktokAdsAreaBcId: 'b1' }),
		/cannot be undone: turn on Confirm/,
	);
	const del = await run({ resource: 'tiktokAdsCatalogs', operation: 'deleteCatalog', tiktokAdsAreaCatalogId: 'c1', tiktokAdsAreaBcId: 'b1', tiktokAdsAreaConfirm: true });
	assert.equal(del.url, `${API}/catalogs/c1/delete`);
	assert.deepEqual(del.body, { bc_id: 'b1', confirm: true });

	await assert.rejects(
		run({ resource: 'tiktokAdsAdsExtras', operation: 'endSplitTest', tiktokAdsAreaSplitTestId: '1' }),
		/cannot be undone/,
	);
	await assert.rejects(
		run({ resource: 'tiktokAdsCommerce', operation: 'createGmvMaxCampaign', tiktokAdsAreaParams: '{"store_id": "s1"}' }),
		/moves or commits money: turn on Confirm/,
	);
	const funds = { advertiser_id: '7400', transfer_type: 'RECHARGE', cash_amount: 10 };
	await assert.rejects(
		run({ resource: 'tiktokAdsAccount', operation: 'transferBusinessCenterFunds', tiktokAdsAreaBcId: 'b1', tiktokAdsAreaParams: JSON.stringify(funds) }),
		/moves or commits money/,
	);
	const req = await run({
		resource: 'tiktokAdsAccount', operation: 'transferBusinessCenterFunds', tiktokAdsAreaBcId: 'b1', tiktokAdsAreaAdvertiserId: '7300',
		tiktokAdsAreaParams: JSON.stringify(funds), tiktokAdsAreaConfirm: true,
	});
	assert.equal(req.url, `${API}/business-centers/b1/transfer`);
	assert.deepEqual(req.qs, { advertiser_id: '7300' }, 'the ad account of the connection');
	assert.deepEqual(req.body, { ...funds, confirm: true }, "TikTok's target ad account stays in the body");
});

test('an answer that may be a file: JSON stays the item, a file becomes binary data', async () => {
	const execute = async (response) => {
		const calls = [];
		const ctx = {
			getInputData: () => [{ json: {} }],
			getNodeParameter: (name, _itemIndex, fallback) => {
				const params = { resource: 'tiktokAdsAccount', operation: 'getBusinessCenterInvoiceTask', tiktokAdsAreaBcId: 'b1', tiktokAdsAreaTaskId: 't1' };
				if (Object.prototype.hasOwnProperty.call(params, name)) return params[name];
				if (fallback !== undefined) return fallback;
				throw new Error(`missing parameter ${name}`);
			},
			getNode: () => ({ id: 'node-1', name: 'Upload Post', type: 'uploadPost', typeVersion: 2 }),
			getExecutionId: () => 'exec-1',
			helpers: {
				httpRequestWithAuthentication: async (_credential, options) => {
					calls.push(options);
					return response;
				},
				prepareBinaryData: async (buffer, fileName, mimeType) => ({ data: buffer.toString('base64'), fileName, mimeType }),
			},
		};
		const [[item]] = await new UploadPost().getNodeType(2).execute.call(ctx);
		return { req: calls[0], item };
	};
	const running = await execute({ statusCode: 200, headers: { 'content-type': 'application/json' }, body: Buffer.from('{"success":true,"data":{"status":"PROCESSING"}}') });
	assert.equal(running.req.url, `${API}/business-centers/b1/invoice-tasks/t1`);
	assert.equal(running.req.encoding, 'arraybuffer');
	assert.deepEqual(running.item.json, { success: true, data: { status: 'PROCESSING' } });
	assert.equal(running.item.binary, undefined);

	const xlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
	const done = await execute({ statusCode: 200, headers: { 'content-type': xlsx }, body: Buffer.from('PK\u0003\u0004') });
	assert.equal(done.item.binary.data.mimeType, xlsx);
	assert.equal(Buffer.from(done.item.binary.data.data, 'base64').toString('latin1'), 'PK\u0003\u0004');
	assert.equal(done.item.json.mime_type, xlsx);
});
