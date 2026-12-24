// Runs the compiled node's execute() for the LinkedIn Ad operations and checks the
// HTTP request each one sends: the documented route and field names (LinkedIn's own
// in most bodies), the ad account in the X-Ads-Account-Id header (never in the URL),
// draft by default, one request per item and nothing deleted without Confirm Delete.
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
	const params = NodeHelpers.getNodeParameters(properties, { resource: 'linkedinAds', operation, ...extra }, true, false, typeVersion2);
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

const API = 'https://api.upload-post.com/api/uploadposts/ads/linkedin';
const ACCOUNT = { linkedinAdsAccountId: '512345678' };
const header = (req) => req.headers?.['X-Ads-Account-Id'];
const criteria = (...rows) => ({ linkedinAdsTargeting: { criterion: rows } });
const SPAIN = criteria({ facet: 'locations', values: 'urn:li:geo:105646813' });
const SPAIN_CRITERIA = { include: { and: [{ or: { 'urn:li:adTargetingFacet:locations': ['urn:li:geo:105646813'] } }] } };
const START = '2027-01-01T00:00:00Z';
const START_MS = Date.parse(START);
const forLinkedin = (p) => p.displayOptions?.show?.resource?.includes('linkedinAds');
const operations = properties.find((p) => p.name === 'operation' && forLinkedin(p)).options;
const field = (name, operation) => properties.find((p) => p.name === name && forLinkedin(p) && p.displayOptions.show.operation?.includes(operation));
const withoutClock = (body, key = 'runSchedule') => {
	const { [key]: schedule, ...rest } = body;
	assert.ok(Math.abs(schedule.start - Date.now()) < 60000, 'starts now by default');
	assert.deepEqual(Object.keys(schedule), ['start']);
	return rest;
};

