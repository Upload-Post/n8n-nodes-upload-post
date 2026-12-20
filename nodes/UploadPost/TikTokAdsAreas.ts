import { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';

import { bool, fail, jsonObjectParam, NetworkContext, NetworkRequest, str } from './NetworkOperations';
import { tiktokAdsAccountRoutes } from './TikTokAdsAccountOperations';
import { tiktokAdsAdsExtrasRoutes } from './TikTokAdsAdsExtrasOperations';
import { tiktokAdsAudiencesRoutes } from './TikTokAdsAudiencesOperations';
import { tiktokAdsBusinessCenterRoutes } from './TikTokAdsBusinessCenterOperations';
import { tiktokAdsCatalogsRoutes } from './TikTokAdsCatalogsOperations';
import { tiktokAdsCommerceRoutes } from './TikTokAdsCommerceOperations';
import { tiktokAdsCreativeRoutes } from './TikTokAdsCreativeOperations';
import { tiktokAdsEngagementRoutes } from './TikTokAdsEngagementOperations';
import { tiktokAdsMeasurementRoutes } from './TikTokAdsMeasurementOperations';
import { tiktokAdsReportingRoutes } from './TikTokAdsReportingOperations';
import { tiktokAdsSmartPlusRoutes } from './TikTokAdsSmartPlusOperations';

// The TikTok Ads routes of every area of Upload-Post's API (reporting,
// measurement, Smart+, ads extras, audiences, catalogs, commerce, creative,
// account, Business Center, engagement): one resource per area, one operation
// per route, from the generated TikTokAds<Area>Operations.ts tables
// (scripts/gen-tiktok-ads-areas.mjs). Fields go in Parameters (JSON) with the
// API's names (TikTok's); ids of the route's path have their own fields.

/** One route: n name, m method, p path under /uploadposts/ads/tiktok, s summary,
 * read a POST that only reads, e TikTok endpoint, req required parameters,
 * f flags (confirm, money, paused, file), d id of TikTok's documentation page. */
export interface TiktokAdsAreaRoute {
	n: string;
	m: 'GET' | 'POST' | 'PATCH' | 'DELETE';
	p: string;
	s: string;
	read?: boolean;
	e?: string;
	req?: string[];
	f?: string;
	d?: string;
}

const P = '/uploadposts/ads/tiktok';

export const TIKTOK_ADS_AREAS: Array<{ resource: string; name: string; routes: Record<string, TiktokAdsAreaRoute> }> = [
	{ resource: 'tiktokAdsAccount', name: 'TikTok Ad: Account and Billing', routes: tiktokAdsAccountRoutes },
	{ resource: 'tiktokAdsAudiences', name: 'TikTok Ad: Audiences and Targeting', routes: tiktokAdsAudiencesRoutes },
	{ resource: 'tiktokAdsBusinessCenter', name: 'TikTok Ad: Business Center', routes: tiktokAdsBusinessCenterRoutes },
	{ resource: 'tiktokAdsAdsExtras', name: 'TikTok Ad: Campaign Extras (Copy, Split Test, R&F, Keywords)', routes: tiktokAdsAdsExtrasRoutes },
	{ resource: 'tiktokAdsCatalogs', name: 'TikTok Ad: Catalog (DPA)', routes: tiktokAdsCatalogsRoutes },
	{ resource: 'tiktokAdsCommerce', name: 'TikTok Ad: Commerce (GMV Max, Shop)', routes: tiktokAdsCommerceRoutes },
	{ resource: 'tiktokAdsCreative', name: 'TikTok Ad: Creative Library', routes: tiktokAdsCreativeRoutes },
	{ resource: 'tiktokAdsEngagement', name: 'TikTok Ad: Engagement (Leads, Comments, Rules)', routes: tiktokAdsEngagementRoutes },
	{ resource: 'tiktokAdsMeasurement', name: 'TikTok Ad: Measurement (Pixels, Events)', routes: tiktokAdsMeasurementRoutes },
	{ resource: 'tiktokAdsReporting', name: 'TikTok Ad: Reporting', routes: tiktokAdsReportingRoutes },
	{ resource: 'tiktokAdsSmartPlus', name: 'TikTok Ad: Smart+', routes: tiktokAdsSmartPlusRoutes },
];

const BY_RESOURCE = new Map(TIKTOK_ADS_AREAS.map((a) => [a.resource, a.routes]));
const AREA_RESOURCES = TIKTOK_ADS_AREAS.map((a) => a.resource);

export const isTiktokAdsAreaResource = (resource: string): boolean => BY_RESOURCE.has(resource);

/** TikTok operations that move or commit money (same list as the API: confirm, and they may be unavailable). */
const MONEY_ENDPOINTS = [
	'/bc/transfer/', '/bc/advertiser/create/', '/bc/advertiser/disable/', '/adgroup/rf/create/', '/adgroup/rf/update/',
	'/rf/order/cancel/', '/business/spark_ad/create/', '/split_test/promote/', '/bc/billing_group/create/',
	'/bc/billing_group/update/', '/campaign/gmv_max/create/', '/campaign/gmv_max/session/create/',
];
/** TikTok operations that cannot be undone besides deletes (the API needs confirm). */
const IRREVERSIBLE_ENDPOINTS = [
	'/dmp/custom_audience/share/cancel/', '/bc/asset/unassign/', '/bc/asset/admin/delete/', '/bc/partner/delete/',
	'/bc/partner/asset/delete/', '/bc/member/delete/', '/catalog/capitalize/', '/page/library/transfer/',
	'/tt_video/unbind/', '/split_test/end/', '/term/confirm/', '/gmv_max/exclusive_authorization/create/',
	'/catalog/eventsource/unbind/', '/bc/asset/tt_account/unlink/', '/bc/asset/advertiser/unassign/', '/bc/pixel/transfer/',
];

export const tiktokAdsAreaRisk = (route: TiktokAdsAreaRoute): 'money' | 'irreversible' | undefined => {
	if (!route.e) return undefined;
	if (MONEY_ENDPOINTS.includes(route.e)) return 'money';
	if (IRREVERSIBLE_ENDPOINTS.includes(route.e) || /\/(delete|remove)\/$/.test(route.e)) return 'irreversible';
	return undefined;
};

const isWrite = (r: TiktokAdsAreaRoute) => r.m !== 'GET' && !r.read;
const pathIds = (r: TiktokAdsAreaRoute) => [...r.p.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
/** Ids with their own field: the path's, plus a required Business Center. */
const idParams = (r: TiktokAdsAreaRoute) => {
	const ids = pathIds(r);
	if (r.req?.includes('bc_id') && !ids.includes('bc_id')) ids.push('bc_id');
	return ids;
};
const pascal = (s: string) => s.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const idField = (param: string) => `tiktokAdsArea${pascal(param)}`;
const ID_LABELS: IDataObject = { bc_id: 'Business Center ID', custom_audience_id: 'Audience ID', target_advertiser_id: 'Target Ad Account ID', mmm_request_id: 'MMM Request ID' };
const idLabel = (param: string) =>
	(ID_LABELS[param] as string) ?? param.split('_').map((w) => (w === 'id' ? 'ID' : w[0].toUpperCase() + w.slice(1))).join(' ');

const describe = (r: TiktokAdsAreaRoute): string => {
	const parts: string[] = [];
	const risk = tiktokAdsAreaRisk(r);
	if (r.req?.length) parts.push(`Required: ${r.req.join(', ')}.`);
	if (r.f?.includes('paused')) parts.push('Created paused unless operation_status is ENABLE.');
	if (risk === 'money') parts.push('Moves or commits money: needs Confirm, and may be unavailable for the ad account.');
	else if (risk === 'irreversible') parts.push('Cannot be undone: needs Confirm.');
	else if (r.f?.includes('confirm')) parts.push('Some changes need Confirm (see TikTok reference).');
	if (r.f?.includes('file')) parts.push('Answers a CSV file.');
	if (r.f?.includes('binary')) parts.push('Answers JSON, or the file itself as binary data (property data).');
	if (r.d) parts.push(`TikTok reference: https://business-api.tiktok.com/portal/docs?id=${r.d}`);
	return parts.join(' ') || r.s;
};

const show = (resource: string[], operation?: string[]) => ({ show: operation ? { resource, operation } : { resource } });
const opsWhere = (test: (r: TiktokAdsAreaRoute) => boolean) =>
	TIKTOK_ADS_AREAS.flatMap((a) => Object.entries(a.routes).filter(([, r]) => test(r)).map(([op]) => op));

const operationProperties: INodeProperties[] = TIKTOK_ADS_AREAS.map((a) => {
	const options = Object.entries(a.routes)
		.map(([value, r]) => ({ name: r.n, value, action: r.s, description: describe(r) }))
		.sort((x, y) => x.name.localeCompare(y.name));
	// A variable, not options[0].value: n8n's community scan does not honour the
	// eslint-disable comment and reads a member expression as a missing default.
	const defaultOperation = options[0].value;
	return {
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options,
		default: defaultOperation,
		displayOptions: show([a.resource]),
	};
});

const ALL_PARAMS = [...new Set(TIKTOK_ADS_AREAS.flatMap((a) => Object.values(a.routes).flatMap(idParams)))].sort();

export const tiktokAdsAreaProperties: INodeProperties[] = [
	...operationProperties,
	{
		displayName:
			'Spend runs on your own TikTok ad account: TikTok charges it, Upload-Post never does. Campaigns, ad groups, ads and copies are created paused unless the body sets operation_status ENABLE. ' +
			'Deletes and changes that cannot be undone need Confirm. Operations that move or commit money (GMV Max campaign and session creates, split test promotion, Reach & Frequency orders, Business Center transfers, ad account create or disable, billing groups) need Confirm and may be unavailable for the ad account (403 tiktok_ads_spend_ops_disabled or tiktok_ads_budget_locked). ' +
			'A 403 tiktok_ads_permission_denied means the ad account has not authorized this area: if TikTok Ad > Get Capabilities lists it in reconnect_required_for, connect the ad account again.',
		name: 'tiktokAdsAreaNotice',
		type: 'notice',
		default: '',
		displayOptions: show(AREA_RESOURCES),
	},
	{
		displayName: 'Profile Username',
		name: 'tiktokAdsAreaProfile',
		type: 'string',
		default: '',
		description: 'Use the TikTok ad account linked to this Upload-Post profile. Leave empty to use Ad Account ID, the only account or the default one.',
		displayOptions: show(AREA_RESOURCES),
	},
	{
		displayName: 'Ad Account ID',
		name: 'tiktokAdsAreaAdvertiserId',
		type: 'string',
		default: '',
		description: 'Connected TikTok ad account (advertiser_id) that makes the call. Leave empty for the only or default one.',
		displayOptions: show(AREA_RESOURCES),
	},
	...ALL_PARAMS.map(
		(param): INodeProperties => ({
			displayName: idLabel(param),
			name: idField(param),
			type: 'string',
			required: true,
			default: '',
			description: `TikTok's ${param}`,
			displayOptions: show(AREA_RESOURCES, opsWhere((r) => idParams(r).includes(param))),
		}),
	),
	{
		displayName: 'Parameters (JSON)',
		name: 'tiktokAdsAreaParams',
		type: 'json',
		default: '',
		description:
			"The operation's fields as a JSON object, with TikTok's names and nesting: query parameters of a read (lists and objects are sent JSON-encoded) or the JSON body of a write. The operation's description lists the required ones and links TikTok's reference.",
		displayOptions: show(AREA_RESOURCES),
	},
	{
		displayName: 'Confirm',
		name: 'tiktokAdsAreaConfirm',
		type: 'boolean',
		default: false,
		description:
			'Whether to confirm a delete, a change that cannot be undone, or an operation that moves or commits money (those may be unavailable for the ad account). Without it they are refused and nothing changes.',
		displayOptions: show(AREA_RESOURCES, opsWhere((r) => isWrite(r) && (!!tiktokAdsAreaRisk(r) || !!r.f?.includes('confirm')))),
	},
	{
		displayName: 'Idempotency Key',
		name: 'tiktokAdsAreaIdempotencyKey',
		type: 'string',
		default: '',
		description: 'Optional key that makes a retried write answer 409 instead of creating a second object',
		displayOptions: show(AREA_RESOURCES, opsWhere(isWrite)),
	},
];

export const buildTiktokAdsAreaRequest = (
	node: IExecuteFunctions,
	itemIndex: number,
	resource: string,
	operation: string,
): NetworkRequest => {
	const ctx: NetworkContext = { node, itemIndex, operation };
	const route = BY_RESOURCE.get(resource)?.[operation];
	if (!route) return fail(ctx, `Unsupported ${resource} operation: ${operation}`);
	const fields: IDataObject = { ...jsonObjectParam(ctx, 'tiktokAdsAreaParams', 'Parameters (JSON)') };
	let endpoint = `${P}${route.p}`;
	for (const param of idParams(route)) {
		const value = str(ctx, idField(param)) || (fields[param] === undefined ? '' : String(fields[param]));
		if (!value) fail(ctx, `${idLabel(param)} is required`);
		if (route.p.includes(`{${param}}`)) {
			endpoint = endpoint.replace(`{${param}}`, encodeURIComponent(value));
			delete fields[param];
		} else {
			fields[param] = value;
		}
	}
	// The ad account that makes the call goes in the query string: in a body,
	// advertiser_id can be TikTok's own field (e.g. the ad account a transfer goes to).
	const qs: IDataObject = {};
	const profile = str(ctx, 'tiktokAdsAreaProfile');
	const advertiser = str(ctx, 'tiktokAdsAreaAdvertiserId');
	if (profile) qs.profile_username = profile;
	if (advertiser) qs.advertiser_id = advertiser;
	const base = { endpoint, method: route.m, isUploadOperation: false, waitForCompletion: false };
	if (route.m === 'GET') {
		for (const [k, v] of Object.entries(fields)) {
			if (v === undefined || v === null || v === '') continue;
			qs[k] = typeof v === 'object' ? JSON.stringify(v) : v;
		}
		// JSON (a task's status, a download link) or the file itself.
		if (route.f?.includes('binary')) return { ...base, qs, binaryOutput: { propertyName: 'data', fileName: operation } };
		return { ...base, qs };
	}
	if (isWrite(route)) {
		const confirm = bool(ctx, 'tiktokAdsAreaConfirm');
		const risk = tiktokAdsAreaRisk(route);
		if (risk && !confirm) {
			fail(
				ctx,
				risk === 'money'
					? `${route.n} moves or commits money: turn on Confirm to do it (it may still be unavailable for the ad account)`
					: `${route.n} cannot be undone: turn on Confirm to do it`,
			);
		}
		if (confirm) fields.confirm = true;
		const key = str(ctx, 'tiktokAdsAreaIdempotencyKey');
		if (key) fields.idempotency_key = key;
	}
	return { ...base, qs, body: fields };
};
