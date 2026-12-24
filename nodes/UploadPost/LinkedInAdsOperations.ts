import { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';

import { MANUAL_USER_VALUE } from './constants';
import { bool, fail, NetworkContext, NetworkRequest, param, parseJson, str } from './NetworkOperations';

// LinkedIn Ads on the customer's own LinkedIn ad account (Advertising API): boost
// a Page post in one call, campaign groups, campaigns, creatives, targeting, lead
// forms and leads, conversions and metrics. LinkedIn charges the spend to that ad
// account; Upload-Post never does. Everything is created as a draft unless Status
// says otherwise, deletes need Confirm Delete, and the node never repeats a write
// by itself. The ad account goes in the X-Ads-Account-Id header.
//
// ROUTES says what each operation calls; FIELDS and OPTIONS say which fields it
// has, both on screen and in the request. A field named in the path goes there,
// the others to the query (GET, DELETE) or the JSON body, with the API's names
// (LinkedIn's own in most bodies); a dot in the name is an object inside the body.

const P = '/uploadposts/ads/linkedin';
const RESOURCE = 'linkedinAds';
const FACET = 'urn:li:adTargetingFacet:';

type LinkedinAdsRequest = NetworkRequest & { headers?: IDataObject };
type Kind = 'text' | 'leadForm' | 'money' | 'amount' | 'number' | 'flag' | 'list' | 'time' | 'object' | 'array' | 'targeting' | 'extra';
type Field = {
	field: string;
	kind?: Kind;
	ops: string[];
	/** Only for these values of another field: [parameter, values]. */
	when?: [string, string[]];
	ui: INodeProperties;
};

const ROUTES: Record<string, [NetworkRequest['method'], string]> = {
	getConnectLink: ['POST', '/connect'],
	listGrantAccounts: ['GET', '/grants/{grant_id}/accounts'],
	listAccounts: ['GET', '/accounts'],
	connectAccount: ['POST', '/accounts'],
	disconnectAccount: ['DELETE', '/accounts/{account_id}'],
	getAccount: ['GET', '/account'],
	updateAccount: ['PATCH', '/account'],
	listAccountUsers: ['GET', '/account/users'],
	setAccountUser: ['POST', '/account/users'],
	removeAccountUser: ['DELETE', '/account/users/{member_id}'],
	boostPost: ['POST', '/boost'],
	listCampaignGroups: ['GET', '/campaign-groups'],
	createCampaignGroup: ['POST', '/campaign-groups'],
	getCampaignGroup: ['GET', '/campaign-groups/{campaign_group_id}'],
	updateCampaignGroup: ['PATCH', '/campaign-groups/{campaign_group_id}'],
	deleteCampaignGroup: ['DELETE', '/campaign-groups/{campaign_group_id}'],
	pauseCampaignGroup: ['POST', '/campaign-groups/{campaign_group_id}/pause'],
	resumeCampaignGroup: ['POST', '/campaign-groups/{campaign_group_id}/resume'],
	archiveCampaignGroup: ['POST', '/campaign-groups/{campaign_group_id}/archive'],
	listCampaigns: ['GET', '/campaigns'],
	createCampaign: ['POST', '/campaigns'],
	getCampaign: ['GET', '/campaigns/{campaign_id}'],
	updateCampaign: ['PATCH', '/campaigns/{campaign_id}'],
	deleteCampaign: ['DELETE', '/campaigns/{campaign_id}'],
	pauseCampaign: ['POST', '/campaigns/{campaign_id}/pause'],
	resumeCampaign: ['POST', '/campaigns/{campaign_id}/resume'],
	archiveCampaign: ['POST', '/campaigns/{campaign_id}/archive'],
	listCreatives: ['GET', '/creatives'],
	createCreative: ['POST', '/creatives'],
	getCreative: ['GET', '/creatives/{creative_id}'],
	updateCreative: ['PATCH', '/creatives/{creative_id}'],
	deleteCreative: ['DELETE', '/creatives/{creative_id}'],
	pauseCreative: ['POST', '/creatives/{creative_id}/pause'],
	resumeCreative: ['POST', '/creatives/{creative_id}/resume'],
	archiveCreative: ['POST', '/creatives/{creative_id}/archive'],
	getInsights: ['GET', '/insights'],
	listTargetingFacets: ['GET', '/targeting/facets'],
	searchTargeting: ['GET', '/targeting/entities'],
	countAudience: ['POST', '/targeting/audience-count'],
	getBudgetPricing: ['POST', '/budget-pricing'],
	listPages: ['GET', '/pages'],
	listPagePosts: ['GET', '/pages/{organization_id}/posts'],
	createPost: ['POST', '/posts'],
	uploadImage: ['POST', '/images'],
	listLeadForms: ['GET', '/lead-forms'],
	createLeadForm: ['POST', '/lead-forms'],
	getLeadForm: ['GET', '/lead-forms/{form_id}'],
	updateLeadForm: ['PATCH', '/lead-forms/{form_id}'],
	listLeads: ['GET', '/leads'],
	listConversions: ['GET', '/conversions'],
	createConversion: ['POST', '/conversions'],
	updateConversion: ['PATCH', '/conversions/{conversion_id}'],
	associateConversion: ['POST', '/conversions/{conversion_id}/campaigns'],
	sendConversionEvents: ['POST', '/conversions/events'],
};

// These work on the connection itself, not on one ad account.
const CONNECTION_OPS = ['getConnectLink', 'listGrantAccounts', 'listAccounts', 'connectAccount', 'disconnectAccount'];
const ACCOUNT_OPS = Object.keys(ROUTES).filter((op) => !CONNECTION_OPS.includes(op));
const DELETE_OPS = ACCOUNT_OPS.filter((op) => ROUTES[op][0] === 'DELETE');
const UPDATE_OPS = ACCOUNT_OPS.filter((op) => ROUTES[op][0] === 'PATCH');
const of = (object: string) => ACCOUNT_OPS.filter((op) => ROUTES[op][1].includes(`{${object}}`));
const OBJECT_CREATES = ['createCampaignGroup', 'createCampaign', 'createCreative'];
const OBJECT_UPDATES = ['updateCampaignGroup', 'updateCampaign', 'updateCreative'];
const OBJECT_LISTS = ['listCampaignGroups', 'listCampaigns', 'listCreatives'];
const OFFSET_LISTS = ['listAccountUsers', 'searchTargeting', 'listPagePosts', 'listLeadForms', 'listLeads', 'listConversions'];
const GROUP_AND_CAMPAIGN = ['createCampaignGroup', 'createCampaign', 'updateCampaignGroup', 'updateCampaign'];
// The API takes an idempotency key in these writes only.
const IDEMPOTENT_OPS = [...OBJECT_CREATES, ...OBJECT_UPDATES, 'boostPost', 'createPost', 'createLeadForm', 'createConversion', 'sendConversionEvents'];

const show = (operation: string[], extra: IDataObject = {}) => ({ show: { resource: [RESOURCE], operation, ...extra } });

// Shared by operations that send them with different names.
const OBJECTIVE: INodeProperties = {
	displayName: 'Objective',
	name: 'linkedinAdsObjective',
	type: 'options',
	options: [
		{ name: 'Brand Awareness', value: 'BRAND_AWARENESS' },
		{ name: 'Engagement', value: 'ENGAGEMENT' },
		{ name: 'Lead Generation', value: 'LEAD_GENERATION' },
		{ name: 'Video Views', value: 'VIDEO_VIEW' },
		{ name: 'Website Conversions', value: 'WEBSITE_CONVERSION' },
		{ name: 'Website Visits', value: 'WEBSITE_VISIT' },
	],
	default: 'ENGAGEMENT',
	description: 'What LinkedIn optimizes the ads for',
};
const COST_TYPE: INodeProperties = {
	displayName: 'Cost Type',
	name: 'linkedinAdsCostType',
	type: 'options',
	options: [
		{ name: 'Per 1,000 Impressions (CPM)', value: 'CPM' },
		{ name: 'Per Click (CPC)', value: 'CPC' },
		{ name: 'Per Video View (CPV)', value: 'CPV' },
	],
	default: 'CPM',
	description: 'What the bid pays for',
};
const BID: INodeProperties = {
	displayName: 'Bid',
	name: 'linkedinAdsBid',
	type: 'number',
	typeOptions: { minValue: 0, numberPrecision: 2 },
	default: 0,
	description: 'In the ad account\'s currency (8 = 8.00); Get Budget Pricing suggests one. 0 = automatic: choose a Bid Strategy such as MAX_CLICK in Additional Fields and LinkedIn sets the bid.',
};
const DAILY_BUDGET: INodeProperties = {
	displayName: 'Daily Budget',
	name: 'linkedinAdsDailyBudget',
	type: 'number',
	typeOptions: { minValue: 0, numberPrecision: 2 },
	default: 0,
	description: 'Per day, in the ad account\'s currency (50 = 50.00). Set this one, Total Budget or both; 0 = none.',
};
const TOTAL_BUDGET: INodeProperties = {
	displayName: 'Total Budget',
	name: 'linkedinAdsTotalBudget',
	type: 'number',
	typeOptions: { minValue: 0, numberPrecision: 2 },
	default: 0,
	description: 'For the whole campaign, in the ad account\'s currency. Set this one, Daily Budget or both; 0 = none.',
};
const POLITICAL_INTENT: INodeProperties = {
	displayName: 'Political Intent',
	name: 'linkedinAdsPoliticalIntent',
	type: 'options',
	options: [
		{ name: 'Not Political', value: 'NOT_POLITICAL' },
		{ name: 'Political', value: 'POLITICAL' },
	],
	default: 'NOT_POLITICAL',
	description: 'Legal declaration that you make as the advertiser about these ads: check it before you create them. LinkedIn does not accept political ads aimed at the EU.',
};
const START_TIME: INodeProperties = {
	displayName: 'Start Time',
	name: 'linkedinAdsStartTime',
	type: 'string',
	default: '',
	placeholder: '2027-01-01T00:00:00Z',
	description: 'ISO 8601 with its offset; empty = now. In an expression, $now.toISO() works.',
};
const END_TIME: INodeProperties = {
	displayName: 'End Time',
	name: 'linkedinAdsEndTime',
	type: 'string',
	default: '',
	placeholder: '2027-01-08T00:00:00Z',
	description: 'When it stops: ISO 8601 with its offset; empty = it does not stop by itself. In an expression, $now.plus({ days: 7 }).toISO() works.',
};
const COUNTRY: INodeProperties = {
	displayName: 'Country',
	name: 'linkedinAdsCountry',
	type: 'string',
	required: true,
	default: 'US',
	description: 'Country of the language, 2 letters (US with en, ES with es). It is not targeting; if Targeting has interfaceLocales, both must match.',
};
const LANGUAGE: INodeProperties = {
	displayName: 'Language',
	name: 'linkedinAdsLanguage',
	type: 'string',
	required: true,
	default: 'en',
	description: 'Language of the ads or the form, 2 letters',
};
const TARGETING: INodeProperties = {
	displayName: 'Targeting',
	name: 'linkedinAdsTargeting',
	type: 'fixedCollection',
	typeOptions: { multipleValues: true },
	placeholder: 'Add Criterion',
	default: {},
	description: 'Who sees the ads: people who match every included criterion (any of its values) and none of the excluded ones. LinkedIn asks for a location. For anything else, use Targeting Criteria (JSON) in Additional Fields.',
	options: [
		{
			displayName: 'Criterion',
			name: 'criterion',
			values: [
				{
					displayName: 'Facet',
					name: 'facet',
					type: 'string',
					default: 'locations',
					description: 'What to match: locations, titles, industries, skills, seniorities... (name or URN from List Targeting Facets).',
				},
				{
					displayName: 'Values',
					name: 'values',
					type: 'string',
					default: '',
					placeholder: 'urn:li:geo:103644278',
					description: 'URNs from Search Targeting Values, comma-separated',
				},
				{
					displayName: 'Operator',
					name: 'operator',
					type: 'options',
					options: [
						{ name: 'Exclude', value: 'exclude' },
						{ name: 'Include', value: 'include' },
					],
					default: 'include',
				},
			],
		},
	],
};

// ---------------------------------------------------------------------------
// Fields at the top: what the operation needs, plus Status and Targeting
// ---------------------------------------------------------------------------

const FIELDS: Field[] = [
	// ---- Connection ----
	{
		field: 'profile_username',
		ops: ['getConnectLink', 'connectAccount'],
		ui: {
			displayName: 'Link to Profile Name or ID',
			name: 'linkedinAdsLinkProfile',
			type: 'options',
			typeOptions: { loadOptionsMethod: 'getUserProfiles' },
			default: '',
			description: 'Link the ad account to this profile when it connects, so the operations with that profile use it. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		},
	},
	{
		field: 'redirect_url',
		ops: ['getConnectLink'],
		ui: {
			displayName: 'Redirect URL',
			name: 'linkedinAdsRedirectUrl',
			type: 'string',
			default: '',
			description: 'Where the Upload-Post dashboard sends the user after connecting. It gets grant_id, ad_accounts_count and, when the only ad account was connected right away, account_id.',
		},
	},
	{
		field: 'grant_id',
		ops: ['listGrantAccounts', 'connectAccount'],
		ui: {
			displayName: 'Grant ID',
			name: 'linkedinAdsGrantId',
			type: 'string',
			required: true,
			default: '',
			description: 'The grant_id that Redirect URL received after the LinkedIn sign-in',
		},
	},
	{
		field: 'account_id',
		ops: ['connectAccount'],
		ui: {
			displayName: 'Ad Account ID',
			name: 'linkedinAdsConnectId',
			type: 'string',
			required: true,
			default: '',
			placeholder: '512345678',
			description: 'The ad account to connect (from List Sign-In Accounts)',
		},
	},
	{
		field: 'default',
		kind: 'flag',
		ops: ['connectAccount'],
		ui: {
			displayName: 'Default Account',
			name: 'linkedinAdsMakeDefault',
			type: 'boolean',
			default: false,
			description: 'Whether to use this ad account when an operation names no account and no profile',
		},
	},
	{
		field: 'account_id',
		ops: ['disconnectAccount'],
		ui: {
			displayName: 'Ad Account ID',
			name: 'linkedinAdsDisconnectId',
			type: 'string',
			required: true,
			default: '',
			placeholder: '512345678',
			description: 'The ad account to disconnect (account_id from List Accounts)',
		},
	},
	{
		field: 'profile_username',
		ops: ['disconnectAccount'],
		ui: {
			displayName: 'Only Unlink From Profile Name or ID',
			name: 'linkedinAdsUnlinkProfile',
			type: 'options',
			typeOptions: { loadOptionsMethod: 'getUserProfiles' },
			default: '',
			description: 'Only unlink the ad account from this profile. Empty = disconnect it from Upload-Post and unlink every profile. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		},
	},

	// ---- Objects ----
	{
		field: 'member_id',
		ops: ['setAccountUser', 'removeAccountUser'],
		ui: {
			displayName: 'Member ID',
			name: 'linkedinAdsMemberId',
			type: 'string',
			required: true,
			default: '',
			placeholder: 'urn:li:person:AbC123',
			description: 'The LinkedIn member, by URN or ID (List Account Users shows the ones the ad account has)',
		},
	},
	{
		field: 'role',
		ops: ['setAccountUser'],
		ui: {
			displayName: 'Role',
			name: 'linkedinAdsRole',
			type: 'options',
			options: [
				{ name: 'Account Manager', value: 'ACCOUNT_MANAGER' },
				{ name: 'Campaign Manager', value: 'CAMPAIGN_MANAGER' },
				{ name: 'Creative Manager', value: 'CREATIVE_MANAGER' },
				{ name: 'Viewer', value: 'VIEWER' },
			],
			default: 'VIEWER',
			description: 'Role of the member in the ad account',
		},
	},
	{
		field: 'campaign_group_id',
		ops: [...of('campaign_group_id'), 'createCampaign'],
		ui: {
			displayName: 'Campaign Group ID',
			name: 'linkedinAdsCampaignGroupId',
			type: 'string',
			required: true,
			default: '',
			placeholder: '601234567',
			description: 'ID from Create Campaign Group, Boost Post or List Campaign Groups',
		},
	},
	{
		field: 'campaign_id',
		ops: [...of('campaign_id'), 'createCreative'],
		ui: {
			displayName: 'Campaign ID',
			name: 'linkedinAdsCampaignId',
			type: 'string',
			required: true,
			default: '',
			placeholder: '701234567',
			description: 'ID from Create Campaign, Boost Post or List Campaigns',
		},
	},
	{
		field: 'creative_id',
		ops: of('creative_id'),
		ui: {
			displayName: 'Creative ID',
			name: 'linkedinAdsCreativeId',
			type: 'string',
			required: true,
			default: '',
			placeholder: '801234567',
			description: 'The ad, by the ID that Create Creative, Boost Post or List Creatives returns',
		},
	},
	{
		field: 'form_id',
		ops: of('form_id'),
		ui: {
			displayName: 'Lead Form ID',
			name: 'linkedinAdsLeadFormId',
			type: 'string',
			required: true,
			default: '',
			description: 'ID from Create Lead Form or List Lead Forms',
		},
	},
	{
		field: 'conversion_id',
		ops: [...of('conversion_id'), 'sendConversionEvents'],
		ui: {
			displayName: 'Conversion ID',
			name: 'linkedinAdsConversionId',
			type: 'string',
			required: true,
			default: '',
			description: 'The conversion rule, by the ID that Create Conversion or List Conversions returns',
		},
	},
	{
		field: 'organization_id',
		ops: ['listPagePosts', 'createPost', 'uploadImage'],
		ui: {
			displayName: 'Page ID',
			name: 'linkedinAdsPageId',
			type: 'string',
			required: true,
			default: '',
			placeholder: '1337',
			description: 'The LinkedIn Page (organization_id from List Pages)',
		},
	},
	{
		field: 'post_urn',
		ops: ['boostPost'],
		ui: {
			displayName: 'Post URN',
			name: 'linkedinAdsBoostPostUrn',
			type: 'string',
			required: true,
			default: '',
			placeholder: 'urn:li:share:7300000000000000001',
			description: 'A post of one of your Pages, urn:li:share:... or urn:li:ugcPost:... (ID from List Page Posts)',
		},
	},
	{
		field: 'name',
		ops: ['createCampaignGroup', 'createCampaign', 'createCreative', 'createLeadForm', 'createConversion'],
		ui: {
			displayName: 'Name',
			name: 'linkedinAdsName',
			type: 'string',
			required: true,
			default: '',
		},
	},
	{
		field: 'content.reference',
		ops: ['createCreative'],
		ui: {
			displayName: 'Post URN',
			name: 'linkedinAdsPostUrn',
			type: 'string',
			default: '',
			placeholder: 'urn:li:share:7300000000000000001',
			description: 'The post the ad shows (ID from List Page Posts, or post_urn from Create Post). For other formats leave it empty and use Content (JSON) in Additional Fields.',
		},
	},
	{
		field: 'commentary',
		ops: ['createPost'],
		ui: {
			displayName: 'Text',
			name: 'linkedinAdsText',
			type: 'string',
			typeOptions: { rows: 4 },
			default: '',
			description: 'Text of the post, up to 3000 characters, exactly as it has to show: nothing to escape. Required without Image URN or Content (JSON).',
		},
	},
	{
		field: 'image_url',
		ops: ['uploadImage'],
		ui: {
			displayName: 'Image URL',
			name: 'linkedinAdsImageUrl',
			type: 'string',
			required: true,
			default: '',
			placeholder: 'https://example.com/banner.png',
			description: 'Public URL of a PNG, JPEG or GIF of up to 5 MB',
		},
	},

	// ---- Delivery ----
	{
		field: 'type',
		ops: ['createCampaign'],
		ui: {
			displayName: 'Campaign Type',
			name: 'linkedinAdsCampaignType',
			type: 'options',
			options: [
				{ name: 'Dynamic Ads', value: 'DYNAMIC' },
				{ name: 'Sponsored Content', value: 'SPONSORED_UPDATES' },
				{ name: 'Sponsored Messaging', value: 'SPONSORED_INMAILS' },
				{ name: 'Text Ads', value: 'TEXT_AD' },
			],
			default: 'SPONSORED_UPDATES',
			description: 'Sponsored Content is the one that promotes posts',
		},
	},
	{
		field: 'objectiveType',
		ops: ['createCampaign'],
		ui: OBJECTIVE,
	},
	{
		field: 'objective_type',
		ops: ['boostPost'],
		ui: OBJECTIVE,
	},
	{
		field: 'leadgen_call_to_action.destination',
		kind: 'leadForm',
		ops: ['boostPost'],
		when: ['linkedinAdsObjective', ['LEAD_GENERATION']],
		ui: {
			displayName: 'Lead Form ID',
			name: 'linkedinAdsBoostLeadForm',
			type: 'string',
			required: true,
			default: '',
			placeholder: '901234567',
			description: 'The published lead form the ad opens (ID from List Lead Forms)',
		},
	},
	{
		field: 'leadgen_call_to_action.label',
		ops: ['boostPost'],
		when: ['linkedinAdsObjective', ['LEAD_GENERATION']],
		ui: {
			displayName: 'Lead Form Button',
			name: 'linkedinAdsBoostLeadButton',
			type: 'string',
			required: true,
			default: 'SIGN_UP',
			description: 'LinkedIn\'s label of the button that opens the lead form',
		},
	},
	{
		field: 'costType',
		ops: ['createCampaign'],
		ui: COST_TYPE,
	},
	{
		field: 'cost_type',
		ops: ['boostPost'],
		ui: COST_TYPE,
	},
	{
		field: 'unitCost',
		kind: 'money',
		ops: ['createCampaign'],
		ui: BID,
	},
	{
		field: 'unit_cost',
		kind: 'amount',
		ops: ['boostPost'],
		ui: BID,
	},
	{
		field: 'dailyBudget',
		kind: 'money',
		ops: ['createCampaign'],
		ui: DAILY_BUDGET,
	},
	{
		field: 'daily_budget',
		kind: 'amount',
		ops: ['boostPost'],
		ui: DAILY_BUDGET,
	},
	{
		field: 'totalBudget',
		kind: 'money',
		ops: ['createCampaign'],
		ui: TOTAL_BUDGET,
	},
	{
		field: 'total_budget',
		kind: 'amount',
		ops: ['boostPost'],
		ui: TOTAL_BUDGET,
	},
	{
		field: 'runSchedule.start',
		kind: 'time',
		ops: ['createCampaignGroup', 'createCampaign'],
		ui: START_TIME,
	},
	{
		field: 'run_schedule.start',
		kind: 'time',
		ops: ['boostPost'],
		ui: START_TIME,
	},
	{
		field: 'runSchedule.end',
		kind: 'time',
		ops: ['createCampaignGroup', 'createCampaign'],
		ui: END_TIME,
	},
	{
		field: 'run_schedule.end',
		kind: 'time',
		ops: ['boostPost'],
		ui: END_TIME,
	},
	{
		field: 'targetingCriteria',
		kind: 'targeting',
		ops: ['createCampaign'],
		ui: TARGETING,
	},
	{
		field: 'targeting_criteria',
		kind: 'targeting',
		ops: ['boostPost', 'countAudience', 'getBudgetPricing'],
		ui: TARGETING,
	},
	{
		field: 'politicalIntent',
		ops: ['createCampaign'],
		ui: POLITICAL_INTENT,
	},
	{
		field: 'political_intent',
		ops: ['boostPost'],
		ui: POLITICAL_INTENT,
	},
	{
		field: 'locale.country',
		ops: ['createCampaign'],
		ui: COUNTRY,
	},
	{
		field: 'locale.language',
		ops: ['createCampaign'],
		ui: LANGUAGE,
	},
	{
		field: 'creationLocale.country',
		ops: ['createLeadForm'],
		ui: COUNTRY,
	},
	{
		field: 'creationLocale.language',
		ops: ['createLeadForm'],
		ui: LANGUAGE,
	},
	{
		field: 'offsiteDeliveryEnabled',
		kind: 'flag',
		ops: ['createCampaign'],
		ui: {
			displayName: 'LinkedIn Audience Network',
			name: 'linkedinAdsOffsite',
			type: 'boolean',
			default: false,
			description: 'Whether to also show the ads outside LinkedIn, on its Audience Network',
		},
	},
	{
		field: 'status',
		ops: ['createCampaignGroup', 'createCampaign'],
		ui: {
			displayName: 'Status',
			name: 'linkedinAdsStatus',
			type: 'options',
			options: [
				{ name: 'Active (Starts Spending)', value: 'ACTIVE', description: 'It starts spending on your LinkedIn ad account as soon as the campaign group, the campaign and the creative are all active' },
				{ name: 'Draft', value: 'DRAFT', description: 'Nothing is spent until you resume it' },
				{ name: 'Paused', value: 'PAUSED' },
			],
			default: 'DRAFT',
			description: 'Draft spends nothing until you resume it. Active starts spending as soon as the campaign group, the campaign and the creative are all active.',
		},
	},
	{
		field: 'intendedStatus',
		ops: ['createCreative'],
		ui: {
			displayName: 'Status',
			name: 'linkedinAdsCreativeStatus',
			type: 'options',
			options: [
				{ name: 'Active (Starts Spending)', value: 'ACTIVE', description: 'It starts spending on your LinkedIn ad account as soon as the campaign group, the campaign and the creative are all active' },
				{ name: 'Draft', value: 'DRAFT', description: 'Nothing is spent until you resume it' },
				{ name: 'Paused', value: 'PAUSED' },
			],
			default: 'DRAFT',
			description: 'Draft spends nothing until you resume it. Active starts spending as soon as the campaign group, the campaign and the creative are all active.',
		},
	},
	{
		field: 'status',
		ops: ['boostPost'],
		ui: {
			displayName: 'Status',
			name: 'linkedinAdsBoostStatus',
			type: 'options',
			options: [
				{ name: 'Active (Starts Spending)', value: 'active', description: 'It starts spending on your LinkedIn ad account right away' },
				{ name: 'Draft', value: 'draft', description: 'Nothing is spent until you resume the campaign group, the campaign and the creative' },
			],
			default: 'draft',
			description: 'Draft spends nothing until you resume the three objects it creates. Active starts spending right away.',
		},
	},

	// ---- Targeting search ----
	{
		field: 'facet',
		ops: ['searchTargeting'],
		ui: {
			displayName: 'Facet',
			name: 'linkedinAdsFacet',
			type: 'string',
			required: true,
			default: 'locations',
			description: 'What to search: locations, titles, industries, skills, seniorities... (name or URN from List Targeting Facets).',
		},
	},
	{
		field: 'query',
		ops: ['searchTargeting'],
		ui: {
			displayName: 'Search',
			name: 'linkedinAdsQuery',
			type: 'string',
			default: '',
			placeholder: 'Madrid',
			description: 'Text to search. Empty = the whole list, only for small facets such as seniorities.',
		},
	},

	// ---- Lead forms and conversions ----
	{
		field: 'content',
		kind: 'object',
		ops: ['createLeadForm'],
		ui: {
			displayName: 'Content (JSON)',
			name: 'linkedinAdsFormContent',
			type: 'json',
			required: true,
			default: '',
			placeholder: '{"headline": {"localized": {"en_US": "Get the guide"}}, "questions": [], "legalInfo": {"privacyPolicyUrl": "https://example.com/privacy"}}',
			description: 'LinkedIn\'s content of the form: headline, questions and legalInfo are required. See the <a href="https://docs.upload-post.com/api/linkedin-ads-leads">documentation</a>.',
		},
	},
	{
		field: 'type',
		ops: ['createConversion'],
		ui: {
			displayName: 'Conversion Type',
			name: 'linkedinAdsConversionType',
			type: 'string',
			required: true,
			default: 'LEAD',
			description: 'What counts as a conversion: LEAD, PURCHASE, SIGN_UP, ADD_TO_CART, DOWNLOAD, INSTALL, KEY_PAGE_VIEW, OTHER',
		},
	},
	{
		field: 'campaign_ids',
		kind: 'list',
		ops: ['associateConversion'],
		ui: {
			displayName: 'Campaign IDs',
			name: 'linkedinAdsCampaignIds',
			type: 'string',
			required: true,
			default: '',
			placeholder: '701234567, 701234568',
			description: '1 to 50 campaigns, comma-separated',
		},
	},
	{
		field: 'events',
		kind: 'array',
		ops: ['sendConversionEvents'],
		ui: {
			displayName: 'Events (JSON)',
			name: 'linkedinAdsEvents',
			type: 'json',
			required: true,
			default: '',
			placeholder: '[{"happened_at": 1798761600000, "email": "ana@example.com", "value": 49.9, "currency": "EUR", "event_id": "order-1"}]',
			description: 'List of up to 5000 events, at most 90 days old. Each one needs happened_at (epoch milliseconds) and the person: email, sha256_email, user_ids, external_ids, or first_name with last_name. Optional: value, currency (the ad account\'s by default), event_id, and company, title and country together with both names. Upload-Post hashes the emails with SHA-256 before sending them to LinkedIn and does not store the events.',
		},
	},

	// ---- Insights ----
	{
		field: 'level',
		ops: ['getInsights'],
		ui: {
			displayName: 'Level',
			name: 'linkedinAdsLevel',
			type: 'options',
			options: [
				{ name: 'Ad Account', value: 'account' },
				{ name: 'Campaign', value: 'campaign' },
				{ name: 'Campaign Group', value: 'campaign_group' },
				{ name: 'Creative', value: 'creative' },
			],
			default: 'campaign',
			description: 'What each row is about, and what the IDs are',
		},
	},
	{
		field: 'ids',
		kind: 'list',
		ops: ['getInsights'],
		when: ['linkedinAdsLevel', ['campaign', 'campaign_group', 'creative']],
		ui: {
			displayName: 'IDs',
			name: 'linkedinAdsIds',
			type: 'string',
			default: '',
			placeholder: '701234567, 701234568',
			description: 'Up to 100 IDs of that level, comma-separated. Empty = every one in the ad account.',
		},
	},
];

// ---------------------------------------------------------------------------
// Optional fields: under Additional Fields, only the ones of the operation
// ---------------------------------------------------------------------------

const OPTIONS: Field[] = [
	{
		field: 'locale.country',
		ops: ['boostPost'],
		ui: {
			displayName: 'Country of the Language',
			name: 'country',
			type: 'string',
			default: '',
			placeholder: 'US',
			description: '2 letters, together with Language. Empty = the interfaceLocales of the targeting, or US.',
		},
	},
	{
		field: 'locale.language',
		ops: ['boostPost'],
		ui: {
			displayName: 'Language',
			name: 'language',
			type: 'string',
			default: '',
			placeholder: 'en',
			description: 'Language of the ad, 2 letters. Empty = the interfaceLocales of the targeting, or en.',
		},
	},
	{
		field: 'attributionType',
		ops: ['createConversion', 'updateConversion'],
		ui: {
			displayName: 'Attribution',
			name: 'attributionType',
			type: 'options',
			options: [
				{ name: 'Each Campaign', value: 'LAST_TOUCH_BY_CAMPAIGN' },
				{ name: 'Single Campaign', value: 'LAST_TOUCH_BY_CONVERSION' },
			],
			default: 'LAST_TOUCH_BY_CAMPAIGN',
			description: 'Whether a conversion counts once for each campaign it can be attributed to, or only once',
		},
	},
	{
		field: 'audienceExpansionEnabled',
		kind: 'flag',
		ops: ['createCampaign', 'updateCampaign'],
		ui: {
			displayName: 'Audience Expansion',
			name: 'audienceExpansion',
			type: 'boolean',
			default: false,
			description: 'Whether LinkedIn may add members similar to the targeting',
		},
	},
	{
		field: 'auto_association',
		ops: ['createConversion'],
		ui: {
			displayName: 'Attach to Campaigns',
			name: 'autoAssociation',
			type: 'options',
			options: [
				{ name: 'All Campaigns', value: 'ALL_CAMPAIGNS' },
				{ name: 'By Objective', value: 'OBJECTIVE_BASED' },
			],
			default: 'ALL_CAMPAIGNS',
			description: 'Attach the rule to campaigns on its own. Without it, use Associate Conversion.',
		},
	},
	{
		field: 'unitCost',
		kind: 'money',
		ops: ['updateCampaign'],
		ui: {
			displayName: 'Bid',
			name: 'bid',
			type: 'number',
			typeOptions: { minValue: 0, numberPrecision: 2 },
			default: 0,
			description: 'In the ad account\'s currency (8 = 8.00)',
		},
	},
	{
		field: 'bid_type',
		ops: ['getBudgetPricing'],
		ui: {
			displayName: 'Bid Type',
			name: 'bidType',
			type: 'options',
			options: [
				{ name: 'Per 1,000 Impressions (CPM)', value: 'CPM' },
				{ name: 'Per Click (CPC)', value: 'CPC' },
				{ name: 'Per Video View (CPV)', value: 'CPV' },
			],
			default: 'CPC',
			description: 'What the bid pays for',
		},
	},
	{
		field: 'breakdown',
		ops: ['getInsights'],
		ui: {
			displayName: 'Breakdown',
			name: 'breakdown',
			type: 'options',
			options: [
				{ name: 'Card', value: 'card_index' },
				{ name: 'Company', value: 'company' },
				{ name: 'Company Size', value: 'company_size' },
				{ name: 'Conversion', value: 'conversion' },
				{ name: 'Country', value: 'country' },
				{ name: 'Device', value: 'device' },
				{ name: 'DMA', value: 'dma' },
				{ name: 'Event Stage', value: 'event_stage' },
				{ name: 'Industry', value: 'industry' },
				{ name: 'Job Function', value: 'job_function' },
				{ name: 'Job Title', value: 'job_title' },
				{ name: 'Objective', value: 'objective_type' },
				{ name: 'Placement', value: 'placement' },
				{ name: 'Post', value: 'share' },
				{ name: 'Region', value: 'region' },
				{ name: 'Seniority', value: 'seniority' },
				{ name: 'Serving Location', value: 'serving_location' },
			],
			default: 'company_size',
			description: 'Split the rows by this. LinkedIn approximates the member ones (company, job, place), drops values with fewer than 3 events and shows them 24-48 hours late.',
		},
	},
	{
		field: 'campaign_group_id',
		ops: ['boostPost'],
		ui: {
			displayName: 'Campaign Group ID',
			name: 'campaignGroupId',
			type: 'string',
			default: '',
			description: 'Use this campaign group instead of creating one. It keeps its status, also when Status is Active.',
		},
	},
	{
		field: 'campaign_group_id',
		kind: 'list',
		ops: ['listCampaigns'],
		ui: {
			displayName: 'Campaign Group IDs',
			name: 'campaignGroupIds',
			type: 'string',
			default: '',
			description: 'Only campaigns of these groups, comma-separated',
		},
	},
	{
		field: 'campaign_id',
		kind: 'list',
		ops: ['listCreatives'],
		ui: {
			displayName: 'Campaign IDs',
			name: 'campaignIds',
			type: 'string',
			default: '',
			description: 'Only creatives of these campaigns, comma-separated',
		},
	},
	{
		field: 'campaign_id',
		kind: 'list',
		ops: ['getInsights'],
		ui: {
			displayName: 'Campaign IDs',
			name: 'campaignIds',
			type: 'string',
			default: '',
			description: 'Only these campaigns, at any level, comma-separated',
		},
	},
	{
		field: 'campaign_type',
		ops: ['getBudgetPricing'],
		ui: {
			displayName: 'Campaign Type',
			name: 'campaignType',
			type: 'options',
			options: [
				{ name: 'Sponsored Content', value: 'SPONSORED_UPDATES' },
				{ name: 'Sponsored Messaging', value: 'SPONSORED_INMAILS' },
				{ name: 'Text Ads', value: 'TEXT_AD' },
			],
			default: 'SPONSORED_UPDATES',
		},
	},
	{
		field: 'type',
		kind: 'list',
		ops: ['listCampaigns'],
		ui: {
			displayName: 'Campaign Types',
			name: 'campaignTypes',
			type: 'multiOptions',
			options: [
				{ name: 'Dynamic Ads', value: 'DYNAMIC' },
				{ name: 'Sponsored Content', value: 'SPONSORED_UPDATES' },
				{ name: 'Sponsored Messaging', value: 'SPONSORED_INMAILS' },
				{ name: 'Text Ads', value: 'TEXT_AD' },
			],
			default: [],
		},
	},
	{
		field: 'content',
		kind: 'object',
		ops: ['createCreative', 'updateCreative'],
		ui: {
			displayName: 'Content (JSON)',
			name: 'contentJson',
			type: 'json',
			default: '',
			placeholder: '{"reference": "urn:li:share:7300000000000000001"}',
			description: 'LinkedIn\'s own content object, for any ad format. It replaces Post URN.',
		},
	},
	{
		field: 'content',
		kind: 'object',
		ops: ['createPost'],
		ui: {
			displayName: 'Content (JSON)',
			name: 'contentJson',
			type: 'json',
			default: '',
			placeholder: '{"article": {"source": "https://example.com/post", "title": "Spring sale"}}',
			description: 'LinkedIn\'s own content object: an image, an article... Use it instead of Image URN.',
		},
	},
	{
		field: 'content',
		kind: 'object',
		ops: ['updateLeadForm'],
		ui: {
			displayName: 'Content (JSON)',
			name: 'contentJson',
			type: 'json',
			default: '',
			description: 'LinkedIn\'s content of the form: headline, questions, legalInfo',
		},
	},
	{
		field: 'conversionMethod',
		ops: ['createConversion', 'updateConversion'],
		ui: {
			displayName: 'Conversion Method',
			name: 'conversionMethod',
			type: 'string',
			default: 'CONVERSIONS_API',
			description: 'How LinkedIn receives the conversions; CONVERSIONS_API is the one Send Conversion Events uses',
		},
	},
	{
		field: 'count',
		kind: 'number',
		ops: OFFSET_LISTS,
		ui: {
			displayName: 'Count',
			name: 'count',
			type: 'number',
			typeOptions: { minValue: 1, maxValue: 100 },
			default: 25,
			description: 'Results per page, up to 100',
		},
	},
	{
		field: 'country',
		ops: ['searchTargeting'],
		ui: {
			displayName: 'Country of the Language',
			name: 'country',
			type: 'string',
			default: '',
			placeholder: 'US',
			description: '2 letters, together with Language',
		},
	},
	{
		field: 'creativeSelection',
		ops: ['createCampaign', 'updateCampaign'],
		ui: {
			displayName: 'Creative Rotation',
			name: 'creativeSelection',
			type: 'options',
			options: [
				{ name: 'Evenly', value: 'ROUND_ROBIN' },
				{ name: 'Optimized', value: 'OPTIMIZED' },
			],
			default: 'OPTIMIZED',
			description: 'How LinkedIn chooses among the creatives of the campaign',
		},
	},
	{
		field: 'dailyBudget',
		kind: 'money',
		ops: ['createCampaignGroup', 'updateCampaignGroup', 'updateCampaign'],
		ui: {
			displayName: 'Daily Budget',
			name: 'dailyBudget',
			type: 'number',
			typeOptions: { minValue: 0, numberPrecision: 2 },
			default: 0,
			description: 'Per day, in the ad account\'s currency (50 = 50.00)',
		},
	},
	{
		field: 'daily_budget',
		kind: 'amount',
		ops: ['getBudgetPricing'],
		ui: {
			displayName: 'Daily Budget',
			name: 'dailyBudget',
			type: 'number',
			typeOptions: { minValue: 0, numberPrecision: 2 },
			default: 0,
			description: 'Per day, in the ad account\'s currency, to price the bid with it',
		},
	},
	{
		field: 'disable_reshare',
		kind: 'flag',
		ops: ['createPost'],
		ui: {
			displayName: 'Disable Reshare',
			name: 'disableReshare',
			type: 'boolean',
			default: false,
			description: 'Whether to stop members from resharing the post',
		},
	},
	{
		field: 'enabled',
		kind: 'flag',
		ops: ['createConversion', 'updateConversion'],
		ui: {
			displayName: 'Enabled',
			name: 'enabled',
			type: 'boolean',
			default: true,
			description: 'Whether the rule counts conversions',
		},
	},
	{
		field: 'end_date',
		ops: ['getInsights'],
		ui: {
			displayName: 'End Date',
			name: 'endDate',
			type: 'string',
			default: '',
			placeholder: '2027-01-31',
			description: 'YYYY-MM-DD; today by default',
		},
	},
	{
		field: 'runSchedule.end',
		kind: 'time',
		ops: ['updateCampaignGroup', 'updateCampaign'],
		ui: {
			displayName: 'End Time',
			name: 'endTime',
			type: 'string',
			default: '',
			placeholder: '2027-01-08T00:00:00Z',
			description: 'ISO 8601 with its offset. LinkedIn replaces the whole schedule: set Start Time too.',
		},
	},
	{
		field: '',
		kind: 'extra',
		ops: ['createCampaignGroup', 'createCampaign', 'createCreative', 'createLeadForm', 'createConversion', 'updateCampaignGroup', 'updateCampaign', 'updateCreative', 'updateLeadForm', 'updateConversion'],
		ui: {
			displayName: 'Extra Fields (JSON)',
			name: 'extraFields',
			type: 'json',
			default: '',
			description: 'Other fields with LinkedIn\'s own names, listed in the <a href="https://docs.upload-post.com/api/linkedin-ads-campaigns">LinkedIn Ads documentation</a>, e.g. {"pacingStrategy": "LIFETIME"}. Money as {"amount": "50", "currencyCode": "USD"} and times in epoch milliseconds. They override the other fields. When you update a campaign group, a campaign or a creative, null removes the field.',
		},
	},
	{
		field: 'form_id',
		ops: ['listLeads'],
		ui: {
			displayName: 'Lead Form ID',
			name: 'formId',
			type: 'string',
			default: '',
			description: 'Only leads of this form (ID from List Lead Forms)',
		},
	},
	{
		field: 'form_version',
		kind: 'number',
		ops: ['listLeads'],
		ui: {
			displayName: 'Lead Form Version',
			name: 'formVersion',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 1,
			description: 'Version of the form, together with Lead Form ID; the current one by default',
		},
	},
	{
		field: 'granularity',
		ops: ['getInsights'],
		ui: {
			displayName: 'Granularity',
			name: 'granularity',
			type: 'options',
			options: [
				{ name: 'Daily', value: 'daily', description: 'Up to 6 months back' },
				{ name: 'Monthly', value: 'monthly' },
				{ name: 'Total', value: 'all', description: 'One row per object' },
				{ name: 'Yearly', value: 'yearly' },
			],
			default: 'all',
		},
	},
	{
		field: 'hiddenFields',
		kind: 'array',
		ops: ['createLeadForm', 'updateLeadForm'],
		ui: {
			displayName: 'Hidden Fields (JSON)',
			name: 'hiddenFields',
			type: 'json',
			default: '',
			placeholder: '[{"name": "source", "value": "n8n"}]',
			description: 'Fields the person does not see, which come back with each lead',
		},
	},
	{
		field: 'idempotency_key',
		ops: IDEMPOTENT_OPS,
		ui: {
			displayName: 'Idempotency Key',
			name: 'idempotencyKey',
			type: 'string',
			default: '',
			description: '1 to 128 characters. A second request with the same key within 10 minutes answers 409 duplicate_request instead of repeating the change. Set it before you turn on Retry On Fail.',
		},
	},
	{
		field: 'ids',
		kind: 'list',
		ops: OBJECT_LISTS,
		ui: {
			displayName: 'IDs',
			name: 'ids',
			type: 'string',
			default: '',
			description: 'Only these, up to 100, comma-separated',
		},
	},
	{
		field: 'name',
		ops: ['uploadImage'],
		ui: {
			displayName: 'Image Name',
			name: 'imageName',
			type: 'string',
			default: '',
			description: 'Name of the image in LinkedIn\'s media library',
		},
	},
	{
		field: 'content.media.id',
		ops: ['createPost'],
		ui: {
			displayName: 'Image URN',
			name: 'imageUrn',
			type: 'string',
			default: '',
			placeholder: 'urn:li:image:C5500AQG',
			description: 'The image of the post (image_urn from Upload Image)',
		},
	},
	{
		field: 'language',
		ops: ['searchTargeting'],
		ui: {
			displayName: 'Language',
			name: 'language',
			type: 'string',
			default: '',
			placeholder: 'en',
			description: 'Language of the results, 2 letters',
		},
	},
	{
		field: 'leadgenCallToAction.label',
		ops: ['createCreative', 'updateCreative'],
		ui: {
			displayName: 'Lead Form Button',
			name: 'leadFormButton',
			type: 'string',
			default: '',
			placeholder: 'SIGN_UP',
			description: 'LinkedIn\'s label of the button that opens the lead form, together with Lead Form ID',
		},
	},
	{
		field: 'leadgenCallToAction.destination',
		kind: 'leadForm',
		ops: ['createCreative', 'updateCreative'],
		ui: {
			displayName: 'Lead Form ID',
			name: 'leadFormId',
			type: 'string',
			default: '',
			placeholder: '901234567',
			description: 'The published lead form the ad opens, in a campaign with the Lead Generation objective (ID from List Lead Forms)',
		},
	},
	{
		field: 'lead_type',
		ops: ['listLeads'],
		ui: {
			displayName: 'Lead Type',
			name: 'leadType',
			type: 'options',
			options: [
				{ name: 'Company Page', value: 'COMPANY' },
				{ name: 'Event', value: 'EVENT' },
				{ name: 'Product Page', value: 'ORGANIZATION_PRODUCT' },
				{ name: 'Sponsored (Ads)', value: 'SPONSORED' },
			],
			default: 'SPONSORED',
			description: 'All of them but Sponsored belong to a Page and need Page ID',
		},
	},
	{
		field: 'organization_id',
		ops: ['listLeads'],
		ui: {
			displayName: 'Page ID',
			name: 'pageId',
			type: 'string',
			default: '',
			placeholder: '1337',
			description: 'The LinkedIn Page the leads belong to (organization_id from List Pages), for any Lead Type but Sponsored',
		},
	},
	{
		field: 'offsite_delivery_enabled',
		kind: 'flag',
		ops: ['boostPost'],
		ui: {
			displayName: 'LinkedIn Audience Network',
			name: 'offsite',
			type: 'boolean',
			default: false,
			description: 'Whether to also show the ad outside LinkedIn, on its Audience Network',
		},
	},
	{
		field: 'offsiteDeliveryEnabled',
		kind: 'flag',
		ops: ['updateCampaign'],
		ui: {
			displayName: 'LinkedIn Audience Network',
			name: 'offsite',
			type: 'boolean',
			default: false,
			description: 'Whether to also show the ads outside LinkedIn, on its Audience Network',
		},
	},
	{
		field: 'match_type',
		ops: ['getBudgetPricing'],
		ui: {
			displayName: 'Match Type',
			name: 'matchType',
			type: 'options',
			options: [
				{ name: 'Audience Expanded', value: 'AUDIENCE_EXPANDED' },
				{ name: 'Exact', value: 'EXACT' },
			],
			default: 'EXACT',
		},
	},
	{
		field: 'metrics',
		kind: 'list',
		ops: ['getInsights'],
		ui: {
			displayName: 'Metrics',
			name: 'metrics',
			type: 'string',
			default: '',
			placeholder: 'impressions, clicks, costInLocalCurrency',
			description: 'LinkedIn\'s metric names, up to 18, comma-separated. By default impressions, clicks, spend, engagements, conversions, leads, video views and reach.',
		},
	},
	{
		field: 'name',
		ops: ['boostPost', 'updateAccount', 'updateCampaignGroup', 'updateCampaign', 'updateCreative', 'updateLeadForm', 'updateConversion'],
		ui: {
			displayName: 'Name',
			name: 'name',
			type: 'string',
			default: '',
		},
	},
	{
		field: 'name',
		ops: ['listCampaignGroups', 'listCampaigns'],
		ui: {
			displayName: 'Name',
			name: 'name',
			type: 'string',
			default: '',
			description: 'Only the ones with exactly this name',
		},
	},
	{
		field: 'notifiedOnCampaignOptimization',
		kind: 'flag',
		ops: ['updateAccount'],
		ui: {
			displayName: 'Notify on Campaign Optimization',
			name: 'notifiedOnCampaignOptimization',
			type: 'boolean',
			default: true,
			description: 'Whether LinkedIn emails you about campaign optimization tips',
		},
	},
	{
		field: 'notifiedOnCreativeApproval',
		kind: 'flag',
		ops: ['updateAccount'],
		ui: {
			displayName: 'Notify on Creative Approval',
			name: 'notifiedOnCreativeApproval',
			type: 'boolean',
			default: true,
			description: 'Whether LinkedIn emails you about approved creatives',
		},
	},
	{
		field: 'notifiedOnCreativeRejection',
		kind: 'flag',
		ops: ['updateAccount'],
		ui: {
			displayName: 'Notify on Creative Rejection',
			name: 'notifiedOnCreativeRejection',
			type: 'boolean',
			default: true,
			description: 'Whether LinkedIn emails you about rejected creatives',
		},
	},
	{
		field: 'notifiedOnEndOfCampaign',
		kind: 'flag',
		ops: ['updateAccount'],
		ui: {
			displayName: 'Notify on End of Campaign',
			name: 'notifiedOnEndOfCampaign',
			type: 'boolean',
			default: true,
			description: 'Whether LinkedIn emails you about finished campaigns',
		},
	},
	{
		field: 'notifiedOnNewFeaturesEnabled',
		kind: 'flag',
		ops: ['updateAccount'],
		ui: {
			displayName: 'Notify on New Features',
			name: 'notifiedOnNewFeaturesEnabled',
			type: 'boolean',
			default: true,
			description: 'Whether LinkedIn emails you about new features',
		},
	},
	{
		field: 'objectiveType',
		ops: ['createCampaignGroup'],
		ui: {
			displayName: 'Objective',
			name: 'objective',
			type: 'string',
			default: '',
			description: 'LinkedIn\'s objective of the group, e.g. ENGAGEMENT, BRAND_AWARENESS or LEAD_GENERATION',
		},
	},
	{
		field: 'objective_type',
		ops: ['getBudgetPricing'],
		ui: {
			displayName: 'Objective',
			name: 'objective',
			type: 'string',
			default: '',
			description: 'LinkedIn\'s objective, e.g. ENGAGEMENT, BRAND_AWARENESS or LEAD_GENERATION',
		},
	},
	{
		field: 'optimizationTargetType',
		ops: ['createCampaign', 'updateCampaign'],
		ui: {
			displayName: 'Bid Strategy',
			name: 'optimizationTargetType',
			type: 'string',
			default: '',
			placeholder: 'MAX_CLICK',
			description: 'LinkedIn\'s optimizationTargetType. MAX_CLICK, MAX_IMPRESSION and the other MAX_ ones let LinkedIn set the bid: leave Bid empty. NONE is a manual bid.',
		},
	},
	{
		field: 'optimization_target_type',
		ops: ['boostPost', 'getBudgetPricing'],
		ui: {
			displayName: 'Bid Strategy',
			name: 'optimizationTargetType',
			type: 'string',
			default: '',
			placeholder: 'MAX_CLICK',
			description: 'LinkedIn\'s optimizationTargetType. MAX_CLICK, MAX_IMPRESSION and the other MAX_ ones let LinkedIn set the bid: leave Bid empty. NONE is a manual bid.',
		},
	},
	{
		field: 'page_size',
		kind: 'number',
		ops: OBJECT_LISTS,
		ui: {
			displayName: 'Page Size',
			name: 'pageSize',
			type: 'number',
			typeOptions: { minValue: 1, maxValue: 1000 },
			default: 100,
			description: 'Results per page: up to 1000, or 100 for creatives',
		},
	},
	{
		field: 'page_token',
		ops: OBJECT_LISTS,
		ui: {
			displayName: 'Page Token',
			name: 'nextPage',
			type: 'string',
			default: '',
			description: 'The next_page_token of the previous answer',
		},
	},
	{
		field: 'politicalIntent',
		ops: ['updateCampaign'],
		ui: {
			displayName: 'Political Intent',
			name: 'politicalIntent',
			type: 'options',
			options: [
				{ name: 'Not Political', value: 'NOT_POLITICAL' },
				{ name: 'Political', value: 'POLITICAL' },
			],
			default: 'NOT_POLITICAL',
			description: 'Legal declaration that you make as the advertiser about these ads. LinkedIn does not accept political ads aimed at the EU.',
		},
	},
	{
		field: 'postClickAttributionWindowSize',
		kind: 'number',
		ops: ['createConversion', 'updateConversion'],
		ui: {
			displayName: 'Window After a Click',
			name: 'clickWindow',
			type: 'options',
			options: [
				{ name: '1 Day', value: 1 },
				{ name: '30 Days', value: 30 },
				{ name: '7 Days', value: 7 },
			],
			default: 30,
			description: 'How long after a click a conversion still counts',
		},
	},
	{
		field: 'viewThroughAttributionWindowSize',
		kind: 'number',
		ops: ['createConversion', 'updateConversion'],
		ui: {
			displayName: 'Window After a View',
			name: 'viewWindow',
			type: 'options',
			options: [
				{ name: '1 Day', value: 1 },
				{ name: '30 Days', value: 30 },
				{ name: '7 Days', value: 7 },
			],
			default: 7,
			description: 'How long after seeing the ad a conversion still counts',
		},
	},
	{
		field: 'since',
		ops: ['listLeads'],
		ui: {
			displayName: 'Since',
			name: 'since',
			type: 'string',
			default: '',
			placeholder: '2027-01-01T00:00:00Z',
			description: 'Only leads from this date and time, ISO 8601 (UTC without an offset). In an expression, $now.minus({ hours: 1 }).toISO() works.',
		},
	},
	{
		field: 'sort_order',
		ops: OBJECT_LISTS,
		ui: {
			displayName: 'Sort Order',
			name: 'sortOrder',
			type: 'options',
			options: [
				{ name: 'Newest First', value: 'DESCENDING' },
				{ name: 'Oldest First', value: 'ASCENDING' },
			],
			default: 'DESCENDING',
		},
	},
	{
		field: 'start',
		kind: 'number',
		ops: OFFSET_LISTS,
		ui: {
			displayName: 'Start',
			name: 'start',
			type: 'number',
			typeOptions: { minValue: 0 },
			default: 0,
			description: 'How many results to skip',
		},
	},
	{
		field: 'start_date',
		ops: ['getInsights'],
		ui: {
			displayName: 'Start Date',
			name: 'startDate',
			type: 'string',
			default: '',
			placeholder: '2027-01-01',
			description: 'YYYY-MM-DD; 30 days ago by default. A report that starts more than 6 months ago covers whole months.',
		},
	},
	{
		field: 'runSchedule.start',
		kind: 'time',
		ops: ['updateCampaignGroup', 'updateCampaign'],
		ui: {
			displayName: 'Start Time',
			name: 'startTime',
			type: 'string',
			default: '',
			placeholder: '2027-01-01T00:00:00Z',
			description: 'ISO 8601 with its offset. LinkedIn replaces the whole schedule: set End Time too if it has one.',
		},
	},
	{
		field: 'state',
		ops: ['createLeadForm'],
		ui: {
			displayName: 'State',
			name: 'state',
			type: 'options',
			options: [
				{ name: 'Draft', value: 'DRAFT' },
				{ name: 'Published', value: 'PUBLISHED' },
			],
			default: 'DRAFT',
			description: 'Once published, LinkedIn only lets a few fields change',
		},
	},
	{
		field: 'state',
		ops: ['updateLeadForm'],
		ui: {
			displayName: 'State',
			name: 'state',
			type: 'options',
			options: [
				{ name: 'Archived', value: 'ARCHIVED' },
				{ name: 'Draft', value: 'DRAFT' },
				{ name: 'Published', value: 'PUBLISHED' },
			],
			default: 'PUBLISHED',
			description: 'Once published, LinkedIn only lets a few fields change',
		},
	},
	{
		field: 'status',
		kind: 'list',
		ops: OBJECT_LISTS,
		ui: {
			displayName: 'Statuses',
			name: 'statuses',
			type: 'string',
			default: '',
			placeholder: 'ACTIVE, PAUSED',
			description: 'LinkedIn statuses, comma-separated: ACTIVE, PAUSED, DRAFT, ARCHIVED',
		},
	},
	{
		field: 'targetingCriteria',
		kind: 'object',
		ops: ['createCampaign', 'updateCampaign'],
		ui: {
			displayName: 'Targeting Criteria (JSON)',
			name: 'targetingJson',
			type: 'json',
			default: '',
			placeholder: '{"include": {"and": [{"or": {"urn:li:adTargetingFacet:locations": ["urn:li:geo:103644278"]}}]}}',
			description: 'LinkedIn\'s whole targeting object. It replaces Targeting.',
		},
	},
	{
		field: 'targeting_criteria',
		kind: 'object',
		ops: ['boostPost', 'countAudience', 'getBudgetPricing'],
		ui: {
			displayName: 'Targeting Criteria (JSON)',
			name: 'targetingJson',
			type: 'json',
			default: '',
			placeholder: '{"include": {"and": [{"or": {"urn:li:adTargetingFacet:locations": ["urn:li:geo:103644278"]}}]}}',
			description: 'LinkedIn\'s whole targeting object. It replaces Targeting.',
		},
	},
	{
		field: 'test_leads',
		kind: 'flag',
		ops: ['listLeads'],
		ui: {
			displayName: 'Test Leads',
			name: 'testLeads',
			type: 'boolean',
			default: true,
			description: 'Whether to return only test leads',
		},
	},
	{
		field: 'test',
		kind: 'flag',
		ops: OBJECT_LISTS,
		ui: {
			displayName: 'Test Objects',
			name: 'testObjects',
			type: 'boolean',
			default: false,
			description: 'Whether to return only test objects; off = only real ones',
		},
	},
	{
		field: 'totalBudget',
		kind: 'money',
		ops: ['createCampaignGroup', 'updateCampaignGroup', 'updateCampaign'],
		ui: {
			displayName: 'Total Budget',
			name: 'totalBudget',
			type: 'number',
			typeOptions: { minValue: 0, numberPrecision: 2 },
			default: 0,
			description: 'In the ad account\'s currency. A campaign group with a total budget needs an End Time.',
		},
	},
	{
		field: 'until',
		ops: ['listLeads'],
		ui: {
			displayName: 'Until',
			name: 'until',
			type: 'string',
			default: '',
			placeholder: '2027-01-31T23:59:59Z',
			description: 'Only leads up to this date and time, ISO 8601 (UTC without an offset). A date alone includes that whole day.',
		},
	},
	{
		field: 'value',
		kind: 'money',
		ops: ['createConversion', 'updateConversion'],
		ui: {
			displayName: 'Value',
			name: 'value',
			type: 'number',
			typeOptions: { minValue: 0, numberPrecision: 2 },
			default: 0,
			description: 'What a conversion is worth by default, together with Value Currency',
		},
	},
	{
		field: 'valueType',
		ops: ['createConversion', 'updateConversion'],
		ui: {
			displayName: 'Value Type',
			name: 'valueType',
			type: 'options',
			options: [
				{ name: 'Dynamic (Each Event Has Its Own)', value: 'DYNAMIC' },
				{ name: 'Fixed (Value for Every Conversion)', value: 'FIXED' },
			],
			default: 'DYNAMIC',
		},
	},
	{
		field: 'value.currencyCode',
		ops: ['createConversion', 'updateConversion'],
		ui: {
			displayName: 'Value Currency',
			name: 'valueCurrency',
			type: 'string',
			default: '',
			placeholder: 'USD',
			description: 'Currency of Value: the ad account\'s',
		},
	},
];

const optionsOf = (operation: string): INodeProperties[] =>
	OPTIONS.filter(({ ops }) => ops.includes(operation))
		.map(({ ui, when }) => (when ? { ...ui, displayOptions: { show: { [`/${when[0]}`]: when[1] } } } : ui))
		.sort((a, b) => a.displayName.localeCompare(b.displayName));

export const linkedinAdsProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Archive Campaign', value: 'archiveCampaign', action: 'Archive a linkedin campaign', description: 'Its ads stop being shown' },
			{ name: 'Archive Campaign Group', value: 'archiveCampaignGroup', action: 'Archive a linkedin campaign group', description: 'Everything under it stops being shown' },
			{ name: 'Archive Creative', value: 'archiveCreative', action: 'Archive a linkedin creative', description: 'The ad stops being shown' },
			{ name: 'Associate Conversion', value: 'associateConversion', action: 'Attach a linkedin conversion rule to campaigns', description: 'So the campaigns count the conversions of the rule' },
			{ name: 'Boost Post', value: 'boostPost', action: 'Promote a linkedin page post in one call', description: 'Campaign group, campaign, targeting and creative for a post of your Page. Created as drafts.' },
			{ name: 'Connect Account', value: 'connectAccount', action: 'Connect a linkedin ad account of a sign in', description: 'When the member who signed in reaches several ad accounts: connects the one you choose' },
			{ name: 'Count Audience', value: 'countAudience', action: 'Count the members a linkedin targeting reaches', description: 'LinkedIn only shows ads to audiences of 300 members or more' },
			{ name: 'Create Campaign', value: 'createCampaign', action: 'Create a linkedin campaign', description: 'Objective, budget, bid, dates and targeting under a campaign group. Created as a draft.' },
			{ name: 'Create Campaign Group', value: 'createCampaignGroup', action: 'Create a linkedin campaign group', description: 'What campaigns hang from, with its dates and an optional budget. Created as a draft.' },
			{ name: 'Create Conversion', value: 'createConversion', action: 'Create a linkedin conversion rule', description: 'What counts as a conversion: a lead, a purchase... Then send them with Send Conversion Events.' },
			{ name: 'Create Creative', value: 'createCreative', action: 'Create a linkedin creative', description: 'The ad: a post, or other content, under a campaign. Created as a draft.' },
			{ name: 'Create Lead Form', value: 'createLeadForm', action: 'Create a linkedin lead form', description: 'Created as a draft unless State is Published' },
			{ name: 'Create Post', value: 'createPost', action: 'Create a linkedin post to promote', description: 'A post that only shows as an ad, never on the Page. Promote it with Create Creative.' },
			{ name: 'Delete Campaign', value: 'deleteCampaign', action: 'Delete a linkedin campaign', description: 'A draft is deleted; anything else is marked for deletion. Needs Confirm Delete.' },
			{ name: 'Delete Campaign Group', value: 'deleteCampaignGroup', action: 'Delete a linkedin campaign group', description: 'A draft is deleted; anything else is marked for deletion. Needs Confirm Delete.' },
			{ name: 'Delete Creative', value: 'deleteCreative', action: 'Delete a linkedin creative', description: 'A draft is deleted; anything else is marked for deletion. Needs Confirm Delete.' },
			{ name: 'Disconnect Account', value: 'disconnectAccount', action: 'Disconnect a linkedin ad account', description: 'Forget the ad account, or only unlink it from a profile. Its campaigns keep running on LinkedIn, and the LinkedIn connection you publish with is not touched.' },
			{ name: 'Get Account', value: 'getAccount', action: 'Get a linkedin ad account', description: 'Live name, currency and status' },
			{ name: 'Get Budget Pricing', value: 'getBudgetPricing', action: 'Get the suggested bid for a linkedin targeting', description: 'Suggested, lowest and highest bid, and the limits of the daily budget, in the ad account\'s currency' },
			{ name: 'Get Campaign', value: 'getCampaign', action: 'Get a linkedin campaign' },
			{ name: 'Get Campaign Group', value: 'getCampaignGroup', action: 'Get a linkedin campaign group' },
			{ name: 'Get Connect Link', value: 'getConnectLink', action: 'Get the link to connect a linkedin ad account', description: 'LinkedIn page where the member who has access to the ad account approves Upload-Post. It never touches the LinkedIn connection you publish with.' },
			{ name: 'Get Creative', value: 'getCreative', action: 'Get a linkedin creative' },
			{ name: 'Get Insights', value: 'getInsights', action: 'Get linkedin ads metrics', description: 'Impressions, clicks, spend, conversions and leads by ad account, campaign group, campaign or creative, also split by company, job or place' },
			{ name: 'Get Lead Form', value: 'getLeadForm', action: 'Get a linkedin lead form', description: 'The form; its answers are in List Leads' },
			{ name: 'List Account Users', value: 'listAccountUsers', action: 'List the members of a linkedin ad account', description: 'With their roles' },
			{ name: 'List Accounts', value: 'listAccounts', action: 'List connected linkedin ad accounts', description: 'Connected ad accounts with their linked profiles' },
			{ name: 'List Campaign Groups', value: 'listCampaignGroups', action: 'List linkedin campaign groups', description: 'As LinkedIn has them, also those made in Campaign Manager' },
			{ name: 'List Campaigns', value: 'listCampaigns', action: 'List linkedin campaigns', description: 'As LinkedIn has them, also those made in Campaign Manager' },
			{ name: 'List Conversions', value: 'listConversions', action: 'List linkedin conversion rules' },
			{ name: 'List Creatives', value: 'listCreatives', action: 'List linkedin creatives', description: 'The ads, also those made in Campaign Manager' },
			{ name: 'List Lead Forms', value: 'listLeadForms', action: 'List linkedin lead forms', description: 'The forms; their answers are in List Leads' },
			{ name: 'List Leads', value: 'listLeads', action: 'List the leads of linkedin lead forms', description: 'The answers people send, as LinkedIn returns them. Upload-Post does not store them.' },
			{ name: 'List Page Posts', value: 'listPagePosts', action: 'List the posts of a linkedin page to promote', description: 'Post URNs for Boost Post and Create Creative' },
			{ name: 'List Pages', value: 'listPages', action: 'List the linkedin pages of the connected member', description: 'Pages where the member who connected the ad account has a role' },
			{ name: 'List Sign-In Accounts', value: 'listGrantAccounts', action: 'List the linkedin ad accounts of a sign in', description: 'Every ad account the member who signed in reaches, for Connect Account' },
			{ name: 'List Targeting Facets', value: 'listTargetingFacets', action: 'List what linkedin ads can target', description: 'Facets such as locations, titles, skills or industries' },
			{ name: 'Pause Campaign', value: 'pauseCampaign', action: 'Pause a linkedin campaign' },
			{ name: 'Pause Campaign Group', value: 'pauseCampaignGroup', action: 'Pause a linkedin campaign group', description: 'Stops everything under it' },
			{ name: 'Pause Creative', value: 'pauseCreative', action: 'Pause a linkedin creative', description: 'LinkedIn does not pause an ad in review: pause its campaign instead' },
			{ name: 'Remove Account User', value: 'removeAccountUser', action: 'Remove a member from a linkedin ad account', description: 'Cannot be undone: needs Confirm Delete' },
			{ name: 'Resume Campaign', value: 'resumeCampaign', action: 'Resume a linkedin campaign', description: 'Starts spending right away if its campaign group and one of its creatives are active' },
			{ name: 'Resume Campaign Group', value: 'resumeCampaignGroup', action: 'Resume a linkedin campaign group', description: 'Starts spending right away if a campaign of it and its creative are active' },
			{ name: 'Resume Creative', value: 'resumeCreative', action: 'Resume a linkedin creative', description: 'Starts spending right away if its campaign and campaign group are active' },
			{ name: 'Search Targeting Values', value: 'searchTargeting', action: 'Search linkedin targeting values', description: 'Places, job titles, industries, skills and more, to use in Targeting' },
			{ name: 'Send Conversion Events', value: 'sendConversionEvents', action: 'Send conversion events to linkedin', description: 'Leads or sales from your CRM or shop, with the email hashed by Upload-Post before it reaches LinkedIn' },
			{ name: 'Set Account User', value: 'setAccountUser', action: 'Set the role of a member in a linkedin ad account', description: 'Gives access to a member, or changes the role they have' },
			{ name: 'Update Account', value: 'updateAccount', action: 'Update a linkedin ad account', description: 'Its name and the emails LinkedIn sends about it' },
			{ name: 'Update Campaign', value: 'updateCampaign', action: 'Update a linkedin campaign', description: 'Budgets, bid, dates, targeting or name' },
			{ name: 'Update Campaign Group', value: 'updateCampaignGroup', action: 'Update a linkedin campaign group', description: 'Budgets, dates or name' },
			{ name: 'Update Conversion', value: 'updateConversion', action: 'Update a linkedin conversion rule', description: 'LinkedIn does not delete rules: turn Enabled off to stop one' },
			{ name: 'Update Creative', value: 'updateCreative', action: 'Update a linkedin creative', description: 'Name, content or lead form' },
			{ name: 'Update Lead Form', value: 'updateLeadForm', action: 'Update a linkedin lead form', description: 'Publish it, archive it or change its content' },
			{ name: 'Upload Image', value: 'uploadImage', action: 'Upload an image for linkedin ads', description: 'From a URL. The answer has the image_urn for Create Post.' },
		],
		default: 'listCampaigns',
		displayOptions: { show: { resource: [RESOURCE] } },
	},
	{
		displayName:
			'Spend runs on your own LinkedIn ad account: LinkedIn charges it, Upload-Post never does. Everything is created as a draft unless Status is Active, and an ad runs only while its campaign group, its campaign and the creative are active. Amounts are in the ad account\'s currency.',
		name: 'linkedinAdsNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { resource: [RESOURCE] } },
	},
	{
		displayName: 'Profile Name or ID',
		name: 'linkedinAdsProfile',
		type: 'options',
		default: '',
		description: 'Use only the LinkedIn ad account linked to this profile (never the default). Empty = the ad account in Ad Account ID, the only one or the default one. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: show(ACCOUNT_OPS),
	},
	{
		displayName: 'Ad Account ID',
		name: 'linkedinAdsAccountId',
		type: 'string',
		default: '',
		placeholder: '512345678',
		description: 'Connected LinkedIn ad account (account_id from List Accounts). Empty = the one linked to the profile, the only one or the default one. With a profile linked to another ad account, the request fails.',
		displayOptions: show(ACCOUNT_OPS),
	},
	...FIELDS.map(({ ops, when, ui }) => ({ ...ui, displayOptions: show(ops, when ? { [when[0]]: when[1] } : {}) })),
	{
		displayName: 'Confirm Delete',
		name: 'linkedinAdsConfirmDelete',
		type: 'boolean',
		default: false,
		description: 'Whether to really delete it. It cannot be undone; nothing is sent without it.',
		displayOptions: show(DELETE_OPS),
	},
	...Object.keys(ROUTES)
		.filter((operation) => optionsOf(operation).length)
		.map((operation): INodeProperties => ({
			displayName: 'Additional Fields',
			name: 'linkedinAdsOptions',
			type: 'collection',
			placeholder: 'Add Field',
			default: {},
			options: optionsOf(operation),
			displayOptions: show([operation]),
		})),
];