const CAMPAIGN = { linkedinAdsCampaignGroupId: '601', linkedinAdsName: 'Spring', linkedinAdsBid: 8, linkedinAdsDailyBudget: 50, ...SPAIN };
const BOOST = { linkedinAdsBoostPostUrn: 'urn:li:share:7300000000000000001', linkedinAdsBid: 8, linkedinAdsDailyBudget: 50, ...SPAIN };
const FORM = '{"headline": {"localized": {"en_US": "Guide"}}, "questions": [{"predefinedField": "EMAIL"}], "legalInfo": {"privacyPolicyUrl": "https://example.com/privacy"}}';
// What an operation needs besides the ids, to reach every route.
const NEEDED = {
	linkedinAdsGrantId: 'g_9xK2', linkedinAdsConnectId: '512345678', linkedinAdsDisconnectId: '512345678', linkedinAdsMemberId: 'urn:li:person:AbC',
	linkedinAdsCampaignId: '701', linkedinAdsCreativeId: '801', linkedinAdsLeadFormId: '901', linkedinAdsConversionId: '1001',
	linkedinAdsPageId: '1337', linkedinAdsPostUrn: 'urn:li:share:1', linkedinAdsText: 'Hello', linkedinAdsImageUrl: 'https://example.com/a.png',
	linkedinAdsFormContent: FORM, linkedinAdsCampaignIds: '701', linkedinAdsEvents: '[{"happened_at": 1, "email": "ana@example.com"}]',
	linkedinAdsConfirmDelete: true, ...CAMPAIGN, ...BOOST,
};
const RENAME = { linkedinAdsOptions: { name: 'New name' } };
const ROUTES = [
	['getConnectLink', 'POST', '/connect'],
	['listGrantAccounts', 'GET', '/grants/g_9xK2/accounts'],
	['listAccounts', 'GET', '/accounts'],
	['connectAccount', 'POST', '/accounts'],
	['disconnectAccount', 'DELETE', '/accounts/512345678'],
	['getAccount', 'GET', '/account'],
	['updateAccount', 'PATCH', '/account', RENAME],
	['listAccountUsers', 'GET', '/account/users'],
	['setAccountUser', 'POST', '/account/users'],
	['removeAccountUser', 'DELETE', '/account/users/urn%3Ali%3Aperson%3AAbC'],
	['boostPost', 'POST', '/boost'],
	['listCampaignGroups', 'GET', '/campaign-groups'],
	['createCampaignGroup', 'POST', '/campaign-groups'],
	['getCampaignGroup', 'GET', '/campaign-groups/601'],
	['updateCampaignGroup', 'PATCH', '/campaign-groups/601', RENAME],
	['deleteCampaignGroup', 'DELETE', '/campaign-groups/601'],
	['pauseCampaignGroup', 'POST', '/campaign-groups/601/pause'],
	['resumeCampaignGroup', 'POST', '/campaign-groups/601/resume'],
	['archiveCampaignGroup', 'POST', '/campaign-groups/601/archive'],
	['listCampaigns', 'GET', '/campaigns'],
	['createCampaign', 'POST', '/campaigns'],
	['getCampaign', 'GET', '/campaigns/701'],
	['updateCampaign', 'PATCH', '/campaigns/701', RENAME],
	['deleteCampaign', 'DELETE', '/campaigns/701'],
	['pauseCampaign', 'POST', '/campaigns/701/pause'],
	['resumeCampaign', 'POST', '/campaigns/701/resume'],
	['archiveCampaign', 'POST', '/campaigns/701/archive'],
	['listCreatives', 'GET', '/creatives'],
	['createCreative', 'POST', '/creatives'],
	['getCreative', 'GET', '/creatives/801'],
	['updateCreative', 'PATCH', '/creatives/801', RENAME],
	['deleteCreative', 'DELETE', '/creatives/801'],
	['pauseCreative', 'POST', '/creatives/801/pause'],
	['resumeCreative', 'POST', '/creatives/801/resume'],
	['archiveCreative', 'POST', '/creatives/801/archive'],
	['getInsights', 'GET', '/insights'],
	['listTargetingFacets', 'GET', '/targeting/facets'],
	['searchTargeting', 'GET', '/targeting/entities'],
	['countAudience', 'POST', '/targeting/audience-count'],
	['getBudgetPricing', 'POST', '/budget-pricing'],
	['listPages', 'GET', '/pages'],
	['listPagePosts', 'GET', '/pages/1337/posts'],
	['createPost', 'POST', '/posts'],
	['uploadImage', 'POST', '/images'],
	['listLeadForms', 'GET', '/lead-forms'],
	['createLeadForm', 'POST', '/lead-forms'],
	['getLeadForm', 'GET', '/lead-forms/901'],
	['updateLeadForm', 'PATCH', '/lead-forms/901', RENAME],
	['listLeads', 'GET', '/leads'],
	['listConversions', 'GET', '/conversions'],
	['createConversion', 'POST', '/conversions'],
	['updateConversion', 'PATCH', '/conversions/1001', RENAME],
	['associateConversion', 'POST', '/conversions/1001/campaigns'],
	['sendConversionEvents', 'POST', '/conversions/events'],
];
const CONNECTION = ['getConnectLink', 'listGrantAccounts', 'listAccounts', 'connectAccount', 'disconnectAccount'];
const IDEMPOTENT = [
	'boostPost', 'createCampaignGroup', 'createCampaign', 'createCreative', 'updateCampaignGroup', 'updateCampaign', 'updateCreative',
	'createPost', 'createLeadForm', 'createConversion', 'sendConversionEvents',
];

