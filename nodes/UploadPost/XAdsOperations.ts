import { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';

import { MANUAL_USER_VALUE } from './constants';
import { bool, fail, NetworkContext, NetworkRequest, param, parseJson, str } from './NetworkOperations';

// X Ads on the customer's own X ad account (X Ads API): boost a post in one call,
// campaigns, line items (X's ad groups), promoted posts, targeting, custom
// audiences, lead forms and metrics. X charges the spend to that ad account;
// Upload-Post never does. Campaigns and line items are created paused unless
// Status is Active, deletes need Confirm Delete, and the node never repeats a
// write by itself. The ad account goes in the X-Ads-Account-Id header.
//
// ROUTES says what each operation calls; FIELDS and OPTIONS say which fields it
// has, both on screen and in the request. A field named in the path goes there,
// the others to the query (GET, DELETE) or the JSON body, with the API's names.

const P = '/uploadposts/ads/x';
const RESOURCE = 'xAds';
const MICRO = 1_000_000;

type XAdsRequest = NetworkRequest & { headers?: IDataObject };
type Kind = 'text' | 'money' | 'number' | 'flag' | 'list' | 'users' | 'criteria' | 'extra';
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
	getAccountAccess: ['GET', '/account/access'],
	listFundingInstruments: ['GET', '/funding-instruments'],
	listPromotableUsers: ['GET', '/promotable-users'],
	boostPost: ['POST', '/boost'],
	listCampaigns: ['GET', '/campaigns'],
	createCampaign: ['POST', '/campaigns'],
	getCampaign: ['GET', '/campaigns/{campaign_id}'],
	updateCampaign: ['PATCH', '/campaigns/{campaign_id}'],
	deleteCampaign: ['DELETE', '/campaigns/{campaign_id}'],
	pauseCampaign: ['POST', '/campaigns/{campaign_id}/pause'],
	resumeCampaign: ['POST', '/campaigns/{campaign_id}/resume'],
	listLineItems: ['GET', '/line-items'],
	createLineItem: ['POST', '/line-items'],
	getLineItem: ['GET', '/line-items/{line_item_id}'],
	updateLineItem: ['PATCH', '/line-items/{line_item_id}'],
	deleteLineItem: ['DELETE', '/line-items/{line_item_id}'],
	pauseLineItem: ['POST', '/line-items/{line_item_id}/pause'],
	resumeLineItem: ['POST', '/line-items/{line_item_id}/resume'],
	listPromotedPosts: ['GET', '/promoted-posts'],
	promotePost: ['POST', '/promoted-posts'],
	deletePromotedPost: ['DELETE', '/promoted-posts/{promoted_post_id}'],
	listPosts: ['GET', '/posts'],
	createPost: ['POST', '/posts'],
	listTargeting: ['GET', '/targeting'],
	addTargeting: ['POST', '/targeting'],
	deleteTargeting: ['DELETE', '/targeting/{targeting_id}'],
	searchTargeting: ['GET', '/targeting/options/{kind}'],
	getInsights: ['GET', '/insights'],
	listAudiences: ['GET', '/audiences'],
	createAudience: ['POST', '/audiences'],
	getAudience: ['GET', '/audiences/{audience_id}'],
	deleteAudience: ['DELETE', '/audiences/{audience_id}'],
	updateAudienceUsers: ['POST', '/audiences/{audience_id}/users'],
	listLeadForms: ['GET', '/lead-forms'],
	getLeadForm: ['GET', '/lead-forms/{lead_form_id}'],
};

// These work on the connection itself, not on one ad account.
const CONNECTION_OPS = ['getConnectLink', 'listGrantAccounts', 'listAccounts', 'connectAccount', 'disconnectAccount'];
const ACCOUNT_OPS = Object.keys(ROUTES).filter((op) => !CONNECTION_OPS.includes(op));
const WRITE_OPS = ACCOUNT_OPS.filter((op) => ['POST', 'PATCH'].includes(ROUTES[op][0]));
const DELETE_OPS = ACCOUNT_OPS.filter((op) => ROUTES[op][0] === 'DELETE');
const CAMPAIGN_ID_OPS = ['getCampaign', 'updateCampaign', 'deleteCampaign', 'pauseCampaign', 'resumeCampaign', 'createLineItem'];
const LINE_ITEM_ID_OPS = [
	'getLineItem', 'updateLineItem', 'deleteLineItem', 'pauseLineItem', 'resumeLineItem', 'promotePost', 'addTargeting', 'listTargeting',
];
const STATUS_OPS = ['boostPost', 'createCampaign', 'createLineItem'];
const UPDATE_OPS = ['updateCampaign', 'updateLineItem'];
const DELIVERY_OPS = ['boostPost', 'createLineItem', 'updateLineItem'];
const NAMED_LISTS = ['listCampaigns', 'listLineItems', 'listAudiences'];
const ID_LISTS = [...NAMED_LISTS, 'listPromotedPosts', 'listTargeting', 'listFundingInstruments', 'listPromotableUsers'];

const show = (operation: string[], extra: IDataObject = {}) => ({ show: { resource: [RESOURCE], operation, ...extra } });

const PLACEMENTS = [
	{ name: 'All on X', value: 'ALL_ON_TWITTER' },
	{ name: 'Audience Network', value: 'PUBLISHER_NETWORK' },
	{ name: 'Audience Network: Banner', value: 'TAP_BANNER' },
	{ name: 'Audience Network: Full Screen', value: 'TAP_FULL' },
	{ name: 'Audience Network: Full Screen Landscape', value: 'TAP_FULL_LANDSCAPE' },
	{ name: 'Audience Network: Medium Rectangle', value: 'TAP_MRECT' },
	{ name: 'Audience Network: Native', value: 'TAP_NATIVE' },
	{ name: 'Profiles', value: 'TWITTER_PROFILE' },
	{ name: 'Replies', value: 'TWITTER_REPLIES' },
	{ name: 'Search', value: 'TWITTER_SEARCH' },
	{ name: 'Timeline', value: 'TWITTER_TIMELINE' },
];

