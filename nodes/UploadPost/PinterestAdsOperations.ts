import { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';

import { bool, fail, jsonObjectParam, NetworkContext, NetworkRequest, param, parseJson, putFilled, requireStr, str } from './NetworkOperations';

// Pinterest Ads on the customer's own Pinterest ad account (Pinterest API v5):
// campaigns, ad groups and ads, metrics, the Pins an ad can promote, and Call
// API for any other ads operation of Pinterest (audiences, keywords, conversion
// tags, targeting values, reports...). Pinterest charges the spend to that ad
// account; Upload-Post never does. Everything is created paused unless Status
// is Active. The ad account goes in the X-Ads-Account-Id header.

const P = '/uploadposts/ads/pinterest';
const RESOURCE = 'pinterestAds';
const MICRO = 1_000_000;

type PinterestAdsRequest = NetworkRequest & { headers?: IDataObject };

const call = (method: NetworkRequest['method'], endpoint: string, payload: unknown, headers: IDataObject = {}): PinterestAdsRequest => {
	const base: PinterestAdsRequest = { endpoint, method, isUploadOperation: false, waitForCompletion: false };
	if (Object.keys(headers).length) base.headers = headers;
	if (method === 'GET' || method === 'DELETE') return { ...base, qs: payload as IDataObject };
	return { ...base, body: payload as IDataObject };
};

const show = (operation: string[], extra: IDataObject = {}) => ({ show: { resource: [RESOURCE], operation, ...extra } });

const LEVELS = ['Campaign', 'AdGroup', 'Ad'];
const LEVEL_PATH: Record<string, string> = { Campaign: 'campaigns', AdGroup: 'ad-groups', Ad: 'ads' };
const LEVEL_LABEL: Record<string, string> = { Campaign: 'Campaign', AdGroup: 'Ad Group', Ad: 'Ad' };
const STATUS_OPS = LEVELS.flatMap((l) => [`pause${l}`, `resume${l}`, `archive${l}`]);
const CAMPAIGN_ID_OPS = ['pauseCampaign', 'resumeCampaign', 'archiveCampaign', 'updateCampaign', 'createAdGroup'];
const AD_GROUP_ID_OPS = ['pauseAdGroup', 'resumeAdGroup', 'archiveAdGroup', 'updateAdGroup', 'createAd'];
const AD_ID_OPS = ['pauseAd', 'resumeAd', 'archiveAd', 'updateAd'];
const CREATE_OPS = ['createCampaign', 'createAdGroup', 'createAd'];
const UPDATE_OPS = ['updateCampaign', 'updateAdGroup', 'updateAd'];
const LIST_OPS = ['listCampaigns', 'listAdGroups', 'listAds'];
const NO_ACCOUNT_OPS = ['getConnectLink', 'listAccounts', 'disconnectAccount', 'listApiOperations'];
const ALL_OPS = [
	'getConnectLink', 'listAccounts', 'getAccount', 'disconnectAccount', 'listCampaigns', 'createCampaign', 'updateCampaign',
	'listAdGroups', 'createAdGroup', 'updateAdGroup', 'listAds', 'createAd', 'updateAd', ...STATUS_OPS, 'getInsights',
	'listPins', 'listApiOperations', 'callApi',
];
const ACCOUNT_OPS = ALL_OPS.filter((op) => !NO_ACCOUNT_OPS.includes(op));

export const pinterestAdsProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Archive Ad', value: 'archiveAd', action: 'Archive a pinterest ad', description: 'Stops it for good: cannot be undone' },
			{ name: 'Archive Ad Group', value: 'archiveAdGroup', action: 'Archive a pinterest ad group', description: 'Stops it for good: cannot be undone' },
			{ name: 'Archive Campaign', value: 'archiveCampaign', action: 'Archive a pinterest campaign', description: 'Stops it for good: cannot be undone' },
			{ name: 'Call API', value: 'callApi', action: 'Call any pinterest ads operation', description: 'Any other ads operation of Pinterest API v5: audiences, keywords, conversion tags, targeting values, reports' },
			{ name: 'Create Ad', value: 'createAd', action: 'Create a pinterest ad', description: 'Promotes a Pin in an ad group. Created paused.' },
			{ name: 'Create Ad Group', value: 'createAdGroup', action: 'Create a pinterest ad group', description: 'Billing, bid and targeting under a campaign. Created paused.' },
			{ name: 'Create Campaign', value: 'createCampaign', action: 'Create a pinterest campaign', description: 'A campaign with an objective. Created paused.' },
			{ name: 'Disconnect Account', value: 'disconnectAccount', action: 'Disconnect a pinterest ad account', description: 'Forget the ad account, or only unlink it from a profile. Its campaigns keep running in Pinterest.' },
			{ name: 'Get Account', value: 'getAccount', action: 'Get a pinterest ad account', description: 'Live name, currency, country and owner' },
			{ name: 'Get Connect Link', value: 'getConnectLink', action: 'Get the link to connect a pinterest ad account', description: 'Pinterest page where the ad account owner approves Upload-Post. The Pinterest publishing connection is not changed.' },
			{ name: 'Get Insights', value: 'getInsights', action: 'Get pinterest ads metrics', description: 'Spend, impressions, clicks, CTR and more, by account, campaign, ad group or ad' },
			{ name: 'List Accounts', value: 'listAccounts', action: 'List connected pinterest ad accounts', description: 'Connected ad accounts with their linked profiles' },
			{ name: 'List Ad Groups', value: 'listAdGroups', action: 'List pinterest ad groups', description: 'As Pinterest has them, also those made in Pinterest Ads Manager' },
			{ name: 'List Ads', value: 'listAds', action: 'List pinterest ads', description: 'As Pinterest has them, also those made in Pinterest Ads Manager' },
			{ name: 'List API Operations', value: 'listApiOperations', action: 'List the pinterest ads operations of call api', description: 'Every operation Call API accepts, with its method, route and whether it is available' },
			{ name: 'List Campaigns', value: 'listCampaigns', action: 'List pinterest campaigns', description: 'As Pinterest has them, also those made in Pinterest Ads Manager' },
			{ name: 'List Pins', value: 'listPins', action: 'List the pins an ad can promote', description: 'Pins of the ad account (Pin ID for Create Ad)' },
			{ name: 'Pause Ad', value: 'pauseAd', action: 'Pause a pinterest ad' },
			{ name: 'Pause Ad Group', value: 'pauseAdGroup', action: 'Pause a pinterest ad group' },
			{ name: 'Pause Campaign', value: 'pauseCampaign', action: 'Pause a pinterest campaign', description: 'Stops everything under it' },
			{ name: 'Resume Ad', value: 'resumeAd', action: 'Resume a pinterest ad', description: 'Can start spending right away' },
			{ name: 'Resume Ad Group', value: 'resumeAdGroup', action: 'Resume a pinterest ad group', description: 'Can start spending right away' },
			{ name: 'Resume Campaign', value: 'resumeCampaign', action: 'Resume a pinterest campaign', description: 'Can start spending right away' },
			{ name: 'Update Ad', value: 'updateAd', action: 'Update a pinterest ad', description: 'Name, destination URL or other Pinterest fields' },
			{ name: 'Update Ad Group', value: 'updateAdGroup', action: 'Update a pinterest ad group', description: 'Name, bid, budget or other Pinterest fields' },
			{ name: 'Update Campaign', value: 'updateCampaign', action: 'Update a pinterest campaign', description: 'Name, daily spend cap or other Pinterest fields' },
		],
		default: 'listCampaigns',
		displayOptions: { show: { resource: [RESOURCE] } },
	},
	{
		displayName:
			'Spend runs on your own Pinterest ad account: Pinterest charges it, Upload-Post never does. Everything is created paused unless Status is Active. Amounts are in the ad account\'s currency.',
		name: 'pinterestAdsNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { resource: [RESOURCE] } },
	},

	// ---- Which ad account ----
	{
		displayName: 'Profile Name or ID',
		name: 'pinterestAdsProfile',
		type: 'options',
		default: '',
		description: 'Use only the Pinterest ad account linked to this profile (never the default). Empty = the ad account in Ad Account ID, the only one or the default one. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: show([...ACCOUNT_OPS, 'getConnectLink']),
	},
	{
		displayName: 'Ad Account ID',
		name: 'pinterestAdsAccountId',
		type: 'string',
		default: '',
		placeholder: '549755885175',
		description: 'Connected Pinterest ad account (ad_account_id from List Accounts). Empty = the one linked to the profile, the only one or the default one.',
		displayOptions: show(ACCOUNT_OPS),
	},
	{
		displayName: 'Redirect URL',
		name: 'pinterestAdsRedirectUrl',
		type: 'string',
		default: '',
		description: 'Where the Upload-Post dashboard sends the user after connecting',
		displayOptions: show(['getConnectLink']),
	},
	{
		displayName: 'Ad Account ID',
		name: 'pinterestAdsDisconnectId',
		type: 'string',
		required: true,
		default: '',
		description: 'The ad account to disconnect (ad_account_id from List Accounts)',
		displayOptions: show(['disconnectAccount']),
	},
	{
		displayName: 'Only Unlink From Profile Name or ID',
		name: 'pinterestAdsUnlinkProfile',
		type: 'options',
		default: '',
		description: 'Only unlink the ad account from this profile. Empty = disconnect it from Upload-Post and unlink every profile. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: show(['disconnectAccount']),
	},

	// ---- Objects ----
	{
		displayName: 'Campaign ID',
		name: 'pinterestAdsCampaignId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show(CAMPAIGN_ID_OPS),
	},
	{
		displayName: 'Ad Group ID',
		name: 'pinterestAdsAdGroupId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show(AD_GROUP_ID_OPS),
	},
	{
		displayName: 'Ad ID',
		name: 'pinterestAdsAdId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show(AD_ID_OPS),
	},

	// ---- Create and update ----
	{
		displayName: 'Name',
		name: 'pinterestAdsName',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show(['createCampaign', 'createAdGroup']),
	},
	{
		displayName: 'Name',
		name: 'pinterestAdsOptionalName',
		type: 'string',
		default: '',
		description: 'Empty = keep it (update) or let Pinterest name it (Create Ad)',
		displayOptions: show(['createAd', ...UPDATE_OPS]),
	},
	{
		displayName: 'Objective',
		name: 'pinterestAdsObjective',
		type: 'options',
		options: [
			{ name: 'Awareness', value: 'AWARENESS' },
			{ name: 'Catalog Sales', value: 'CATALOG_SALES' },
			{ name: 'Consideration', value: 'CONSIDERATION' },
			{ name: 'Video Completion', value: 'VIDEO_COMPLETION' },
			{ name: 'Video View', value: 'VIDEO_VIEW' },
			{ name: 'Web Conversion', value: 'WEB_CONVERSION' },
			{ name: 'Web Sessions', value: 'WEB_SESSIONS' },
		],
		default: 'AWARENESS',
		displayOptions: show(['createCampaign']),
	},
	{
		displayName: 'Daily Spend Cap',
		name: 'pinterestAdsDailySpendCap',
		type: 'number',
		typeOptions: { minValue: 0, numberPrecision: 2 },
		default: 0,
		description: 'Campaign budget per day in the ad account\'s currency (0 = none; then each ad group needs its own budget). With it, ad groups must not have a budget.',
		displayOptions: show(['createCampaign', 'updateCampaign']),
	},
	{
		displayName: 'Billable Event',
		name: 'pinterestAdsBillableEvent',
		type: 'options',
		options: [
			{ name: 'Clickthrough', value: 'CLICKTHROUGH' },
			{ name: 'Impression', value: 'IMPRESSION' },
			{ name: 'Video View 50% (MRC)', value: 'VIDEO_V_50_MRC' },
		],
		default: 'IMPRESSION',
		description: 'What Pinterest charges for',
		displayOptions: show(['createAdGroup']),
	},
	{
		displayName: 'Bid',
		name: 'pinterestAdsBid',
		type: 'number',
		typeOptions: { minValue: 0, numberPrecision: 2 },
		default: 0,
		description: 'Bid per billable event in the ad account\'s currency (0 = automatic bidding / unchanged)',
		displayOptions: show(['createAdGroup', 'updateAdGroup']),
	},
	{
		displayName: 'Daily Budget',
		name: 'pinterestAdsAdGroupBudget',
		type: 'number',
		typeOptions: { minValue: 0, numberPrecision: 2 },
		default: 0,
		description: 'Ad group budget per day in the ad account\'s currency. Only when the campaign has no Daily Spend Cap (0 = none / unchanged).',
		displayOptions: show(['createAdGroup', 'updateAdGroup']),
	},
	{
		displayName: 'Countries',
		name: 'pinterestAdsCountries',
		type: 'string',
		default: '',
		placeholder: 'ES, MX',
		description: 'Country codes to target, comma-separated (targeting_spec GEO). Empty = Pinterest\'s default.',
		displayOptions: show(['createAdGroup']),
	},
	{
		displayName: 'Pin ID',
		name: 'pinterestAdsPinId',
		type: 'string',
		required: true,
		default: '',
		description: 'The Pin to promote (from List Pins)',
		displayOptions: show(['createAd']),
	},
	{
		displayName: 'Creative Type',
		name: 'pinterestAdsCreativeType',
		type: 'options',
		options: [
			{ name: 'Carousel', value: 'CAROUSEL' },
			{ name: 'Regular', value: 'REGULAR' },
			{ name: 'Video', value: 'VIDEO' },
		],
		default: 'REGULAR',
		description: 'VIDEO for a video Pin, CAROUSEL for a carousel Pin, REGULAR for an image Pin',
		displayOptions: show(['createAd']),
	},
	{
		displayName: 'Destination URL',
		name: 'pinterestAdsDestinationUrl',
		type: 'string',
		default: '',
		description: 'Where the ad takes people. Empty = the Pin\'s link (create) or unchanged (update).',
		displayOptions: show(['createAd', 'updateAd']),
	},
	{
		displayName: 'Status',
		name: 'pinterestAdsStatus',
		type: 'options',
		options: [
			{ name: 'Paused', value: 'PAUSED' },
			{ name: 'Active (Can Start Spending)', value: 'ACTIVE' },
		],
		default: 'PAUSED',
		displayOptions: show(CREATE_OPS),
	},
	{
		displayName: 'Additional Fields (JSON)',
		name: 'pinterestAdsFields',
		type: 'json',
		default: '',
		description: 'Other fields with Pinterest\'s own names, e.g. {"lifetime_spend_cap": 100000000, "end_time": 1767225599} or {"targeting_spec": {"AGE_BUCKET": ["25-34"]}}. Money in micro-currency (1 = 1000000). They override the fields above.',
		displayOptions: show([...CREATE_OPS, ...UPDATE_OPS]),
	},

	// ---- Lists ----
	{
		displayName: 'Statuses',
		name: 'pinterestAdsStatuses',
		type: 'multiOptions',
		options: [
			{ name: 'Active', value: 'ACTIVE' },
			{ name: 'Archived', value: 'ARCHIVED' },
			{ name: 'Paused', value: 'PAUSED' },
		],
		default: [],
		description: 'Only these statuses. Empty = Pinterest\'s default.',
		displayOptions: show(LIST_OPS),
	},
	{
		displayName: 'IDs',
		name: 'pinterestAdsIds',
		type: 'string',
		default: '',
		description: 'Only these IDs, comma-separated. Get Insights: required except for the Ad Account level.',
		displayOptions: show([...LIST_OPS, 'getInsights']),
	},
	{
		displayName: 'Of Campaigns',
		name: 'pinterestAdsFilterCampaignIds',
		type: 'string',
		default: '',
		description: 'Only those of these campaigns, comma-separated',
		displayOptions: show(['listAdGroups', 'listAds']),
	},
	{
		displayName: 'Of Ad Groups',
		name: 'pinterestAdsFilterAdGroupIds',
		type: 'string',
		default: '',
		description: 'Only those of these ad groups, comma-separated',
		displayOptions: show(['listAds']),
	},
	{
		displayName: 'Page Size',
		name: 'pinterestAdsPageSize',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 250 },
		default: 25,
		displayOptions: show([...LIST_OPS, 'listPins']),
	},
	{
		displayName: 'Bookmark',
		name: 'pinterestAdsBookmark',
		type: 'string',
		default: '',
		description: 'Next page: the bookmark of the previous answer',
		displayOptions: show([...LIST_OPS, 'listPins']),
	},

	// ---- Insights ----
	{
		displayName: 'Level',
		name: 'pinterestAdsLevel',
		type: 'options',
		options: [
			{ name: 'Ad', value: 'ad' },
			{ name: 'Ad Account', value: 'account' },
			{ name: 'Ad Group', value: 'ad_group' },
			{ name: 'Campaign', value: 'campaign' },
		],
		default: 'campaign',
		displayOptions: show(['getInsights']),
	},
	{
		displayName: 'Start Date',
		name: 'pinterestAdsStartDate',
		type: 'string',
		default: '',
		placeholder: '2026-11-25',
		description: 'YYYY-MM-DD. Empty = 7 days ago. At most 90 days per request.',
		displayOptions: show(['getInsights']),
	},
	{
		displayName: 'End Date',
		name: 'pinterestAdsEndDate',
		type: 'string',
		default: '',
		placeholder: '2026-12-02',
		description: 'YYYY-MM-DD. Empty = today.',
		displayOptions: show(['getInsights']),
	},
	{
		displayName: 'Granularity',
		name: 'pinterestAdsGranularity',
		type: 'options',
		options: [
			{ name: 'Day', value: 'DAY' },
			{ name: 'Hour', value: 'HOUR' },
			{ name: 'Month', value: 'MONTH' },
			{ name: 'Total', value: 'TOTAL' },
			{ name: 'Week', value: 'WEEK' },
		],
		default: 'DAY',
		displayOptions: show(['getInsights']),
	},
	{
		displayName: 'Columns',
		name: 'pinterestAdsColumns',
		type: 'string',
		default: '',
		placeholder: 'SPEND_IN_MICRO_DOLLAR,TOTAL_IMPRESSION,TOTAL_CLICKTHROUGH,CTR',
		description: 'Pinterest\'s column names, comma-separated. Empty = spend, impressions, clicks, CTR and more.',
		displayOptions: show(['getInsights']),
	},

	// ---- Call API ----
	{
		displayName: 'Method',
		name: 'pinterestAdsMethod',
		type: 'options',
		options: [
			{ name: 'DELETE', value: 'DELETE' },
			{ name: 'GET', value: 'GET' },
			{ name: 'PATCH', value: 'PATCH' },
			{ name: 'POST', value: 'POST' },
		],
		default: 'GET',
		displayOptions: show(['callApi']),
	},
	{
		displayName: 'Endpoint',
		name: 'pinterestAdsEndpoint',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'audiences',
		description: 'The Pinterest API v5 path without ad_accounts/{ad_account_id}/, e.g. audiences, keywords, conversion_tags, resources/targeting/GEO. List API Operations lists them.',
		displayOptions: show(['callApi']),
	},
	{
		displayName: 'Query (JSON)',
		name: 'pinterestAdsQuery',
		type: 'json',
		default: '',
		description: 'Pinterest\'s query parameters as a JSON object, e.g. {"page_size": 50}',
		displayOptions: show(['callApi']),
	},
	{
		displayName: 'Body (JSON)',
		name: 'pinterestAdsBody',
		type: 'json',
		default: '',
		description: 'Pinterest\'s JSON body (an object or a list). Created items are paused unless they set a status.',
		displayOptions: show(['callApi'], { pinterestAdsMethod: ['POST', 'PATCH', 'DELETE'] }),
	},
	{
		displayName: 'Confirm Delete',
		name: 'pinterestAdsConfirmDelete',
		type: 'boolean',
		default: false,
		description: 'Whether to really delete. Deleting cannot be undone; nothing is sent without it.',
		displayOptions: show(['callApi'], { pinterestAdsMethod: ['DELETE'] }),
	},
];