test('the resource and its operations are offered on version 2; version 1 is unchanged', () => {
	const resource = properties.find((p) => p.name === 'resource');
	assert.ok(resource.options.some((o) => o.value === 'linkedinAds'));
	assert.deepEqual(operations.map((o) => o.value).sort(), ROUTES.map(([op]) => op).sort());
	const names = operations.map((o) => o.name);
	assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)), 'operations sorted by name');
	for (const p of properties.filter((q) => forLinkedin(q) && q.type === 'collection')) {
		const labels = p.options.map((o) => o.displayName);
		assert.deepEqual(labels, [...labels].sort((a, b) => a.localeCompare(b)), `${p.displayOptions.show.operation}: fields sorted by name`);
		assert.equal(new Set(p.options.map((o) => o.name)).size, p.options.length, `${p.displayOptions.show.operation}: no repeated field`);
	}
	assert.ok(!JSON.stringify(node.getNodeType(1).description.properties).includes('linkedinAds'));
});

test('every operation calls its route once, with the ad account in the header and the profile in the query', async () => {
	for (const [operation, method, route, extra] of ROUTES) {
		const req = await ads(operation, { ...NEEDED, ...ACCOUNT, linkedinAdsProfile: 'my-profile', ...extra });
		assert.deepEqual([req.method, req.url], [method, `${API}${route}`], operation);
		const named = !CONNECTION.includes(operation);
		assert.equal(header(req), named ? '512345678' : undefined, `${operation}: account header`);
		assert.equal(req.qs?.profile_username, named ? 'my-profile' : undefined, `${operation}: profile`);
		assert.ok(!('account_id' in (req.qs ?? {})), `${operation}: never the ad account in the URL`);
	}
});

test('create campaign: a draft with LinkedIn\'s field names, money in the ad account\'s currency', async () => {
	const req = await ads('createCampaign', { ...ACCOUNT, ...CAMPAIGN });
	assert.deepEqual(withoutClock(req.body), {
		campaign_group_id: '601', name: 'Spring', type: 'SPONSORED_UPDATES', objectiveType: 'ENGAGEMENT', costType: 'CPM',
		unitCost: { amount: '8' }, dailyBudget: { amount: '50' }, targetingCriteria: SPAIN_CRITERIA, politicalIntent: 'NOT_POLITICAL',
		locale: { country: 'US', language: 'en' }, offsiteDeliveryEnabled: false, status: 'DRAFT',
	});
	assert.equal(req.qs, undefined);
	const full = await ads('createCampaign', {
		...CAMPAIGN, linkedinAdsDailyBudget: 0, linkedinAdsTotalBudget: 300.5, linkedinAdsStartTime: START, linkedinAdsEndTime: '2027-01-08T00:00:00+01:00',
		linkedinAdsStatus: 'ACTIVE', linkedinAdsPoliticalIntent: 'POLITICAL', linkedinAdsOffsite: true,
		linkedinAdsOptions: { extraFields: '{"pacingStrategy": "LIFETIME"}', idempotencyKey: 'c-1' },
	});
	assert.deepEqual(full.body.runSchedule, { start: START_MS, end: Date.parse('2027-01-08T00:00:00+01:00') });
	assert.deepEqual([full.body.totalBudget, full.body.dailyBudget], [{ amount: '300.5' }, undefined]);
	assert.deepEqual([full.body.status, full.body.politicalIntent, full.body.offsiteDeliveryEnabled], ['ACTIVE', 'POLITICAL', true]);
	assert.deepEqual([full.body.pacingStrategy, full.body.idempotency_key], ['LIFETIME', 'c-1']);
	await assert.rejects(ads('createCampaign', { ...CAMPAIGN, linkedinAdsDailyBudget: 0 }), /Set Daily Budget or Total Budget/);
	await assert.rejects(ads('createCampaign', { ...CAMPAIGN, linkedinAdsBid: 0 }), /Set Bid, or an automatic Bid Strategy/);
	await assert.rejects(ads('createCampaign', { ...CAMPAIGN, linkedinAdsStartTime: 'soon' }), /Start Time must be a date/);
	await assert.rejects(ads('createCampaign', { ...CAMPAIGN, linkedinAdsTargeting: {} }), /at least one criterion/);
});