/** The targeting rows as LinkedIn's object: included rows are ANDed, the values of a row ORed. */
const targetingOf = (ctx: NetworkContext, value: unknown): IDataObject | undefined => {
	const rows = ((value as IDataObject)?.criterion ?? []) as IDataObject[];
	if (!rows.length) return undefined;
	const include: IDataObject[] = [];
	const exclude: Record<string, string[]> = {};
	for (const row of rows) {
		const name = String(row.facet ?? '').trim();
		if (!name) fail(ctx, 'Every targeting criterion needs a Facet');
		const facet = name.startsWith('urn:') ? name : `${FACET}${name}`;
		const urns = String(row.values ?? '').split(/[\n,]/).map((urn) => urn.trim()).filter(Boolean);
		if (!urns.length) fail(ctx, `The targeting criterion ${name} needs Values`);
		const wrong = urns.find((urn) => !urn.startsWith('urn:'));
		if (wrong) fail(ctx, `"${wrong}" is not a targeting value: use the URNs of Search Targeting Values, such as urn:li:geo:103644278`);
		if (row.operator === 'exclude') exclude[facet] = [...(exclude[facet] ?? []), ...urns];
		else include.push({ or: { [facet]: urns } });
	}
	if (!include.length) fail(ctx, 'Targeting needs at least one criterion to include');
	return { include: { and: include }, ...(Object.keys(exclude).length ? { exclude: { or: exclude } } : {}) };
};