// Shared by Boost Post and Add Targeting, which send it with different names.
const TARGETING: INodeProperties = {
	displayName: 'Targeting',
	name: 'xAdsTargeting',
	type: 'fixedCollection',
	typeOptions: { multipleValues: true },
	placeholder: 'Add Criterion',
	default: {},
	description: 'Who sees the ads, up to 500 criteria. Without targeting X serves them worldwide.',
	options: [
		{
			displayName: 'Criterion',
			name: 'criterion',
			values: [
				{
					displayName: 'Type',
					name: 'type',
					type: 'options',
					options: [
						{ name: 'Age', value: 'AGE' },
						{ name: 'App List', value: 'APP_LIST' },
						{ name: 'App Store Category', value: 'APP_STORE_CATEGORY' },
						{ name: 'App Store Category Lookalike', value: 'APP_STORE_CATEGORY_LOOKALIKE' },
						{ name: 'Broad Keyword', value: 'BROAD_KEYWORD' },
						{ name: 'Campaign Engagement', value: 'CAMPAIGN_ENGAGEMENT' },
						{ name: 'Campaign Engagement Lookalike', value: 'CAMPAIGN_ENGAGEMENT_LOOKALIKE' },
						{ name: 'Conversation', value: 'CONVERSATION' },
						{ name: 'Custom Audience', value: 'CUSTOM_AUDIENCE' },
						{ name: 'Custom Audience Expanded', value: 'CUSTOM_AUDIENCE_EXPANDED' },
						{ name: 'Device', value: 'DEVICE' },
						{ name: 'Engagement Type', value: 'ENGAGEMENT_TYPE' },
						{ name: 'Event', value: 'EVENT' },
						{ name: 'Exact Keyword', value: 'EXACT_KEYWORD' },
						{ name: 'Followers of User', value: 'FOLLOWERS_OF_USER' },
						{ name: 'Gender', value: 'GENDER' },
						{ name: 'Interest', value: 'INTEREST' },
						{ name: 'Language', value: 'LANGUAGE' },
						{ name: 'Location', value: 'LOCATION' },
						{ name: 'Network Activation Duration', value: 'NETWORK_ACTIVATION_DURATION' },
						{ name: 'Network Operator', value: 'NETWORK_OPERATOR' },
						{ name: 'Phrase Keyword', value: 'PHRASE_KEYWORD' },
						{ name: 'Platform', value: 'PLATFORM' },
						{ name: 'Platform Version', value: 'PLATFORM_VERSION' },
						{ name: 'Similar to Followers of User', value: 'SIMILAR_TO_FOLLOWERS_OF_USER' },
						{ name: 'Unordered Keyword', value: 'UNORDERED_KEYWORD' },
						{ name: 'User Engagement', value: 'USER_ENGAGEMENT' },
						{ name: 'User Engagement Lookalike', value: 'USER_ENGAGEMENT_LOOKALIKE' },
						{ name: 'Wi-Fi Only', value: 'WIFI_ONLY' },
					],
					default: 'LOCATION',
					description: 'X does not accept Exact Keyword on line items that promote posts',
				},
				{
					displayName: 'Value',
					name: 'value',
					type: 'string',
					default: '',
					description: 'The targeting_value of Search Targeting Values (locations, languages, interests, devices, platforms, events, conversations), the keyword, the audience ID, or MALE / FEMALE for Gender',
				},
				{
					displayName: 'Operator',
					name: 'operator',
					type: 'options',
					options: [
						{ name: 'Equal (Include)', value: 'EQ' },
						{ name: 'Greater Than or Equal', value: 'GTE' },
						{ name: 'Less Than', value: 'LT' },
						{ name: 'Not Equal (Exclude)', value: 'NE' },
					],
					default: 'EQ',
					description: 'X only excludes some types: Location, Phrase Keyword and Unordered Keyword can be excluded; Broad Keyword, Language, Interest and Platform cannot',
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
			name: 'xAdsLinkProfile',
			type: 'options',
			default: '',
			description: 'Link the ad account to this profile when it connects, so the operations with that profile use it. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		},
	},
	{
		field: 'redirect_url',
		ops: ['getConnectLink'],
		ui: {
			displayName: 'Redirect URL',
			name: 'xAdsRedirectUrl',
			type: 'string',
			default: '',
			description: 'Where the Upload-Post dashboard sends the user after connecting. It gets grant_id, ad_accounts_count and, when the only ad account was connected right away, account_id; also disconnected_elsewhere=true when that X user was publishing from another Upload-Post account, which has to connect X again.',
		},
	},
	{
		field: 'grant_id',
		ops: ['listGrantAccounts', 'connectAccount'],
		ui: {
			displayName: 'Grant ID',
			name: 'xAdsGrantId',
			type: 'string',
			required: true,
			default: '',
			description: 'The grant_id that Redirect URL received after the X sign-in',
		},
	},
	{
		field: 'account_id',
		ops: ['connectAccount'],
		ui: {
			displayName: 'Ad Account ID',
			name: 'xAdsConnectId',
			type: 'string',
			required: true,
			default: '',
			description: 'The ad account to connect (account_id from List Sign-In Accounts)',
		},
	},
	{
		field: 'default',
		kind: 'flag',
		ops: ['connectAccount'],
		ui: {
			displayName: 'Default Account',
			name: 'xAdsMakeDefault',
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
			name: 'xAdsDisconnectId',
			type: 'string',
			required: true,
			default: '',
			description: 'The ad account to disconnect (account_id from List Accounts)',
		},
	},
	{
		field: 'profile_username',
		ops: ['disconnectAccount'],
		ui: {
			displayName: 'Only Unlink From Profile Name or ID',
			name: 'xAdsUnlinkProfile',
			type: 'options',
			default: '',
			description: 'Only unlink the ad account from this profile. Empty = disconnect it from Upload-Post and unlink every profile. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		},
	},

	// ---- Objects ----
	{
		field: 'campaign_id',
		ops: CAMPAIGN_ID_OPS,
		ui: {
			displayName: 'Campaign ID',
			name: 'xAdsCampaignId',
			type: 'string',
			required: true,
			default: '',
			placeholder: 'hx7k2',
		},
	},
	{
		field: 'line_item_id',
		ops: LINE_ITEM_ID_OPS,
		ui: {
			displayName: 'Line Item ID',
			name: 'xAdsLineItemId',
			type: 'string',
			required: true,
			default: '',
			placeholder: 'm4p9z',
			description: 'The line item (X\'s ad group), by the ID that Create Line Item, Boost Post or List Line Items returns',
		},
	},
	{
		field: 'promoted_post_id',
		ops: ['deletePromotedPost'],
		ui: {
			displayName: 'Promoted Post ID',
			name: 'xAdsPromotedPostId',
			type: 'string',
			required: true,
			default: '',
			placeholder: '9d2rw',
			description: 'The ID from List Promoted Posts, not the post ID',
		},
	},
	{
		field: 'targeting_id',
		ops: ['deleteTargeting'],
		ui: {
			displayName: 'Targeting ID',
			name: 'xAdsTargetingId',
			type: 'string',
			required: true,
			default: '',
			placeholder: 'ta81c',
			description: 'The criterion to remove (ID from List Targeting). A line item left without criteria is served worldwide.',
		},
	},
	{
		field: 'audience_id',
		ops: ['getAudience', 'deleteAudience', 'updateAudienceUsers'],
		ui: {
			displayName: 'Audience ID',
			name: 'xAdsAudienceId',
			type: 'string',
			required: true,
			default: '',
			placeholder: '2k9fz',
		},
	},
	{
		field: 'lead_form_id',
		ops: ['getLeadForm'],
		ui: {
			displayName: 'Lead Form ID',
			name: 'xAdsLeadFormId',
			type: 'string',
			required: true,
			default: '',
		},
	},
	{
		field: 'post_ids',
		kind: 'list',
		ops: ['boostPost', 'promotePost'],
		ui: {
			displayName: 'Post IDs',
			name: 'xAdsPostIds',
			type: 'string',
			required: true,
			default: '',
			placeholder: '1990000000000000001',
			description: 'The post on X to advertise (from List Posts), or up to 50, comma-separated. Keep the IDs as text: they are too long for a number.',
		},
	},

	// ---- Create ----
	{
		field: 'name',
		ops: ['createCampaign', 'createAudience'],
		ui: {
			displayName: 'Name',
			name: 'xAdsName',
			type: 'string',
			required: true,
			default: '',
			description: 'Up to 255 characters',
		},
	},
	{
		field: 'objective',
		ops: ['boostPost'],
		ui: {
			displayName: 'Objective',
			name: 'xAdsObjective',
			type: 'options',
			options: [
				{ name: 'Engagements', value: 'ENGAGEMENTS' },
				{ name: 'Followers', value: 'FOLLOWERS' },
				{ name: 'Reach', value: 'REACH' },
				{ name: 'Video Views', value: 'VIDEO_VIEWS' },
				{ name: 'Website Clicks', value: 'WEBSITE_CLICKS' },
			],
			default: 'ENGAGEMENTS',
			description: 'The post has to suit it: X refuses a post without a video for Video Views, and one without a link for Website Clicks',
		},
	},
	{
		field: 'objective',
		ops: ['createLineItem'],
		ui: {
			displayName: 'Objective',
			name: 'xAdsObjective',
			type: 'options',
			options: [
				{ name: 'App Engagements', value: 'APP_ENGAGEMENTS' },
				{ name: 'App Installs', value: 'APP_INSTALLS' },
				{ name: 'Engagements', value: 'ENGAGEMENTS' },
				{ name: 'Followers', value: 'FOLLOWERS' },
				{ name: 'Pre-Roll Views', value: 'PREROLL_VIEWS' },
				{ name: 'Reach', value: 'REACH' },
				{ name: 'Video Views', value: 'VIDEO_VIEWS' },
				{ name: 'Website Clicks', value: 'WEBSITE_CLICKS' },
			],
			default: 'ENGAGEMENTS',
			description: 'All the line items of a campaign share the same objective. Followers needs Product Type Promoted Account. X refuses a post without a video for Video Views, and one without a link for Website Clicks.',
		},
	},
	{
		field: 'product_type',
		ops: ['createLineItem'],
		ui: {
			displayName: 'Product Type',
			name: 'xAdsProductType',
			type: 'options',
			options: [
				{ name: 'Media', value: 'MEDIA' },
				{ name: 'Promoted Account', value: 'PROMOTED_ACCOUNT', description: 'Required by the Followers objective' },
				{ name: 'Promoted Posts', value: 'PROMOTED_TWEETS' },
			],
			default: 'PROMOTED_TWEETS',
			description: 'What is advertised. The Followers objective needs Promoted Account (PROMOTED_ACCOUNT).',
		},
	},
	{
		field: 'placements',
		kind: 'list',
		ops: ['createLineItem'],
		ui: {
			displayName: 'Placements',
			name: 'xAdsPlacements',
			type: 'multiOptions',
			options: PLACEMENTS,
			required: true,
			default: ['ALL_ON_TWITTER'],
			description: 'Where the ads show',
		},
	},
	{
		field: 'daily_budget_amount_local_micro',
		kind: 'money',
		ops: ['boostPost', 'createLineItem'],
		ui: {
			displayName: 'Daily Budget',
			name: 'xAdsDailyBudget',
			type: 'number',
			typeOptions: { minValue: 0, numberPrecision: 2 },
			required: true,
			default: 0,
			description: 'Per day, in the ad account\'s currency (10 = 10.00; the node sends it in micros). X always requires it on the line item, and there is no default.',
		},
	},
	{
		field: 'start_time',
		ops: ['createLineItem'],
		ui: {
			displayName: 'Start Time',
			name: 'xAdsStartTime',
			type: 'string',
			required: true,
			default: '',
			placeholder: '2027-01-01T00:00:00Z',
			description: 'ISO 8601 with its offset. In an expression, $now.toISO() works.',
		},
	},
	{
		field: 'end_time',
		ops: ['boostPost', 'createLineItem'],
		ui: {
			displayName: 'End Time',
			name: 'xAdsEndTime',
			type: 'string',
			required: true,
			default: '',
			placeholder: '2027-01-08T00:00:00Z',
			description: 'When it stops: ISO 8601 with its offset. In an expression, $now.plus({ days: 7 }).toISO() works.',
		},
	},
	{
		field: 'status',
		ops: STATUS_OPS,
		ui: {
			displayName: 'Status',
			name: 'xAdsStatus',
			type: 'options',
			options: [
				{ name: 'Active (Starts Spending)', value: 'ACTIVE', description: 'It starts spending on your X ad account as soon as the campaign and its line item are both active' },
				{ name: 'Paused', value: 'PAUSED', description: 'Nothing is spent until you resume it' },
			],
			default: 'PAUSED',
			description: 'Paused spends nothing until you resume it. Active starts spending as soon as the campaign and its line item are both active: have the targeting in place first, because without it X serves the ads worldwide.',
		},
	},

	// ---- Targeting ----
	{
		field: 'targeting',
		kind: 'criteria',
		ops: ['boostPost'],
		ui: TARGETING,
	},
	{
		field: 'criteria',
		kind: 'criteria',
		ops: ['addTargeting'],
		ui: TARGETING,
	},
	{
		field: 'kind',
		ops: ['searchTargeting'],
		ui: {
			displayName: 'Kind',
			name: 'xAdsKind',
			type: 'options',
			options: [
				{ name: 'Conversations', value: 'conversations' },
				{ name: 'Devices', value: 'devices' },
				{ name: 'Events', value: 'events' },
				{ name: 'Interests', value: 'interests' },
				{ name: 'Languages', value: 'languages' },
				{ name: 'Locations', value: 'locations' },
				{ name: 'Platforms', value: 'platforms' },
			],
			default: 'locations',
			description: 'What to look up. Each result carries the targeting_type and the targeting_value to use in Targeting.',
		},
	},
	{
		field: 'q',
		ops: ['searchTargeting'],
		when: ['xAdsKind', ['devices', 'interests', 'languages', 'locations', 'platforms']],
		ui: {
			displayName: 'Query',
			name: 'xAdsQuery',
			type: 'string',
			default: '',
			placeholder: 'Spain',
			description: 'Text to search, in English: Spain, not España',
		},
	},
	{
		field: 'location_type',
		ops: ['searchTargeting'],
		when: ['xAdsKind', ['locations']],
		ui: {
			displayName: 'Location Type',
			name: 'xAdsLocationType',
			type: 'options',
			options: [
				{ name: 'Any', value: '' },
				{ name: 'Cities', value: 'CITIES' },
				{ name: 'Countries', value: 'COUNTRIES' },
				{ name: 'Metros', value: 'METROS' },
				{ name: 'Postal Codes', value: 'POSTAL_CODES' },
				{ name: 'Regions', value: 'REGIONS' },
			],
			default: 'COUNTRIES',
			description: 'To find a country keep Countries (location_type=COUNTRIES): with Any, X may answer only with cities and regions',
		},
	},
	{
		field: 'country_code',
		ops: ['searchTargeting'],
		when: ['xAdsKind', ['locations']],
		ui: {
			displayName: 'Country Code',
			name: 'xAdsCountryCode',
			type: 'string',
			default: '',
			placeholder: 'ES',
			description: 'Only locations of this country (two letters)',
		},
	},
	{
		field: 'event_types',
		kind: 'list',
		ops: ['searchTargeting'],
		when: ['xAdsKind', ['events']],
		ui: {
			displayName: 'Event Types',
			name: 'xAdsEventTypes',
			type: 'multiOptions',
			options: [
				{ name: 'Conference', value: 'CONFERENCE' },
				{ name: 'Holiday', value: 'HOLIDAY' },
				{ name: 'Music and Entertainment', value: 'MUSIC_AND_ENTERTAINMENT' },
				{ name: 'Other', value: 'OTHER' },
				{ name: 'Politics', value: 'POLITICS' },
				{ name: 'Recurring', value: 'RECURRING' },
				{ name: 'Sports', value: 'SPORTS' },
			],
			required: true,
			default: [],
		},
	},

	// ---- Posts ----
	{
		field: 'text',
		ops: ['createPost'],
		ui: {
			displayName: 'Text',
			name: 'xAdsText',
			type: 'string',
			typeOptions: { rows: 4 },
			default: '',
			description: 'Text of the post. Required unless Media Keys is set.',
		},
	},

	// ---- Audiences ----
	{
		field: 'operation',
		ops: ['updateAudienceUsers'],
		ui: {
			displayName: 'Action',
			name: 'xAdsAudienceAction',
			type: 'options',
			options: [
				{ name: 'Add', value: 'add' },
				{ name: 'Remove', value: 'remove' },
			],
			default: 'add',
		},
	},
	{
		field: 'users',
		kind: 'users',
		ops: ['updateAudienceUsers'],
		ui: {
			displayName: 'Users (JSON)',
			name: 'xAdsUsers',
			type: 'json',
			required: true,
			default: '',
			placeholder: '[{"email": "ana@example.com", "phone_number": "+34600000000"}]',
			description: 'List of up to 2500 users, each with at least one of email, phone_number (international format), handle, x_user_id, device_id or partner_user_id (one value or a list). Upload-Post hashes them with SHA-256 before sending them to X (except partner_user_id) and does not store them.',
		},
	},

	// ---- Insights ----
	{
		field: 'entity',
		ops: ['getInsights'],
		ui: {
			displayName: 'Level',
			name: 'xAdsLevel',
			type: 'options',
			options: [
				{ name: 'Ad Account', value: 'ACCOUNT' },
				{ name: 'Campaign', value: 'CAMPAIGN' },
				{ name: 'Funding Instrument', value: 'FUNDING_INSTRUMENT' },
				{ name: 'Line Item', value: 'LINE_ITEM' },
				{ name: 'Promoted Account', value: 'PROMOTED_ACCOUNT' },
				{ name: 'Promoted Post', value: 'PROMOTED_POST' },
			],
			default: 'CAMPAIGN',
			description: 'What the IDs are',
		},
	},
	{
		field: 'entity_ids',
		kind: 'list',
		ops: ['getInsights'],
		when: ['xAdsLevel', ['CAMPAIGN', 'FUNDING_INSTRUMENT', 'LINE_ITEM', 'PROMOTED_ACCOUNT', 'PROMOTED_POST']],
		ui: {
			displayName: 'IDs',
			name: 'xAdsEntityIds',
			type: 'string',
			required: true,
			default: '',
			placeholder: 'hx7k2, hx7k3',
			description: 'Up to 20 IDs of that level, comma-separated. For Promoted Post use the IDs of List Promoted Posts, not post IDs.',
		},
	},
];

// ---------------------------------------------------------------------------
// Optional fields: under Additional Fields, only the ones of the operation
// ---------------------------------------------------------------------------

const OPTIONS: Field[] = [
	{
		field: 'advertiser_domain',
		ops: DELIVERY_OPS,
		ui: { displayName: 'Advertiser Domain', name: 'advertiserDomain', type: 'string', default: '', placeholder: 'example.com' },
	},
	{
		field: 'as_user_id',
		ops: ['createPost'],
		ui: {
			displayName: 'Author X User ID',
			name: 'authorId',
			type: 'string',
			default: '',
			description: 'The X user who writes the post (from List Promotable Users). Needed when the ad account has several.',
		},
	},
	{
		field: 'audience_expansion',
		ops: DELIVERY_OPS,
		ui: {
			displayName: 'Audience Expansion',
			name: 'audienceExpansion',
			type: 'options',
			options: [
				{ name: 'Broad', value: 'BROAD' },
				{ name: 'Defined', value: 'DEFINED' },
				{ name: 'Expanded', value: 'EXPANDED' },
			],
			default: 'DEFINED',
			description: 'How far X may go beyond the targeting',
		},
	},
	{
		field: 'bid_amount_local_micro',
		kind: 'money',
		ops: DELIVERY_OPS,
		ui: {
			displayName: 'Bid',
			name: 'bid',
			type: 'number',
			typeOptions: { minValue: 0, numberPrecision: 2 },
			default: 0,
			description: 'Your bid in the ad account\'s currency (0.5 = 0.50). Without it the bid is automatic.',
		},
	},
	{
		field: 'bid_strategy',
		ops: DELIVERY_OPS,
		ui: {
			displayName: 'Bid Strategy',
			name: 'bidStrategy',
			type: 'options',
			options: [
				{ name: 'Automatic', value: 'AUTO' },
				{ name: 'Maximum Bid', value: 'MAX' },
				{ name: 'Target Bid', value: 'TARGET' },
			],
			default: 'AUTO',
			description: 'Maximum and Target need Bid. Followers does not take Maximum; Target works with Reach, Website Clicks, Followers and the app objectives.',
		},
	},
	{
		field: 'campaign_id',
		kind: 'list',
		ops: ['listLineItems'],
		ui: {
			displayName: 'Campaign IDs',
			name: 'campaignIds',
			type: 'string',
			default: '',
			description: 'Only line items of these campaigns, comma-separated',
		},
	},
	{
		field: 'card_uri',
		ops: ['createPost'],
		ui: {
			displayName: 'Card URI',
			name: 'cardUri',
			type: 'string',
			default: '',
			description: 'A card of the ad account to attach',
		},
	},
	{
		field: 'conversation_type',
		ops: ['searchTargeting'],
		when: ['xAdsKind', ['conversations']],
		ui: { displayName: 'Conversation Type', name: 'conversationType', type: 'string', default: '' },
	},
	{
		field: 'country_codes',
		kind: 'list',
		ops: ['searchTargeting'],
		when: ['xAdsKind', ['events']],
		ui: {
			displayName: 'Country Codes',
			name: 'countryCodes',
			type: 'string',
			default: '',
			placeholder: 'ES, MX',
			description: 'Only events of these countries, comma-separated',
		},
	},
	{
		field: 'daily_budget_amount_local_micro',
		kind: 'money',
		ops: ['updateLineItem'],
		ui: {
			displayName: 'Daily Budget',
			name: 'dailyBudget',
			type: 'number',
			typeOptions: { minValue: 0, numberPrecision: 2 },
			default: 0,
			description: 'New budget per day, in the ad account\'s currency (10 = 10.00). It cannot be removed.',
		},
	},
	{
		field: 'description',
		ops: ['createAudience'],
		ui: { displayName: 'Description', name: 'description', type: 'string', default: '' },
	},
	{
		field: 'duration_in_days',
		kind: 'number',
		ops: DELIVERY_OPS,
		ui: {
			displayName: 'Frequency Cap Days',
			name: 'durationInDays',
			type: 'options',
			options: [
				{ name: '1 Day', value: 1 },
				{ name: '30 Days', value: 30 },
				{ name: '7 Days', value: 7 },
			],
			default: 7,
			description: 'Period of Frequency Cap',
		},
	},
	{
		field: 'effective_at',
		ops: ['updateAudienceUsers'],
		ui: {
			displayName: 'Effective At',
			name: 'effectiveAt',
			type: 'string',
			default: '',
			placeholder: '2027-01-01T00:00:00Z',
			description: 'When the change applies: ISO 8601 with its offset',
		},
	},
	{
		field: 'end',
		ops: ['getInsights'],
		ui: {
			displayName: 'End',
			name: 'end',
			type: 'string',
			default: '',
			placeholder: '2027-01-07',
			description: 'YYYY-MM-DD (that day included, in the ad account\'s time zone) or a whole hour in ISO 8601. Empty = today.',
		},
	},
	{
		field: 'end_time',
		ops: ['updateLineItem'],
		ui: {
			displayName: 'End Time',
			name: 'endTime',
			type: 'string',
			default: '',
			placeholder: '2027-01-08T00:00:00Z',
			description: 'ISO 8601 with its offset',
		},
	},
	{
		field: 'start_time',
		ops: ['searchTargeting'],
		when: ['xAdsKind', ['events']],
		ui: {
			displayName: 'Events From',
			name: 'eventsFrom',
			type: 'string',
			default: '',
			placeholder: '2027-01-01T00:00:00Z',
			description: 'ISO 8601 with its offset',
		},
	},
	{
		field: 'end_time',
		ops: ['searchTargeting'],
		when: ['xAdsKind', ['events']],
		ui: {
			displayName: 'Events Until',
			name: 'eventsUntil',
			type: 'string',
			default: '',
			placeholder: '2027-02-01T00:00:00Z',
			description: 'ISO 8601 with its offset',
		},
	},
	{
		field: 'expires_at',
		ops: ['updateAudienceUsers'],
		ui: {
			displayName: 'Expires At',
			name: 'expiresAt',
			type: 'string',
			default: '',
			placeholder: '2027-06-01T00:00:00Z',
			description: 'When the users leave the audience: ISO 8601 with its offset',
		},
	},
	{
		field: '',
		kind: 'extra',
		ops: [...STATUS_OPS, ...UPDATE_OPS, 'addTargeting', 'createPost'],
		ui: {
			displayName: 'Extra Fields (JSON)',
			name: 'extraFields',
			type: 'json',
			default: '',
			description: 'Other fields with the API\'s own names, listed in the <a href="https://docs.upload-post.com/api/x-ads-campaigns">X Ads documentation</a>, e.g. {"standard_delivery": false}. Money in micros (5500000 = 5.50). In an update, null empties an optional field, e.g. {"total_budget_amount_local_micro": null}. They override the other fields.',
		},
	},
	{
		field: 'frequency_cap',
		kind: 'number',
		ops: DELIVERY_OPS,
		ui: {
			displayName: 'Frequency Cap',
			name: 'frequencyCap',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 1,
			description: 'Most times a person sees the ad in Frequency Cap Days',
		},
	},
	{
		field: 'funding_instrument_id',
		ops: ['boostPost', 'createCampaign'],
		ui: {
			displayName: 'Funding Instrument ID',
			name: 'fundingInstrumentId',
			type: 'string',
			default: '',
			placeholder: 'lk4x7',
			description: 'Who pays (from List Funding Instruments). Needed only when the ad account has several usable payment methods.',
		},
	},
	{
		field: 'funding_instrument_id',
		kind: 'list',
		ops: ['listCampaigns', 'listLineItems'],
		ui: {
			displayName: 'Funding Instrument IDs',
			name: 'fundingInstrumentIds',
			type: 'string',
			default: '',
			description: 'Only the ones paid with these payment methods, comma-separated',
		},
	},
	{
		field: 'goal',
		ops: DELIVERY_OPS,
		ui: {
			displayName: 'Goal',
			name: 'goal',
			type: 'options',
			options: [
				{ name: 'App Clicks', value: 'APP_CLICKS' },
				{ name: 'App Installs', value: 'APP_INSTALLS' },
				{ name: 'App Purchases', value: 'APP_PURCHASES' },
				{ name: 'Engagement', value: 'ENGAGEMENT' },
				{ name: 'Followers', value: 'FOLLOWERS' },
				{ name: 'Link Clicks', value: 'LINK_CLICKS' },
				{ name: 'Max Reach', value: 'MAX_REACH' },
				{ name: 'Pre-Roll', value: 'PREROLL' },
				{ name: 'Pre-Roll Starts', value: 'PREROLL_STARTS' },
				{ name: 'Reach with Engagement', value: 'REACH_WITH_ENGAGEMENT' },
				{ name: 'Site Visits', value: 'SITE_VISITS' },
				{ name: 'Video View', value: 'VIDEO_VIEW' },
				{ name: 'View 15 Seconds', value: 'VIEW_15S' },
				{ name: 'View 3 Seconds, 100% in View', value: 'VIEW_3S_100PCT' },
				{ name: 'View 6 Seconds', value: 'VIEW_6S' },
				{ name: 'Website Conversions', value: 'WEBSITE_CONVERSIONS' },
			],
			default: 'ENGAGEMENT',
			description: 'What X optimizes for. It has to suit the objective.',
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
				{ name: 'Day', value: 'DAY' },
				{ name: 'Hour', value: 'HOUR' },
				{ name: 'Total', value: 'TOTAL' },
			],
			default: 'TOTAL',
			description: 'Every metric is a list with one value per item of periods. Day needs dates, not hours.',
		},
	},
	{
		field: 'idempotency_key',
		ops: WRITE_OPS,
		ui: {
			displayName: 'Idempotency Key',
			name: 'idempotencyKey',
			type: 'string',
			default: '',
			description: 'Up to 128 characters. A second request with the same key in the next 10 minutes answers 409 duplicate_request instead of repeating the change. The node never repeats a write by itself: set a key before you turn on Retry On Fail.',
		},
	},
	{
		field: 'ids',
		kind: 'list',
		ops: [...ID_LISTS, 'listPosts'],
		ui: {
			displayName: 'IDs',
			name: 'ids',
			type: 'string',
			default: '',
			description: 'Only these IDs, comma-separated (up to 200)',
		},
	},
	{
		field: 'with_deleted',
		kind: 'flag',
		ops: [...ID_LISTS, 'listLeadForms', 'getCampaign', 'getLineItem', 'getLeadForm'],
		ui: {
			displayName: 'Include Deleted',
			name: 'includeDeleted',
			type: 'boolean',
			default: false,
			description: 'Whether to include deleted ones',
		},
	},
	{
		field: 'with_draft',
		kind: 'flag',
		ops: ['listCampaigns', 'listLineItems'],
		ui: {
			displayName: 'Include Drafts',
			name: 'includeDrafts',
			type: 'boolean',
			default: false,
			description: 'Whether to include drafts',
		},
	},
	{
		field: 'include_mentions_and_replies',
		kind: 'flag',
		ops: ['listPosts'],
		ui: {
			displayName: 'Include Mentions and Replies',
			name: 'includeReplies',
			type: 'boolean',
			default: false,
			description: 'Whether to include mentions and replies',
		},
	},
	{
		field: 'lang',
		ops: ['listTargeting'],
		ui: { displayName: 'Language of the Names', name: 'lang', type: 'string', default: '', placeholder: 'en' },
	},
	{
		field: 'lang',
		ops: ['searchTargeting'],
		when: ['xAdsKind', ['platforms']],
		ui: { displayName: 'Language of the Names', name: 'lang', type: 'string', default: '', placeholder: 'en' },
	},
	{
		field: 'line_item_id',
		kind: 'list',
		ops: ['listPromotedPosts'],
		ui: {
			displayName: 'Line Item IDs',
			name: 'lineItemIds',
			type: 'string',
			default: '',
			description: 'Only promoted posts of these line items, comma-separated',
		},
	},
	{
		field: 'media_keys',
		kind: 'list',
		ops: ['createPost'],
		ui: {
			displayName: 'Media Keys',
			name: 'mediaKeys',
			type: 'string',
			default: '',
			description: 'Keys of the ad account\'s media library, comma-separated',
		},
	},
	{
		field: 'metric_groups',
		kind: 'list',
		ops: ['getInsights'],
		ui: {
			displayName: 'Metric Groups',
			name: 'metricGroups',
			type: 'multiOptions',
			options: [
				{ name: 'Billing', value: 'BILLING' },
				{ name: 'Engagement', value: 'ENGAGEMENT' },
				{ name: 'Lifetime Value Mobile Conversion', value: 'LIFE_TIME_VALUE_MOBILE_CONVERSION' },
				{ name: 'Mobile Conversion', value: 'MOBILE_CONVERSION' },
				{ name: 'Video', value: 'VIDEO' },
				{ name: 'Web Conversion', value: 'WEB_CONVERSION' },
			],
			default: [],
			description: 'Empty = engagement and billing. The Ad Account level only has engagement; Funding Instrument, engagement and billing.',
		},
	},
	{
		field: 'name',
		ops: ['boostPost', 'createLineItem', ...UPDATE_OPS],
		ui: {
			displayName: 'Name',
			name: 'name',
			type: 'string',
			default: '',
			description: 'Up to 255 characters. Boost Post gives it to the campaign and the line item.',
		},
	},
	{
		field: 'name',
		ops: ['createPost'],
		ui: {
			displayName: 'Name',
			name: 'name',
			type: 'string',
			default: '',
			description: 'Name of the ad, up to 80 characters. It is not shown in the post.',
		},
	},
	{
		field: 'name',
		ops: [...NAMED_LISTS, 'listPosts'],
		ui: { displayName: 'Name Contains', name: 'nameContains', type: 'string', default: '' },
	},
	{
		field: 'page_size',
		kind: 'number',
		ops: [...ID_LISTS, 'listPosts', 'searchTargeting'],
		ui: { displayName: 'Page Size', name: 'pageSize', type: 'number', typeOptions: { minValue: 1, maxValue: 1000 }, default: 100 },
	},
	{
		field: 'page_size',
		kind: 'number',
		ops: ['listLeadForms'],
		ui: { displayName: 'Page Size', name: 'pageSize', type: 'number', typeOptions: { minValue: 1, maxValue: 200 }, default: 100 },
	},
	{
		field: 'page_token',
		ops: [...ID_LISTS, 'listPosts', 'listLeadForms', 'searchTargeting'],
		ui: {
			displayName: 'Page Token',
			name: 'nextPage',
			type: 'string',
			default: '',
			description: 'Next page: the next_page_token of the previous answer',
		},
	},
	{
		field: 'pay_by',
		ops: DELIVERY_OPS,
		ui: {
			displayName: 'Pay By',
			name: 'payBy',
			type: 'options',
			options: [
				{ name: 'App Click', value: 'APP_CLICK' },
				{ name: 'Impression', value: 'IMPRESSION' },
				{ name: 'Link Click', value: 'LINK_CLICK' },
			],
			default: 'IMPRESSION',
			description: 'What X charges for',
		},
	},
	{
		field: 'permission_scope',
		ops: ['listAudiences'],
		ui: {
			displayName: 'Permission Scope',
			name: 'permissionScope',
			type: 'options',
			options: [
				{ name: 'Owned by the Ad Account', value: 'OWNER' },
				{ name: 'Shared with It', value: 'SHARED' },
			],
			default: 'OWNER',
		},
	},
	{
		field: 'placement',
		ops: ['getInsights'],
		ui: {
			displayName: 'Placement',
			name: 'placement',
			type: 'options',
			options: [
				{ name: 'All on X', value: 'ALL_ON_TWITTER' },
				{ name: 'Spotlight', value: 'SPOTLIGHT' },
				{ name: 'Trend', value: 'TREND' },
			],
			default: 'ALL_ON_TWITTER',
			description: 'Where the ads were shown',
		},
	},
	{
		field: 'placements',
		kind: 'list',
		ops: ['boostPost'],
		ui: {
			displayName: 'Placements',
			name: 'placements',
			type: 'multiOptions',
			options: PLACEMENTS,
			default: ['ALL_ON_TWITTER'],
			description: 'Where the ad shows',
		},
	},
	{
		field: 'type',
		ops: ['listPosts'],
		ui: {
			displayName: 'Post Type',
			name: 'postType',
			type: 'options',
			options: [
				{ name: 'All', value: 'all' },
				{ name: 'Organic', value: 'organic' },
				{ name: 'Promoted Only', value: 'promoted_only', description: 'Never shown on the profile' },
			],
			default: 'all',
		},
	},
	{
		field: 'promoted_only',
		kind: 'flag',
		ops: ['createPost'],
		ui: {
			displayName: 'Promoted Only',
			name: 'promotedOnly',
			type: 'boolean',
			default: true,
			description: 'Whether the post never shows on the profile or in the followers\' timeline (the default). Turned off, it is published as a normal public post.',
		},
	},
	{
		field: 'purchase_order_number',
		ops: ['createCampaign', 'updateCampaign'],
		ui: {
			displayName: 'Purchase Order Number',
			name: 'purchaseOrderNumber',
			type: 'string',
			default: '',
			description: 'Up to 50 characters',
		},
	},
	{
		field: 'sort_by',
		ops: ID_LISTS,
		ui: {
			displayName: 'Sort By',
			name: 'sortBy',
			type: 'string',
			default: '',
			placeholder: 'created_at-desc',
			description: 'Field and direction',
		},
	},
	{
		field: 'start',
		ops: ['getInsights'],
		ui: {
			displayName: 'Start',
			name: 'start',
			type: 'string',
			default: '',
			placeholder: '2027-01-01',
			description: 'YYYY-MM-DD (a day in the ad account\'s time zone) or a whole hour in ISO 8601. Empty = the last 7 days. At most 90 days per request.',
		},
	},
	{
		field: 'start_time',
		ops: ['boostPost', 'updateLineItem'],
		ui: {
			displayName: 'Start Time',
			name: 'startTime',
			type: 'string',
			default: '',
			placeholder: '2027-01-01T00:00:00Z',
			description: 'ISO 8601 with its offset. Boost Post starts now without it.',
		},
	},
	{
		field: 'total_budget_amount_local_micro',
		kind: 'money',
		ops: [...STATUS_OPS, ...UPDATE_OPS],
		ui: {
			displayName: 'Total Budget',
			name: 'totalBudget',
			type: 'number',
			typeOptions: { minValue: 0, numberPrecision: 2 },
			default: 0,
			description: 'Optional cap for the whole campaign, line item or boost, in the ad account\'s currency (50 = 50.00). It is the only budget a campaign takes: the daily one goes on the line item and cannot be higher than its total.',
		},
	},
	{
		field: 'conversation_settings',
		ops: ['createPost'],
		ui: {
			displayName: 'Who Can Reply',
			name: 'conversationSettings',
			type: 'options',
			options: [
				{ name: 'Everyone', value: 'EVERYONE' },
				{ name: 'Mentioned Users', value: 'MENTIONED_USERS' },
				{ name: 'People the Author Follows', value: 'FOLLOWING' },
			],
			default: 'EVERYONE',
		},
	},
	{
		field: 'x_user_id',
		ops: ['listPosts'],
		ui: {
			displayName: 'X User ID',
			name: 'xUserId',
			type: 'string',
			default: '',
			description: 'Only posts of this X user. Empty = the ad account\'s own.',
		},
	},
];

const optionsOf = (operation: string): INodeProperties[] =>
	OPTIONS.filter(({ ops }) => ops.includes(operation))
		.map(({ ui, when }) => (when ? { ...ui, displayOptions: { show: { [`/${when[0]}`]: when[1] } } } : ui))
		.sort((a, b) => a.displayName.localeCompare(b.displayName));

export const xAdsProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Add Targeting', value: 'addTargeting', action: 'Add targeting to an x line item', description: 'Places, languages, interests, keywords, audiences and more. A line item without targeting is served worldwide.' },
			{ name: 'Boost Post', value: 'boostPost', action: 'Promote an x post in one call', description: 'Campaign, line item, targeting and promoted post for a post that is already on X. Created paused.' },
			{ name: 'Connect Account', value: 'connectAccount', action: 'Connect an x ad account of a sign in', description: 'When the X user who signed in reaches several ad accounts: connects the one you choose' },
			{ name: 'Create Audience', value: 'createAudience', action: 'Create an x custom audience', description: 'An empty list of your customers: add them with Update Audience Users' },
			{ name: 'Create Campaign', value: 'createCampaign', action: 'Create an x campaign', description: 'It takes an optional total budget and no daily budget, which goes on each line item. Created paused.' },
			{ name: 'Create Line Item', value: 'createLineItem', action: 'Create an x line item', description: 'X\'s ad group: objective, daily budget (required), dates, bid and placements under a campaign. Created paused.' },
			{ name: 'Create Post', value: 'createPost', action: 'Create an x post to promote', description: 'A post that only shows as an ad, never on the profile. Attach it to a line item with Promote Post.' },
			{ name: 'Delete Audience', value: 'deleteAudience', action: 'Delete an x custom audience', description: 'Cannot be undone: needs Confirm Delete' },
			{ name: 'Delete Campaign', value: 'deleteCampaign', action: 'Delete an x campaign', description: 'Cannot be undone: needs Confirm Delete' },
			{ name: 'Delete Line Item', value: 'deleteLineItem', action: 'Delete an x line item', description: 'Cannot be undone: needs Confirm Delete' },
			{ name: 'Delete Promoted Post', value: 'deletePromotedPost', action: 'Stop promoting an x post', description: 'The post itself stays on X. Cannot be undone: needs Confirm Delete.' },
			{ name: 'Delete Targeting', value: 'deleteTargeting', action: 'Remove a targeting criterion of an x line item', description: 'Cannot be undone: needs Confirm Delete' },
			{ name: 'Disconnect Account', value: 'disconnectAccount', action: 'Disconnect an x ad account', description: 'Forget the ad account, or only unlink it from a profile. Its campaigns keep running on X.' },
			{ name: 'Get Account', value: 'getAccount', action: 'Get an x ad account', description: 'Live name, currency, time zone and approval status' },
			{ name: 'Get Account Access', value: 'getAccountAccess', action: 'Get what the connected x user may do', description: 'Roles of the X user in the ad account and permissions granted' },
			{ name: 'Get Audience', value: 'getAudience', action: 'Get an x custom audience', description: 'Its size and whether it can be used yet (targetable)' },
			{ name: 'Get Campaign', value: 'getCampaign', action: 'Get an x campaign' },
			{ name: 'Get Connect Link', value: 'getConnectLink', action: 'Get the link to connect an x ad account', description: 'X page where the user who has access to the ad account approves Upload-Post. It also renews the publishing permission of that X user.' },
			{ name: 'Get Insights', value: 'getInsights', action: 'Get x ads metrics', description: 'Impressions, engagements, clicks, spend, video views and conversions by ad account, campaign, line item or promoted post' },
			{ name: 'Get Lead Form', value: 'getLeadForm', action: 'Get an x lead form', description: 'The form, not the answers people send' },
			{ name: 'Get Line Item', value: 'getLineItem', action: 'Get an x line item' },
			{ name: 'List Accounts', value: 'listAccounts', action: 'List connected x ad accounts', description: 'Connected ad accounts with their linked profiles' },
			{ name: 'List Audiences', value: 'listAudiences', action: 'List x custom audiences' },
			{ name: 'List Campaigns', value: 'listCampaigns', action: 'List x campaigns', description: 'As X has them, also those made in X Ads Manager' },
			{ name: 'List Funding Instruments', value: 'listFundingInstruments', action: 'List the payment methods of an x ad account', description: 'Ads need one with able_to_fund true. They are added in X Ads Manager.' },
			{ name: 'List Lead Forms', value: 'listLeadForms', action: 'List x lead forms', description: 'The forms, not the answers people send' },
			{ name: 'List Line Items', value: 'listLineItems', action: 'List x line items', description: 'As X has them, also those made in X Ads Manager' },
			{ name: 'List Posts', value: 'listPosts', action: 'List the x posts an ad can promote', description: 'Posts of the ad account\'s X users (Post IDs for Boost Post and Promote Post)' },
			{ name: 'List Promotable Users', value: 'listPromotableUsers', action: 'List the x users an ad account can promote', description: 'The X users whose posts the ad account may promote' },
			{ name: 'List Promoted Posts', value: 'listPromotedPosts', action: 'List x promoted posts', description: 'Posts attached to line items' },
			{ name: 'List Sign-In Accounts', value: 'listGrantAccounts', action: 'List the x ad accounts of a sign in', description: 'Every ad account the X user who signed in reaches, for Connect Account' },
			{ name: 'List Targeting', value: 'listTargeting', action: 'List the targeting of an x line item' },
			{ name: 'Pause Campaign', value: 'pauseCampaign', action: 'Pause an x campaign', description: 'Stops everything under it' },
			{ name: 'Pause Line Item', value: 'pauseLineItem', action: 'Pause an x line item' },
			{ name: 'Promote Post', value: 'promotePost', action: 'Add posts to an x line item', description: 'Attaches posts to a line item. X has no paused state for them: they show while the line item and its campaign are active.' },
			{ name: 'Resume Campaign', value: 'resumeCampaign', action: 'Resume an x campaign', description: 'Starts spending right away if it has an active line item' },
			{ name: 'Resume Line Item', value: 'resumeLineItem', action: 'Resume an x line item', description: 'Starts spending right away if its campaign is active' },
			{ name: 'Search Targeting Values', value: 'searchTargeting', action: 'Search x targeting values', description: 'Locations, languages, interests, devices, platforms, events and conversations to use in Targeting' },
			{ name: 'Update Audience Users', value: 'updateAudienceUsers', action: 'Add or remove users of an x custom audience', description: 'Emails, phones and other identifiers, hashed with SHA-256 before they are sent to X' },
			{ name: 'Update Campaign', value: 'updateCampaign', action: 'Update an x campaign', description: 'Name, total budget or purchase order number. The daily budget is on its line items.' },
			{ name: 'Update Line Item', value: 'updateLineItem', action: 'Update an x line item', description: 'Budgets, dates, bid, goal or name. The objective, the product type and the placements cannot be changed.' },
		],
		default: 'listCampaigns',
		displayOptions: { show: { resource: [RESOURCE] } },
	},
	{
		displayName:
			'Spend runs on your own X ad account: X charges it, Upload-Post never does. Campaigns and line items are created paused unless Status is Active, and an ad runs only while both are active. Amounts are in the ad account\'s currency.',
		name: 'xAdsNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { resource: [RESOURCE] } },
	},
	{
		displayName: 'Profile Name or ID',
		name: 'xAdsProfile',
		type: 'options',
		default: '',
		description: 'Use only the X ad account linked to this profile (never the default). Empty = the ad account in Ad Account ID, the only one or the default one. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: show(ACCOUNT_OPS),
	},
	{
		displayName: 'Ad Account ID',
		name: 'xAdsAccountId',
		type: 'string',
		default: '',
		placeholder: '18ce54abc1d',
		description: 'Connected X ad account (account_id from List Accounts); it wins over the profile. Empty = the one linked to the profile, the only one or the default one.',
		displayOptions: show(ACCOUNT_OPS),
	},
	...FIELDS.map(({ ops, when, ui }) => ({ ...ui, displayOptions: show(ops, when ? { [when[0]]: when[1] } : {}) })),
	{
		displayName: 'Confirm Delete',
		name: 'xAdsConfirmDelete',
		type: 'boolean',
		default: false,
		description: 'Whether to really delete it. X cannot undo it; nothing is sent without it.',
		displayOptions: show(DELETE_OPS),
	},
	...Object.keys(ROUTES)
		.filter((operation) => optionsOf(operation).length)
		.map((operation): INodeProperties => ({
			displayName: 'Additional Fields',
			name: 'xAdsOptions',
			type: 'collection',
			placeholder: 'Add Field',
			default: {},
			options: optionsOf(operation),
			displayOptions: show([operation]),
		})),
];