test('campaign group and creative: drafts, and a creative shows a post or any LinkedIn content', async () => {
	const group = await ads('createCampaignGroup', { linkedinAdsName: 'Spring', linkedinAdsStartTime: START, linkedinAdsOptions: { totalBudget: 500 } });
	assert.deepEqual(group.body, { name: 'Spring', runSchedule: { start: START_MS }, status: 'DRAFT', totalBudget: { amount: '500' } });
	const creative = await ads('createCreative', {
		linkedinAdsCampaignId: '701', linkedinAdsName: 'Ad', linkedinAdsPostUrn: 'urn:li:share:1',
		linkedinAdsOptions: { leadFormId: '9', leadFormButton: 'SIGN_UP' },
	});
	assert.deepEqual(creative.body, {
		campaign_id: '701', name: 'Ad', content: { reference: 'urn:li:share:1' }, intendedStatus: 'DRAFT',
		leadgenCallToAction: { destination: 'urn:li:adForm:9', label: 'SIGN_UP' },
	});
	const text = await ads('createCreative', { linkedinAdsCampaignId: '701', linkedinAdsName: 'Ad', linkedinAdsOptions: { contentJson: '{"textAd": {"headline": "Hi"}}' } });
	assert.deepEqual(text.body.content, { textAd: { headline: 'Hi' } });
	await assert.rejects(ads('createCreative', { linkedinAdsCampaignId: '701', linkedinAdsName: 'Ad' }), /Post URN is required/);
});

test('boost: the API\'s own names, plain amounts and a draft unless Status is Active', async () => {
	const req = await ads('boostPost', { ...ACCOUNT, ...BOOST, linkedinAdsOptions: { name: 'Launch', idempotencyKey: 'b-1', offsite: true } });
	assert.deepEqual(withoutClock(req.body, 'run_schedule'), {
		post_urn: 'urn:li:share:7300000000000000001', objective_type: 'ENGAGEMENT', cost_type: 'CPM', unit_cost: 8, daily_budget: 50,
		targeting_criteria: SPAIN_CRITERIA, political_intent: 'NOT_POLITICAL', status: 'draft',
		name: 'Launch', idempotency_key: 'b-1', offsite_delivery_enabled: true,
	});
	const spanish = await ads('boostPost', { ...BOOST, linkedinAdsOptions: { country: 'ES', language: 'es' } });
	assert.deepEqual(spanish.body.locale, { country: 'ES', language: 'es' });
	await assert.rejects(ads('boostPost', { ...BOOST, linkedinAdsOptions: { language: 'es' } }), /together/);
	const active = await ads('boostPost', { ...BOOST, linkedinAdsBoostStatus: 'active' });
	assert.equal(active.body.status, 'active');
	await assert.rejects(ads('boostPost', { ...BOOST, linkedinAdsBoostPostUrn: '' }), /Post URN is required/);
	await assert.rejects(ads('boostPost', { ...BOOST, linkedinAdsDailyBudget: 0 }), /Set Daily Budget or Total Budget/);
});

test('automatic bid: a MAX_ strategy and no bid, in a campaign and in a boost', async () => {
	const campaign = await ads('createCampaign', { ...CAMPAIGN, linkedinAdsBid: 0, linkedinAdsOptions: { optimizationTargetType: 'MAX_CLICK' } });
	assert.deepEqual([campaign.body.optimizationTargetType, 'unitCost' in campaign.body], ['MAX_CLICK', false]);
	const boost = await ads('boostPost', { ...BOOST, linkedinAdsBid: 0, linkedinAdsOptions: { optimizationTargetType: 'MAX_IMPRESSION' } });
	assert.deepEqual([boost.body.optimization_target_type, 'unit_cost' in boost.body], ['MAX_IMPRESSION', false]);
	await assert.rejects(ads('boostPost', { ...BOOST, linkedinAdsBid: 0, linkedinAdsOptions: { optimizationTargetType: 'NONE' } }), /Set Bid, or an automatic Bid Strategy/);
});