/** The value in the API's format, or undefined when the field is empty. */
const convert = (ctx: NetworkContext, { kind, ui }: Field, value: unknown, inQuery: boolean): unknown => {
	switch (kind) {
		case 'money':
		case 'amount': {
			const amount = Number(value);
			if (!(amount > 0)) return fail(ctx, `${ui.displayName} must be greater than 0`);
			// Without currencyCode the API uses the ad account's currency.
			return kind === 'money' ? { amount: String(amount) } : amount;
		}
		case 'number': {
			const number = Number(value);
			const least = ui.typeOptions?.minValue ?? 1;
			return Number.isInteger(number) && number >= least ? number : fail(ctx, `${ui.displayName} must be a whole number of ${least} or more`);
		}
		case 'flag':
			return value === true;
		case 'list': {
			const items = (Array.isArray(value) ? value : String(value ?? '').split(/[\n,]/)).map((v) => String(v).trim()).filter(Boolean);
			if (!items.length) return undefined;
			return inQuery ? items.join(',') : items;
		}
		case 'time': {
			const text = String(value ?? '').trim();
			if (!text) return undefined;
			const ms = Date.parse(text);
			return Number.isNaN(ms) ? fail(ctx, `${ui.displayName} must be a date and time such as 2027-01-01T00:00:00Z`) : ms;
		}
		case 'object': {
			const object = parseJson(ctx, value, ui.displayName);
			if (object === undefined) return undefined;
			return object && typeof object === 'object' && !Array.isArray(object) ? object : fail(ctx, `${ui.displayName} must be a JSON object`);
		}
		case 'array': {
			const list = parseJson(ctx, value, ui.displayName);
			if (list === undefined) return undefined;
			return Array.isArray(list) && list.length ? list : fail(ctx, `${ui.displayName} must be a JSON list with at least one item`);
		}
		case 'leadForm': {
			const form = String(value ?? '').trim();
			return /^\d+$/.test(form) ? `urn:li:adForm:${form}` : form || undefined;
		}
		case 'targeting':
			return targetingOf(ctx, value);
		default:
			return String(value ?? '').trim() || undefined;
	}
};