/** The value in the API's format, or undefined when the field is empty. */
const convert = (ctx: NetworkContext, { kind, ui }: Field, value: unknown, inQuery: boolean): unknown => {
	switch (kind) {
		case 'money': {
			const micros = Math.round(Number(value) * MICRO);
			return micros > 0 ? micros : fail(ctx, `${ui.displayName} must be greater than 0`);
		}
		case 'number': {
			const number = Number(value);
			return Number.isInteger(number) && number > 0 ? number : fail(ctx, `${ui.displayName} must be a whole number greater than 0`);
		}
		case 'flag':
			return value === true;
		case 'list': {
			const items = (Array.isArray(value) ? value : String(value ?? '').split(/[\n,]/)).map((v) => String(v).trim()).filter(Boolean);
			if (!items.length) return undefined;
			return inQuery ? items.join(',') : items;
		}
		case 'users': {
			const users = parseJson(ctx, value, ui.displayName);
			if (users === undefined) return undefined;
			return Array.isArray(users) && users.length ? users : fail(ctx, `${ui.displayName} must be a JSON list with at least one user`);
		}
		case 'criteria': {
			const criteria = ((value as IDataObject)?.criterion ?? []) as IDataObject[];
			if (!criteria.length) return undefined;
			return criteria.map((criterion) => {
				const targetingValue = String(criterion.value ?? '').trim();
				if (!targetingValue) fail(ctx, 'Every targeting criterion needs a Value');
				return { targeting_type: criterion.type ?? 'LOCATION', targeting_value: targetingValue, operator_type: criterion.operator ?? 'EQ' };
			});
		}
		default:
			return String(value ?? '').trim() || undefined;
	}
};