test('boost for leads: the lead form and its button, by ID or URN', async () => {
	const LEADS = { ...BOOST, linkedinAdsObjective: 'LEAD_GENERATION' };
	for (const form of ['901', 'urn:li:adForm:901']) {
		const req = await ads('boostPost', { ...LEADS, linkedinAdsBoostLeadForm: form });
		assert.deepEqual([req.body.objective_type, req.body.leadgen_call_to_action], ['LEAD_GENERATION', { destination: 'urn:li:adForm:901', label: 'SIGN_UP' }]);
	}
	await assert.rejects(ads('boostPost', LEADS), /Lead Form ID is required/);
	assert.ok(!('leadgen_call_to_action' in (await ads('boostPost', BOOST)).body));
	await assert.rejects(ads('createCreative', { linkedinAdsCampaignId: '701', linkedinAdsName: 'Ad', linkedinAdsPostUrn: 'urn:li:share:1', linkedinAdsOptions: { leadFormId: '9' } }), /together/);
});

test('political intent: a declaration with two values, Not Political by default', () => {
	for (const operation of ['createCampaign', 'boostPost']) {
		const intent = field('linkedinAdsPoliticalIntent', operation);
		assert.deepEqual([intent.default, intent.options.map((o) => o.value)], ['NOT_POLITICAL', ['NOT_POLITICAL', 'POLITICAL']]);
		assert.match(intent.description, /Legal declaration that you make as the advertiser/);
	}
	assert.ok(!JSON.stringify(properties.filter(forLinkedin)).includes('NOT_DECLARED'));
});

test('status: draft by default, and Active and Resume say that they start spending', () => {
	for (const [operation, name] of [['boostPost', 'linkedinAdsBoostStatus'], ['createCampaignGroup', 'linkedinAdsStatus'], ['createCampaign', 'linkedinAdsStatus'], ['createCreative', 'linkedinAdsCreativeStatus']]) {
		const status = field(name, operation);
		assert.match(status.default, /^draft$/i, operation);
		assert.match(status.options.find((o) => /^active$/i.test(o.value)).description, /starts spending/);
		assert.match(status.description, /starts spending/);
	}
	for (const operation of ['resumeCampaign', 'resumeCampaignGroup', 'resumeCreative']) {
		assert.match(operations.find((o) => o.value === operation).description, /Starts spending/);
	}
	const all = JSON.stringify(properties.filter(forLinkedin));
	for (const word of [/not generally available/i, /allow-?list/i, /linkedin_ads_disabled/, /switch/i, /matched audience/i, /ads\/linkedin\/audiences/]) assert.doesNotMatch(all, word);
});

test('targeting: rows are ANDed, their values ORed, exclusions apart, and a JSON replaces them', async () => {
	const rows = criteria(
		{ facet: 'locations', values: 'urn:li:geo:1, urn:li:geo:2' },
		{ facet: 'urn:li:adTargetingFacet:titles', values: 'urn:li:title:9', operator: 'include' },
		{ facet: 'seniorities', values: 'urn:li:seniority:1', operator: 'exclude' },
		{ facet: 'seniorities', values: 'urn:li:seniority:2', operator: 'exclude' },
	);
	const count = await ads('countAudience', { ...ACCOUNT, ...rows });
	assert.deepEqual(count.body, { targeting_criteria: {
		include: { and: [
			{ or: { 'urn:li:adTargetingFacet:locations': ['urn:li:geo:1', 'urn:li:geo:2'] } },
			{ or: { 'urn:li:adTargetingFacet:titles': ['urn:li:title:9'] } },
		] },
		exclude: { or: { 'urn:li:adTargetingFacet:seniorities': ['urn:li:seniority:1', 'urn:li:seniority:2'] } },
	} });
	const json = await ads('getBudgetPricing', { linkedinAdsOptions: { targetingJson: JSON.stringify(SPAIN_CRITERIA), bidType: 'CPM', dailyBudget: 50 } });
	assert.deepEqual(json.body, { targeting_criteria: SPAIN_CRITERIA, bid_type: 'CPM', daily_budget: 50 });
	await assert.rejects(ads('countAudience', criteria({ facet: 'locations', values: 'Madrid' })), /"Madrid" is not a targeting value/);
	await assert.rejects(ads('countAudience', criteria({ facet: 'locations', values: 'urn:li:geo:1', operator: 'exclude' })), /at least one criterion to include/);
	const search = await ads('searchTargeting', { linkedinAdsFacet: 'locations', linkedinAdsQuery: 'Madrid', linkedinAdsOptions: { count: 10, start: 0 } });
	assert.deepEqual(search.qs, { facet: 'locations', query: 'Madrid', count: 10, start: 0 });
});