/** Set a field of the payload; a dot in its name is an object inside it. */
const assign = (payload: IDataObject, field: string, value: unknown): void => {
	const keys = field.split('.');
	const last = keys.pop() as string;
	let target = payload;
	for (const key of keys) {
		target[key] = { ...((target[key] as IDataObject) ?? {}) };
		target = target[key] as IDataObject;
	}
	target[last] = value as IDataObject;
};

export const buildLinkedinAdsRequest = (node: IExecuteFunctions, itemIndex: number, operation: string): LinkedinAdsRequest => {
	const ctx: NetworkContext = { node, itemIndex, operation };
	const route = ROUTES[operation];
	if (!route) return fail(ctx, `Unsupported LinkedIn Ads operation: ${operation}`);
	const method = route[0];
	let path = route[1];
	const inQuery = method === 'GET' || method === 'DELETE';
	const applies = ({ ops, when }: Field) => ops.includes(operation) && (!when || when[1].includes(str(ctx, when[0])));

	const payload: IDataObject = {};
	for (const field of FIELDS.filter(applies)) {
		const raw = param(ctx, field.ui.name, field.ui.default);
		// 0 in an optional amount is "none".
		if (field.ui.type === 'number' && !field.ui.required && !Number(raw)) continue;
		const value = convert(ctx, field, raw, inQuery);
		if (value === undefined) {
			if (field.ui.required) fail(ctx, `${field.ui.displayName} is required`);
			continue;
		}
		const slot = `{${field.field}}`;
		if (path.includes(slot)) path = path.replace(slot, encodeURIComponent(String(value)));
		else assign(payload, field.field, value);
	}

	// Only the options of this operation: the node keeps the ones added for another.
	const added = (param(ctx, 'linkedinAdsOptions', {}) ?? {}) as IDataObject;
	const options = OPTIONS.filter((option) => applies(option) && added[option.ui.name] !== undefined);
	for (const option of options.filter(({ kind }) => kind !== 'extra')) {
		const value = convert(ctx, option, added[option.ui.name], inQuery);
		if (value !== undefined) assign(payload, option.field, value);
	}
	for (const { ui } of options.filter(({ kind }) => kind === 'extra')) {
		const extra = parseJson(ctx, added[ui.name], ui.displayName) ?? {};
		if (typeof extra !== 'object' || Array.isArray(extra)) fail(ctx, `${ui.displayName} must be a JSON object`);
		Object.assign(payload, extra);
	}

	if (UPDATE_OPS.includes(operation) && !Object.keys(payload).some((key) => key !== 'idempotency_key')) {
		fail(ctx, 'Nothing to change: add a field in Additional Fields');
	}
	const schedule = (payload.runSchedule ?? payload.run_schedule) as IDataObject | undefined;
	if (GROUP_AND_CAMPAIGN.includes(operation) || operation === 'boostPost') {
		const creates = !UPDATE_OPS.includes(operation);
		if (creates && !schedule?.start) assign(payload, operation === 'boostPost' ? 'run_schedule.start' : 'runSchedule.start', Date.now());
		else if (schedule && !schedule.start) fail(ctx, 'Set Start Time too: LinkedIn replaces the whole schedule');
	}
	if (['createCampaign', 'boostPost'].includes(operation) && !['dailyBudget', 'totalBudget', 'daily_budget', 'total_budget'].some((key) => payload[key])) {
		fail(ctx, 'Set Daily Budget or Total Budget');
	}
	const strategy = String(payload.optimizationTargetType ?? payload.optimization_target_type ?? '');
	if (['createCampaign', 'boostPost'].includes(operation) && !payload.unitCost && !payload.unit_cost && !/^MAX_/i.test(strategy)) {
		fail(ctx, 'Set Bid, or an automatic Bid Strategy such as MAX_CLICK in Additional Fields');
	}
	const cta = payload.leadgenCallToAction as IDataObject | undefined;
	if (cta && !(cta.destination && cta.label)) fail(ctx, 'Set Lead Form ID and Lead Form Button together');
	if (operation === 'listLeads' && !['', 'SPONSORED'].includes(String(payload.lead_type ?? '')) && !payload.organization_id) {
		fail(ctx, 'Set Page ID: leads of that Lead Type belong to a Page');
	}
	if (['createCampaign', 'boostPost', 'countAudience', 'getBudgetPricing'].includes(operation) && !payload.targetingCriteria && !payload.targeting_criteria) {
		fail(ctx, 'Add at least one criterion in Targeting');
	}
	const locale = payload.locale as IDataObject | undefined;
	if (operation === 'boostPost' && locale && !(locale.country && locale.language)) fail(ctx, 'Set Country of the Language and Language together');
	if (operation === 'createCreative' && !payload.content) fail(ctx, 'Post URN is required without Content (JSON)');
	if (operation === 'createPost' && !payload.commentary && !payload.content) fail(ctx, 'Text is required without Image URN or Content (JSON)');

	const qs: IDataObject = inQuery ? payload : {};
	const headers: IDataObject = {};
	if (ACCOUNT_OPS.includes(operation)) {
		const profile = str(ctx, 'linkedinAdsProfile');
		if (profile) qs.profile_username = profile;
		const account = str(ctx, 'linkedinAdsAccountId');
		if (account) headers['X-Ads-Account-Id'] = account;
	}
	// "Manual entry..." is not a profile: never let it fall back to another ad account.
	if (qs.profile_username === MANUAL_USER_VALUE || payload.profile_username === MANUAL_USER_VALUE) {
		fail(ctx, 'Choose a profile from the list, or set its name with an expression');
	}
	if (DELETE_OPS.includes(operation)) {
		if (!bool(ctx, 'linkedinAdsConfirmDelete')) fail(ctx, 'Deleting cannot be undone: turn on Confirm Delete to do it');
		qs.confirm = true;
	}

	const request: LinkedinAdsRequest = { endpoint: `${P}${path}`, method, isUploadOperation: false, waitForCompletion: false };
	if (Object.keys(headers).length) request.headers = headers;
	if (!inQuery) request.body = payload;
	if (inQuery || Object.keys(qs).length) request.qs = qs;
	return request;
};