export const buildXAdsRequest = (node: IExecuteFunctions, itemIndex: number, operation: string): XAdsRequest => {
	const ctx: NetworkContext = { node, itemIndex, operation };
	const route = ROUTES[operation];
	if (!route) return fail(ctx, `Unsupported X Ads operation: ${operation}`);
	const method = route[0];
	let path = route[1];
	const inQuery = method === 'GET' || method === 'DELETE';
	const applies = ({ ops, when }: Field) => ops.includes(operation) && (!when || when[1].includes(str(ctx, when[0])));

	const payload: IDataObject = {};
	for (const field of FIELDS.filter(applies)) {
		const value = convert(ctx, field, param(ctx, field.ui.name, field.ui.default), inQuery);
		if (value === undefined) {
			if (field.ui.required) fail(ctx, `${field.ui.displayName} is required`);
			continue;
		}
		const slot = `{${field.field}}`;
		if (path.includes(slot)) path = path.replace(slot, encodeURIComponent(String(value)));
		else payload[field.field] = value as IDataObject;
	}

	// Only the options of this operation: the node keeps the ones added for another.
	const added = (param(ctx, 'xAdsOptions', {}) ?? {}) as IDataObject;
	const options = OPTIONS.filter((option) => applies(option) && added[option.ui.name] !== undefined);
	for (const option of options.filter(({ kind }) => kind !== 'extra')) {
		const value = convert(ctx, option, added[option.ui.name], inQuery);
		if (value !== undefined) payload[option.field] = value as IDataObject;
	}
	for (const { ui } of options.filter(({ kind }) => kind === 'extra')) {
		const extra = parseJson(ctx, added[ui.name], ui.displayName) ?? {};
		if (typeof extra !== 'object' || Array.isArray(extra)) fail(ctx, `${ui.displayName} must be a JSON object`);
		Object.assign(payload, extra);
	}

	if (UPDATE_OPS.includes(operation) && !Object.keys(payload).some((key) => key !== 'idempotency_key')) {
		fail(ctx, 'Nothing to change: add a field in Additional Fields');
	}
	if (operation === 'addTargeting' && !payload.criteria) fail(ctx, 'Add at least one criterion in Targeting');
	if (operation === 'createPost' && !payload.text && !payload.media_keys) fail(ctx, 'Text is required without Media Keys');

	const qs: IDataObject = inQuery ? payload : {};
	const headers: IDataObject = {};
	if (ACCOUNT_OPS.includes(operation)) {
		const profile = str(ctx, 'xAdsProfile');
		if (profile) qs.profile_username = profile;
		const account = str(ctx, 'xAdsAccountId');
		if (account) headers['X-Ads-Account-Id'] = account;
	}
	// "Manual entry..." is not a profile: never let it fall back to another ad account.
	if (qs.profile_username === MANUAL_USER_VALUE || payload.profile_username === MANUAL_USER_VALUE) {
		fail(ctx, 'Choose a profile from the list, or set its name with an expression');
	}
	if (DELETE_OPS.includes(operation)) {
		if (!bool(ctx, 'xAdsConfirmDelete')) fail(ctx, 'Deleting cannot be undone: turn on Confirm Delete to do it');
		qs.confirm = true;
	}

	const request: XAdsRequest = { endpoint: `${P}${path}`, method, isUploadOperation: false, waitForCompletion: false };
	if (Object.keys(headers).length) request.headers = headers;
	if (!inQuery) request.body = payload;
	if (inQuery || Object.keys(qs).length) request.qs = qs;
	return request;
};