test('updates send only what changes, and fail with nothing to change', async () => {
	const campaign = await ads('updateCampaign', { linkedinAdsCampaignId: '701', linkedinAdsOptions: { dailyBudget: 80, idempotencyKey: 'k1' } });
	assert.deepEqual(campaign.body, { dailyBudget: { amount: '80' }, idempotency_key: 'k1' });
	const dates = await ads('updateCampaignGroup', { linkedinAdsCampaignGroupId: '601', linkedinAdsOptions: { startTime: START, endTime: '2027-01-08T00:00:00Z' } });
	assert.deepEqual(dates.body, { runSchedule: { start: START_MS, end: Date.parse('2027-01-08T00:00:00Z') } });
	await assert.rejects(ads('updateCampaign', { linkedinAdsCampaignId: '701', linkedinAdsOptions: { endTime: START } }), /Set Start Time too/);
	const rule = await ads('updateConversion', { linkedinAdsConversionId: '1001', linkedinAdsOptions: { enabled: false } });
	assert.deepEqual(rule.body, { enabled: false });
	const removed = await ads('updateCampaign', { linkedinAdsCampaignId: '701', linkedinAdsOptions: { extraFields: '{"totalBudget": null}' } });
	assert.deepEqual(removed.body, { totalBudget: null });
	const account = await ads('updateAccount', { linkedinAdsOptions: { notifiedOnEndOfCampaign: false } });
	assert.deepEqual(account.body, { notifiedOnEndOfCampaign: false });
	await assert.rejects(ads('updateCreative', { linkedinAdsCreativeId: '801' }), /Nothing to change/);
	await assert.rejects(ads('updateCampaign', { linkedinAdsCampaignId: '701', linkedinAdsOptions: { idempotencyKey: 'k1' } }), /Nothing to change/);
});

test('deletes send nothing without Confirm Delete', async () => {
	const deletes = ROUTES.filter(([op]) => /^(delete|remove)/.test(op));
	assert.equal(deletes.length, 4);
	for (const [operation, , route] of deletes) {
		assert.ok(field('linkedinAdsConfirmDelete', operation), `${operation} shows Confirm Delete`);
		const { calls, run } = await send(operation, { ...NEEDED, linkedinAdsConfirmDelete: false });
		await assert.rejects(run, /Confirm Delete/, operation);
		assert.equal(calls.length, 0, `${operation} sent nothing`);
		const req = await ads(operation, NEEDED);
		assert.deepEqual([req.method, req.url, req.qs], ['DELETE', `${API}${route}`, { confirm: true }]);
	}
});

test('a write that fails is not sent again, and Idempotency Key is offered where the API takes it', async () => {
	for (const operation of ['boostPost', 'createCampaign', 'resumeCampaign', 'sendConversionEvents']) {
		const { calls, run } = await send(operation, NEEDED, async () => { throw new Error('502 write_outcome_unknown'); });
		await assert.rejects(run, /write_outcome_unknown/);
		assert.equal(calls.length, 1, operation);
	}
	for (const [operation] of ROUTES) {
		const offered = Boolean(field('linkedinAdsOptions', operation)?.options.some((o) => o.name === 'idempotencyKey'));
		assert.equal(offered, IDEMPOTENT.includes(operation), `${operation}: Idempotency Key`);
	}
});