const csv = (raw: string): string[] =>
	raw
		.split(/[\n,]/)
		.map((v) => v.trim())
		.filter(Boolean);

const id = (ctx: NetworkContext, name: string, what: string) => encodeURIComponent(requireStr(ctx, name, what));

const micro = (ctx: NetworkContext, name: string): number | undefined => {
	const amount = Number(param(ctx, name, 0));
	return Number.isFinite(amount) && amount > 0 ? Math.round(amount * MICRO) : undefined;
};

/** The account choice: the profile in the query, the ad account in the X-Ads-Account-Id header. */
const choice = (ctx: NetworkContext): { qs: IDataObject; headers: IDataObject } => {
	const qs: IDataObject = {};
	putFilled(ctx, qs, [['pinterestAdsProfile', 'profile_username']]);
	const headers: IDataObject = {};
	const account = str(ctx, 'pinterestAdsAccountId');
	if (account) headers['X-Ads-Account-Id'] = account;
	return { qs, headers };
};

const listQuery = (ctx: NetworkContext, filters: Array<[string, string]> = []): IDataObject => {
	const { qs } = choice(ctx);
	const statuses = param(ctx, 'pinterestAdsStatuses', []) as string[];
	if (Array.isArray(statuses) && statuses.length) qs.entity_statuses = statuses.join(',');
	putFilled(ctx, qs, [...filters, ['pinterestAdsBookmark', 'bookmark']]);
	const size = Number(param(ctx, 'pinterestAdsPageSize', 0));
	if (Number.isInteger(size) && size >= 1) qs.page_size = Math.min(size, 250);
	return qs;
};