test('leads: filters in the query', async () => {
	const leads = await ads('listLeads', { ...ACCOUNT, linkedinAdsOptions: { formId: '901', formVersion: 2, since: START, until: '2027-01-31T00:00:00Z', testLeads: false, leadType: 'EVENT', pageId: '1337', count: 100 } });
	assert.deepEqual([leads.method, leads.url, leads.body], ['GET', `${API}/leads`, undefined]);
	assert.deepEqual(leads.qs, { form_id: '901', form_version: 2, since: START, until: '2027-01-31T00:00:00Z', test_leads: false, lead_type: 'EVENT', organization_id: '1337', count: 100 });
	await assert.rejects(ads('listLeads', { linkedinAdsOptions: { leadType: 'COMPANY' } }), /Set Page ID/);
	assert.deepEqual((await ads('listLeads')).qs, {});
	const form = await ads('createLeadForm', { linkedinAdsName: 'Guide', linkedinAdsFormContent: FORM, linkedinAdsCountry: 'ES', linkedinAdsLanguage: 'es', linkedinAdsOptions: { state: 'PUBLISHED', hiddenFields: '[{"name": "source", "value": "n8n"}]' } });
	assert.deepEqual(form.body, {
		name: 'Guide', content: JSON.parse(FORM), creationLocale: { country: 'ES', language: 'es' }, state: 'PUBLISHED', hiddenFields: [{ name: 'source', value: 'n8n' }],
	});
	await assert.rejects(ads('createLeadForm', { linkedinAdsName: 'Guide', linkedinAdsFormContent: '[]' }), /must be a JSON object/);
});

test('conversions: the rule, its campaigns and the events, whole', async () => {
	const rule = await ads('createConversion', { linkedinAdsName: 'Sale', linkedinAdsConversionType: 'PURCHASE', linkedinAdsOptions: { autoAssociation: 'ALL_CAMPAIGNS', clickWindow: 7, value: 20, valueCurrency: 'EUR', valueType: 'FIXED' } });
	assert.deepEqual(rule.body, { name: 'Sale', type: 'PURCHASE', auto_association: 'ALL_CAMPAIGNS', postClickAttributionWindowSize: 7, value: { amount: '20', currencyCode: 'EUR' }, valueType: 'FIXED' });
	const attach = await ads('associateConversion', { linkedinAdsConversionId: '1001', linkedinAdsCampaignIds: '701, 702' });
	assert.deepEqual(attach.body, { campaign_ids: ['701', '702'] });
	const events = [{ happened_at: START_MS, email: 'ana@example.com', value: 49.9, currency: 'EUR', event_id: 'order-1' }, { happened_at: START_MS, sha256_email: 'a'.repeat(64), external_ids: ['crm-7'], value: 0 }, { happened_at: START_MS, first_name: 'Ana', last_name: 'Diaz', company: 'Acme' }];
	const sent = await ads('sendConversionEvents', { ...ACCOUNT, linkedinAdsConversionId: '1001', linkedinAdsEvents: JSON.stringify(events), linkedinAdsOptions: { idempotencyKey: 'e-1' } });
	assert.deepEqual([sent.url, sent.body], [`${API}/conversions/events`, { conversion_id: '1001', events, idempotency_key: 'e-1' }]);
	await assert.rejects(ads('sendConversionEvents', { linkedinAdsConversionId: '1001', linkedinAdsEvents: '{"email": "ana@example.com"}' }), /must be a JSON list/);
});

test('lists, insights, posts and images', async () => {
	const campaigns = await ads('listCampaigns', { linkedinAdsOptions: { campaignGroupIds: '601, 602', campaignTypes: ['TEXT_AD', 'DYNAMIC'], statuses: 'ACTIVE, PAUSED', testObjects: false, pageSize: 50, nextPage: 'c1', sortOrder: 'ASCENDING' } });
	assert.deepEqual(campaigns.qs, { campaign_group_id: '601,602', type: 'TEXT_AD,DYNAMIC', status: 'ACTIVE,PAUSED', test: false, page_size: 50, page_token: 'c1', sort_order: 'ASCENDING' });
	const report = await ads('getInsights', { linkedinAdsLevel: 'creative', linkedinAdsIds: '801, 802', linkedinAdsOptions: { startDate: '2027-01-01', granularity: 'daily', breakdown: 'industry', metrics: 'impressions, clicks', campaignIds: '701' } });
	assert.deepEqual(report.qs, { level: 'creative', ids: '801,802', start_date: '2027-01-01', granularity: 'daily', breakdown: 'industry', metrics: 'impressions,clicks', campaign_id: '701' });
	assert.deepEqual((await ads('getInsights', { linkedinAdsLevel: 'account', linkedinAdsIds: '801', linkedinAdsOptions: { campaignIds: '701' } })).qs, { level: 'account', campaign_id: '701' });
	const post = await ads('createPost', { linkedinAdsPageId: '1337', linkedinAdsText: 'Hello', linkedinAdsOptions: { imageUrn: 'urn:li:image:1', disableReshare: true } });
	assert.deepEqual(post.body, { organization_id: '1337', commentary: 'Hello', content: { media: { id: 'urn:li:image:1' } }, disable_reshare: true });
	await assert.rejects(ads('createPost', { linkedinAdsPageId: '1337' }), /Text is required/);
	const image = await ads('uploadImage', { linkedinAdsPageId: '1337', linkedinAdsImageUrl: 'https://example.com/a.png', linkedinAdsOptions: { imageName: 'Banner' } });
	assert.deepEqual(image.body, { organization_id: '1337', image_url: 'https://example.com/a.png', name: 'Banner' });
});

test('connect, connect another account of the sign-in, disconnect and account users', async () => {
	const link = await ads('getConnectLink', { linkedinAdsLinkProfile: 'my-profile', linkedinAdsRedirectUrl: 'https://example.com/done' });
	assert.deepEqual([link.url, link.body, link.qs], [`${API}/connect`, { profile_username: 'my-profile', redirect_url: 'https://example.com/done' }, undefined]);
	const connected = await ads('connectAccount', { linkedinAdsGrantId: 'g_9xK2', linkedinAdsConnectId: '512345678', linkedinAdsLinkProfile: 'client-a', linkedinAdsMakeDefault: true });
	assert.deepEqual(connected.body, { grant_id: 'g_9xK2', account_id: '512345678', profile_username: 'client-a', default: true });
	const gone = await ads('disconnectAccount', { linkedinAdsDisconnectId: '512345678', linkedinAdsUnlinkProfile: 'my-profile' });
	assert.deepEqual([gone.url, gone.qs, header(gone)], [`${API}/accounts/512345678`, { profile_username: 'my-profile' }, undefined]);
	const user = await ads('setAccountUser', { linkedinAdsMemberId: 'AbC', linkedinAdsRole: 'CAMPAIGN_MANAGER' });
	assert.deepEqual(user.body, { member_id: 'AbC', role: 'CAMPAIGN_MANAGER' });
});

test('"Manual entry..." is never sent as a profile', async () => {
	for (const [operation, name] of [['listCampaigns', 'linkedinAdsProfile'], ['getConnectLink', 'linkedinAdsLinkProfile'], ['disconnectAccount', 'linkedinAdsUnlinkProfile']]) {
		const { calls, run } = await send(operation, { ...NEEDED, [name]: '__manual_user__' });
		await assert.rejects(run, /Choose a profile/, operation);
		assert.equal(calls.length, 0);
	}
});