const ids = (ctx: NetworkContext, name: string): string => csv(str(ctx, name)).join(',');

export const buildPinterestAdsRequest = (node: IExecuteFunctions, itemIndex: number, operation: string): PinterestAdsRequest => {
	const ctx: NetworkContext = { node, itemIndex, operation };
	const { qs, headers } = choice(ctx);
	// Writes: the body is Pinterest's fields only; the profile goes in the query.
	const send = (method: NetworkRequest['method'], endpoint: string, body: IDataObject) => {
		const request = call(method, endpoint, body, headers);
		if (Object.keys(qs).length) request.qs = { ...qs };
		return request;
	};

	const status = /^(pause|resume|archive)(Campaign|AdGroup|Ad)$/.exec(operation);
	if (status) {
		const [, action, level] = status;
		const objectId = id(ctx, `pinterestAds${level}Id`, `${LEVEL_LABEL[level]} ID`);
		return send('POST', `${P}/${LEVEL_PATH[level]}/${objectId}/${action}`, {});
	}
	const create = /^create(Campaign|AdGroup|Ad)$/.exec(operation);
	const update = /^update(Campaign|AdGroup|Ad)$/.exec(operation);
	if (create || update) {
		const level = (create ?? update)![1];
		const body: IDataObject = {};
		if (create) body.status = str(ctx, 'pinterestAdsStatus') || 'PAUSED';
		if (level === 'Campaign') {
			if (create) {
				body.name = requireStr(ctx, 'pinterestAdsName', 'Name');
				body.objective_type = str(ctx, 'pinterestAdsObjective') || 'AWARENESS';
			}
			const cap = micro(ctx, 'pinterestAdsDailySpendCap');
			if (cap !== undefined) body.daily_spend_cap = cap;
		} else if (level === 'AdGroup') {
			if (create) {
				body.campaign_id = requireStr(ctx, 'pinterestAdsCampaignId', 'Campaign ID');
				body.name = requireStr(ctx, 'pinterestAdsName', 'Name');
				body.billable_event = str(ctx, 'pinterestAdsBillableEvent') || 'IMPRESSION';
				const countries = csv(str(ctx, 'pinterestAdsCountries')).map((c) => c.toUpperCase());
				if (countries.length) body.targeting_spec = { GEO: countries };
			}
			const bid = micro(ctx, 'pinterestAdsBid');
			if (bid !== undefined) body.bid_in_micro_currency = bid;
			const budget = micro(ctx, 'pinterestAdsAdGroupBudget');
			if (budget !== undefined) {
				body.budget_in_micro_currency = budget;
				body.budget_type = 'DAILY';
			}
		} else {
			if (create) {
				body.ad_group_id = requireStr(ctx, 'pinterestAdsAdGroupId', 'Ad Group ID');
				body.pin_id = requireStr(ctx, 'pinterestAdsPinId', 'Pin ID');
				body.creative_type = str(ctx, 'pinterestAdsCreativeType') || 'REGULAR';
			}
			putFilled(ctx, body, [['pinterestAdsDestinationUrl', 'destination_url']]);
		}
		if (create && level === 'Ad') putFilled(ctx, body, [['pinterestAdsOptionalName', 'name']]);
		if (update) putFilled(ctx, body, [['pinterestAdsOptionalName', 'name']]);
		Object.assign(body, jsonObjectParam(ctx, 'pinterestAdsFields', 'Additional Fields (JSON)'));
		const path = LEVEL_PATH[level];
		if (create) return send('POST', `${P}/${path}`, body);
		if (!Object.keys(body).length) fail(ctx, 'Nothing to change: set Name or another field');
		const objectId = id(ctx, `pinterestAds${level}Id`, `${LEVEL_LABEL[level]} ID`);
		return send('PATCH', `${P}/${path}/${objectId}`, body);
	}

	switch (operation) {
		case 'getConnectLink': {
			const body: IDataObject = {};
			putFilled(ctx, body, [['pinterestAdsProfile', 'profile_username'], ['pinterestAdsRedirectUrl', 'redirect_url']]);
			return call('POST', `${P}/connect`, body);
		}
		case 'listAccounts':
			return call('GET', `${P}/accounts`, {});
		case 'getAccount':
			return call('GET', `${P}/account`, qs, headers);
		case 'disconnectAccount': {
			const unlink: IDataObject = {};
			putFilled(ctx, unlink, [['pinterestAdsUnlinkProfile', 'profile_username']]);
			return call('DELETE', `${P}/accounts/${id(ctx, 'pinterestAdsDisconnectId', 'Ad Account ID')}`, unlink);
		}
		case 'listCampaigns':
			return call('GET', `${P}/campaigns`, listQuery(ctx, [['pinterestAdsIds', 'campaign_ids']]), headers);
		case 'listAdGroups':
			return call(
				'GET',
				`${P}/ad-groups`,
				listQuery(ctx, [['pinterestAdsIds', 'ad_group_ids'], ['pinterestAdsFilterCampaignIds', 'campaign_ids']]),
				headers,
			);
		case 'listAds':
			return call(
				'GET',
				`${P}/ads`,
				listQuery(ctx, [
					['pinterestAdsIds', 'ad_ids'],
					['pinterestAdsFilterCampaignIds', 'campaign_ids'],
					['pinterestAdsFilterAdGroupIds', 'ad_group_ids'],
				]),
				headers,
			);
		case 'getInsights': {
			const query: IDataObject = { ...qs, level: str(ctx, 'pinterestAdsLevel') || 'campaign' };
			const list = ids(ctx, 'pinterestAdsIds');
			if (query.level === 'account' && list) fail(ctx, 'IDs cannot be used with the Ad Account level');
			if (query.level !== 'account' && !list) fail(ctx, 'IDs is required for this level');
			if (list) query.ids = list;
			putFilled(ctx, query, [
				['pinterestAdsStartDate', 'start_date'],
				['pinterestAdsEndDate', 'end_date'],
				['pinterestAdsGranularity', 'granularity'],
			]);
			const columns = ids(ctx, 'pinterestAdsColumns');
			if (columns) query.columns = columns.toUpperCase();
			return call('GET', `${P}/insights`, query, headers);
		}
		case 'listPins':
			return call('GET', `${P}/pins`, listQuery(ctx), headers);
		case 'listApiOperations':
			return call('GET', `${P}/api`, {});
		case 'callApi': {
			const method = (str(ctx, 'pinterestAdsMethod') || 'GET') as NetworkRequest['method'];
			const endpoint = requireStr(ctx, 'pinterestAdsEndpoint', 'Endpoint')
				.replace(/^\/+/, '')
				.split('/')
				.map(encodeURIComponent)
				.join('/');
			const query: IDataObject = { ...qs, ...jsonObjectParam(ctx, 'pinterestAdsQuery', 'Query (JSON)') };
			const body = method === 'GET' ? undefined : parseJson(ctx, param(ctx, 'pinterestAdsBody', ''), 'Body (JSON)');
			if (body !== undefined && (typeof body !== 'object' || body === null)) fail(ctx, 'Body (JSON) must be a JSON object or list');
			if (method === 'DELETE') {
				if (!bool(ctx, 'pinterestAdsConfirmDelete')) fail(ctx, 'Deleting cannot be undone: turn on Confirm Delete to do it');
				query.confirm = true;
			}
			if (method === 'GET' || (method === 'DELETE' && body === undefined)) return call(method, `${P}/api/${endpoint}`, query, headers);
			const request = call(method, `${P}/api/${endpoint}`, body ?? {}, headers);
			if (Object.keys(query).length) request.qs = query;
			return request;
		}
	}
	return fail(ctx, `Unsupported Pinterest Ads operation: ${operation}`);
};
