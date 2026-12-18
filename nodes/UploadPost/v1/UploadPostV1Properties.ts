import type { INodeProperties } from 'n8n-workflow';

import {
	MANUAL_FACEBOOK_VALUE,
	MANUAL_LINKEDIN_VALUE,
	MANUAL_PINTEREST_VALUE,
	MANUAL_PLATFORM_VALUE,
	MANUAL_USER_VALUE,
} from '../constants';
import { networkProperties, uploadExtraProperties } from '../NetworkOperations';
import { youtubeProperties, youtubeUploadProperties } from '../YouTubeOperations';
import { phoneNumberProperties } from '../PhoneNumberOperations';
import { tiktokAdsProperties } from '../TikTokAdsOperations';
import { tiktokAdsAreaProperties } from '../TikTokAdsAreas';
import { pinterestAdsProperties } from '../PinterestAdsOperations';

/**
 * Parameters of version 1 of the Upload Post node, kept as they were in 0.16.0
 * so workflows saved with version 1 open and run unchanged: every optional
 * field sits at the top level there. Version 2 (UploadPost.node.ts) groups
 * those fields into collections. Frozen: add new parameters to version 2 only.
 */
export const uploadPostV1Properties: INodeProperties[] = [
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: [
			// Value kept as 'instagram' so saved workflows keep working; the
			// listing operation is no longer Instagram-only, hence the label.
			{ name: 'Bluesky', value: 'bluesky' },
			{ name: 'Comment', value: 'instagram' },
			{ name: 'Direct Message', value: 'dms' },
			{ name: 'Google Business', value: 'googleBusiness' },
			{ name: 'Insight', value: 'insights' },
			{ name: 'Phone Number', value: 'phoneNumbers' },
			{ name: 'Pinterest Ad', value: 'pinterestAds' },
			{ name: 'Post Action', value: 'postActions' },
			{ name: 'Queue & Best Time', value: 'queue' },
			{ name: 'Status & History', value: 'monitoring' },
			{ name: 'Telegram', value: 'telegram' },
			{ name: 'TikTok Ad', value: 'tiktokAds' },
			{ name: 'TikTok Ad: Account and Billing', value: 'tiktokAdsAccount' },
			{ name: 'TikTok Ad: Audiences and Targeting', value: 'tiktokAdsAudiences' },
			{ name: 'TikTok Ad: Business Center', value: 'tiktokAdsBusinessCenter' },
			{ name: 'TikTok Ad: Campaign Extras (Copy, Split Test, R&F, Keywords)', value: 'tiktokAdsAdsExtras' },
			{ name: 'TikTok Ad: Catalog (DPA)', value: 'tiktokAdsCatalogs' },
			{ name: 'TikTok Ad: Commerce (GMV Max, Shop)', value: 'tiktokAdsCommerce' },
			{ name: 'TikTok Ad: Creative Library', value: 'tiktokAdsCreative' },
			{ name: 'TikTok Ad: Engagement (Leads, Comments, Rules)', value: 'tiktokAdsEngagement' },
			{ name: 'TikTok Ad: Measurement (Pixels, Events)', value: 'tiktokAdsMeasurement' },
			{ name: 'TikTok Ad: Reporting', value: 'tiktokAdsReporting' },
			{ name: 'TikTok Ad: Smart+', value: 'tiktokAdsSmartPlus' },
			{ name: 'Upload', value: 'uploads' },
			{ name: 'User', value: 'users' },
			{ name: 'YouTube', value: 'youtube' },
		],
		default: 'uploads',
	},
	...networkProperties,
	...youtubeProperties,
	...phoneNumberProperties,
	...tiktokAdsProperties,
	...tiktokAdsAreaProperties,
	...pinterestAdsProperties,
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Upload Document', value: 'uploadDocument', action: 'Upload a document', description: 'Upload a document (PDF, PPT, PPTX, DOC, DOCX) as a native carousel/viewer on LinkedIn, or any file up to 50 MB (audio, voice, sticker, GIF...) to Telegram (Supports: LinkedIn, Telegram)' },
			{ name: 'Upload Photo(s)', value: 'uploadPhotos', action: 'Upload photos', description: 'Upload one or more photos (Supports: Bluesky, Discord, Facebook, Google Business, Instagram, Lemmy, LinkedIn, Mastodon, Pinterest, Reddit, Telegram, Threads, TikTok, WordPress, X)' },
			{ name: 'Upload Text', value: 'uploadText', action: 'Upload a text post', description: 'Upload a text-based post (Supports: Bluesky, Dev.to, Discord, Facebook, Google Business, Hashnode, Lemmy, LinkedIn, Listmonk, Mastodon, Nostr, Reddit, Slack, Telegram, Threads, Whop, WordPress, X)' },
			{ name: 'Upload Video', value: 'uploadVideo', action: 'Upload a video', description: 'Upload a single video (Supports: Bluesky, Discord, Facebook, Google Business, Instagram, LinkedIn, Mastodon, Pinterest, Reddit, Telegram, Threads, TikTok, WordPress, X, YouTube)' },
		],
		default: 'uploadPhotos',
		displayOptions: { show: { resource: ['uploads'] } },
	},
	// Operations for Status & History
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Cancel Scheduled Post', value: 'cancelScheduled', action: 'Cancel scheduled post', description: 'Cancel a scheduled post by its job ID' },
			{ name: 'Edit Scheduled Post', value: 'editScheduled', action: 'Edit scheduled post', description: 'Edit schedule details (like date/time) by job ID' },
			{ name: 'Get Analytics', value: 'getAnalytics', action: 'Get analytics', description: 'Retrieve aggregated analytics for uploads' },
			{ name: 'Get Cached Post Analytics', value: 'getCachedPostAnalytics', action: 'Get cached post analytics', description: 'Replay per-post metrics already fetched for a profile instead of querying the platforms again, so it is not subject to the live analytics rate limit (100 requests / 5 minutes). Only contains posts previously fetched through Get Post Analytics; there is no background refresh, so captured_at is the last time that post was read live. Use Get Post Analytics to refresh a post, and this operation for bulk re-reads.' },
			{ name: 'Get Google Business Locations', value: 'getGoogleBusinessLocations', action: 'Get google business locations', description: 'List Google Business Profile locations for a profile' },
			{ name: 'Get Job Status', value: 'getJobStatus', action: 'Get job status', description: 'Check the status of a scheduled or queued post using the job_id' },
			{ name: 'Get Media', value: 'getMedia', action: 'Get media', description: 'List published media for a connected network (LinkedIn, Facebook, Instagram, YouTube, and others the API exposes)' },
			{ name: 'Get Platform Metrics', value: 'getPlatformMetrics', action: 'Get platform metrics', description: 'List the analytics metrics available for each platform' },
			{ name: 'Get Post Analytics', value: 'getPostAnalytics', action: 'Get post analytics', description: 'Retrieve per-post analytics for an upload using its request_id. On TikTok post_metrics also carries retention, impression_sources, audience_types, new_followers, reach and the watch times, plus original_publish_id. A TikTok draft gets its metrics once the creator publishes it as public from the TikTok app (TikTok gives no post ID for private posts); after 30 days without a post use Get Post Analytics by Platform ID.' },
			{ name: 'Get Post Analytics by Platform ID', value: 'getPostAnalyticsByPlatformId', action: 'Get post analytics by platform id', description: 'Retrieve per-post analytics using the native platform post ID, for posts not published through Upload-Post' },
			{ name: 'Get Reddit Detailed Posts', value: 'getRedditDetailedPosts', action: 'Get reddit detailed posts', description: 'Retrieve detailed Reddit posts with full media information' },
			{ name: 'Get TikTok Locations', value: 'getTiktokLocations', action: 'Get tiktok locations', description: 'Search TikTok locations for a profile to use as tiktok_location_id' },
			{ name: 'Get TikTok Publishing Settings', value: 'getTiktokSettings', action: 'Get tiktok publishing settings', description: 'Read the TikTok creator info and capabilities for a profile (privacy levels, music, comments, draft, ...)' },
			{ name: 'Get TikTok Trending Music', value: 'getTiktokTrendingMusic', action: 'Get tiktok trending music', description: 'List trending TikTok tracks for a connected profile' },
			{ name: 'Get Total Impressions', value: 'getTotalImpressions', action: 'Get total impressions', description: 'Retrieve impressions aggregated across connected platforms for a date range' },
			{ name: 'Get Upload History', value: 'getHistory', action: 'Get upload history', description: 'List past uploads with optional filters' },
			{ name: 'Get Upload Status', value: 'getStatus', action: 'Get upload status', description: 'Check the status of an upload using the request_id' },
			{ name: 'List Scheduled Posts', value: 'listScheduled', action: 'List scheduled posts', description: 'List your scheduled (future) posts' },
			{ name: 'Resolve LinkedIn Organization', value: 'resolveLinkedinOrganization', action: 'Resolve a linkedin organization', description: 'Turn any LinkedIn company, showcase or school Page URL, vanity name or ID into its URN and exact name, ready to mention in a post as @[Exact Name](urn:li:organization:ID). Works for any Page, not only the ones you administer.' },
			{ name: 'Search TikTok Music', value: 'searchTiktokMusic', action: 'Search tiktok music', description: 'Search TikTok music by query for a connected profile' },
		],
		default: 'getStatus',
		displayOptions: { show: { resource: ['monitoring'] } },
	},
	// Operations for Users
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Create', value: 'createUser', action: 'Create user', description: 'Create a new Upload-Post user (profile name)' },
			{ name: 'Delete', value: 'deleteUser', action: 'Delete user', description: 'Delete an existing Upload-Post user by profile name' },
			{ name: 'Generate JWT (for Platform Integration)', value: 'generateJwt', action: 'Generate jwt for platform integration', description: 'Generate a connection URL (JWT) for a profile. Only needed when integrating Upload-Post into your own platform.' },
			{ name: 'Get Notification Preferences', value: 'getNotificationPrefs', action: 'Get notification preferences', description: 'Get current webhook and notification settings' },
			{ name: 'Get User Preferences', value: 'getUserPreferences', action: 'Get user preferences', description: 'Get user preferences including calendar week start day' },
			{ name: 'Get Webhook Delivery', value: 'getWebhookDelivery', action: 'Get a webhook delivery', description: 'Read one logged webhook delivery with its attempts and the exact payload that was sent' },
			{ name: 'List', value: 'listUsers', action: 'List users', description: 'List Upload-Post users (profiles)' },
			{ name: 'List Webhook Deliveries', value: 'listWebhookDeliveries', action: 'List webhook deliveries', description: 'History of the last 7 days of outgoing webhooks (account and per-profile): status, attempts and the HTTP code your endpoint answered. Use it to check whether an event reached your server.' },
			{ name: 'Redeliver Webhook', value: 'redeliverWebhook', action: 'Redeliver a webhook', description: 'Send a logged delivery again now, with the same body, to the webhook URL configured today. It is a new delivery with its own ID (header X-Upload-Post-Redelivery-Of names the original).' },
			{ name: 'Test Notifications', value: 'testNotifications', action: 'Test notifications', description: 'Send a test event to the configured webhook and notification channels' },
			{ name: 'Update Notification Preferences', value: 'updateNotificationPrefs', action: 'Update notification preferences', description: 'Configure webhook URL and event types for real-time notifications (upload_completed, social_account.connected, social_account.disconnected, social_account.reauth_required, dm_received, comment_received). Webhooks are delivered at least once with automatic retries: deduplicate by the X-Upload-Post-Delivery header.' },
			{ name: 'Update User Preferences', value: 'updateUserPreferences', action: 'Update user preferences', description: 'Update user preferences including calendar week start day (0=Sunday, 1=Monday)' },
			{ name: 'Validate JWT (for Platform Integration)', value: 'validateJwt', action: 'Validate jwt for platform integration', description: 'Validate a connection token from your backend. Only needed for custom platform integration.' },
		],
		default: 'listUsers',
		displayOptions: { show: { resource: ['users'] } },
	},
	// Operations for Instagram
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Comment Action', value: 'commentAction', action: 'Act on a comment', description: 'Moderate one comment: hide, unhide, like, unlike, pin or unpin it. Platform says which connected network the comment lives on. Post ID is required to hide, unhide, pin or unpin, and is never sent for like or unlike.' },
			{ name: 'Create AutoDM Rule', value: 'createAutodmRule', action: 'Create an account wide autodm rule', description: 'Instagram: answer with a DM every comment on any post or reel of the account (present and future), story replies, story mentions and DMs with a keyword. Rules never expire and work from Meta webhooks only.' },
			{ name: 'Create Comment', value: 'createComment', action: 'Create a comment', description: 'Post a comment or a reply. Instagram only supports replies (comment ID required). TikTok always needs the video ID, plus comment ID to reply.' },
			{ name: 'Delete AutoDM Rule', value: 'deleteAutodmRule', action: 'Delete an autodm rule', description: 'Delete an account-wide AutoDM rule and drop its queued DMs' },
			{ name: 'Delete Comment', value: 'deleteComment', action: 'Delete a comment', description: 'Delete a comment you own or that is on your post' },
			{ name: 'Get Post Comments', value: 'getPostComments', action: 'Get post comments', description: 'Retrieve the comments on a post from the network given by Platform. Fill Comment ID to get the replies to that comment instead (Instagram, Facebook, LinkedIn company Pages, TikTok, Threads and YouTube; X and Bluesky answer platform_not_supported).' },
			{ name: 'List AutoDM Rules', value: 'listAutodmRules', action: 'List autodm rules', description: 'List the account-wide AutoDM rules with their status, stats, queued DMs and whether Meta webhooks are arriving for each Instagram account' },
			{ name: 'Pause AutoDM Rule', value: 'pauseAutodmRule', action: 'Pause an autodm rule', description: 'Pause an account-wide AutoDM rule: it answers nothing until resumed' },
			{ name: 'Private Reply to Comment', value: 'privateReplyToComment', action: 'Private reply to comment', description: 'Send a private reply (DM) to the author of a comment. Instagram only.' },
			{ name: 'Public Reply to Comment', value: 'publicReplyToComment', action: 'Public reply to comment', description: 'Post a public reply visible under the original comment. Instagram only.' },
			{ name: 'Resume AutoDM Rule', value: 'resumeAutodmRule', action: 'Resume an autodm rule', description: 'Resume a paused account-wide AutoDM rule. A stopped rule (its Instagram account left the profile) only comes back once the account is connected to that profile again.' },
		],
		default: 'getPostComments',
		displayOptions: { show: { resource: ['instagram'] } },
	},
	// Instagram operation parameters
	{
		displayName: 'User Identifier Name or ID',
		name: 'instagramUser',
		type: 'options',
		noDataExpression: true,
		required: true,
		default: '',
		description: 'Choose from your created profiles. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['getPostComments', 'privateReplyToComment', 'publicReplyToComment', 'commentAction', 'createComment', 'deleteComment'],
			},
		},
	},
	{
		displayName: 'Platform',
		name: 'commentPlatform',
		type: 'options',
		options: [
			{ name: 'Bluesky', value: 'bluesky' },
			{ name: 'Facebook', value: 'facebook' },
			{ name: 'Instagram', value: 'instagram' },
			{ name: 'LinkedIn', value: 'linkedin' },
			{ name: 'Threads', value: 'threads' },
			{ name: 'TikTok', value: 'tiktok' },
			{ name: 'X (Twitter)', value: 'x' },
			{ name: 'YouTube', value: 'youtube' },
		],
		default: 'instagram',
		description: 'Network the post lives on. TikTok needs the "comments" capability on the profile (see the capabilities array returned by List Users); an account connected before that capability existed has to reconnect TikTok.',
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['getPostComments', 'createComment', 'deleteComment'],
			},
		},
	},
	{
		displayName: 'Comment ID',
		name: 'commentsCommentId',
		type: 'string',
		default: '',
		description: 'Leave empty for the top-level comments of the post. Set it to a comment ID to get the replies to that comment instead (Instagram, Facebook, LinkedIn, TikTok, Threads, YouTube). Instagram: the numeric comment ID. Facebook: the {post}_{comment} ID from the listing (Post ID is still needed to pick the Page). LinkedIn: preferably the comment_urn from the listing; a bare ID is only looked up among the first 250 comments of the post. Post ID is always required.',
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['getPostComments'],
			},
		},
	},
	{
		displayName: 'Page Size',
		name: 'commentsLimit',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 50 },
		default: 0,
		description: 'Comments per page, 1-50. 0 = the platform default. LinkedIn\'s top-level listing ignores it; LinkedIn replies apply it.',
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['getPostComments'],
			},
		},
	},
	{
		displayName: 'After (Cursor)',
		name: 'commentsAfter',
		type: 'string',
		default: '',
		description: 'The pagination.next_cursor value of the previous page, to read the next one. On LinkedIn replies it is a number (the offset of the next page).',
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['getPostComments'],
			},
		},
	},
	{
		displayName: 'Post ID or URL',
		name: 'instagramPostId',
		type: 'string',
		required: true,
		default: '',
		description: 'Post identifier. Instagram and Facebook accept the numeric media ID or the post URL, YouTube the video ID, LinkedIn the post URN, TikTok the video ID (TikTok has no URL lookup).',
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['getPostComments'],
			},
		},
	},
	{
		displayName: 'Comment ID',
		name: 'instagramCommentId',
		type: 'string',
		required: true,
		default: '',
		description: 'The ID of the comment to reply to or act on (from Get Post Comments)',
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['privateReplyToComment', 'publicReplyToComment', 'commentAction'],
			},
		},
	},
	{
		displayName: 'Platform',
		name: 'commentActionPlatform',
		type: 'options',
		required: true,
		options: [
			{ name: 'Facebook', value: 'facebook' },
			{ name: 'TikTok', value: 'tiktok' },
		],
		default: 'tiktok',
		description: 'Network the comment lives on. Facebook: hide, unhide, like and unlike (pin answers 400). On TikTok the profile needs the "comments" capability (see the capabilities array returned by List Users); an account connected before that capability existed has to reconnect TikTok.',
		displayOptions: { show: { resource: ['instagram'], operation: ['commentAction'] } },
	},
	{
		displayName: 'Action',
		name: 'commentModerationAction',
		type: 'options',
		required: true,
		options: [
			{ name: 'Hide', value: 'hide' },
			{ name: 'Like', value: 'like' },
			{ name: 'Pin', value: 'pin' },
			{ name: 'Unhide', value: 'unhide' },
			{ name: 'Unlike', value: 'unlike' },
			{ name: 'Unpin', value: 'unpin' },
		],
		default: 'hide',
		description: 'What to do with the comment. Each action carries its own inverse, so there is no separate toggle: hide/unhide change its visibility, like/unlike react to it as the account, pin/unpin move it to the top of the thread.',
		displayOptions: { show: { resource: ['instagram'], operation: ['commentAction'] } },
	},
	{
		displayName: 'Post ID',
		name: 'commentActionPostId',
		type: 'string',
		required: true,
		default: '',
		description: 'Native ID of the post the comment hangs from, as the platform assigns it (on TikTok, the video ID; on Facebook, {pageId}_{postId} as Get Post Comments returns it, which tells the API the Page). Required to hide, unhide, pin or unpin; it is not sent for like or unlike, which the API rejects when it carries a post.',
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['commentAction'],
				commentModerationAction: ['hide', 'unhide', 'pin', 'unpin'],
			},
		},
	},
	{
		displayName: 'Message',
		name: 'instagramReplyMessage',
		type: 'string',
		required: true,
		default: '',
		description: 'The reply message text',
		typeOptions: { rows: 3 },
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['privateReplyToComment', 'publicReplyToComment'],
			},
		},
	},
	{
		displayName: 'Comment ID',
		name: 'createCommentCommentId',
		type: 'string',
		default: '',
		description: 'Reply to this comment. On Instagram leave it empty and set Post ID (numeric media ID) or Post URL to post a top-level comment on your own post. On TikTok add it together with Post ID to reply instead of posting a top-level comment.',
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['createComment', 'deleteComment'],
			},
		},
	},
	{
		displayName: 'Post ID',
		name: 'createCommentPostId',
		type: 'string',
		default: '',
		description: 'Native post ID for a top-level comment. Required on TikTok (video ID) even when replying. LinkedIn uses the post URN. Facebook: set it to delete too, as {pageId}_{postId} (as Get Post Comments returns it), so the API finds the comment\'s Page.',
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['createComment', 'deleteComment'],
			},
		},
	},
	{
		displayName: 'Image URL',
		name: 'createCommentImageUrl',
		type: 'string',
		default: '',
		description: 'TikTok: public URL of an image to post as (or with) the comment',
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['createComment'],
				commentPlatform: ['tiktok'],
			},
		},
	},
	{
		displayName: 'Post URL',
		name: 'createCommentPostUrl',
		type: 'string',
		default: '',
		description: 'Alternative to Post ID for a top-level comment. Ignored when Post ID is set.',
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['createComment'],
			},
		},
	},
	{
		displayName: 'Message',
		name: 'createCommentMessage',
		type: 'string',
		required: true,
		default: '',
		description: 'Comment text to publish',
		typeOptions: { rows: 3 },
		displayOptions: {
			show: {
				resource: ['instagram'],
				operation: ['createComment'],
			},
		},
	},

	// Account-wide AutoDM rules (Instagram)
	{
		displayName: 'User Identifier Name or ID',
		name: 'autodmRuleProfile',
		type: 'options',
		noDataExpression: true,
		required: true,
		default: '',
		description: 'Profile with the Instagram professional account connected. Choose from your created profiles. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: { show: { resource: ['instagram'], operation: ['createAutodmRule'] } },
	},
	{
		displayName: 'Reply Message',
		name: 'autodmRuleReplyMessage',
		type: 'string',
		required: true,
		default: '',
		description: 'The DM text (max 1,000 characters; 640 when buttons are added)',
		typeOptions: { rows: 3 },
		displayOptions: { show: { resource: ['instagram'], operation: ['createAutodmRule'] } },
	},
	{
		displayName: 'Triggers',
		name: 'autodmRuleTriggers',
		type: 'multiOptions',
		options: [
			{ name: 'Comment', value: 'comment', description: 'A top-level comment on any post or reel of the account (private reply, one per comment, within 7 days)' },
			{ name: 'DM Keyword', value: 'dm_keyword', description: 'Someone sends a DM containing one of the Trigger Keywords (required for this trigger)' },
			{ name: 'Story Mention', value: 'story_mention', description: 'Someone mentions the account in their story (keywords do not apply: a mention carries no text)' },
			{ name: 'Story Reply', value: 'story_reply', description: 'Someone replies to one of the account\'s stories' },
		],
		default: ['comment'],
		description: 'What fires the rule. Story replies, story mentions and keyword DMs are answered inside Meta\'s 24-hour messaging window.',
		displayOptions: { show: { resource: ['instagram'], operation: ['createAutodmRule'] } },
	},
	{
		displayName: 'Trigger Keywords',
		name: 'autodmRuleKeywords',
		type: 'string',
		default: '',
		placeholder: 'guide, price, info',
		description: 'Comma-separated, up to 20. Only events whose text contains one of them fire the rule (case- and accent-insensitive). Leave empty for a rule without a filter. Required for the DM Keyword trigger.',
		displayOptions: { show: { resource: ['instagram'], operation: ['createAutodmRule'] } },
	},
	{
		displayName: 'Buttons',
		name: 'autodmRuleButtons',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true, maxValue: 3 },
		default: {},
		placeholder: 'Add Button',
		description: 'Up to 3 link buttons added to the DM',
		options: [
			{
				name: 'button',
				displayName: 'Button',
				values: [
					{ displayName: 'Title', name: 'title', type: 'string', default: '', description: 'Button label (max 20 characters)' },
					{ displayName: 'URL', name: 'url', type: 'string', default: '', description: 'Link (http or https) the button opens' },
				],
			},
		],
		displayOptions: { show: { resource: ['instagram'], operation: ['createAutodmRule'] } },
	},
	{
		displayName: 'Per-User Cooldown (Hours)',
		name: 'autodmRuleCooldownHours',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 720, numberPrecision: 0 },
		default: 24,
		description: 'The same person gets at most one DM from this rule in this many hours, whatever they comment on or reply to. Whole number from 0 to 720. 0 turns it off for comments only: story replies, story mentions and keyword DMs always wait at least 24 hours, so two bots cannot answer each other in a loop.',
		displayOptions: { show: { resource: ['instagram'], operation: ['createAutodmRule'] } },
	},
	{
		displayName: 'Profile Username',
		name: 'autodmRulesListProfile',
		type: 'string',
		default: '',
		description: 'Only the rules of this profile. Leave empty for every rule of the account.',
		displayOptions: { show: { resource: ['instagram'], operation: ['listAutodmRules'] } },
	},
	{
		displayName: 'Rule ID',
		name: 'autodmRuleId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'rule_4f1c2a9e0b7d4c51a2e3f6b8',
		description: 'The rule_id returned by Create AutoDM Rule or List AutoDM Rules',
		displayOptions: { show: { resource: ['instagram'], operation: ['pauseAutodmRule', 'resumeAutodmRule', 'deleteAutodmRule'] } },
	},

	// Operations for Direct Messages
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Create or Update WhatsApp QR Code', value: 'createWhatsappQrCode', action: 'Create or update a whatsapp QR code', description: 'Create a QR code and wa.me link that open a WhatsApp chat with your number and a prefilled message, or change the message of an existing one (QR Code ID)' },
			{ name: 'Create WhatsApp Template', value: 'createDmTemplate', action: 'Create a whatsapp message template', description: 'Submit a WhatsApp message template for Meta review (status PENDING, then APPROVED or REJECTED). Approved templates are the only messages WhatsApp delivers outside the 24-hour window.' },
			{ name: 'Delete Instagram Ice Breakers or Menu', value: 'deleteInstagramMessagingProfile', action: 'Delete instagram ice breakers or menu', description: 'Remove the ice breakers and/or the persistent menu of the Instagram inbox' },
			{ name: 'Delete WhatsApp QR Code', value: 'deleteWhatsappQrCode', action: 'Delete a whatsapp QR code', description: 'Delete a QR code / wa.me link of the WhatsApp number' },
			{ name: 'Delete WhatsApp Template', value: 'deleteDmTemplate', action: 'Delete a whatsapp message template', description: 'Delete a WhatsApp message template by name (every language of it)' },
			{ name: 'Download WhatsApp Media', value: 'downloadDmMedia', action: 'Download whatsapp media', description: 'Download the file of a WhatsApp media_id (an image, audio, video or document someone sent you, from List Conversations or the dm_received webhook) as binary data' },
			{ name: 'Get Instagram Ice Breakers and Menu', value: 'getInstagramMessagingProfile', action: 'Get instagram ice breakers and menu', description: 'Read the ice breakers (starter questions) and the persistent menu of the Instagram inbox. Instagram Login connections only.' },
			{ name: 'Get WhatsApp Business Profile', value: 'getWhatsappProfile', action: 'Get the whatsapp business profile', description: 'Read the business profile of the connected WhatsApp number (about, address, description, email, websites, category, photo) plus its phone number and verified name' },
			{ name: 'List Conversations', value: 'listDmConversations', action: 'List DM conversations', description: 'List the DM conversations of the account connected to a profile (Instagram, Facebook Messenger, WhatsApp or Bluesky), newest first, with participants and recent messages' },
			{ name: 'List WhatsApp QR Codes', value: 'listWhatsappQrCodes', action: 'List whatsapp QR codes', description: 'List the QR codes / wa.me links of the WhatsApp number, with their prefilled message and image URL' },
			{ name: 'List WhatsApp Templates', value: 'listDmTemplates', action: 'List whatsapp message templates', description: 'List the message templates of the WhatsApp Business account, with status (APPROVED, PENDING, REJECTED...), category, language and components' },
			{ name: 'Send', value: 'sendDm', action: 'Send a direct message', description: 'Send a direct message, or an action (mark read, react, typing...), from the Instagram, Facebook Page (Messenger), WhatsApp or Bluesky account of a profile. Actions spend no daily DM quota.' },
			{ name: 'Set Instagram Ice Breakers or Menu', value: 'setInstagramMessagingProfile', action: 'Set instagram ice breakers or menu', description: 'Replace the ice breakers and/or the persistent menu of the Instagram inbox. Tapping an ice breaker sends a dm_received webhook with its payload.' },
			{ name: 'Update WhatsApp Business Profile', value: 'updateWhatsappProfile', action: 'Update the whatsapp business profile', description: 'Change the business profile of the connected WhatsApp number: about, address, description, email, websites, category and profile photo' },
			{ name: 'Upload WhatsApp or Messenger Media', value: 'uploadDmMedia', action: 'Upload whatsapp or messenger media', description: 'Upload a file (binary data) to WhatsApp (returns a media_id) or to the Facebook Page for Messenger (returns an attachment_id, up to 25 MB) to send as an attachment with the Send operation. WhatsApp: image 5 MB (JPEG/PNG), video 16 MB (MP4/3GPP), audio 16 MB, document 100 MB, sticker 500 KB (WebP).' },
		],
		default: 'sendDm',
		displayOptions: { show: { resource: ['dms'] } },
	},
	{
		displayName: 'User Identifier Name or ID',
		name: 'dmUser',
		type: 'options',
		noDataExpression: true,
		required: true,
		default: '',
		description: 'Choose from your created profiles. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: { show: { resource: ['dms'] } },
	},
	{
		displayName: 'Platform',
		name: 'dmPlatform',
		type: 'options',
		options: [
			{ name: 'Bluesky', value: 'bluesky' },
			{ name: 'Facebook Messenger', value: 'facebook' },
			{ name: 'Instagram', value: 'instagram' },
			{ name: 'WhatsApp', value: 'whatsapp' },
		],
		default: 'instagram',
		description: 'Network of the account. Facebook Messenger: the Facebook Page connected to the profile; only within 24 hours of the person\'s last message (400 dm_window_blocked after that). Facebook accounts connected before Messenger was available must reconnect Facebook once (403 messenger_reconnect_required, with reconnect_url). WhatsApp: the WhatsApp Business number connected to the profile (messages only, WhatsApp does not publish posts); free text only within 24 hours of the person\'s last message, after that only an approved template (Meta bills conversations to your WhatsApp Business account). Instagram needs the person to have written to the account in the last 24 hours. Bluesky needs an app password created with "Allow access to your direct messages" (otherwise 403 bluesky_dm_scope_missing: create a new app password and reconnect Bluesky).',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm', 'listDmConversations'] } },
	},
	{
		displayName: 'Recipient ID',
		name: 'dmRecipientId',
		type: 'string',
		default: '',
		description: 'WhatsApp: the phone number in international format (+34600111222). Facebook Messenger: the PSID of the person (the sender ID in the dm_received webhook). Instagram: the Instagram-scoped ID of the person (from List Conversations or the dm_received webhook). Bluesky: handle (alice.bsky.social), DID (did:plc:...) or profile link; leave empty when Conversation ID is set.',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'] } },
	},
	{
		displayName: 'Conversation ID',
		name: 'dmConversationId',
		type: 'string',
		default: '',
		description: 'Bluesky: send to this conversation (the ID from List Conversations) instead of looking it up from Recipient ID. Also works for group conversations.',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['bluesky'] } },
	},
	{
		displayName: 'Message',
		name: 'dmMessage',
		type: 'string',
		default: '',
		description: 'Text to send. Required unless you send a Sender Action or share a Bluesky post (WhatsApp: a template, attachments, a location, contacts or an action). WhatsApp: up to 4,096 characters; the body text of an interactive message (max 1,024); the caption of a single image, video or document. Facebook Messenger: up to 2,000 characters (640 with buttons). Bluesky: up to 1,000 characters (an emoji counts as one); links, #hashtags and up to 10 different @handle mentions become clickable.',
		typeOptions: { rows: 3 },
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'] } },
	},
	{
		displayName: 'Reply To (Message ID)',
		name: 'dmReplyTo',
		type: 'string',
		default: '',
		description: 'ID of a message in the same conversation to reply to (WhatsApp: its wamid.…; Facebook Messenger: the message ID to quote)',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'] } },
	},
	{
		displayName: 'Sender Action',
		name: 'dmInstagramSenderAction',
		type: 'options',
		options: [
			{ name: 'Mark Seen', value: 'mark_seen' },
			{ name: 'None', value: '' },
			{ name: 'React', value: 'react' },
			{ name: 'Typing Off', value: 'typing_off' },
			{ name: 'Typing On', value: 'typing_on' },
			{ name: 'Unreact', value: 'unreact' },
		],
		default: '',
		description: 'Instead of (or with) a message. React and Unreact need Message ID.',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['instagram'] } },
	},
	{
		displayName: 'Sender Action',
		name: 'dmMessengerSenderAction',
		type: 'options',
		options: [
			{ name: 'Mark Seen', value: 'mark_seen' },
			{ name: 'None', value: '' },
			{ name: 'Typing Off', value: 'typing_off' },
			{ name: 'Typing On', value: 'typing_on' },
		],
		default: '',
		description: 'Instead of (or with) a message: show or hide "typing…", or mark the conversation as seen',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['facebook'] } },
	},
	{
		displayName: 'Sender Action',
		name: 'dmBlueskySenderAction',
		type: 'options',
		options: [
			{ name: 'Accept Request', value: 'accept' },
			{ name: 'Delete Message (For Me)', value: 'delete' },
			{ name: 'Leave Conversation', value: 'leave' },
			{ name: 'Mark Read', value: 'mark_read' },
			{ name: 'Mute', value: 'mute' },
			{ name: 'None', value: '' },
			{ name: 'React', value: 'react' },
			{ name: 'Unmute', value: 'unmute' },
			{ name: 'Unreact', value: 'unreact' },
		],
		default: '',
		description: 'An action on the conversation instead of a message. React, Unreact and Delete need Message ID; Mark Read takes it optionally (read up to that message). Pass Recipient ID or Conversation ID to say which conversation.',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['bluesky'] } },
	},
	{
		displayName: 'Action',
		name: 'dmWhatsappAction',
		type: 'options',
		options: [
			{ name: 'Mark Read', value: 'mark_read' },
			{ name: 'None', value: '' },
			{ name: 'React', value: 'react' },
			{ name: 'Remove Reaction', value: 'unreact' },
			{ name: 'Typing On', value: 'typing_on' },
		],
		default: '',
		description: 'An action on a message you received, sent instead of a message (Message, attachments and the rest are not sent with it). All of them need Message ID (the wamid of the received message) and spend no DM quota. Mark Read shows the blue ticks; Typing On marks the message read and shows "typing…" for up to 25 seconds or until you answer.',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'] } },
	},
	{
		displayName: 'Show Typing',
		name: 'dmWhatsappTyping',
		type: 'boolean',
		default: false,
		description: 'Whether to also show "typing…" while marking the message read',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'], dmWhatsappAction: ['mark_read'] } },
	},
	{
		displayName: 'Message ID',
		name: 'dmMessageId',
		type: 'string',
		default: '',
		description: 'The message the sender action applies to (WhatsApp: the wamid.… of the received message)',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'] } },
	},
	{
		displayName: 'Reaction',
		name: 'dmReaction',
		type: 'string',
		default: '',
		placeholder: '❤️',
		description: 'Emoji for React / Unreact. Bluesky accepts a single emoji only (anything else: 400 bluesky_rejected, ReactionInvalidValue).',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'] } },
	},
	{
		displayName: 'Share Bluesky Post URL',
		name: 'dmBlueskySharePostUrl',
		type: 'string',
		default: '',
		placeholder: 'https://bsky.app/profile/alice.bsky.social/post/3l5tt...',
		description: 'A Bluesky post to share in the DM (bsky.app link or at:// URI). Bluesky chat takes no images, video or files.',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['bluesky'] } },
	},
	{
		displayName: 'Buttons',
		name: 'dmButtons',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true, maxValue: 3 },
		default: {},
		placeholder: 'Add Button',
		description: 'Up to 3 link buttons (Instagram). Facebook Messenger: link buttons or postback buttons (Payload instead of URL); they need a Message.',
		options: [
			{
				name: 'button',
				displayName: 'Button',
				values: [
					{ displayName: 'Payload', name: 'payload', type: 'string', default: '', description: 'Facebook Messenger only: postback payload sent back in dm_received when tapped (leave URL empty)' },
					{ displayName: 'Title', name: 'title', type: 'string', default: '', description: 'Button label (max 20 characters)' },
					{ displayName: 'URL', name: 'url', type: 'string', default: '', description: 'Link (http or https) the button opens' },
				],
			},
		],
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['instagram', 'facebook'] } },
	},
	{
		displayName: 'Quick Replies',
		name: 'dmMessengerQuickReplies',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true, maxValue: 13 },
		default: {},
		placeholder: 'Add Quick Reply',
		description: 'Up to 13 quick reply chips shown under the message (Facebook Messenger)',
		options: [
			{
				name: 'reply',
				displayName: 'Quick Reply',
				values: [
					{ displayName: 'Payload', name: 'payload', type: 'string', default: '', description: 'Optional payload sent back in dm_received when tapped' },
					{ displayName: 'Title', name: 'title', type: 'string', default: '', description: 'Label of the chip' },
				],
			},
		],
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['facebook'] } },
	},
	{
		displayName: 'Attachments',
		name: 'dmMessengerAttachments',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true, maxValue: 10 },
		default: {},
		placeholder: 'Add Attachment',
		description: 'Files to send on Facebook Messenger, by public HTTPS URL or by the attachment_id of Upload WhatsApp or Messenger Media',
		options: [
			{
				name: 'attachment',
				displayName: 'Attachment',
				values: [
					{ displayName: 'Attachment ID', name: 'attachmentId', type: 'string', default: '', description: 'The attachment_id returned by Upload WhatsApp or Messenger Media (Platform: Facebook Messenger)' },
					{
						displayName: 'Type',
						name: 'type',
						type: 'options',
						options: [
							{ name: 'Audio', value: 'audio' },
							{ name: 'File', value: 'file' },
							{ name: 'Image', value: 'image' },
							{ name: 'Video', value: 'video' },
						],
						default: 'image',
					},
					{ displayName: 'URL', name: 'url', type: 'string', default: '', description: 'Public HTTPS link to the file. Leave empty when Attachment ID is set.' },
				],
			},
		],
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['facebook'] } },
	},
	{
		displayName: 'Page ID',
		name: 'dmPageId',
		type: 'string',
		default: '',
		description: 'Facebook Messenger: use this connected Facebook Page instead of the profile\'s Page',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm', 'listDmConversations'], dmPlatform: ['facebook'] } },
	},
	{
		displayName: 'Template Name',
		name: 'dmWhatsappTemplateName',
		type: 'string',
		default: '',
		placeholder: 'order_update',
		description: 'Send this approved WhatsApp template (see List WhatsApp Templates). Templates are the only messages WhatsApp delivers more than 24 hours after the person\'s last message (otherwise meta_error_code 131047).',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'] } },
	},
	{
		displayName: 'Template Language',
		name: 'dmWhatsappTemplateLanguage',
		type: 'string',
		default: 'en_US',
		description: 'Language code the template was approved in (en_US, es, pt_BR...)',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'] } },
	},
	{
		displayName: 'Template Components (JSON)',
		name: 'dmWhatsappTemplateComponents',
		type: 'json',
		default: '',
		placeholder: '[{"type": "body", "parameters": [{"type": "text", "text": "Ana"}]}]',
		description: 'Values for the template variables, in Meta\'s components format (header, body and button parameters). Leave empty for a template without variables.',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'] } },
	},
	{
		displayName: 'Attachments',
		name: 'dmWhatsappAttachments',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true, maxValue: 10 },
		default: {},
		placeholder: 'Add Attachment',
		description: 'Up to 10 files, each sent as its own message. A single image, video or document takes Message as its caption.',
		options: [
			{
				name: 'attachment',
				displayName: 'Attachment',
				values: [
					{ displayName: 'Caption', name: 'caption', type: 'string', default: '', description: 'Image, video or document only' },
					{ displayName: 'File Name', name: 'filename', type: 'string', default: '', description: 'Document only: the name the person sees' },
					{ displayName: 'Media ID', name: 'mediaId', type: 'string', default: '', description: 'The media_id returned by Upload WhatsApp Media (or of a media you received)' },
					{
						displayName: 'Type',
						name: 'type',
						type: 'options',
						options: [
							{ name: 'Audio', value: 'audio' },
							{ name: 'Document', value: 'document' },
							{ name: 'Image', value: 'image' },
							{ name: 'Sticker', value: 'sticker' },
							{ name: 'Video', value: 'video' },
						],
						default: 'image',
					},
					{ displayName: 'URL', name: 'url', type: 'string', default: '', description: 'Public HTTPS link to the file. Leave empty when Media ID is set.' },
				],
			},
		],
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'] } },
	},
	{
		displayName: 'Location',
		name: 'dmWhatsappLocation',
		type: 'fixedCollection',
		default: {},
		placeholder: 'Add Location',
		description: 'Send a map pin. If Message is also set it goes first, as text.',
		options: [
			{
				name: 'location',
				displayName: 'Location',
				values: [
					{ displayName: 'Latitude', name: 'latitude', type: 'number', typeOptions: { numberPrecision: 6 }, default: 0 },
					{ displayName: 'Longitude', name: 'longitude', type: 'number', typeOptions: { numberPrecision: 6 }, default: 0 },
					{ displayName: 'Name', name: 'name', type: 'string', default: '' },
					{ displayName: 'Address', name: 'address', type: 'string', default: '' },
				],
			},
		],
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'] } },
	},
	{
		displayName: 'Contacts (JSON)',
		name: 'dmWhatsappContacts',
		type: 'json',
		default: '',
		placeholder: '[{"name": "Ana López", "phones": ["+34600111222"]}]',
		description: '1-10 contact cards: Meta contact objects, at least a name ({"formatted_name": ...} or a string) and phones ([{"phone": ...}] or strings)',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'] } },
	},
	{
		displayName: 'Interactive Message',
		name: 'dmWhatsappInteractive',
		type: 'options',
		options: [
			{ name: 'Call-to-Action URL Button', value: 'cta_url' },
			{ name: 'List', value: 'list' },
			{ name: 'None', value: '' },
			{ name: 'Reply Buttons', value: 'buttons' },
		],
		default: '',
		description: 'Send Message as the body of an interactive message (max 1,024 characters, no attachments)',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'] } },
	},
	{
		displayName: 'Reply Buttons',
		name: 'dmWhatsappButtons',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true, maxValue: 3 },
		default: {},
		placeholder: 'Add Button',
		description: 'Up to 3 reply buttons. The tap comes back as a dm_received message with the button ID.',
		options: [
			{
				name: 'button',
				displayName: 'Button',
				values: [
					{ displayName: 'Title', name: 'title', type: 'string', default: '', description: 'Button label (max 20 characters)' },
					{ displayName: 'ID', name: 'id', type: 'string', default: '', description: 'Your ID for the button (optional)' },
				],
			},
		],
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'], dmWhatsappInteractive: ['buttons'] } },
	},
	{
		displayName: 'List (JSON)',
		name: 'dmWhatsappList',
		type: 'json',
		default: '{\n  "button": "Options",\n  "sections": [\n    { "title": "Plans", "rows": [ { "id": "basic", "title": "Basic", "description": "For one brand" } ] }\n  ]\n}',
		description: 'A list menu: button (max 20 characters) and sections with rows (ID, title max 24, description max 72); up to 10 rows in total',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'], dmWhatsappInteractive: ['list'] } },
	},
	{
		displayName: 'Button Text',
		name: 'dmWhatsappCtaText',
		type: 'string',
		default: '',
		description: 'Label of the link button (max 20 characters)',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'], dmWhatsappInteractive: ['cta_url'] } },
	},
	{
		displayName: 'Button URL',
		name: 'dmWhatsappCtaUrl',
		type: 'string',
		default: '',
		placeholder: 'https://example.com/offer',
		description: 'Link the button opens',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'], dmWhatsappInteractive: ['cta_url'] } },
	},
	{
		displayName: 'Header',
		name: 'dmWhatsappHeader',
		type: 'string',
		default: '',
		description: 'Text header of the interactive message (max 60 characters)',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'], dmWhatsappInteractive: ['buttons', 'list', 'cta_url'] } },
	},
	{
		displayName: 'Footer',
		name: 'dmWhatsappFooter',
		type: 'string',
		default: '',
		description: 'Footer of the interactive message (max 60 characters)',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['whatsapp'], dmWhatsappInteractive: ['buttons', 'list', 'cta_url'] } },
	},
	{
		displayName: 'Extra Fields (JSON)',
		name: 'dmExtraFields',
		type: 'json',
		default: '',
		description: 'Other DM fields, merged into the request body as is (they win over the fields above). Instagram: attachments (objects with a type and a link or an attachment_id; types image, video, audio, file, like_heart, media_share), quick_replies (up to 13) or generic_template (up to 10 elements). WhatsApp: any field of /dms/send, e.g. template, attachments, location, contacts, list, cta_url, buttons, header, footer, reaction, typing, flow (a WhatsApp Flow: flow_id or flow_name, cta), location_request (true: ask for the location), carousel (media cards) or call_button ({display_text}); with flow, location_request and carousel the message is the body. Facebook Messenger: any field of /dms/send.',
		displayOptions: { show: { resource: ['dms'], operation: ['sendDm'], dmPlatform: ['instagram', 'whatsapp', 'facebook'] } },
	},
	{
		displayName: 'Page Size',
		name: 'dmLimit',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 50 },
		default: 0,
		description: 'Conversations per page, 1-50 (Bluesky returns at most 25). 0 = the default (20).',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmConversations'] } },
	},
	{
		displayName: 'Messages per Conversation',
		name: 'dmMessagesLimit',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 25 },
		default: 0,
		description: 'Latest messages returned per conversation, 1-25. 0 = the default (10). On Bluesky 1 is the fastest page.',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmConversations'] } },
	},
	{
		displayName: 'Cursor',
		name: 'dmCursor',
		type: 'string',
		default: '',
		description: 'The pagination.next_cursor value of the previous page',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmConversations'] } },
	},
	{
		displayName: 'Since',
		name: 'dmSince',
		type: 'string',
		default: '',
		placeholder: '2026-10-20T12:00:00Z',
		description: 'Only conversations with activity after this moment (Unix seconds, Unix milliseconds or ISO 8601)',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmConversations'] } },
	},
	{
		displayName: 'Participant ID',
		name: 'dmParticipantId',
		type: 'string',
		default: '',
		description: 'Only your conversation with this person. WhatsApp: phone number in international format. Facebook Messenger: PSID. Instagram: Instagram-scoped ID. Bluesky: handle or DID (reading never creates the conversation).',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmConversations'] } },
	},
	{
		displayName: 'Conversation ID',
		name: 'dmConversationFilterId',
		type: 'string',
		default: '',
		description: 'Bluesky: only this conversation (direct or group)',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmConversations'], dmPlatform: ['bluesky'] } },
	},
	{
		displayName: 'Messages Cursor',
		name: 'dmMessagesCursor',
		type: 'string',
		default: '',
		description: 'Bluesky, with Conversation ID: messages.paging.next_cursor of that conversation, to read older messages',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmConversations'], dmPlatform: ['bluesky'] } },
	},
	{
		displayName: 'Status',
		name: 'dmStatus',
		type: 'options',
		options: [
			{ name: 'All', value: '' },
			{ name: 'Accepted', value: 'accepted' },
			{ name: 'Requests', value: 'request' },
		],
		default: '',
		description: 'Bluesky: only message requests or only accepted conversations',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmConversations'], dmPlatform: ['bluesky'] } },
	},
	{
		displayName: 'Read State',
		name: 'dmReadState',
		type: 'options',
		options: [
			{ name: 'All', value: '' },
			{ name: 'Unread', value: 'unread' },
		],
		default: '',
		description: 'Bluesky: only conversations with unread messages',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmConversations'], dmPlatform: ['bluesky'] } },
	},
	{
		displayName: 'Input Binary Field',
		name: 'dmMediaBinaryProperty',
		type: 'string',
		default: 'data',
		required: true,
		description: 'Name of the binary property of the input item that holds the file',
		displayOptions: { show: { resource: ['dms'], operation: ['uploadDmMedia'] } },
	},
	{
		displayName: 'Platform',
		name: 'dmMediaPlatform',
		type: 'options',
		options: [
			{ name: 'Facebook Messenger', value: 'facebook' },
			{ name: 'WhatsApp', value: 'whatsapp' },
		],
		default: 'whatsapp',
		description: 'WhatsApp returns a media_id; Facebook Messenger stores a reusable attachment of the Page (up to 25 MB) and returns an attachment_id',
		displayOptions: { show: { resource: ['dms'], operation: ['uploadDmMedia'] } },
	},
	{
		displayName: 'Page ID',
		name: 'dmMediaPageId',
		type: 'string',
		default: '',
		description: 'Facebook Messenger: upload to this connected Facebook Page instead of the profile\'s Page',
		displayOptions: { show: { resource: ['dms'], operation: ['uploadDmMedia'], dmMediaPlatform: ['facebook'] } },
	},
	{
		displayName: 'Media Type',
		name: 'dmMediaType',
		type: 'options',
		options: [
			{ name: 'Audio', value: 'audio' },
			{ name: 'Automatic (From the File)', value: '' },
			{ name: 'Document', value: 'document' },
			{ name: 'File (Messenger)', value: 'file' },
			{ name: 'Image', value: 'image' },
			{ name: 'Sticker', value: 'sticker' },
			{ name: 'Video', value: 'video' },
		],
		default: '',
		description: 'How WhatsApp should treat the file. Automatic picks it from the MIME type; use Document to send an image or video as a file. Facebook Messenger: image, video, audio or file.',
		displayOptions: { show: { resource: ['dms'], operation: ['uploadDmMedia'] } },
	},
	{
		displayName: 'Media ID',
		name: 'dmMediaId',
		type: 'string',
		default: '',
		required: true,
		description: 'The media_id of the file (in the messages of List Conversations or the dm_received webhook)',
		displayOptions: { show: { resource: ['dms'], operation: ['downloadDmMedia'] } },
	},
	{
		displayName: 'Put Output File in Field',
		name: 'dmMediaOutputProperty',
		type: 'string',
		default: 'data',
		required: true,
		description: 'Name of the binary property the downloaded file goes to',
		displayOptions: { show: { resource: ['dms'], operation: ['downloadDmMedia'] } },
	},
	{
		displayName: 'Page Size',
		name: 'dmTemplateLimit',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 200 },
		default: 0,
		description: 'Templates to return, 1-200. 0 = the default (100).',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmTemplates'] } },
	},
	{
		displayName: 'Status',
		name: 'dmTemplateStatus',
		type: 'options',
		options: [
			{ name: 'All', value: '' },
			{ name: 'Approved', value: 'APPROVED' },
			{ name: 'Disabled', value: 'DISABLED' },
			{ name: 'Paused', value: 'PAUSED' },
			{ name: 'Pending', value: 'PENDING' },
			{ name: 'Rejected', value: 'REJECTED' },
		],
		default: '',
		description: 'Only templates in this review status',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmTemplates'] } },
	},
	{
		displayName: 'Name',
		name: 'dmTemplateNameFilter',
		type: 'string',
		default: '',
		description: 'Only templates with this name',
		displayOptions: { show: { resource: ['dms'], operation: ['listDmTemplates'] } },
	},
	{
		displayName: 'Template Name',
		name: 'dmTemplateName',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'order_update',
		description: 'Lowercase letters, numbers and underscores',
		displayOptions: { show: { resource: ['dms'], operation: ['createDmTemplate', 'deleteDmTemplate'] } },
	},
	{
		displayName: 'Category',
		name: 'dmTemplateCategory',
		type: 'options',
		options: [
			{ name: 'Authentication', value: 'AUTHENTICATION', description: 'One-time passcodes' },
			{ name: 'Marketing', value: 'MARKETING', description: 'Offers, announcements, invitations' },
			{ name: 'Utility', value: 'UTILITY', description: 'Updates about an order, account or booking the person asked for' },
		],
		default: 'UTILITY',
		description: 'Meta reviews the template against its category and may change it',
		displayOptions: { show: { resource: ['dms'], operation: ['createDmTemplate'] } },
	},
	{
		displayName: 'Language',
		name: 'dmTemplateLanguage',
		type: 'string',
		default: 'en_US',
		description: 'Language code of the template (en_US, es, pt_BR...)',
		displayOptions: { show: { resource: ['dms'], operation: ['createDmTemplate'] } },
	},
	{
		displayName: 'Body',
		name: 'dmTemplateBody',
		type: 'string',
		default: '',
		typeOptions: { rows: 3 },
		placeholder: 'Hi {{1}}, your order {{2}} has shipped.',
		description: 'Text of the template, with variables {{1}}, {{2}}... Required unless you pass Components (JSON).',
		displayOptions: { show: { resource: ['dms'], operation: ['createDmTemplate'] } },
	},
	{
		displayName: 'Body Examples',
		name: 'dmTemplateExamples',
		type: 'string',
		default: '',
		placeholder: 'Ana, #1042',
		description: 'Comma-separated sample values for the variables, in order (Meta requires them for review; missing ones are filled with placeholders)',
		displayOptions: { show: { resource: ['dms'], operation: ['createDmTemplate'] } },
	},
	{
		displayName: 'Header',
		name: 'dmTemplateHeader',
		type: 'string',
		default: '',
		description: 'Text header (max 60 characters)',
		displayOptions: { show: { resource: ['dms'], operation: ['createDmTemplate'] } },
	},
	{
		displayName: 'Footer',
		name: 'dmTemplateFooter',
		type: 'string',
		default: '',
		description: 'Footer text (max 60 characters)',
		displayOptions: { show: { resource: ['dms'], operation: ['createDmTemplate'] } },
	},
	{
		displayName: 'Buttons',
		name: 'dmTemplateButtons',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true, maxValue: 10 },
		default: {},
		placeholder: 'Add Button',
		description: 'Up to 10 buttons: a link (URL), a call (Phone Number) or a quick reply (neither)',
		options: [
			{
				name: 'button',
				displayName: 'Button',
				values: [
					{ displayName: 'Text', name: 'text', type: 'string', default: '', description: 'Button label (max 25 characters)' },
					{ displayName: 'URL', name: 'url', type: 'string', default: '' },
					{ displayName: 'Phone Number', name: 'phoneNumber', type: 'string', default: '', placeholder: '+34600111222' },
				],
			},
		],
		displayOptions: { show: { resource: ['dms'], operation: ['createDmTemplate'] } },
	},
	{
		displayName: 'Fields',
		name: 'dmInstagramProfileFields',
		type: 'multiOptions',
		options: [
			{ name: 'Ice Breakers', value: 'ice_breakers' },
			{ name: 'Persistent Menu', value: 'persistent_menu' },
		],
		default: [],
		description: 'Get: what to read (empty = both). Delete: what to remove.',
		displayOptions: { show: { resource: ['dms'], operation: ['getInstagramMessagingProfile', 'deleteInstagramMessagingProfile'] } },
	},
	{
		displayName: 'Confirm',
		name: 'dmInstagramProfileConfirm',
		type: 'boolean',
		default: false,
		description: 'Whether to really remove them from Instagram',
		displayOptions: { show: { resource: ['dms'], operation: ['deleteInstagramMessagingProfile'] } },
	},
	{
		displayName: 'Ice Breakers (JSON)',
		name: 'dmInstagramIceBreakers',
		type: 'json',
		default: '',
		description: 'Up to 4 questions per locale: [{"question": "Opening hours?", "payload": "HOURS"}] (default locale) or [{"locale": "default", "call_to_actions": [{"question", "payload"}]}]. Replaces what Instagram had.',
		displayOptions: { show: { resource: ['dms'], operation: ['setInstagramMessagingProfile'] } },
	},
	{
		displayName: 'Persistent Menu (JSON)',
		name: 'dmInstagramPersistentMenu',
		type: 'json',
		default: '',
		description: '[{"locale": "default", "call_to_actions": [{"type": "postback", "title": "Talk to us", "payload": "TALK"}, {"type": "web_url", "title": "Shop", ...}]}]: a web_url button also takes the page link (https). One default entry is required; Meta recommends at most 5 items. Replaces what Instagram had.',
		displayOptions: { show: { resource: ['dms'], operation: ['setInstagramMessagingProfile'] } },
	},
	{
		displayName: 'Components (JSON)',
		name: 'dmTemplateComponents',
		type: 'json',
		default: '',
		description: 'The template in Meta\'s components format (HEADER, BODY, FOOTER, BUTTONS; media headers, examples...). When set, Body, Body Examples, Header, Footer and Buttons are ignored.',
		displayOptions: { show: { resource: ['dms'], operation: ['createDmTemplate'] } },
	},
	{
		displayName: 'Profile Fields',
		name: 'dmWhatsappProfileFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		options: [
			{ displayName: 'About', name: 'about', type: 'string', default: '', description: 'Short status under the name (max 139 characters)' },
			{ displayName: 'Address', name: 'address', type: 'string', default: '', description: 'Max 256 characters' },
			{
				displayName: 'Category',
				name: 'vertical',
				type: 'options',
				options: [
					{ name: 'Apparel', value: 'APPAREL' },
					{ name: 'Automotive', value: 'AUTO' },
					{ name: 'Beauty', value: 'BEAUTY' },
					{ name: 'Education', value: 'EDU' },
					{ name: 'Entertainment', value: 'ENTERTAIN' },
					{ name: 'Event Planning', value: 'EVENT_PLAN' },
					{ name: 'Finance', value: 'FINANCE' },
					{ name: 'Government', value: 'GOVT' },
					{ name: 'Grocery', value: 'GROCERY' },
					{ name: 'Health', value: 'HEALTH' },
					{ name: 'Hotel', value: 'HOTEL' },
					{ name: 'Non-Profit', value: 'NONPROFIT' },
					{ name: 'Not a Business', value: 'NOT_A_BIZ' },
					{ name: 'Other', value: 'OTHER' },
					{ name: 'Professional Services', value: 'PROF_SERVICES' },
					{ name: 'Restaurant', value: 'RESTAURANT' },
					{ name: 'Retail', value: 'RETAIL' },
					{ name: 'Travel', value: 'TRAVEL' },
					{ name: 'Undefined', value: 'UNDEFINED' },
				],
				default: 'OTHER',
			},
			{ displayName: 'Description', name: 'description', type: 'string', default: '', description: 'Max 512 characters' },
			{ displayName: 'Email', name: 'email', type: 'string', placeholder: 'name@email.com', default: '', description: 'Max 128 characters' },
			{ displayName: 'Websites', name: 'websites', type: 'string', default: '', description: 'Up to 2 http(s) links, comma-separated' },
		],
		displayOptions: { show: { resource: ['dms'], operation: ['updateWhatsappProfile'] } },
	},
	{
		displayName: 'Profile Photo Binary Field',
		name: 'dmWhatsappProfilePhoto',
		type: 'string',
		default: '',
		description: 'Name of the binary property with a new profile photo (JPEG or PNG, max 5 MB). Leave empty to keep the photo.',
		displayOptions: { show: { resource: ['dms'], operation: ['updateWhatsappProfile'] } },
	},
	{
		displayName: 'Prefilled Message',
		name: 'dmQrPrefilledMessage',
		type: 'string',
		default: '',
		required: true,
		description: 'Text the chat opens with (max 140 characters)',
		displayOptions: { show: { resource: ['dms'], operation: ['createWhatsappQrCode'] } },
	},
	{
		displayName: 'QR Code ID',
		name: 'dmQrCode',
		type: 'string',
		default: '',
		description: 'The code of an existing QR code (from List WhatsApp QR Codes). Create or Update: leave empty to create a new one.',
		displayOptions: { show: { resource: ['dms'], operation: ['createWhatsappQrCode', 'deleteWhatsappQrCode'] } },
	},

	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Edit Post', value: 'editPost', action: 'Edit a published post', description: 'Update caption or metadata on a live post. Fields you omit are left unchanged.' },
			{ name: 'Repost', value: 'repostPost', action: 'Repost a post', description: 'Repost on LinkedIn, X or Threads, or forward / copy a Telegram post to the same chat or another one' },
			{ name: 'Retry Post', value: 'retryPost', action: 'Retry a failed upload', description: 'Re-enqueue platforms that failed on an upload without re-uploading media. Provide request ID or job ID.' },
			{ name: 'Save Pin', value: 'savePin', action: 'Save a pinterest pin', description: 'Save a Pinterest pin to a board' },
			{ name: 'Unpublish Post', value: 'unpublishPost', action: 'Unpublish a post', description: 'Delete a live post from a platform. Instagram, TikTok and Reddit are not supported.' },
		],
		default: 'retryPost',
		displayOptions: { show: { resource: ['postActions'] } },
	},
	{
		displayName: 'User Identifier Name or ID',
		name: 'postActionUser',
		type: 'options',
		noDataExpression: true,
		required: true,
		default: '',
		description: 'Choose from your created profiles. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: {
			show: {
				resource: ['postActions'],
				operation: ['unpublishPost', 'editPost', 'repostPost', 'savePin'],
			},
		},
	},
	{
		displayName: 'Platform',
		name: 'postActionPlatform',
		type: 'options',
		required: true,
		options: [
			{ name: 'Bluesky', value: 'bluesky' },
			{ name: 'Discord', value: 'discord' },
			{ name: 'Facebook', value: 'facebook' },
			{ name: 'Google Business', value: 'google_business' },
			{ name: 'LinkedIn', value: 'linkedin' },
			{ name: 'Mastodon', value: 'mastodon' },
			{ name: 'Pinterest', value: 'pinterest' },
			{ name: 'Telegram', value: 'telegram' },
			{ name: 'Threads', value: 'threads' },
			{ name: 'WordPress', value: 'wordpress' },
			{ name: 'X (Twitter)', value: 'x' },
			{ name: 'YouTube', value: 'youtube' },
		],
		default: 'facebook',
		description: 'Network to act on. Unpublish is not available for Instagram, TikTok or Reddit. Threads posts can be unpublished (100 deletions per 24 hours) but not edited.',
		displayOptions: {
			show: {
				resource: ['postActions'],
				operation: ['unpublishPost', 'editPost'],
			},
		},
	},
	{
		displayName: 'Platform',
		name: 'repostPlatform',
		type: 'options',
		required: true,
		options: [
			{ name: 'LinkedIn', value: 'linkedin' },
			{ name: 'Telegram', value: 'telegram' },
			{ name: 'Threads', value: 'threads' },
			{ name: 'X (Twitter)', value: 'x' },
		],
		default: 'linkedin',
		description: 'Network to repost on',
		displayOptions: { show: { resource: ['postActions'], operation: ['repostPost'] } },
	},
	{
		displayName: 'Request ID',
		name: 'retryRequestId',
		type: 'string',
		default: '',
		description: 'Request ID of the original upload. Provide this or Job ID.',
		displayOptions: { show: { resource: ['postActions'], operation: ['retryPost'] } },
	},
	{
		displayName: 'Job ID',
		name: 'retryJobId',
		type: 'string',
		default: '',
		description: 'Scheduled job ID of the original upload. Alternative to Request ID.',
		displayOptions: { show: { resource: ['postActions'], operation: ['retryPost'] } },
	},
	{
		displayName: 'Post ID',
		name: 'postActionPostId',
		type: 'string',
		required: true,
		default: '',
		description: 'Native ID of the published post on the target network',
		displayOptions: {
			show: {
				resource: ['postActions'],
				operation: ['unpublishPost', 'editPost', 'repostPost', 'savePin'],
			},
		},
	},
	{
		displayName: 'Message',
		name: 'postActionMessage',
		type: 'string',
		default: '',
		description: 'New caption. Facebook uses message, X uses text, LinkedIn uses commentary, Telegram the new text or caption (repost: the caption of a copy), Google Business the post summary.',
		displayOptions: { show: { resource: ['postActions'], operation: ['editPost', 'repostPost'] } },
	},
	{
		displayName: 'Telegram Action',
		name: 'telegramEditAction',
		type: 'options',
		options: [
			{ name: 'None', value: '' },
			{ name: 'Pin', value: 'pin' },
			{ name: 'Stop Live Location', value: 'stop_live_location' },
			{ name: 'Stop Poll', value: 'stop_poll' },
			{ name: 'Unpin', value: 'unpin' },
		],
		default: '',
		description: 'Pin or unpin the message (silent unless telegram_pin_notify is true), stop a poll (returns the final poll; not together with a new text) or stop a live location',
		displayOptions: { show: { resource: ['postActions'], operation: ['editPost'], postActionPlatform: ['telegram'] } },
	},
	{
		displayName: 'Telegram Mode',
		name: 'telegramRepostMode',
		type: 'options',
		options: [
			{ name: 'Copy (New Message Without the Link to the Original)', value: 'copy' },
			{ name: 'Forward (Keeps "Forwarded From")', value: 'forward' },
		],
		default: 'forward',
		displayOptions: { show: { resource: ['postActions'], operation: ['repostPost'], repostPlatform: ['telegram'] } },
	},
	{
		displayName: 'Telegram Target Chat ID',
		name: 'telegramRepostTargetChatId',
		type: 'string',
		default: '',
		description: 'Destination chat ID or public @username (the bot must be able to post there). Empty = the same chat.',
		displayOptions: { show: { resource: ['postActions'], operation: ['repostPost'], repostPlatform: ['telegram'] } },
	},
	{
		displayName: 'Telegram All Messages',
		name: 'telegramRepostAllMessages',
		type: 'boolean',
		default: false,
		description: 'Whether to also send the rest of a long caption, the first comment and the text sent before a location, not only the album items',
		displayOptions: { show: { resource: ['postActions'], operation: ['repostPost'], repostPlatform: ['telegram'] } },
	},
	{
		displayName: 'Telegram Delete All Messages',
		name: 'telegramDeleteAllMessages',
		type: 'boolean',
		default: false,
		description: 'Whether to delete every message of the post (album items, caption rest, first comment), not only Post ID. Bots can delete messages for 48 hours.',
		displayOptions: { show: { resource: ['postActions'], operation: ['unpublishPost'], postActionPlatform: ['telegram'] } },
	},
	{
		displayName: 'Extra Fields (JSON)',
		name: 'postActionExtraFields',
		type: 'json',
		default: '',
		description: 'Other fields merged into the request body as is, e.g. Telegram {"telegram_reply_markup": {...}}, {"telegram_media": "https://example.com/new.jpg", "caption": "Fixed"} or {"telegram_link_preview": false}, Google Business {"cta_type": "LEARN_MORE", "cta_url": "https://example.com"}',
		displayOptions: { show: { resource: ['postActions'], operation: ['editPost', 'repostPost', 'unpublishPost'] } },
	},
	{
		displayName: 'Pinterest Board ID',
		name: 'savePinBoardId',
		type: 'string',
		required: true,
		default: '',
		description: 'Board to save the pin to',
		displayOptions: { show: { resource: ['postActions'], operation: ['savePin'] } },
	},
	{
		displayName: 'Pinterest Board Section ID',
		name: 'savePinBoardSectionId',
		type: 'string',
		default: '',
		description: 'Optional board section to save the pin to',
		displayOptions: { show: { resource: ['postActions'], operation: ['savePin'] } },
	},

	// Operations for Insights
	// One endpoint per QUESTION with a `platform` that says who is asked,
	// which is how the API is shaped: there is no endpoint per network.
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Get Audience', value: 'getAudience', action: 'Get audience', description: 'Ask a connected network who follows the profile: audience countries, cities, age brackets and genders, how many followers are online each hour, daily followers gained and lost, profile actions and the bio. Platform says which network answers. Pass a Benchmark Category to also get that niche averages (comments, engagement rate, follower count and growth, likes, shares, video count and views) next to the numbers of the account; every response lists the 25 accepted categories in benchmark_categories. Use this to know WHO the audience is and WHEN to post; use Get Post Analytics for how a given post did.' },
			{ name: 'Get Suggestions', value: 'getSuggestions', action: 'Get suggestions', description: 'Ask a connected network what to write about: hashtags (each with its view count) or the searches people run, around a seed word. Type picks which of the two, Platform says which network answers. Use this before writing a caption to pick hashtags or find the wording an audience searches for.' },
		],
		default: 'getAudience',
		displayOptions: { show: { resource: ['insights'] } },
	},
	// Insights operation parameters
	{
		displayName: 'User Identifier Name or ID',
		name: 'insightsUser',
		type: 'options',
		noDataExpression: true,
		required: true,
		default: '',
		description: 'Upload-Post profile whose connected account answers the question. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: { show: { resource: ['insights'] } },
	},
	{
		displayName: 'Platform',
		name: 'insightsPlatform',
		type: 'options',
		required: true,
		options: [
			{ name: 'TikTok', value: 'tiktok' },
		],
		default: 'tiktok',
		description: 'Network that answers the question. TikTok is the network that answers this question today; any other one replies with platform_not_supported and the list of the ones that can. On TikTok the profile needs the "profile_analytics" capability (see the capabilities array returned by List Users).',
		displayOptions: { show: { resource: ['insights'] } },
	},
	{
		displayName: 'Start Date',
		name: 'audienceStartDate',
		type: 'string',
		default: '',
		placeholder: 'YYYY-MM-DD',
		description: 'First day of the window. The server clamps the range to 60 days at most and always below today, so a wider window is trimmed instead of rejected. Leave empty for the default range.',
		displayOptions: { show: { resource: ['insights'], operation: ['getAudience'] } },
	},
	{
		displayName: 'End Date',
		name: 'audienceEndDate',
		type: 'string',
		default: '',
		placeholder: 'YYYY-MM-DD',
		description: 'Last day of the window. The server moves it below today, because there are no audience numbers for the current day yet.',
		displayOptions: { show: { resource: ['insights'], operation: ['getAudience'] } },
	},
	{
		displayName: 'Benchmark Category',
		name: 'audienceBenchmarkCategory',
		type: 'string',
		default: '',
		placeholder: 'SOFTWARE_AND_APPS',
		description: 'Niche to compare the account against, which adds a benchmark object to the response. Leave empty to skip the comparison: the accepted values come back in benchmark_categories on every response anyway, so no extra call is needed to fill a picker.',
		displayOptions: { show: { resource: ['insights'], operation: ['getAudience'] } },
	},
	{
		displayName: 'Type',
		name: 'suggestionsType',
		type: 'options',
		required: true,
		options: [
			{ name: 'Hashtags', value: 'hashtags' },
			{ name: 'Keywords', value: 'keywords' },
			{ name: 'Trending', value: 'trending' },
		],
		default: 'hashtags',
		description: 'Which suggestions you want. Hashtags answers with a list of name and view_count; keywords answers with the searches people run around the word; trending (no query) returns the 20 searches trending on TikTok now and needs the trend_search capability.',
		displayOptions: { show: { resource: ['insights'], operation: ['getSuggestions'] } },
	},
	{
		displayName: 'Personalized',
		name: 'suggestionsPersonalized',
		type: 'boolean',
		default: false,
		description: 'Whether TikTok personalizes the searches for this account (Keywords and Trending)',
		displayOptions: { show: { resource: ['insights'], operation: ['getSuggestions'], suggestionsType: ['keywords', 'trending'] } },
	},
	{
		displayName: 'Query',
		name: 'suggestionsQuery',
		type: 'string',
		default: '',
		description: 'Seed word to get suggestions around, written without the "#"',
		displayOptions: { show: { resource: ['insights'], operation: ['getSuggestions'] } },
	},
	{
		displayName: 'Country Code',
		name: 'suggestionsCountryCode',
		type: 'string',
		default: '',
		placeholder: 'ES',
		description: 'ISO 3166-1 alpha-2 country to bias the suggestions towards, e.g. ES or US',
		displayOptions: { show: { resource: ['insights'], operation: ['getSuggestions'] } },
	},
	{
		displayName: 'Language',
		name: 'suggestionsLanguage',
		type: 'string',
		default: '',
		placeholder: 'es',
		description: 'Language code to bias the suggestions towards, e.g. es or en',
		displayOptions: { show: { resource: ['insights'], operation: ['getSuggestions'] } },
	},

// Common Fields for all operations
	{
		displayName: 'User Identifier Name or ID',
		name: 'user',
		type: 'options',
		noDataExpression: true,
		required: true,
		default: '',
		description: 'Choose from your created profiles, or specify a profile name using an <a href="https://docs.n8n.io/code/expressions/">expression</a>. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: {
			show: {
				resource: ['uploads','users'],
				operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument','generateJwt']
			}
		},
	},
	{
		displayName: 'User Identifier (Manual Entry)',
		name: 'userManual',
		type: 'string',
		required: true,
		default: '',
		description: 'Provide a profile name or ID when it does not appear in the list',
		displayOptions: {
			show: {
				resource: ['uploads','users'],
				operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument','generateJwt'],
				user: [MANUAL_USER_VALUE]
			}
		},
	},
	{
		displayName: 'Platform Names or IDs',
		name: 'platform',
		type: 'multiOptions',
		required: true,
		typeOptions: { loadOptionsMethod: 'getPlatforms' },
		default: [],
		description: 'Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		displayOptions: { show: { resource: ['uploads'], operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument'] } },
	},
	{
		displayName: 'Title / Main Content',
		name: 'title',
		type: 'string',
		default: '',
		description: 'Title of the post. Required for YouTube, Reddit, and text posts. Optional for TikTok, Instagram, Facebook, LinkedIn, X, Threads, Bluesky, Pinterest. For Upload Text, this is the main text content.',
		displayOptions: { show: { resource: ['uploads'], operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument'] } },
	},
	{
		displayName: 'First Comment',
		name: 'firstComment',
		type: 'string',
		default: '',
		description: 'Text to post as the first comment (or reply) immediately after publishing. Supported on Instagram, Facebook, X, Threads, YouTube, Reddit, Bluesky, LinkedIn and TikTok. On TikTok the profile needs the "comments" capability (see the capabilities array returned by List Users).',
		displayOptions: { show: { resource: ['uploads'], operation: ['uploadPhotos','uploadVideo','uploadText'] } },
	},
	{
		displayName: 'First Comment Media URLs',
		name: 'firstCommentMedia',
		type: 'string',
		default: '',
		description: 'Comma-separated media URLs to attach to the first comment, when the platform accepts it',
		displayOptions: { show: { resource: ['uploads'], operation: ['uploadPhotos','uploadVideo','uploadText'] } },
	},
	{
		displayName: 'Reply To ID',
		name: 'replyToId',
		type: 'string',
		default: '',
		description: 'ID of an existing post to reply to. X uses a tweet ID; Bluesky uses a post URL or AT-URI.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['x', 'bluesky', '__manual_platform__'] } },
	},
	{
		displayName: 'Alt Text (Extended)',
		name: 'altText',
		type: 'string',
		default: '',
		description: 'Alternative text for images. Supported on LinkedIn, Pinterest, and others.',
		displayOptions: { show: { resource: ['uploads'], operation: ['uploadPhotos'] } },
	},
		// Platform-specific Title Overrides (appear when the platform is selected)
		{
			displayName: 'Bluesky Title (Override)',
			name: 'blueskyTitle',
			type: 'string',
			default: '',
			description: 'Optional override for Bluesky title (max 300 characters)',
			displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['bluesky', '__manual_platform__'] } },
		},
		{
			displayName: 'Instagram Title (Override)',
			name: 'instagramTitle',
			type: 'string',
			default: '',
			description: 'Instagram caption when Instagram Description is empty. If it is just a copy of the title and a Description is set, the Description is used instead.',
			displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['instagram', '__manual_platform__'] } },
		},
		{
			displayName: 'Facebook Title (Override)',
			name: 'facebookTitle',
			type: 'string',
			default: '',
			description: 'Optional override for Facebook title',
			displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['facebook', '__manual_platform__'] } },
		},
		{
			displayName: 'TikTok Title (Override)',
			name: 'tiktokTitle',
			type: 'string',
			default: '',
			description: 'Optional override for TikTok title (max 90 chars for photos, 2200 for videos)',
			displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['tiktok', '__manual_platform__'] } },
		},
		{
			displayName: 'LinkedIn Title (Override)',
			name: 'linkedinTitle',
			type: 'string',
			default: '',
			description: 'Optional override for LinkedIn title (the post text of Upload Text). LinkedIn mentions: @[Exact Page Name](urn:li:organization:ID), @[Name](urn:li:person:ID) or @company-vanity. A company name must match LinkedIn exactly, capitals included, or it is published as plain text; get the URN and name with Resolve LinkedIn Organization.',
			displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['linkedin', '__manual_platform__'] } },
		},
		{
			displayName: 'X Title (Override)',
			name: 'xTitle',
			type: 'string',
			default: '',
			description: 'Optional override for X title',
			displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['x', '__manual_platform__'] } },
		},
		{
			displayName: 'YouTube Title (Override)',
			name: 'youtubeTitle',
			type: 'string',
			default: '',
			description: 'Optional override for YouTube title',
			displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['youtube', '__manual_platform__'] } },
		},
		{
			displayName: 'Pinterest Title (Override)',
			name: 'pinterestTitle',
			type: 'string',
			default: '',
			description: 'Optional override for Pinterest title',
			displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['pinterest', '__manual_platform__'] } },
	},
	{
		displayName: 'Threads Title (Override)',
		name: 'threadsTitle',
		type: 'string',
		default: '',
		description: 'Optional override for Threads title',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['threads', '__manual_platform__'] } },
	},
	{
		displayName: 'Slack Title (Override)',
		name: 'slackTitle',
		type: 'string',
		default: '',
		description: 'Optional override for Slack title',
		displayOptions: { show: { operation: ['uploadText'], platform: ['slack', '__manual_platform__'] } },
	},
	{
		displayName: 'Mastodon Title (Override)',
		name: 'mastodonTitle',
		type: 'string',
		default: '',
		description: 'Optional override for Mastodon title',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['mastodon', '__manual_platform__'] } },
	},
	{
		displayName: 'Nostr Title (Override)',
		name: 'nostrTitle',
		type: 'string',
		default: '',
		description: 'Optional override for Nostr title',
		displayOptions: { show: { operation: ['uploadText'], platform: ['nostr', '__manual_platform__'] } },
	},
	{
		displayName: 'Lemmy Title (Override)',
		name: 'lemmyTitle',
		type: 'string',
		default: '',
		description: 'Optional override for Lemmy title',
		displayOptions: { show: { operation: ['uploadPhotos','uploadText'], platform: ['lemmy', '__manual_platform__'] } },
	},
	{
		displayName: 'Dev.to Title (Override)',
		name: 'devtoTitle',
		type: 'string',
		default: '',
		description: 'Optional override for Dev.to title',
		displayOptions: { show: { operation: ['uploadText'], platform: ['devto', '__manual_platform__'] } },
	},
	{
		displayName: 'Hashnode Title (Override)',
		name: 'hashnodeTitle',
		type: 'string',
		default: '',
		description: 'Optional override for Hashnode title',
		displayOptions: { show: { operation: ['uploadText'], platform: ['hashnode', '__manual_platform__'] } },
	},
	{
		displayName: 'WordPress Title (Override)',
		name: 'wordpressTitle',
		type: 'string',
		default: '',
		description: 'Optional override for WordPress title',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['wordpress', '__manual_platform__'] } },
	},
	{
		displayName: 'Whop Title (Override)',
		name: 'whopTitle',
		type: 'string',
		default: '',
		description: 'Optional override for Whop title',
		displayOptions: { show: { operation: ['uploadText'], platform: ['whop', '__manual_platform__'] } },
	},
	{
		displayName: 'Listmonk Title (Override)',
		name: 'listmonkTitle',
		type: 'string',
		default: '',
		description: 'Optional override for Listmonk title',
		displayOptions: { show: { operation: ['uploadText'], platform: ['listmonk', '__manual_platform__'] } },
	},

	// Generic Description & Platform Overrides
	{
		displayName: 'Description (Optional)',
		name: 'description',
		type: 'string',
		default: '',
		description: 'Optional extended description used for LinkedIn commentary, Facebook description/message, YouTube video description, Pinterest description, TikTok photo captions and the Instagram caption (instead of the title; the two are never joined). Other platforms ignore it. When empty we fall back to the main title where a description is required. Platform-specific overrides below take precedence.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo'],
				platform: ['linkedin', 'facebook', 'youtube', 'pinterest', 'tiktok', 'instagram', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'Facebook Description (Override)',
		name: 'facebookDescription',
		type: 'string',
		default: '',
		description: 'Override for Facebook description/message when supported (Reels/feed, albums). Falls back to the main title when empty.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['facebook', '__manual_platform__'] } },
	},
	{
		displayName: 'Instagram Description (Override)',
		name: 'instagramDescription',
		type: 'string',
		default: '',
		description: 'Instagram caption. Wins over everything else: Instagram Description, then Instagram Title, then Description, then the title (never joined).',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['instagram', '__manual_platform__'] } },
	},
	{
		displayName: 'TikTok Description (Override)',
		name: 'tiktokDescription',
		type: 'string',
		default: '',
		description: 'Override for TikTok photo post description. Video uploads ignore this value.',
		displayOptions: { show: { operation: ['uploadPhotos'], platform: ['tiktok', '__manual_platform__'] } },
	},
	{
		displayName: 'LinkedIn Description (Override)',
		name: 'linkedinDescription',
		type: 'string',
		default: '',
		description: 'Override for LinkedIn post commentary. When empty we repeat the main title. Put mentions here rather than only in the title (the title also becomes the images\' alt text). LinkedIn mentions: @[Exact Page Name](urn:li:organization:ID), @[Name](urn:li:person:ID) or @company-vanity. A company name must match LinkedIn exactly, capitals included, or it is published as plain text; get the URN and name with Resolve LinkedIn Organization.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['linkedin', '__manual_platform__'] } },
	},
	{
		displayName: 'YouTube Description (Override)',
		name: 'youtubeDescription',
		type: 'string',
		default: '',
		description: 'Override for YouTube video description. When empty we default to the main title.',
		displayOptions: { show: { operation: ['uploadVideo'], platform: ['youtube', '__manual_platform__'] } },
	},
	{
		displayName: 'Pinterest Alt Text (Override)',
		name: 'pinterestAltText',
		type: 'string',
		default: '',
		description: 'Optional override for Pinterest alt text',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['pinterest', '__manual_platform__'] } },
	},
	{
		displayName: 'Pinterest Description (Override)',
		name: 'pinterestDescription',
		type: 'string',
		default: '',
		description: 'Override for Pinterest pin description (and alt text fallback). When empty we re-use the main title.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['pinterest', '__manual_platform__'] } },
	},

	// Platform-specific First Comment Overrides
	{
		displayName: 'Instagram First Comment (Override)',
		name: 'instagramFirstComment',
		type: 'string',
		default: '',
		description: 'Optional override for Instagram first comment. If provided, overrides the generic First Comment for Instagram.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['instagram', '__manual_platform__'] } },
	},
	{
		displayName: 'Facebook First Comment (Override)',
		name: 'facebookFirstComment',
		type: 'string',
		default: '',
		description: 'Optional override for Facebook first comment. If provided, overrides the generic First Comment for Facebook.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['facebook', '__manual_platform__'] } },
	},
	{
		displayName: 'X First Comment (Override)',
		name: 'xFirstComment',
		type: 'string',
		default: '',
		description: 'Optional override for X (Twitter) first comment/reply. If provided, overrides the generic First Comment for X.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['x', '__manual_platform__'] } },
	},
	{
		displayName: 'Threads First Comment (Override)',
		name: 'threadsFirstComment',
		type: 'string',
		default: '',
		description: 'Optional override for Threads first comment/reply. If provided, overrides the generic First Comment for Threads.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['threads', '__manual_platform__'] } },
	},
	{
		displayName: 'YouTube First Comment (Override)',
		name: 'youtubeFirstComment',
		type: 'string',
		default: '',
		description: 'Optional override for YouTube first comment. If provided, overrides the generic First Comment for YouTube.',
		displayOptions: { show: { operation: ['uploadVideo'], platform: ['youtube', '__manual_platform__'] } },
	},
	{
		displayName: 'Reddit First Comment (Override)',
		name: 'redditFirstComment',
		type: 'string',
		default: '',
		description: 'Optional override for Reddit first comment. If provided, overrides the generic First Comment for Reddit.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadText'], platform: ['reddit', '__manual_platform__'] } },
	},
	{
		displayName: 'Bluesky First Comment (Override)',
		name: 'blueskyFirstComment',
		type: 'string',
		default: '',
		description: 'Optional override for Bluesky first comment/reply. If provided, overrides the generic First Comment for Bluesky.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['bluesky', '__manual_platform__'] } },
	},
	{
		displayName: 'LinkedIn First Comment (Override)',
		name: 'linkedinFirstComment',
		type: 'string',
		default: '',
		description: 'Optional override for LinkedIn first comment. If provided, overrides the generic First Comment for LinkedIn.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument'], platform: ['linkedin', '__manual_platform__'] } },
	},
	{
		displayName: 'TikTok First Comment (Override)',
		name: 'tiktokFirstComment',
		type: 'string',
		default: '',
		description: 'Optional override for the TikTok first comment. If provided, overrides the generic First Comment for TikTok. The profile needs the "comments" capability (see the capabilities array returned by List Users); an account connected before that capability existed has to reconnect TikTok.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['tiktok', '__manual_platform__'] } },
	},

// Fields for Upload Photo(s)
	{
		displayName: 'Photos (Files or URLs)',
		name: 'photos',
		type: 'string',
		required: true,
		default: '',
		description: 'Provide photo files or URLs as a comma-separated list (e.g., data,https://example.com/image.jpg,otherImage). For files, enter the binary property name (e.g., data, myImage). For URLs, provide direct HTTP/HTTPS URLs.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos'],
			},
		},
	},

// Fields for Upload Video
	{
		displayName: 'Video (File or URL)',
		name: 'video',
		type: 'string',
		required: true,
		default: '',
		description: 'The video file to upload or a video URL. For files, enter the binary property name (e.g., data).',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
			},
		},
	},
// Fields for Upload Document
	{
		displayName: 'Document (File or URL)',
		name: 'document',
		type: 'string',
		required: true,
		default: '',
		description: 'The document file (PDF, PPT, PPTX, DOC, DOCX) to upload or a document URL. For files, enter the binary property name (e.g., data). Max 100MB, 300 pages.',
		displayOptions: {
			show: {
				operation: ['uploadDocument'],
			},
		},
	},
	{
		displayName: 'Document Description',
		name: 'documentDescription',
		type: 'string',
		default: '',
		description: 'Optional description/commentary for the LinkedIn document post',
		displayOptions: {
			show: {
				operation: ['uploadDocument'],
				platform: ['linkedin', '__manual_platform__'],
			},
		},
	},
	{
		displayName: 'Scheduled Date',
		name: 'scheduledDate',
		type: 'dateTime',
		default: '',
		description: 'Optional scheduling date/time. If set, the API will schedule the publication instead of posting immediately.',
		displayOptions: { show: { resource: ['uploads'], operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument'] } },
	},
	{
		displayName: "Timezone",
		name: "timezone",
		type: "string",
		default: "",
		placeholder: "Europe/Madrid",
		description: "Optional timezone for the scheduled date. If not provided, UTC is assumed.",
		displayOptions: { show: { resource: ["uploads"], operation: ["uploadPhotos","uploadVideo","uploadText","uploadDocument"] } },
	},
	{
		displayName: 'Add to Queue',
		name: 'addToQueue',
		type: 'boolean',
		default: false,
		description: 'Whether to add this post to your configured queue instead of posting immediately. The post will be automatically scheduled to your next available queue slot. Configure your queue settings in the Upload-Post dashboard.',
		displayOptions: { show: { resource: ['uploads'], operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument'] } },
	},
	{
		displayName: 'Max Posts Per Slot',
		name: 'maxPostsPerSlot',
		type: 'number',
		default: 0,
		description: 'Maximum number of posts allowed per queue slot. Overrides the profile setting. Set to 0 to use the profile default. Only used when Add to Queue is enabled.',
		displayOptions: { show: { resource: ['uploads'], operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument'], addToQueue: [true] } },
	},
	{
		displayName: 'Upload Asynchronously',
		name: 'uploadAsync',
		type: 'boolean',
		default: true,
		description: 'Whether to process the upload asynchronously and return immediately. Recommended: leaving this off holds the HTTP connection open, and if it exceeds the server\'s synchronous wait window the upload switches to asynchronous processing anyway. In that case, use the request_id with the Upload Status endpoint to check the upload status and result.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument']
			}
		},
	},
	{
		displayName: 'Idempotency Key',
		name: 'idempotencyKey',
		type: 'string',
		default: '',
		description: 'Key the API uses to collapse duplicate uploads within 24 hours: a second upload with the same key returns the first post instead of publishing. Leave empty to derive one from the execution, the node, its run (each pass of a loop is a new run), the item and a hash of the content (fields plus file names and sizes). Retry On Fail then sends the same key and cannot post twice, while every pass of a loop gets its own. If a field changes on every attempt (for example built from $now), a retry counts as a new post: set the key yourself. Set it also when you drive retries yourself.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument']
			}
		},
	},
	{
		displayName: 'Wait for Completion',
		name: 'waitForCompletion',
		type: 'boolean',
		default: true,
		description: 'Whether to perform best-effort sleeping between status checks within this node. Not guaranteed to finish; for reliable long polling use a separate Wait node plus Get Upload Status. A post that goes to approval (pending_approval: an Editor or Contributor of a team) returns right away: it is published only once the owner or an Admin approves it.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument']
			}
		},
	},
	{
		displayName: 'Poll Interval (Seconds)',
		name: 'pollInterval',
		type: 'number',
		default: 10,
		description: 'Sleep interval between status checks when waiting for completion',
		displayOptions: {
			show: {
				operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument'],
				waitForCompletion: [true]
			}
		},
	},
	{
		displayName: 'Timeout (Seconds)',
		name: 'pollTimeout',
		type: 'number',
		default: 600,
		description: 'Maximum time to sleep-and-check before giving up inside this node',
		displayOptions: {
			show: {
				operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument'],
				waitForCompletion: [true]
			}
		},
	},
	// Fields for Status & History
	{
		displayName: 'Request ID',
		name: 'requestId',
		type: 'string',
		required: true,
		default: '',
		description: 'The request_id returned by an async upload to query its status',
		displayOptions: {
			show: {
				operation: ['getStatus']
			}
		},
	},
	{
		displayName: 'Job ID',
		name: 'jobId',
		type: 'string',
		required: true,
		default: '',
		description: 'The job_id returned by a scheduled or queued post to query its status',
		displayOptions: {
			show: {
				operation: ['getJobStatus']
			}
		},
	},
	{
		displayName: 'Page',
		name: 'historyPage',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 1,
		description: 'Page number for pagination, from 1',
		displayOptions: {
			show: {
				operation: ['getHistory']
			}
		},
	},
	{
		displayName: 'Limit',
		name: 'historyLimit',
		type: 'options',
		options: [
			{ name: '10', value: 10 },
			{ name: '20', value: 20 },
			{ name: '50', value: 50 },
			{ name: '100', value: 100 },
		],
		default: 20,
		description: 'Items per page (the API accepts 10, 20, 50 or 100)',
		displayOptions: {
			show: {
				operation: ['getHistory']
			}
		},
	},
		// Scheduled Posts fields
		{
			displayName: 'Job ID',
			name: 'scheduleJobId',
			type: 'string',
			default: '',
			description: 'Scheduled job identifier',
			displayOptions: { show: { operation: ['cancelScheduled','editScheduled'] } },
		},
		// Analytics fields
		{
			displayName: 'Profile Username',
			name: 'analyticsProfileUsername',
			type: 'string',
			required: true,
			default: '',
			description: 'Profile username to fetch analytics for',
			displayOptions: { show: { operation: ['getAnalytics'] } },
		},
		{
			displayName: 'New Scheduled Date',
			name: 'newScheduledDate',
			type: 'dateTime',
			default: '',
			description: 'New scheduled date/time for the post',
			displayOptions: { show: { operation: ['editScheduled'] } },
		},
		{
			displayName: "New Timezone",
			name: "newTimezone",
			type: "string",
			default: "",
			placeholder: "Europe/Madrid",
			description: "New timezone for the scheduled date",
			displayOptions: { show: { operation: ["editScheduled"] } },
		},
		{
			displayName: 'Platforms',
			name: 'analyticsPlatforms',
			type: 'multiOptions',
			required: true,
			options: [
				{ name: 'Facebook', value: 'facebook' },
				{ name: 'Instagram', value: 'instagram' },
				{ name: 'LinkedIn', value: 'linkedin' },
				{ name: 'Pinterest', value: 'pinterest' },
				{ name: 'Reddit', value: 'reddit' },
				{ name: 'Telegram', value: 'telegram' },
				{ name: 'Threads', value: 'threads' },
				{ name: 'TikTok', value: 'tiktok' },
				{ name: 'X (Twitter)', value: 'x' },
				{ name: 'YouTube', value: 'youtube' },
			],
			default: [],
			description: 'Platforms to fetch analytics for. Telegram returns subscribers or members, reactions and active boosts (the Bot API has no views). Analytics are not available for Discord.',
			displayOptions: { show: { operation: ['getAnalytics'] } },
		},
		{
			displayName: 'Facebook Page ID',
			name: 'analyticsPageId',
			type: 'string',
			default: '',
			description: 'Required when Facebook is among the selected platforms',
			displayOptions: { show: { operation: ['getAnalytics'] } },
		},
		{
			displayName: 'LinkedIn Page URN',
			name: 'analyticsPageUrn',
			type: 'string',
			default: '',
			description: 'LinkedIn organization/company page (URN or numeric ID) to report on. LinkedIn analytics are only available for pages you administer — personal profiles are not supported. Leave empty to use the first administered page.',
			displayOptions: { show: { operation: ['getAnalytics'] } },
		},

	// Post analytics by request ID
	{
		displayName: 'Request ID',
		name: 'postAnalyticsRequestId',
		type: 'string',
		required: true,
		default: '',
		description: 'The request_id returned by the upload you want metrics for',
		displayOptions: { show: { operation: ['getPostAnalytics'] } },
	},
	{
		displayName: 'Platform',
		name: 'postAnalyticsPlatform',
		type: 'options',
		options: [
			{ name: 'All Platforms', value: '' },
			{ name: 'Facebook', value: 'facebook' },
			{ name: 'Instagram', value: 'instagram' },
			{ name: 'LinkedIn', value: 'linkedin' },
			{ name: 'Pinterest', value: 'pinterest' },
			{ name: 'Reddit', value: 'reddit' },
			{ name: 'Threads', value: 'threads' },
			{ name: 'TikTok', value: 'tiktok' },
			{ name: 'X (Twitter)', value: 'x' },
			{ name: 'YouTube', value: 'youtube' },
		],
		default: '',
		description: 'Restrict the result to a single platform',
		displayOptions: { show: { operation: ['getPostAnalytics'] } },
	},

	// Post analytics by native platform post ID
	{
		displayName: 'Platform Post ID',
		name: 'platformPostId',
		type: 'string',
		required: true,
		default: '',
		description: 'The post ID as assigned by the social platform itself',
		displayOptions: { show: { operation: ['getPostAnalyticsByPlatformId'] } },
	},
	{
		displayName: 'Platform',
		name: 'nativePostPlatform',
		type: 'options',
		required: true,
		options: [
			{ name: 'Facebook', value: 'facebook' },
			{ name: 'Instagram', value: 'instagram' },
			{ name: 'LinkedIn', value: 'linkedin' },
			{ name: 'Pinterest', value: 'pinterest' },
			{ name: 'Reddit', value: 'reddit' },
			{ name: 'Threads', value: 'threads' },
			{ name: 'TikTok', value: 'tiktok' },
			{ name: 'X (Twitter)', value: 'x' },
			{ name: 'YouTube', value: 'youtube' },
		],
		default: 'instagram',
		description: 'Platform the post lives on',
		displayOptions: { show: { operation: ['getPostAnalyticsByPlatformId'] } },
	},
	{
		displayName: 'Profile Username',
		name: 'nativePostProfileUsername',
		type: 'string',
		required: true,
		default: '',
		description: 'Upload-Post profile that owns the connected account',
		displayOptions: { show: { operation: ['getPostAnalyticsByPlatformId'] } },
	},

	// Cached post analytics (write-through cache, filled by live reads)
	{
		displayName: 'Profile Username',
		name: 'cachedAnalyticsProfileUsername',
		type: 'string',
		required: true,
		default: '',
		description: 'Profile username whose cached post metrics you want',
		displayOptions: { show: { operation: ['getCachedPostAnalytics'] } },
	},
	{
		displayName: 'Platform',
		name: 'cachedAnalyticsPlatform',
		type: 'options',
		options: [
			{ name: 'All Platforms', value: '' },
			{ name: 'Facebook', value: 'facebook' },
			{ name: 'Instagram', value: 'instagram' },
			{ name: 'LinkedIn', value: 'linkedin' },
			{ name: 'Pinterest', value: 'pinterest' },
			{ name: 'Reddit', value: 'reddit' },
			{ name: 'Threads', value: 'threads' },
			{ name: 'TikTok', value: 'tiktok' },
			{ name: 'YouTube', value: 'youtube' },
		],
		default: '',
		description: 'Restrict the result to a single platform. X (Twitter) is not available: the snapshot cache does not store it.',
		displayOptions: { show: { operation: ['getCachedPostAnalytics'] } },
	},
	{
		displayName: 'Limit',
		name: 'cachedAnalyticsLimit',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 200 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: { show: { operation: ['getCachedPostAnalytics'] } },
	},
	{
		displayName: 'Cursor',
		name: 'cachedAnalyticsCursor',
		type: 'string',
		default: '',
		description: 'Opaque pagination cursor. Pass the next_cursor returned by the previous call to fetch the following page.',
		displayOptions: { show: { operation: ['getCachedPostAnalytics'] } },
	},
	{
		displayName: 'Since',
		name: 'cachedAnalyticsSince',
		type: 'string',
		default: '',
		placeholder: 'YYYY-MM-DD',
		description: 'Start of the snapshot date range. Defaults to 30 days ago.',
		displayOptions: { show: { operation: ['getCachedPostAnalytics'] } },
	},
	{
		displayName: 'Until',
		name: 'cachedAnalyticsUntil',
		type: 'string',
		default: '',
		placeholder: 'YYYY-MM-DD',
		description: 'End of the snapshot date range. Defaults to today.',
		displayOptions: { show: { operation: ['getCachedPostAnalytics'] } },
	},

	// Total impressions
	{
		displayName: 'Profile Username',
		name: 'impressionsProfileUsername',
		type: 'string',
		required: true,
		default: '',
		description: 'Profile username to aggregate impressions for',
		displayOptions: { show: { operation: ['getTotalImpressions'] } },
	},
	{
		displayName: 'Period',
		name: 'impressionsPeriod',
		type: 'options',
		options: [
			{ name: 'Custom Range (Use Start/End Date)', value: '' },
			{ name: 'Last 3 Months', value: 'last_3months' },
			{ name: 'Last Day', value: 'last_day' },
			{ name: 'Last Month', value: 'last_month' },
			{ name: 'Last Week', value: 'last_week' },
			{ name: 'Last Year', value: 'last_year' },
		],
		default: '',
		description: 'Preset range. Leave on custom range to use Start and End Date instead. Defaults to the last 30 days when nothing is set.',
		displayOptions: { show: { operation: ['getTotalImpressions'] } },
	},
	{
		displayName: 'Start Date',
		name: 'impressionsStartDate',
		type: 'string',
		default: '',
		placeholder: 'YYYY-MM-DD',
		description: 'Start of a custom date range. Ignored when Period is set.',
		displayOptions: { show: { operation: ['getTotalImpressions'] } },
	},
	{
		displayName: 'End Date',
		name: 'impressionsEndDate',
		type: 'string',
		default: '',
		placeholder: 'YYYY-MM-DD',
		description: 'End of a custom date range. Ignored when Period is set.',
		displayOptions: { show: { operation: ['getTotalImpressions'] } },
	},
	{
		displayName: 'Platforms',
		name: 'impressionsPlatforms',
		type: 'multiOptions',
		options: [
			{ name: 'Facebook', value: 'facebook' },
			{ name: 'Instagram', value: 'instagram' },
			{ name: 'LinkedIn', value: 'linkedin' },
			{ name: 'Pinterest', value: 'pinterest' },
			{ name: 'Reddit', value: 'reddit' },
			{ name: 'Threads', value: 'threads' },
			{ name: 'TikTok', value: 'tiktok' },
			{ name: 'X (Twitter)', value: 'x' },
			{ name: 'YouTube', value: 'youtube' },
		],
		default: [],
		description: 'Restrict the aggregate to these platforms. Leave empty for all.',
		displayOptions: { show: { operation: ['getTotalImpressions'] } },
	},
	{
		displayName: 'Breakdown',
		name: 'impressionsBreakdown',
		type: 'boolean',
		default: false,
		description: 'Whether to return impressions broken down per platform instead of a single total',
		displayOptions: { show: { operation: ['getTotalImpressions'] } },
	},

	// Reddit detailed posts
	{
		displayName: 'Profile Username',
		name: 'redditProfileUsername',
		type: 'string',
		required: true,
		default: '',
		description: 'Profile username whose Reddit posts you want',
		displayOptions: { show: { operation: ['getRedditDetailedPosts'] } },
	},
	{
		displayName: 'User Identifier Name or ID',
		name: 'mediaUser',
		type: 'options',
		noDataExpression: true,
		required: true,
		default: '',
		description: 'Choose from your created profiles. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: { show: { operation: ['getMedia'] } },
	},
	{
		displayName: 'Platform',
		name: 'mediaPlatform',
		type: 'string',
		required: true,
		default: '',
		description: 'Network to list media from (e.g. linkedin, facebook, instagram, youtube)',
		displayOptions: { show: { operation: ['getMedia'] } },
	},
	{
		displayName: 'Page URN',
		name: 'mediaPageUrn',
		type: 'string',
		default: '',
		description: 'Optional LinkedIn page URN when listing page media',
		displayOptions: { show: { operation: ['getMedia'] } },
	},
	{
		displayName: 'Limit',
		name: 'mediaLimit',
		type: 'number',
		default: 0,
		description: 'Max items to return. 0 uses the API default.',
		displayOptions: { show: { operation: ['getMedia'] } },
	},
	{
		displayName: 'Cursor',
		name: 'mediaCursor',
		type: 'string',
		default: '',
		description: 'Pagination cursor from a previous Get Media response',
		displayOptions: { show: { operation: ['getMedia'] } },
	},
	{
		displayName: 'User Identifier Name or ID',
		name: 'linkedinResolveProfile',
		type: 'options',
		noDataExpression: true,
		required: true,
		default: '',
		description: 'Profile whose LinkedIn connection makes the lookup. Choose from your created profiles. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: { show: { operation: ['resolveLinkedinOrganization'] } },
	},
	{
		displayName: 'LinkedIn Page',
		name: 'linkedinResolveUrl',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'https://www.linkedin.com/company/linkedin/',
		description: 'Company, showcase or school Page URL, vanity name (with or without @), numeric ID or urn:li:organization:ID. Person profiles (/in/) cannot be resolved. Live lookups count against 60 per hour per account; cached Pages are free.',
		displayOptions: { show: { operation: ['resolveLinkedinOrganization'] } },
	},
	{
		displayName: 'User Identifier Name or ID',
		name: 'gbpLocationsProfile',
		type: 'options',
		noDataExpression: true,
		default: '',
		description: 'Profile whose Google Business locations to list. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: { show: { operation: ['getGoogleBusinessLocations'] } },
	},
	{
		displayName: 'User Identifier Name or ID',
		name: 'tiktokDiscoveryProfile',
		type: 'options',
		noDataExpression: true,
		required: true,
		default: '',
		description: 'TikTok-connected profile. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		typeOptions: { loadOptionsMethod: 'getUserProfiles' },
		displayOptions: { show: { operation: ['getTiktokTrendingMusic', 'searchTiktokMusic', 'getTiktokLocations', 'getTiktokSettings'] } },
	},
	{
		displayName: 'Query',
		name: 'tiktokMusicQuery',
		type: 'string',
		default: '',
		description: 'Search text for TikTok music',
		displayOptions: { show: { operation: ['searchTiktokMusic'] } },
	},
	{
		displayName: 'Query',
		name: 'tiktokLocationQuery',
		type: 'string',
		required: true,
		default: '',
		description: 'Search text for TikTok locations',
		displayOptions: { show: { operation: ['getTiktokLocations'] } },
	},
	{
		displayName: 'Genre',
		name: 'tiktokMusicGenre',
		type: 'string',
		default: '',
		description: 'Optional TikTok music genre filter',
		displayOptions: { show: { operation: ['getTiktokTrendingMusic', 'searchTiktokMusic'] } },
	},
	{
		displayName: 'Country Code',
		name: 'tiktokMusicCountryCode',
		type: 'string',
		default: '',
		description: 'Optional country code for TikTok music (e.g. US, ES)',
		displayOptions: { show: { operation: ['getTiktokTrendingMusic', 'searchTiktokMusic'] } },
	},
	{
		displayName: 'Limit',
		name: 'tiktokMusicLimit',
		type: 'number',
		default: 0,
		description: 'Max tracks to return on search. 0 uses the API default.',
		displayOptions: { show: { operation: ['searchTiktokMusic'] } },
	},

	// Create user
	{
		displayName: 'New User Identifier',
		name: 'newUser',
		type: 'string',
		required: true,
		default: '',
		description: 'Profile name to create. It must be new in the account (capitals ignored): a name already used answers 409 "Username already in use". With no profile left in the plan the API answers 403 PROFILE_LIMIT_REACHED.',
		displayOptions: {
			show: { operation: ['createUser'] }
		},
	},

	// Delete user
	{
		displayName: 'User to Delete',
		name: 'deleteUserId',
		type: 'string',
		required: true,
		default: '',
		description: 'Profile name to delete',
		displayOptions: {
			show: { operation: ['deleteUser'] }
		},
	},

	// Generate JWT
	{
		displayName: 'Redirect URL',
		name: 'redirectUrl',
		type: 'string',
		default: '',
		description: 'Optional URL to redirect the user after linking their social account',
		displayOptions: { show: { operation: ['generateJwt'] } },
	},
	{
		displayName: 'Logo Image URL',
		name: 'logoImage',
		type: 'string',
		default: '',
		description: 'Optional logo image URL to show on the linking page',
		displayOptions: { show: { operation: ['generateJwt'] } },
	},
	{
		displayName: 'Redirect Button Text',
		name: 'redirectButtonText',
		type: 'string',
		default: '',
		description: 'Optional text for the redirect button after linking (default: "Logout connection")',
		displayOptions: { show: { operation: ['generateJwt'] } },
	},
	{
		displayName: 'Platforms (Optional)',
		name: 'jwtPlatforms',
		type: 'multiOptions',
		options: [
			{ name: 'Bluesky', value: 'bluesky' },
			{ name: 'Dev.to', value: 'devto' },
			{ name: 'Discord', value: 'discord' },
			{ name: 'Facebook', value: 'facebook' },
			{ name: 'Google Business', value: 'google_business' },
			{ name: 'Hashnode', value: 'hashnode' },
			{ name: 'Instagram', value: 'instagram' },
			{ name: 'Lemmy', value: 'lemmy' },
			{ name: 'LinkedIn', value: 'linkedin' },
			{ name: 'Listmonk', value: 'listmonk' },
			{ name: 'Mastodon', value: 'mastodon' },
			{ name: 'Nostr', value: 'nostr' },
			{ name: 'Pinterest', value: 'pinterest' },
			{ name: 'Reddit', value: 'reddit' },
			{ name: 'Slack', value: 'slack' },
			{ name: 'Telegram', value: 'telegram' },
			{ name: 'Threads', value: 'threads' },
			{ name: 'TikTok', value: 'tiktok' },
			{ name: 'WhatsApp (Direct Messages Only)', value: 'whatsapp' },
			{ name: 'Whop', value: 'whop' },
			{ name: 'WordPress', value: 'wordpress' },
			{ name: 'X (Twitter)', value: 'x' },
			{ name: 'YouTube', value: 'youtube' },
		],
		default: [],
		description: 'Optional list of platforms to show for connection. Defaults to all supported platforms. WhatsApp connects a WhatsApp Business number for direct messages (it does not publish posts).',
		displayOptions: { show: { operation: ['generateJwt'] } },
	},
	{
		displayName: 'Show Calendar View',
		name: 'showCalendar',
		type: 'boolean',
		default: true,
		description: 'Whether to show the calendar view on the connection page',
		displayOptions: { show: { operation: ['generateJwt'] } },
	},
	{
		displayName: 'Read-Only Calendar',
		name: 'readonlyCalendar',
		type: 'boolean',
		default: false,
		description: 'Whether to show only a read-only calendar view (no editing, no account connection). Ideal for sharing with end clients.',
		displayOptions: { show: { operation: ['generateJwt'], showCalendar: [true] } },
	},
	{
		displayName: 'Connect Title',
		name: 'connectTitle',
		type: 'string',
		default: '',
		description: 'Optional custom title for the connection page',
		displayOptions: { show: { operation: ['generateJwt'] } },
	},
	{
		displayName: 'Connect Description',
		name: 'connectDescription',
		type: 'string',
		default: '',
		description: 'Optional custom description for the connection page',
		displayOptions: { show: { operation: ['generateJwt'] } },
	},
	{
		displayName: 'Language',
		name: 'language',
		type: 'options',
		default: '',
		description:
			'Force the connection page language for this profile. When set to Auto-Detect, the page detects the visitor browser language and falls back to English.',
		options: [
			{ name: 'Auto-Detect (Default)', value: '' },
			{ name: 'English', value: 'en' },
			{ name: 'French', value: 'fr' },
			{ name: 'German', value: 'de' },
			{ name: 'Polish', value: 'pl' },
			{ name: 'Portuguese', value: 'pt' },
			{ name: 'Spanish', value: 'es' },
			{ name: 'Turkish', value: 'tr' },
		],
		displayOptions: { show: { operation: ['generateJwt'] } },
	},
	{
		displayName: 'UI Labels',
		name: 'uiLabels',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true },
		placeholder: 'Add UI Label',
		default: {},
		description:
			'Override individual texts of the connection page, for white-label integrations. Each entry is an i18n dot-path key (for example connect.connectButton) plus the replacement string, and is sent as ui_labels. The API accepts at most 100 entries, keys matching ^[a-zA-Z0-9_.]+$ and values of up to 300 characters, and returns an error otherwise.',
		options: [
			{
				displayName: 'Label',
				name: 'label',
				values: [
					{
						displayName: 'Key',
						name: 'key',
						type: 'string',
						default: '',
						placeholder: 'connect.connectButton',
						description: 'I18n dot-path key of the connection page text to override',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Replacement text shown on the connection page',
					},
				],
			},
		],
		displayOptions: { show: { operation: ['generateJwt'] } },
	},

	// Validate JWT
	{
		displayName: 'JWT',
		name: 'jwtToken',
		type: 'string',
		typeOptions: { password: true },
		required: true,
		default: '',
		description: 'JWT to validate',
		displayOptions: { show: { operation: ['validateJwt'] } },
	},

	// Webhook delivery log
	{
		displayName: 'Event',
		name: 'webhookDeliveriesEvent',
		type: 'options',
		options: [
			{ name: 'Account Connected', value: 'social_account_connected' },
			{ name: 'Account Disconnected', value: 'social_account_disconnected' },
			{ name: 'All Events', value: '' },
			{ name: 'Comment Received', value: 'comment_received' },
			{ name: 'DM Received', value: 'dm_received' },
			{ name: 'Re-Auth Required', value: 'social_account_reauth_required' },
			{ name: 'Upload Completed', value: 'upload_completed' },
		],
		default: '',
		description: 'Only deliveries of this event',
		displayOptions: { show: { resource: ['users'], operation: ['listWebhookDeliveries'] } },
	},
	{
		displayName: 'Status',
		name: 'webhookDeliveriesStatus',
		type: 'options',
		options: [
			{ name: 'All Statuses', value: '' },
			{ name: 'Cancelled', value: 'cancelled', description: 'The webhook or the event subscription was removed' },
			{ name: 'Delivered', value: 'delivered' },
			{ name: 'Failed', value: 'failed', description: 'Gave up after 6 attempts, or refused with a 4xx' },
			{ name: 'Pending', value: 'pending', description: 'A retry is scheduled' },
		],
		default: '',
		description: 'Only deliveries in this state',
		displayOptions: { show: { resource: ['users'], operation: ['listWebhookDeliveries'] } },
	},
	{
		displayName: 'Request ID',
		name: 'webhookDeliveriesRequestId',
		type: 'string',
		default: '',
		description: 'Only the deliveries of one upload (request_id of the upload response)',
		displayOptions: { show: { resource: ['users'], operation: ['listWebhookDeliveries'] } },
	},
	{
		displayName: 'Job ID',
		name: 'webhookDeliveriesJobId',
		type: 'string',
		default: '',
		description: 'Only the deliveries of one scheduled or async job',
		displayOptions: { show: { resource: ['users'], operation: ['listWebhookDeliveries'] } },
	},
	{
		displayName: 'Profile Username',
		name: 'webhookDeliveriesProfile',
		type: 'string',
		default: '',
		description: 'Only the deliveries of that profile\'s webhook',
		displayOptions: { show: { resource: ['users'], operation: ['listWebhookDeliveries'] } },
	},
	{
		displayName: 'Page Size',
		name: 'webhookDeliveriesLimit',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 100 },
		default: 20,
		description: 'Deliveries per page, 1-100, newest first',
		displayOptions: { show: { resource: ['users'], operation: ['listWebhookDeliveries'] } },
	},
	{
		displayName: 'Page',
		name: 'webhookDeliveriesPage',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 50 },
		default: 1,
		description: 'Page number, 1-50. For older rows narrow the list with Status, Event or Request ID.',
		displayOptions: { show: { resource: ['users'], operation: ['listWebhookDeliveries'] } },
	},
	{
		displayName: 'Include Payload',
		name: 'webhookDeliveriesIncludePayload',
		type: 'boolean',
		default: false,
		description: 'Whether to include the exact body that was sent with each delivery (left out by default to keep the list light; Get Webhook Delivery always includes it)',
		displayOptions: { show: { resource: ['users'], operation: ['listWebhookDeliveries'] } },
	},
	{
		displayName: 'Delivery ID',
		name: 'webhookDeliveryId',
		type: 'string',
		required: true,
		default: '',
		description: 'The delivery_id from List Webhook Deliveries (the X-Upload-Post-Delivery header your endpoint received). Deliveries are kept for 7 days.',
		displayOptions: { show: { resource: ['users'], operation: ['getWebhookDelivery', 'redeliverWebhook'] } },
	},

	// Update Notification Preferences
	{
		displayName: 'Webhook Enabled',
		name: 'webhookEnabled',
		type: 'boolean',
		default: true,
		description: 'Whether to enable webhook notifications',
		displayOptions: { show: { operation: ['updateNotificationPrefs'] } },
	},
	{
		displayName: 'Webhook URL',
		name: 'webhookUrl',
		type: 'string',
		default: '',
		placeholder: 'https://your-server.com/webhook',
		description: 'URL to receive webhook POST requests',
		displayOptions: { show: { operation: ['updateNotificationPrefs'] } },
	},
	{
		displayName: 'Webhook Events',
		name: 'webhookEvents',
		type: 'multiOptions',
		options: [
			{ name: 'Account Connected', value: 'social_account.connected', description: 'When a social account is connected or reconnected' },
			{ name: 'Account Disconnected', value: 'social_account.disconnected', description: 'When a social account is disconnected' },
			{ name: 'Comment Received', value: 'comment_received', description: 'When a comment arrives on a connected Instagram, TikTok or LinkedIn Page account' },
			{ name: 'DM Received', value: 'dm_received', description: 'When a direct message arrives on a connected Instagram or Bluesky account (Bluesky is checked every 5 minutes)' },
			{ name: 'Re-Auth Required', value: 'social_account.reauth_required', description: 'When a social account needs re-authentication' },
			{ name: 'Upload Completed', value: 'upload_completed', description: 'When a post upload finishes (success or failure)' },
		],
		default: ['upload_completed', 'social_account.connected', 'social_account.disconnected', 'social_account.reauth_required'],
		description: 'Which webhook events to subscribe to',
		displayOptions: { show: { operation: ['updateNotificationPrefs'] } },
	},

	// Update User Preferences
	{
		displayName: 'Week Start Day',
		name: 'weekStartDay',
		type: 'options',
		options: [
			{ name: 'Sunday', value: '0' },
			{ name: 'Monday', value: '1' },
		],
		default: '0',
		description: 'Calendar week start day (0=Sunday, 1=Monday)',
		displayOptions: { show: { operation: ['updateUserPreferences'] } },
	},

// ----- LinkedIn Specific Parameters -----
	{
		displayName: 'LinkedIn Visibility',
		name: 'linkedinVisibility',
		type: 'options',
		options: [
			{ name: 'Public', value: 'PUBLIC' },
			{ name: 'Connections', value: 'CONNECTIONS'},
			{ name: 'Logged In', value: 'LOGGED_IN', displayOptions: { show: { operation: ['uploadVideo', 'uploadDocument'] } } },
			{ name: 'Container', value: 'CONTAINER', displayOptions: { show: { operation: ['uploadVideo', 'uploadDocument'] } } },
		],
		default: 'PUBLIC',
		description: 'Visibility for LinkedIn. For Photos, only PUBLIC is supported by API. For Video/Document, CONNECTIONS, PUBLIC, LOGGED_IN, CONTAINER. Not used for Upload Text.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadDocument'],
				platform: ['linkedin', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Target LinkedIn Page Name or ID',
		name: 'targetLinkedinPageId',
		type: 'options',
		noDataExpression: true,
		default: '',
		description: 'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		typeOptions: { loadOptionsMethod: 'getLinkedinPages', loadOptionsDependsOn: ['user'] },
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText', 'uploadDocument'],
				platform: ['linkedin', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'LinkedIn Page Name or ID (Manual Entry)',
		name: 'targetLinkedinPageIdManual',
		type: 'string',
		default: '',
		description: 'Provide the LinkedIn page identifier when it does not appear in the list',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText', 'uploadDocument'],
				platform: ['linkedin'],
				targetLinkedinPageId: [MANUAL_LINKEDIN_VALUE]
			}
		},
	},
	{
		displayName: 'LinkedIn Video Description',
		name: 'linkedinDescription',
		type: 'string',
		default: '',
		description: 'User commentary for LinkedIn Video. If not provided, Title is used. Not for Photos/Text.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['linkedin', '__manual_platform__']
			},
		},
	},

// ----- Facebook Specific Parameters ----- 
	{
		displayName: 'Facebook Page Name or ID',
		name: 'facebookPageId',
		type: 'options',
		noDataExpression: true,
		default: '',
		description: 'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		typeOptions: { loadOptionsMethod: 'getFacebookPages', loadOptionsDependsOn: ['user'] },
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText'],
				platform: ['facebook', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'Facebook Page Name or ID (Manual Entry)',
		name: 'facebookPageIdManual',
		type: 'string',
		default: '',
		description: 'Provide the Facebook page identifier when it does not appear in the list',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText'],
				platform: ['facebook'],
				facebookPageId: [MANUAL_FACEBOOK_VALUE]
			}
		},
	},
	{
		displayName: 'Facebook Link (Text)',
		name: 'facebookLink',
		type: 'string',
		default: '',
		description: 'URL to attach to the Facebook text post as a link preview. Only for Upload Text.',
		displayOptions: {
			show: {
				operation: ['uploadText'],
				platform: ['facebook', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Facebook Place ID',
		name: 'facebookPlaceId',
		type: 'string',
		default: '',
		description: 'Facebook place ID to tag',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['facebook', '__manual_platform__'] } },
	},
	{
		displayName: 'Facebook Alt Text',
		name: 'facebookAltText',
		type: 'string',
		default: '',
		description: 'Alt text for Facebook photos',
		displayOptions: { show: { operation: ['uploadPhotos'], platform: ['facebook', '__manual_platform__'] } },
	},
	{
		displayName: 'Facebook Is AI Generated',
		name: 'facebookIsAiGenerated',
		type: 'boolean',
		default: false,
		description: 'Whether to disclose the Facebook video as AI-generated',
		displayOptions: { show: { operation: ['uploadVideo'], platform: ['facebook', '__manual_platform__'] } },
	},
	{
		displayName: 'Facebook Call to Action',
		name: 'facebookCallToAction',
		type: 'string',
		default: '',
		description: 'JSON call-to-action object for a Facebook text post',
		displayOptions: { show: { operation: ['uploadText'], platform: ['facebook', '__manual_platform__'] } },
	},
	{
		displayName: 'LinkedIn Link (Text)',
		name: 'linkedinLink',
		type: 'string',
		default: '',
		description: 'URL to attach to the LinkedIn text post as a link preview card. LinkedIn will display a rich preview with the page title, description, and thumbnail. Only for Upload Text.',
		displayOptions: {
			show: {
				operation: ['uploadText'],
				platform: ['linkedin', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'LinkedIn Alt Text',
		name: 'linkedinAltText',
		type: 'string',
		default: '',
		description: 'Alt text for LinkedIn media',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['linkedin', '__manual_platform__'] } },
	},
	{
		displayName: 'LinkedIn Disable Reshare',
		name: 'linkedinDisableReshare',
		type: 'boolean',
		default: false,
		description: 'Whether to disable resharing of the LinkedIn post',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText','uploadDocument'], platform: ['linkedin', '__manual_platform__'] } },
	},
	{
		displayName: 'LinkedIn Link Title',
		name: 'linkedinLinkTitle',
		type: 'string',
		default: '',
		description: 'Override title of the LinkedIn link preview card',
		displayOptions: { show: { operation: ['uploadText'], platform: ['linkedin', '__manual_platform__'] } },
	},
	{
		displayName: 'LinkedIn Link Description',
		name: 'linkedinLinkDescription',
		type: 'string',
		default: '',
		description: 'Override description of the LinkedIn link preview card',
		displayOptions: { show: { operation: ['uploadText'], platform: ['linkedin', '__manual_platform__'] } },
	},
	{
		displayName: 'Bluesky Link (Text)',
		name: 'blueskyLink',
		type: 'string',
		default: '',
		description: 'URL to attach to the Bluesky text post as an external embed link preview card. Bluesky will display a rich preview with the page title, description, and thumbnail. Only for Upload Text.',
		displayOptions: {
			show: {
				operation: ['uploadText'],
				platform: ['bluesky', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Facebook Video Description',
		name: 'facebookVideoDescription',
		type: 'string',
		default: '',
		description: 'Description for Facebook Video. If not provided, Title is used. Not for Photos/Text.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['facebook', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Facebook Video State',
		name: 'facebookVideoState',
		type: 'options',
		options: [
			{ name: 'Published', value: 'PUBLISHED' },
			{ name: 'Draft', value: 'DRAFT' },
		],
		default: 'PUBLISHED',
		description: 'State for Facebook Video (DRAFT or PUBLISHED). Use Scheduled Date field for scheduling.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['facebook', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Facebook Media Type (Video)',
		name: 'facebookMediaType',
		type: 'options',
		options: [
			{ name: 'Reels', value: 'REELS' },
			{ name: 'Stories', value: 'STORIES' },
			{ name: 'Video (Normal Page Video)', value: 'VIDEO' },
		],
		default: 'REELS',
		description: 'Choose whether to post as Reels, Stories, or normal page Video for Facebook',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['facebook', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Facebook Reels Over 90 Seconds',
		name: 'facebookLongReel',
		type: 'options',
		options: [
			{ name: 'Publish Whole as Page Video', value: 'video' },
			{ name: 'Trim to 90 Seconds', value: 'trim' },
		],
		default: 'video',
		description: "What Facebook does with a Reel longer than 90 seconds (Meta's Reels limit). Publish Whole as Page Video posts it entire as a regular Page video, with a warning in the result (collaborators and the AI label are then ignored); Trim to 90 Seconds cuts it and keeps it a Reel.",
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['facebook', '__manual_platform__'],
				facebookMediaType: ['REELS'],
			},
		},
	},
	{
		displayName: 'Facebook Video Thumbnail URL',
		name: 'facebookThumbnailUrl',
		type: 'string',
		default: '',
		description: 'URL of a custom thumbnail image for normal page videos (only when Media Type is VIDEO)',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['facebook', '__manual_platform__'],
				facebookMediaType: ['VIDEO'],
			},
		},
	},
	{
		displayName: 'Facebook Media Type (Photo)',
		name: 'facebookMediaTypePhoto',
		type: 'options',
		options: [
			{ name: 'Posts (Feed)', value: 'POSTS' },
			{ name: 'Stories', value: 'STORIES' },
		],
		default: 'POSTS',
		description: 'Choose whether to post photos to Feed or Stories',
		displayOptions: {
			show: {
				operation: ['uploadPhotos'],
				platform: ['facebook', '__manual_platform__']
			},
		},
	},

// ----- TikTok Specific Parameters -----
	{
		displayName: 'TikTok Auto Add Music (Photo)',
		name: 'tiktokAutoAddMusic',
		type: 'boolean',
		default: false,
		description: 'Whether to auto add music to TikTok photos. Only for Upload Photos.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Disable Comment',
		name: 'tiktokDisableComment',
		type: 'boolean',
		default: false,
		description: 'Whether to disable comments on TikTok post. For Photos & Video.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Photo Cover Index',
		name: 'tiktokPhotoCoverIndex',
		type: 'number',
		default: 0,
		typeOptions: { minValue: 0 },
		description: 'Index (0-based) of photo to use as cover for TikTok photo post. Only for Upload Photos.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Photo Description',
		name: 'tiktokPhotoDescription',
		type: 'string',
		default: '',
		description: 'Description for TikTok photo post. If not provided, Title is used. Only for Upload Photos.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Brand Content Toggle (Photo)',
		name: 'brand_content_toggle',
		type: 'boolean',
		default: false,
		description: 'Whether to set as true for paid partnerships that promote third-party brands',
		displayOptions: {
			show: {
				operation: ['uploadPhotos'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Brand Organic Toggle (Photo)',
		name: 'brand_organic_toggle',
		type: 'boolean',
		default: false,
		description: 'Whether to set as true when promoting the creator\'s own business',
		displayOptions: {
			show: {
				operation: ['uploadPhotos'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Privacy Level (Video)',
		name: 'tiktokPrivacyLevel',
		type: 'options',
		options: [
			{ name: 'Account Default', value: '' },
			{ name: 'Follower of Creator', value: 'FOLLOWER_OF_CREATOR' },
			{ name: 'Mutual Follow Friends', value: 'MUTUAL_FOLLOW_FRIENDS' },
			{ name: 'Public to Everyone', value: 'PUBLIC_TO_EVERYONE' },
			{ name: 'Self Only', value: 'SELF_ONLY' },
		],
		default: '',
		description: 'Privacy setting for the TikTok video. TikTok decides per account which levels are available: a private account has no Public to Everyone, and asking for one the account does not have fails with tiktok_privacy_unavailable listing the allowed ones. Account Default sends nothing and lets TikTok apply the account\'s own setting, which is the only value guaranteed to work on every account. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Disable Duet (Video)',
		name: 'tiktokDisableDuet',
		type: 'boolean',
		default: false,
		description: 'Whether to disable duet for TikTok video. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Disable Stitch (Video)',
		name: 'tiktokDisableStitch',
		type: 'boolean',
		default: false,
		description: 'Whether to disable stitch for TikTok video. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Cover Timestamp (Ms, Video)',
		name: 'tiktokCoverTimestamp',
		type: 'number',
		default: 1000,
		description: 'Timestamp (ms) for video cover on TikTok. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Brand Content Toggle (Video)',
		name: 'brand_content_toggle',
		type: 'boolean',
		default: false,
		description: 'Whether to enable brand content toggle for paid partnerships that promote third-party brands',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Brand Organic Toggle (Video)',
		name: 'brand_organic_toggle',
		type: 'boolean',
		default: false,
		description: 'Whether to enable brand organic toggle when promoting the creator\'s own business',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'TikTok Is AIGC (Video)',
		name: 'tiktokIsAigc',
		type: 'boolean',
		default: false,
		description: 'Whether to indicate if content is AI-generated for TikTok video. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok Post Mode (Video)',
		name: 'tiktokPostMode',
		type: 'options',
		options: [
			{ name: 'Direct Post', value: 'DIRECT_POST' },
			{ name: 'Media Upload (Inbox)', value: 'MEDIA_UPLOAD' },
		],
		default: 'DIRECT_POST',
		description: 'Choose TikTok posting mode for video',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},

// ----- TikTok Capability-Gated Options -----
// Each of these depends on a capability declared by the TikTok connection
// (see the `capabilities` array on the TikTok account in the user-profiles
// response). When the connection lacks the capability the API ignores the
// field and returns a per-field warning, so the post still publishes. They
// are only sent when actually filled in, so leaving them at their defaults
// keeps the current behaviour.
	{
		displayName: 'TikTok Music ID',
		name: 'tiktokMusicId',
		type: 'string',
		default: '',
		description: 'Commercial Music Library track ID to add to the post: the ID field returned by the TikTok trending-music or music-search endpoint, not its commercial_music_id. To find a track by song or artist, call GET /api/uploadposts/tiktok/music/search from an HTTP Request node first. Works on video and photo posts alike, but a photo post takes the ID alone: the volume and trim options below are video-only. Needs the music capability on the TikTok connection (see capabilities in the user-profiles response); without it the field is ignored with a warning and the post still publishes. Leave empty to skip.',
		displayOptions: {
			show: {
				operation: ['uploadVideo', 'uploadPhotos'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok Music Volume',
		name: 'tiktokMusicVolume',
		type: 'number',
		default: 50,
		typeOptions: { minValue: 0, maxValue: 100 },
		description: 'Volume (0-100) of the Commercial Music Library track. Only sent when a TikTok Music ID is set.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok Music Start (Ms)',
		name: 'tiktokMusicStart',
		type: 'number',
		default: 0,
		typeOptions: { minValue: 0 },
		description: 'Start offset (ms) of the music track. Only sent when a TikTok Music ID is set and this is above 0.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok Music End (Ms)',
		name: 'tiktokMusicEnd',
		type: 'number',
		default: 0,
		typeOptions: { minValue: 0 },
		description: 'End offset (ms) of the music track. Only sent when a TikTok Music ID is set and this is above 0.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok Original Sound Volume',
		name: 'tiktokOriginalSoundVolume',
		type: 'number',
		default: 50,
		typeOptions: { minValue: 0, maxValue: 100 },
		description: 'Volume (0-100) of the original video audio when music is added. Only sent when a TikTok Music ID is set. Keep it above 0 so the original audio is not muted.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok Location ID',
		name: 'tiktokLocationId',
		type: 'string',
		default: '',
		description: 'Location ID to tag on the post (video or photos). Needs the location capability on the TikTok connection (see capabilities in the user-profiles response) and a TikTok Location Name — the tag is only sent when both are filled in. Without the capability the field is ignored with a warning and the post still publishes. Leave empty to skip.',
		displayOptions: {
			show: {
				operation: ['uploadVideo', 'uploadPhotos'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok Location Name',
		name: 'tiktokLocationName',
		type: 'string',
		default: '',
		description: 'Location name matching the TikTok Location ID. TikTok requires both together, so the location tag is only sent when this and the ID are both filled in.',
		displayOptions: {
			show: {
				operation: ['uploadVideo', 'uploadPhotos'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok Cover Image URL',
		name: 'tiktokCoverImageUrl',
		type: 'string',
		default: '',
		description: 'Custom cover image URL for the video. Needs the cover_image capability on the TikTok connection (see capabilities in the user-profiles response); without it the field is ignored with a warning and the post still publishes. Takes priority over TikTok Cover Timestamp.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok Is AI Generated',
		name: 'tiktokIsAiGenerated',
		type: 'boolean',
		default: false,
		description: 'Whether to disclose the post as AI-generated on TikTok. Works on video and photo posts. Only sent when enabled.',
		displayOptions: {
			show: {
				operation: ['uploadVideo', 'uploadPhotos'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok Upload to Draft',
		name: 'tiktokUploadToDraft',
		type: 'boolean',
		default: false,
		description: 'Whether to send the video to TikTok drafts instead of publishing it. Needs the draft capability on the TikTok connection (see capabilities in the user-profiles response); without it the field is ignored with a warning and the post still publishes. When enabled TikTok ignores the rest of the post settings.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok Ads Only',
		name: 'tiktokIsAdsOnly',
		type: 'boolean',
		default: false,
		description: 'Whether to mark the TikTok video as ads-only',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'TikTok TTO Invite Link',
		name: 'tiktokTtoInviteLink',
		type: 'string',
		default: '',
		description: 'TikTok One invite link for branded content',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['tiktok', '__manual_platform__']
			}
		},
	},

// ----- Instagram Specific Parameters -----
	{
		displayName: 'Instagram Media Type',
		name: 'instagramMediaType',
		type: 'options',
		options: [
			{ name: 'Image (Feed - Photo)', value: 'IMAGE', displayOptions: {show: {operation: ['uploadPhotos']}} },
			{ name: 'Stories (Photo/Video)', value: 'STORIES' },
			{ name: 'Reels (Video)', value: 'REELS', displayOptions: {show: {operation: ['uploadVideo']}} },
		],
		default: 'IMAGE',
		description: 'Type of media for Instagram. IMAGE/STORIES for Photos. REELS/STORIES for Video.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo'],
				platform: ['instagram', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Instagram Reel Type',
		name: 'instagramShareMode',
		type: 'options',
		options: [
			{ name: 'Regular Reel', value: 'CUSTOM' },
			{ name: 'Trial Reel (Auto-Share If Liked)', value: 'TRIAL_REELS_SHARE_TO_FOLLOWERS_IF_LIKED' },
			{ name: 'Trial Reel (Don\'t Auto-Share)', value: 'TRIAL_REELS_DONT_SHARE_TO_FOLLOWERS' },
		],
		default: 'CUSTOM',
		description: 'Choose posting mode. Trial Reels are shown to non-followers first to test content performance before sharing with followers.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['instagram', '__manual_platform__'],
				instagramMediaType: ['REELS'],
			},
		},
	},
	{
		displayName: 'Instagram Share to Feed (Video)',
		name: 'instagramShareToFeed',
		type: 'boolean',
		default: true,
		description: 'Whether to share Instagram video (Reel/Story) to feed. Only for Upload Video with Regular Reels.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['instagram', '__manual_platform__'],
				instagramShareMode: ['CUSTOM'],
			},
		},
	},
	{
		displayName: 'Instagram Collaborators',
		name: 'instagramCollaborators',
		type: 'string',
		default: '',
		description: 'Comma-separated collaborator usernames for Instagram. Sent as a string.',
		displayOptions: { show: { operation: ['uploadVideo', 'uploadPhotos'],
				platform: ['instagram', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Instagram Cover URL or Binary (Video)',
		name: 'instagramCoverUrl',
		type: 'string',
		default: '',
		description: 'URL or binary property name for custom video cover on Instagram. Binary images are uploaded and converted to a public URL automatically. JPEG, ≤ 8MB.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['instagram', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Instagram Audio Name (Video)',
		name: 'instagramAudioName',
		type: 'string',
		default: '',
		description: 'Name of the audio track for Instagram video. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['instagram', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Instagram User Tags',
		name: 'instagramUserTags',
		type: 'string',
		default: '',
		description: 'Comma-separated user tags for Instagram. Sent as a string.',
		displayOptions: { show: { operation: ['uploadVideo', 'uploadPhotos'],
				platform: ['instagram', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Instagram Location ID',
		name: 'instagramLocationId',
		type: 'string',
		default: '',
		displayOptions: { show: { operation: ['uploadVideo', 'uploadPhotos'],
				platform: ['instagram', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Instagram Thumb Offset (Video)',
		name: 'instagramThumbOffset',
		type: 'string',
		default: '',
		description: 'Timestamp offset for video thumbnail on Instagram. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['instagram', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'Instagram Alt Text',
		name: 'instagramAltText',
		type: 'string',
		default: '',
		description: 'Alt text for Instagram photos',
		displayOptions: { show: { operation: ['uploadPhotos'], platform: ['instagram', '__manual_platform__'] } },
	},

// ----- Threads Specific Parameters -----
	{
		displayName: 'Threads Long Text as Single Post',
		name: 'threadsLongTextAsPost',
		type: 'boolean',
		default: false,
		description: 'Whether long text is published as a single post. If false (default), a thread is created if the text exceeds 500 characters.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['threads', '__manual_platform__'] } },
	},
	{
		displayName: 'Threads Thread Media Layout',
		name: 'threadsThreadMediaLayout',
		type: 'string',
		default: '',
		description: 'Comma-separated list of how many media items to include in each Threads post. Each value must be 1-10, and the total must equal the number of files. Example: \'5,5\' splits 10 items into 2 posts with 5 each.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos'],
				platform: ['threads', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Threads Topic Tag',
		name: 'threadsTopicTag',
		type: 'string',
		default: '',
		description: 'A topic tag for the Threads post (1-50 characters, no periods or ampersands). Helps increase reach on Threads.',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['threads', '__manual_platform__'] } },
	},
	{
		displayName: 'Threads Reply Control',
		name: 'threadsReplyControl',
		type: 'string',
		default: '',
		description: 'Who can reply to the Threads post',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['threads', '__manual_platform__'] } },
	},
	{
		displayName: 'Threads Alt Text',
		name: 'threadsAltText',
		type: 'string',
		default: '',
		description: 'Alt text for Threads media',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['threads', '__manual_platform__'] } },
	},
	{
		displayName: 'Threads Reply To ID',
		name: 'threadsReplyToId',
		type: 'string',
		default: '',
		description: 'Threads post ID to reply to',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['threads', '__manual_platform__'] } },
	},
	{
		displayName: 'Threads Quote Post ID',
		name: 'threadsQuotePostId',
		type: 'string',
		default: '',
		description: 'Threads post ID to quote',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['threads', '__manual_platform__'] } },
	},
	{
		displayName: 'Threads Link Attachment',
		name: 'threadsLinkAttachment',
		type: 'string',
		default: '',
		description: 'URL to attach to a Threads text post',
		displayOptions: { show: { operation: ['uploadText'], platform: ['threads', '__manual_platform__'] } },
	},
	{
		displayName: 'Threads Poll Options',
		name: 'threadsPollOptions',
		type: 'string',
		default: '',
		description: 'Comma-separated poll options for a Threads post',
		displayOptions: { show: { operation: ['uploadText'], platform: ['threads', '__manual_platform__'] } },
	},

// ----- Google Business Specific Parameters -----
	{
		displayName: 'Google Business Location ID',
		name: 'gbpLocationId',
		type: 'string',
		default: '',
		description: 'Location ID for accounts with multiple Google Business Profile locations (e.g., accounts/123/locations/456). If omitted, uses the default connected location.',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'] } },
	},
	{
		displayName: 'Google Business Post Type',
		name: 'gbpTopicType',
		type: 'options',
		options: [
			{ name: 'Standard', value: 'STANDARD' },
			{ name: 'Event', value: 'EVENT' },
			{ name: 'Offer', value: 'OFFER' },
		],
		default: 'STANDARD',
		description: 'Kind of Google Business post to publish',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'] } },
	},
	{
		displayName: 'Google Business Media URL',
		name: 'gbpMediaUrl',
		type: 'string',
		default: '',
		description: 'URL of the media attached to the Google Business post',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'] } },
	},
	{
		displayName: 'Google Business Media Format',
		name: 'gbpMediaFormat',
		type: 'options',
		options: [
			{ name: 'Not Set', value: '' },
			{ name: 'Photo', value: 'PHOTO' },
			{ name: 'Video', value: 'VIDEO' },
		],
		default: '',
		description: 'Format of the attached media',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'] } },
	},
	{
		displayName: 'Google Business Publish As',
		name: 'gbpPostType',
		type: 'options',
		options: [
			{ name: 'Gallery', value: 'GALLERY' },
			{ name: 'Local Post (Default)', value: '' },
			{ name: 'Media', value: 'MEDIA' },
			{ name: 'Photo', value: 'PHOTO' },
		],
		default: '',
		description:
			'Where the upload lands on the Google Business Profile. Local Post keeps the default behaviour and creates a post on the timeline. Media, Photo and Gallery all publish the image to the location Media/Gallery tab instead, without creating a Local Post.',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'] } },
	},
	{
		displayName: 'Google Business Media Category',
		name: 'gbpMediaCategory',
		type: 'options',
		options: [
			{ name: 'Additional', value: 'ADDITIONAL' },
			{ name: 'At Work', value: 'AT_WORK' },
			{ name: 'Common Area', value: 'COMMON_AREA' },
			{ name: 'Cover', value: 'COVER' },
			{ name: 'Exterior', value: 'EXTERIOR' },
			{ name: 'Food and Drink', value: 'FOOD_AND_DRINK' },
			{ name: 'Interior', value: 'INTERIOR' },
			{ name: 'Logo', value: 'LOGO' },
			{ name: 'Menu', value: 'MENU' },
			{ name: 'Product', value: 'PRODUCT' },
			{ name: 'Profile', value: 'PROFILE' },
			{ name: 'Rooms', value: 'ROOMS' },
			{ name: 'Teams', value: 'TEAMS' },
		],
		default: 'ADDITIONAL',
		description: 'Category the photo is filed under in the Media/Gallery tab. Only used when Publish As is Media, Photo or Gallery.',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'], gbpPostType: ['GALLERY', 'MEDIA', 'PHOTO'] } },
	},
	{
		displayName: 'Google Business Call to Action',
		name: 'gbpCtaType',
		type: 'options',
		options: [
			{ name: 'Book', value: 'BOOK' },
			{ name: 'Call', value: 'CALL' },
			{ name: 'Learn More', value: 'LEARN_MORE' },
			{ name: 'None', value: '' },
			{ name: 'Order', value: 'ORDER' },
			{ name: 'Shop', value: 'SHOP' },
			{ name: 'Sign Up', value: 'SIGN_UP' },
		],
		default: '',
		description: 'Button shown under the Google Business post',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'] } },
	},
	{
		displayName: 'Google Business Call to Action URL',
		name: 'gbpCtaUrl',
		type: 'string',
		default: '',
		description: 'URL the call-to-action button opens',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'] } },
	},
	{
		displayName: 'Google Business Event Title',
		name: 'gbpEventTitle',
		type: 'string',
		default: '',
		description: 'Title of the event',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'], gbpTopicType: ['EVENT'] } },
	},
	{
		displayName: 'Google Business Event Start Date',
		name: 'gbpEventStartDate',
		type: 'string',
		default: '',
		placeholder: 'YYYY-MM-DD',
		description: 'Date the event starts',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'], gbpTopicType: ['EVENT'] } },
	},
	{
		displayName: 'Google Business Event Start Time',
		name: 'gbpEventStartTime',
		type: 'string',
		default: '',
		placeholder: 'HH:MM',
		description: 'Time the event starts',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'], gbpTopicType: ['EVENT'] } },
	},
	{
		displayName: 'Google Business Event End Date',
		name: 'gbpEventEndDate',
		type: 'string',
		default: '',
		placeholder: 'YYYY-MM-DD',
		description: 'Date the event ends',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'], gbpTopicType: ['EVENT'] } },
	},
	{
		displayName: 'Google Business Event End Time',
		name: 'gbpEventEndTime',
		type: 'string',
		default: '',
		placeholder: 'HH:MM',
		description: 'Time the event ends',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'], gbpTopicType: ['EVENT'] } },
	},
	{
		displayName: 'Google Business Offer Coupon',
		name: 'gbpOfferCoupon',
		type: 'string',
		default: '',
		description: 'Coupon code for the offer',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'], gbpTopicType: ['OFFER'] } },
	},
	{
		displayName: 'Google Business Offer Redeem URL',
		name: 'gbpOfferRedeemUrl',
		type: 'string',
		default: '',
		description: 'URL where the offer is redeemed',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'], gbpTopicType: ['OFFER'] } },
	},
	{
		displayName: 'Google Business Offer Terms',
		name: 'gbpOfferTerms',
		type: 'string',
		default: '',
		description: 'Terms and conditions of the offer',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'], gbpTopicType: ['OFFER'] } },
	},
	{
		displayName: 'Google Business Language Code',
		name: 'gbpLanguageCode',
		type: 'string',
		default: '',
		description: 'Language code for the Google Business post (e.g. en, es)',
		displayOptions: { show: { operation: ['uploadPhotos', 'uploadVideo', 'uploadText'], platform: ['google_business', '__manual_platform__'] } },
	},

	{
		displayName: 'Bluesky Gallery',
		name: 'blueskyGallery',
		type: 'boolean',
		default: false,
		description: 'Whether to publish up to 10 images as a Bluesky gallery (app.bsky.embed.gallery). Without it Bluesky takes the first 4 images; with more than 10 the first 10 are published and the response carries a warning.',
		displayOptions: { show: { operation: ['uploadPhotos'], platform: ['bluesky', '__manual_platform__'] } },
	},
	{
		displayName: 'Bluesky Alt Text',
		name: 'blueskyAltText',
		type: 'string',
		default: '',
		description: 'Alt text for Bluesky images',
		displayOptions: { show: { operation: ['uploadPhotos'], platform: ['bluesky', '__manual_platform__'] } },
	},
	{
		displayName: 'Bluesky Languages',
		name: 'blueskyLangs',
		type: 'string',
		default: '',
		description: 'Comma-separated language codes for the Bluesky post (e.g. en, es)',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['bluesky', '__manual_platform__'] } },
	},
	{
		displayName: 'Bluesky Labels',
		name: 'blueskyLabels',
		type: 'string',
		default: '',
		description: 'Content labels for the Bluesky post',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['bluesky', '__manual_platform__'] } },
	},
	{
		displayName: 'Bluesky Threadgate',
		name: 'blueskyThreadgate',
		type: 'string',
		default: '',
		description: 'Who can reply (threadgate) on Bluesky',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['bluesky', '__manual_platform__'] } },
	},
	{
		displayName: 'Bluesky Quote URI',
		name: 'blueskyQuoteUri',
		type: 'string',
		default: '',
		description: 'AT-URI or URL of a Bluesky post to quote',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['bluesky', '__manual_platform__'] } },
	},

	{
		displayName: 'Discord Thread ID',
		name: 'discordThreadId',
		type: 'string',
		default: '',
		description: 'Existing Discord thread ID to post into',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['discord', '__manual_platform__'] } },
	},
	{
		displayName: 'Discord Thread Name',
		name: 'discordThreadName',
		type: 'string',
		default: '',
		description: 'Name of a new Discord thread to create with this post',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['discord', '__manual_platform__'] } },
	},
	{
		displayName: 'Discord Username',
		name: 'discordUsername',
		type: 'string',
		default: '',
		description: 'Webhook username override',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['discord', '__manual_platform__'] } },
	},
	{
		displayName: 'Discord Avatar URL',
		name: 'discordAvatarUrl',
		type: 'string',
		default: '',
		description: 'Webhook avatar URL override',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['discord', '__manual_platform__'] } },
	},
	{
		displayName: 'Discord Embeds',
		name: 'discordEmbeds',
		type: 'string',
		default: '',
		description: 'JSON array of Discord embeds',
		displayOptions: { show: { operation: ['uploadText'], platform: ['discord', '__manual_platform__'] } },
	},
	{
		displayName: 'Discord Alt Text',
		name: 'discordAltText',
		type: 'string',
		default: '',
		description: 'Alt text for Discord attachments',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['discord', '__manual_platform__'] } },
	},
	{
		displayName: 'Discord TTS',
		name: 'discordTts',
		type: 'boolean',
		default: false,
		description: 'Whether to send the Discord message as text-to-speech',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['discord', '__manual_platform__'] } },
	},

	{
		displayName: 'Telegram Parse Mode',
		name: 'telegramParseMode',
		type: 'options',
		options: [
			{ name: 'HTML', value: 'HTML' },
			{ name: 'Markdown', value: 'Markdown' },
			{ name: 'MarkdownV2', value: 'MarkdownV2' },
			{ name: 'None', value: '' },
		],
		default: '',
		description: 'How Telegram should parse the caption',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['telegram', '__manual_platform__'] } },
	},
	{
		displayName: 'Telegram Message Thread ID',
		name: 'telegramMessageThreadId',
		type: 'string',
		default: '',
		description: 'Forum topic thread ID',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['telegram', '__manual_platform__'] } },
	},
	{
		displayName: 'Telegram Disable Notification',
		name: 'telegramDisableNotification',
		type: 'boolean',
		default: false,
		description: 'Whether to send the Telegram message silently',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['telegram', '__manual_platform__'] } },
	},
	{
		displayName: 'Telegram Protect Content',
		name: 'telegramProtectContent',
		type: 'boolean',
		default: false,
		description: 'Whether to forbid forwarding and saving of the Telegram message',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['telegram', '__manual_platform__'] } },
	},
	{
		displayName: 'Telegram Has Spoiler',
		name: 'telegramHasSpoiler',
		type: 'boolean',
		default: false,
		description: 'Whether to mark Telegram media as a spoiler',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['telegram', '__manual_platform__'] } },
	},
	{
		displayName: 'Telegram As Document',
		name: 'telegramAsDocument',
		type: 'boolean',
		default: false,
		description: 'Whether to send the file as a document instead of media',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['telegram', '__manual_platform__'] } },
	},

	{
		displayName: 'Mastodon Visibility',
		name: 'mastodonVisibility',
		type: 'options',
		options: [
			{ name: 'Account Default', value: '' },
			{ name: 'Direct', value: 'direct' },
			{ name: 'Private', value: 'private' },
			{ name: 'Public', value: 'public' },
			{ name: 'Unlisted', value: 'unlisted' },
		],
		default: '',
		description: 'Mastodon post visibility',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['mastodon', '__manual_platform__'] } },
	},
	{
		displayName: 'Mastodon Sensitive',
		name: 'mastodonSensitive',
		type: 'boolean',
		default: false,
		description: 'Whether to mark the Mastodon post as sensitive',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['mastodon', '__manual_platform__'] } },
	},
	{
		displayName: 'Mastodon Spoiler Text',
		name: 'mastodonSpoilerText',
		type: 'string',
		default: '',
		description: 'Content warning shown before the Mastodon post',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['mastodon', '__manual_platform__'] } },
	},
	{
		displayName: 'Mastodon Language',
		name: 'mastodonLanguage',
		type: 'string',
		default: '',
		description: 'ISO language code for the Mastodon post',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['mastodon', '__manual_platform__'] } },
	},
	{
		displayName: 'Mastodon Alt Text',
		name: 'mastodonAltText',
		type: 'string',
		default: '',
		description: 'Alt text for Mastodon media',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['mastodon', '__manual_platform__'] } },
	},
	{
		displayName: 'Mastodon Poll Options',
		name: 'mastodonPollOptions',
		type: 'string',
		default: '',
		description: 'Comma-separated poll options for a Mastodon text post',
		displayOptions: { show: { operation: ['uploadText'], platform: ['mastodon', '__manual_platform__'] } },
	},
	{
		displayName: 'Mastodon Poll Expires In',
		name: 'mastodonPollExpiresIn',
		type: 'number',
		default: 0,
		description: 'Poll duration in seconds. 0 means no poll expiry override.',
		displayOptions: { show: { operation: ['uploadText'], platform: ['mastodon', '__manual_platform__'] } },
	},
	{
		displayName: 'Mastodon Poll Multiple',
		name: 'mastodonPollMultiple',
		type: 'boolean',
		default: false,
		description: 'Whether the Mastodon poll allows multiple choices',
		displayOptions: { show: { operation: ['uploadText'], platform: ['mastodon', '__manual_platform__'] } },
	},

	{
		displayName: 'WordPress Status',
		name: 'wordpressStatus',
		type: 'options',
		options: [
			{ name: 'Draft', value: 'draft' },
			{ name: 'Not Set', value: '' },
			{ name: 'Pending', value: 'pending' },
			{ name: 'Private', value: 'private' },
			{ name: 'Publish', value: 'publish' },
		],
		default: '',
		description: 'WordPress post status',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['wordpress', '__manual_platform__'] } },
	},
	{
		displayName: 'WordPress Date',
		name: 'wordpressDate',
		type: 'string',
		default: '',
		description: 'WordPress publication date (ISO-8601)',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['wordpress', '__manual_platform__'] } },
	},
	{
		displayName: 'WordPress Categories',
		name: 'wordpressCategories',
		type: 'string',
		default: '',
		description: 'Comma-separated WordPress category IDs or names',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['wordpress', '__manual_platform__'] } },
	},
	{
		displayName: 'WordPress Tags',
		name: 'wordpressTags',
		type: 'string',
		default: '',
		description: 'Comma-separated WordPress tags',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['wordpress', '__manual_platform__'] } },
	},
	{
		displayName: 'WordPress Excerpt',
		name: 'wordpressExcerpt',
		type: 'string',
		default: '',
		description: 'Short excerpt shown on WordPress archive pages',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['wordpress', '__manual_platform__'] } },
	},
	{
		displayName: 'WordPress Slug',
		name: 'wordpressSlug',
		type: 'string',
		default: '',
		description: 'WordPress post slug',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['wordpress', '__manual_platform__'] } },
	},
	{
		displayName: 'WordPress Alt Text',
		name: 'wordpressAltText',
		type: 'string',
		default: '',
		description: 'Alt text for WordPress media',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo'], platform: ['wordpress', '__manual_platform__'] } },
	},

	{
		displayName: 'Lemmy Community',
		name: 'lemmyCommunity',
		type: 'string',
		default: '',
		description: 'Lemmy community name or ID',
		displayOptions: { show: { operation: ['uploadPhotos','uploadText'], platform: ['lemmy', '__manual_platform__'] } },
	},
	{
		displayName: 'Lemmy URL',
		name: 'lemmyUrl',
		type: 'string',
		default: '',
		description: 'Optional link URL for a Lemmy post',
		displayOptions: { show: { operation: ['uploadText'], platform: ['lemmy', '__manual_platform__'] } },
	},
	{
		displayName: 'Lemmy NSFW',
		name: 'lemmyNsfw',
		type: 'boolean',
		default: false,
		description: 'Whether to mark the Lemmy post as NSFW',
		displayOptions: { show: { operation: ['uploadPhotos','uploadText'], platform: ['lemmy', '__manual_platform__'] } },
	},
	{
		displayName: 'Lemmy Alt Text',
		name: 'lemmyAltText',
		type: 'string',
		default: '',
		description: 'Alt text for Lemmy images',
		displayOptions: { show: { operation: ['uploadPhotos'], platform: ['lemmy', '__manual_platform__'] } },
	},

	{
		displayName: 'Slack Markdown',
		name: 'slackMarkdown',
		type: 'boolean',
		default: false,
		description: 'Whether to send the Slack message as markdown',
		displayOptions: { show: { operation: ['uploadText'], platform: ['slack', '__manual_platform__'] } },
	},
	{
		displayName: 'Slack Blocks',
		name: 'slackBlocks',
		type: 'string',
		default: '',
		description: 'JSON Slack Block Kit payload',
		displayOptions: { show: { operation: ['uploadText'], platform: ['slack', '__manual_platform__'] } },
	},
	{
		displayName: 'Slack Mrkdwn',
		name: 'slackMrkdwn',
		type: 'boolean',
		default: false,
		description: 'Whether to enable Slack mrkdwn formatting',
		displayOptions: { show: { operation: ['uploadText'], platform: ['slack', '__manual_platform__'] } },
	},

	{
		displayName: 'Nostr Kind',
		name: 'nostrKind',
		type: 'string',
		default: '',
		description: 'Nostr event kind. Leave empty for a short note.',
		displayOptions: { show: { operation: ['uploadText'], platform: ['nostr', '__manual_platform__'] } },
	},
	{
		displayName: 'Nostr Long Form',
		name: 'nostrLongForm',
		type: 'boolean',
		default: false,
		description: 'Whether to publish as a Nostr long-form article',
		displayOptions: { show: { operation: ['uploadText'], platform: ['nostr', '__manual_platform__'] } },
	},

	{
		displayName: 'Dev.to Tags',
		name: 'devtoTags',
		type: 'string',
		default: '',
		description: 'Comma-separated Dev.to tags',
		displayOptions: { show: { operation: ['uploadText'], platform: ['devto', '__manual_platform__'] } },
	},
	{
		displayName: 'Dev.to Canonical URL',
		name: 'devtoCanonicalUrl',
		type: 'string',
		default: '',
		description: 'Canonical URL if the article was originally published elsewhere',
		displayOptions: { show: { operation: ['uploadText'], platform: ['devto', '__manual_platform__'] } },
	},
	{
		displayName: 'Dev.to Description',
		name: 'devtoDescription',
		type: 'string',
		default: '',
		description: 'Dev.to article description / subtitle',
		displayOptions: { show: { operation: ['uploadText'], platform: ['devto', '__manual_platform__'] } },
	},
	{
		displayName: 'Dev.to Main Image',
		name: 'devtoMainImage',
		type: 'string',
		default: '',
		description: 'Cover image URL for the Dev.to article',
		displayOptions: { show: { operation: ['uploadText'], platform: ['devto', '__manual_platform__'] } },
	},
	{
		displayName: 'Dev.to Series',
		name: 'devtoSeries',
		type: 'string',
		default: '',
		description: 'Dev.to series name',
		displayOptions: { show: { operation: ['uploadText'], platform: ['devto', '__manual_platform__'] } },
	},
	{
		displayName: 'Dev.to Published',
		name: 'devtoPublished',
		type: 'boolean',
		default: false,
		description: 'Whether to publish the Dev.to article immediately instead of saving it as a draft',
		displayOptions: { show: { operation: ['uploadText'], platform: ['devto', '__manual_platform__'] } },
	},

	{
		displayName: 'Hashnode Tags',
		name: 'hashnodeTags',
		type: 'string',
		default: '',
		description: 'Comma-separated Hashnode tags',
		displayOptions: { show: { operation: ['uploadText'], platform: ['hashnode', '__manual_platform__'] } },
	},
	{
		displayName: 'Hashnode Subtitle',
		name: 'hashnodeSubtitle',
		type: 'string',
		default: '',
		description: 'Hashnode article subtitle',
		displayOptions: { show: { operation: ['uploadText'], platform: ['hashnode', '__manual_platform__'] } },
	},
	{
		displayName: 'Hashnode Cover Image URL',
		name: 'hashnodeCoverImageUrl',
		type: 'string',
		default: '',
		description: 'Cover image URL for the Hashnode article',
		displayOptions: { show: { operation: ['uploadText'], platform: ['hashnode', '__manual_platform__'] } },
	},
	{
		displayName: 'Hashnode Body',
		name: 'hashnodeBody',
		type: 'string',
		default: '',
		description: 'Markdown body of the Hashnode article. The title field is used as the article title.',
		typeOptions: { rows: 6 },
		displayOptions: { show: { operation: ['uploadText'], platform: ['hashnode', '__manual_platform__'] } },
	},
	{
		displayName: 'Hashnode Draft',
		name: 'hashnodeDraft',
		type: 'boolean',
		default: false,
		description: 'Whether to save the Hashnode article as a draft',
		displayOptions: { show: { operation: ['uploadText'], platform: ['hashnode', '__manual_platform__'] } },
	},

	{
		displayName: 'Whop Body',
		name: 'whopBody',
		type: 'string',
		default: '',
		description: 'Whop post body',
		typeOptions: { rows: 4 },
		displayOptions: { show: { operation: ['uploadText'], platform: ['whop', '__manual_platform__'] } },
	},
	{
		displayName: 'Whop Pinned',
		name: 'whopPinned',
		type: 'boolean',
		default: false,
		description: 'Whether to pin the Whop post',
		displayOptions: { show: { operation: ['uploadText'], platform: ['whop', '__manual_platform__'] } },
	},
	{
		displayName: 'Whop Paywall Amount',
		name: 'whopPaywallAmount',
		type: 'string',
		default: '',
		description: 'Paywall amount for the Whop post',
		displayOptions: { show: { operation: ['uploadText'], platform: ['whop', '__manual_platform__'] } },
	},
	{
		displayName: 'Whop Paywall Currency',
		name: 'whopPaywallCurrency',
		type: 'string',
		default: '',
		description: 'Paywall currency code (e.g. USD)',
		displayOptions: { show: { operation: ['uploadText'], platform: ['whop', '__manual_platform__'] } },
	},

	{
		displayName: 'Listmonk Content Type',
		name: 'listmonkContentType',
		type: 'options',
		options: [
			{ name: 'HTML', value: 'html' },
			{ name: 'Markdown', value: 'markdown' },
			{ name: 'Not Set', value: '' },
			{ name: 'Plain', value: 'plain' },
		],
		default: '',
		description: 'Listmonk campaign content type',
		displayOptions: { show: { operation: ['uploadText'], platform: ['listmonk', '__manual_platform__'] } },
	},
	{
		displayName: 'Listmonk Send At',
		name: 'listmonkSendAt',
		type: 'string',
		default: '',
		description: 'When to send the Listmonk campaign (ISO-8601)',
		displayOptions: { show: { operation: ['uploadText'], platform: ['listmonk', '__manual_platform__'] } },
	},
	{
		displayName: 'Listmonk Lists',
		name: 'listmonkLists',
		type: 'string',
		default: '',
		description: 'Comma-separated Listmonk list IDs',
		displayOptions: { show: { operation: ['uploadText'], platform: ['listmonk', '__manual_platform__'] } },
	},
	{
		displayName: 'Listmonk Template ID',
		name: 'listmonkTemplateId',
		type: 'string',
		default: '',
		description: 'Template ID used by Listmonk for the campaign',
		displayOptions: { show: { operation: ['uploadText'], platform: ['listmonk', '__manual_platform__'] } },
	},

// ----- Reddit Specific Parameters -----
	{
		displayName: 'Reddit Subreddit',
		name: 'redditSubreddit',
		type: 'string',
		default: '',
		description: 'Destination subreddit, without r/ (e.g., python)',
		displayOptions: { show: { operation: ['uploadPhotos','uploadText'], platform: ['reddit', '__manual_platform__'] } },
	},
	{
		displayName: 'Reddit Flair ID',
		name: 'redditFlairId',
		type: 'string',
		default: '',
		description: 'ID of the flair template to apply to the post',
		displayOptions: { show: { operation: ['uploadPhotos','uploadText'], platform: ['reddit', '__manual_platform__'] } },
	},
	{
		displayName: 'Reddit Link URL',
		name: 'redditLinkUrl',
		type: 'string',
		default: '',
		description: 'URL for a Reddit link post. Creates a link post with URL preview card instead of a text post.',
		displayOptions: { show: { operation: ['uploadText'], platform: ['reddit', '__manual_platform__'] } },
	},
	{
		displayName: 'Reddit NSFW',
		name: 'redditNsfw',
		type: 'boolean',
		default: false,
		description: 'Whether to mark the Reddit post as NSFW',
		displayOptions: { show: { operation: ['uploadPhotos','uploadText'], platform: ['reddit', '__manual_platform__'] } },
	},
	{
		displayName: 'Reddit Spoiler',
		name: 'redditSpoiler',
		type: 'boolean',
		default: false,
		description: 'Whether to mark the Reddit post as a spoiler',
		displayOptions: { show: { operation: ['uploadPhotos','uploadText'], platform: ['reddit', '__manual_platform__'] } },
	},
	{
		displayName: 'Reddit Flair Text',
		name: 'redditFlairText',
		type: 'string',
		default: '',
		description: 'Flair text when a flair ID is not used',
		displayOptions: { show: { operation: ['uploadPhotos','uploadText'], platform: ['reddit', '__manual_platform__'] } },
	},

// ----- YouTube Specific Parameters (Video Only) -----
	{
		displayName: 'YouTube Tags',
		name: 'youtubeTags',
		type: 'string',
		default: '',
		description: 'Comma-separated list of tags for YouTube video. Will be sent as an array. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Category ID',
		name: 'youtubeCategoryId',
		type: 'string',
		default: '22',
		description: 'Video category ID for YouTube (e.g., 22 for People & Blogs). Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Privacy Status',
		name: 'youtubePrivacyStatus',
		type: 'options',
		options: [
			{ name: 'Public', value: 'public' },
			{ name: 'Unlisted', value: 'unlisted' },
			{ name: 'Private', value: 'private' },
		],
		default: 'public',
		description: 'Privacy setting for YouTube video (public, unlisted, private). Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Embeddable',
		name: 'youtubeEmbeddable',
		type: 'boolean',
		default: true,
		description: 'Whether the YouTube video is embeddable. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube License',
		name: 'youtubeLicense',
		type: 'options',
		options: [
			{ name: 'Standard YouTube License', value: 'youtube' },
			{ name: 'Creative Commons - Attribution', value: 'creativeCommon' },
		],
		default: 'youtube',
		description: 'Video license for YouTube (youtube, creativeCommon). Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Public Stats Viewable',
		name: 'youtubePublicStatsViewable',
		type: 'boolean',
		default: true,
		description: 'Whether public stats are viewable for the YouTube video. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Thumbnail (File or URL)',
		name: 'youtubeThumbnail',
		type: 'string',
		default: '',
		description: 'Custom thumbnail for YouTube video. Provide a binary property name (e.g., data) or a direct HTTP/HTTPS URL. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Self Declared Made For Kids',
		name: 'youtubeSelfDeclaredMadeForKids',
		type: 'boolean',
		default: false,
		description: 'Whether this is an explicit declaration for children content (COPPA compliance). Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Contains Synthetic Media',
		name: 'youtubeContainsSyntheticMedia',
		type: 'boolean',
		default: false,
		description: 'Whether this is a declaration for AI/synthetic content transparency. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Default Language',
		name: 'youtubeDefaultLanguage',
		type: 'string',
		default: '',
		description: 'Title/description language (BCP-47 codes like "es", "en"). Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Default Audio Language',
		name: 'youtubeDefaultAudioLanguage',
		type: 'string',
		default: '',
		description: 'Video audio language (BCP-47 codes like "es-ES", "en-US"). Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Allowed Countries',
		name: 'youtubeAllowedCountries',
		type: 'string',
		default: '',
		description: 'Comma-separated country codes for allowed regions (ISO 3166-1 alpha-2). Cannot be used with blocked countries. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Blocked Countries',
		name: 'youtubeBlockedCountries',
		type: 'string',
		default: '',
		description: 'Comma-separated country codes for blocked regions (ISO 3166-1 alpha-2). Cannot be used with allowed countries. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Has Paid Product Placement',
		name: 'youtubeHasPaidProductPlacement',
		type: 'boolean',
		default: false,
		description: 'Whether this is a declaration for paid product placements (FTC compliance). Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Recording Date',
		name: 'youtubeRecordingDate',
		type: 'dateTime',
		default: '',
		description: 'Recording timestamp (ISO 8601 format). Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Subtitle Languages',
		name: 'youtubeSubtitleLanguages',
		type: 'string',
		default: '',
		description: 'Comma-separated BCP-47 language codes for subtitle tracks (e.g. "en,es,fr"). Each language maps to a corresponding subtitle file. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Subtitle Names',
		name: 'youtubeSubtitleNames',
		type: 'string',
		default: '',
		description: 'Comma-separated display names for subtitle tracks (e.g. "English,Spanish,French"). Optional; defaults to language code if not provided. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Subtitle Files',
		name: 'youtubeSubtitleFiles',
		type: 'string',
		default: '',
		description: 'Comma-separated binary property names or URLs for subtitle files (e.g. "data_en,data_es" or "https://example.com/en.srt,https://example.com/es.srt"). Supported formats: SRT, VTT, SBV, SUB, ASS, SSA, TTML. Only for Upload Video.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},

	{
			displayName: 'YouTube Playlist ID',
			name: 'youtubePlaylistId',
			type: 'string',
			default: '',
			description: 'Optional YouTube playlist ID (e.g. PLxxxxxxxxxxxx) to add the uploaded video to after publishing. For multiple playlists, pass a comma-separated list of IDs. The playlist must belong to the same YouTube channel that owns the upload. Only for Upload Video.',
			displayOptions: {
				show: {
					operation: ['uploadVideo'],
					platform: ['youtube', '__manual_platform__']
				},
			},
		},
	{
		displayName: 'YouTube Notify Subscribers',
		name: 'youtubeNotifySubscribers',
		type: 'boolean',
		default: true,
		description: 'Whether YouTube should notify subscribers when the video is published',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'YouTube Publish At',
		name: 'youtubePublishAt',
		type: 'string',
		default: '',
		description: 'Schedule the YouTube video to go public at this ISO-8601 datetime. Privacy should be private.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['youtube', '__manual_platform__']
			},
		},
	},

		// ----- Pinterest Specific Parameters (Video Only) -----

	{
		displayName: 'Pinterest Board Name or ID',
		name: 'pinterestBoardId',
		type: 'options',
		noDataExpression: true,
		default: '',
		description: 'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		typeOptions: { loadOptionsMethod: 'getPinterestBoards', loadOptionsDependsOn: ['user'] },
		displayOptions: {
			show: {
				resource: ['uploads'],
				operation: ['uploadPhotos', 'uploadVideo'],
				platform: ['pinterest', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'Pinterest Board Name or ID (Manual Entry)',
		name: 'pinterestBoardIdManual',
		type: 'string',
		default: '',
		description: 'Provide the Pinterest board identifier when it does not appear in the list',
		displayOptions: {
			show: {
				resource: ['uploads'],
				operation: ['uploadPhotos', 'uploadVideo'],
				platform: ['pinterest'],
				pinterestBoardId: [MANUAL_PINTEREST_VALUE]
			},
		},
	},
	{
		displayName: 'Pinterest Link (Photo/Video)',
		name: 'pinterestLink',
		type: 'string',
		default: '',
		description: 'Optional link to attach to the Pinterest pin',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo'],
				platform: ['pinterest', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'Pinterest Board Section ID',
		name: 'pinterestBoardSectionId',
		type: 'string',
		default: '',
		description: 'Optional Pinterest board section ID',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo'],
				platform: ['pinterest', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'Pinterest Cover Image URL (Video)',
		name: 'pinterestCoverImageUrl',
		type: 'string',
		default: '',
		description: 'Optional cover image URL for Pinterest video. If provided, overrides other cover options.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['pinterest', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'Pinterest Cover Image Content Type (Video)',
		name: 'pinterestCoverImageContentType',
		type: 'options',
		options: [
			{ name: 'JPEG', value: 'image/jpeg' },
			{ name: 'PNG', value: 'image/png' },
			{ name: 'GIF', value: 'image/gif' },
			{ name: 'BMP', value: 'image/bmp' },
		],
		default: 'image/jpeg',
		description: 'MIME type for the cover image when providing raw base64 data',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['pinterest', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'Pinterest Cover Image Data (Base64, Video)',
		name: 'pinterestCoverImageData',
		type: 'string',
		default: '',
		description: 'Base64-encoded image bytes for the cover image. Used if URL is not provided.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['pinterest', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'Pinterest Cover Image Key Frame Time (MS, Video)',
		name: 'pinterestCoverImageKeyFrameTime',
		type: 'number',
		default: 0,
		description: 'Key frame time to use as the cover image if no image is provided',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['pinterest', '__manual_platform__']
			}
		},
	},

// ----- X (Twitter) Specific Parameters -----
	{
		displayName: 'X Tagged User IDs',
		name: 'xTaggedUserIds',
		type: 'string',
		default: '',
		description: 'Comma-separated list of user IDs to tag for X (Twitter)',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo'],
				platform: ['x', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'X Reply Settings',
		name: 'xReplySettings',
		type: 'options',
		options: [
			{ name: 'Everyone', value: 'everyone' },
			{ name: 'Following', value: 'following' },
			{ name: 'Mentioned Users', value: 'mentionedUsers' },
			{ name: 'Subscribers', value: 'subscribers' },
			{ name: 'Verified', value: 'verified' },
		],
		default: 'everyone',
		description: 'Who can reply to the post on X (Twitter)',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText'],
				platform: ['x', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'X Nullcast',
		name: 'xNullcastVideo',
		type: 'boolean',
		default: false,
		description: 'Whether to publish X (Twitter) post without broadcasting (promoted-only posts)',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText'],
				platform: ['x', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'X Place ID (Video)',
		name: 'xPlaceIdVideo',
		type: 'string',
		default: '',
		description: 'Location place ID for X (Twitter) video. Not for Text/Photos.',
		displayOptions: {
			show: {
				operation: ['uploadVideo'],
				platform: ['x', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'X Poll Duration (Minutes)',
		name: 'xPollDuration',
		type: 'number',
		default: 1440,
		description: 'Poll duration in minutes for X (Twitter) post (requires Poll Options)',
		displayOptions: {
			show: {
				operation: ['uploadText'],
				platform: ['x', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'X Poll Options',
		name: 'xPollOptions',
		type: 'string',
		default: '',
		description: 'Comma-separated list of poll options for X (Twitter) post',
		displayOptions: {
			show: {
				operation: ['uploadText'],
				platform: ['x', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'X Poll Reply Settings',
		name: 'xPollReplySettings',
		type: 'options',
		options: [
			{ name: 'Following', value: 'following' },
			{ name: 'Mentioned Users', value: 'mentionedUsers' },
			{ name: 'Everyone', value: 'everyone' },
			{ name: 'Subscribers', value: 'subscribers' },
		],
		default: 'following',
		description: 'Who can reply to the poll in X (Twitter) post',
		displayOptions: {
			show: {
				operation: ['uploadText'],
				platform: ['x', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'X Post URL (Text)',
		name: 'xPostUrlText',
		type: 'string',
		default: '',
		description: 'URL to attach to the X (Twitter) text post. Only for Upload Text.',
		displayOptions: {
			show: {
				operation: ['uploadText'],
				platform: ['x', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'X Quote Tweet ID',
		name: 'xQuoteTweetId',
		type: 'string',
		default: '',
		description: 'ID of the tweet to quote in a quote tweet',
		displayOptions: {
			show: {
				operation: ['uploadText'],
				platform: ['x', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'X Geo Place ID',
		name: 'xGeoPlaceId',
		type: 'string',
		default: '',
		description: 'Geographic place ID to add location to the tweet',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText'],
				platform: ['x', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'X For Super Followers Only',
		name: 'xForSuperFollowersOnly',
		type: 'boolean',
		default: false,
		description: 'Whether the tweet is exclusive for super followers',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText'],
				platform: ['x', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'X Community ID',
		name: 'xCommunityId',
		type: 'string',
		default: '',
		description: 'Community ID for posting in specific communities',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText'],
				platform: ['x', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'X Share with Followers',
		name: 'xShareWithFollowers',
		type: 'boolean',
		default: false,
		description: 'Whether to share community post with followers',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText'],
				platform: ['x', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'X Direct Message Deep Link',
		name: 'xDirectMessageDeepLink',
		type: 'string',
		default: '',
		description: 'Link to take the conversation from public timeline to private Direct Message',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText'],
				platform: ['x', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'X Card URI',
		name: 'xCardUri',
		type: 'string',
		default: '',
		description: 'URI of card (for Twitter Cards/ads/promoted content)',
		displayOptions: {
			show: {
				operation: ['uploadText'],
				platform: ['x', '__manual_platform__']
			}
		},
	},
	{
		displayName: 'X Thread Image Layout',
		name: 'xThreadImageLayout',
		type: 'string',
		default: '',
		description: 'Comma-separated list of how many images to attach to each tweet in the thread (e.g. "4,4" or "2,3,1"). Each value must be 1-4, and the total must equal the number of images. If omitted and more than 4 images are provided, auto-chunks into groups of 4.',
		displayOptions: {
			show: {
				operation: ['uploadPhotos'],
				platform: ['x', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'X Long Text as Single Post',
		name: 'xLongTextAsPost',
		type: 'boolean',
		default: false,
		description: 'Whether to post long text as a single post instead of splitting into a thread (if supported)',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText'],
				platform: ['x', '__manual_platform__']
			},
		},
	},
	{
		displayName: 'X Paid Partnership',
		name: 'xPaidPartnership',
		type: 'boolean',
		default: false,
		description: 'Whether to mark the X post as a paid partnership',
		displayOptions: { show: { operation: ['uploadPhotos','uploadVideo','uploadText'], platform: ['x', '__manual_platform__'] } },
	},
	{
		displayName: 'X Alt Text',
		name: 'xAltText',
		type: 'string',
		default: '',
		description: 'Alt text for X images',
		displayOptions: { show: { operation: ['uploadPhotos'], platform: ['x', '__manual_platform__'] } },
	},
	{
		displayName: 'X Subtitles URL',
		name: 'xSubtitlesUrl',
		type: 'string',
		default: '',
		description: 'URL of a subtitles file for the X video',
		displayOptions: { show: { operation: ['uploadVideo'], platform: ['x', '__manual_platform__'] } },
	},
	{
		displayName: 'X Article Title',
		name: 'xArticleTitle',
		type: 'string',
		default: '',
		description: 'Title for an X article post',
		displayOptions: { show: { operation: ['uploadText'], platform: ['x', '__manual_platform__'] } },
	},
	{
		displayName: 'X Article Body',
		name: 'xArticleBody',
		type: 'string',
		default: '',
		description: 'Body of an X article post',
		typeOptions: { rows: 4 },
		displayOptions: { show: { operation: ['uploadText'], platform: ['x', '__manual_platform__'] } },
	},

	// ----- Manual Platform Entry: Platform-Specific IDs -----
	// These fields only show when "Manual Entry (all fields)" is selected as platform,
	// allowing AI agents and advanced users to provide all platform-specific identifiers.
	{
		displayName: 'LinkedIn Page ID',
		name: 'targetLinkedinPageIdManualEntry',
		type: 'string',
		default: '',
		description: 'LinkedIn company/page ID or vanity name (only needed when posting to LinkedIn)',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText', 'uploadDocument'],
				platform: [MANUAL_PLATFORM_VALUE],
			}
		},
	},
	{
		displayName: 'Facebook Page ID',
		name: 'facebookPageIdManualEntry',
		type: 'string',
		default: '',
		description: 'Facebook page ID or name (only needed when posting to Facebook)',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo', 'uploadText'],
				platform: [MANUAL_PLATFORM_VALUE],
			}
		},
	},
	{
		displayName: 'Pinterest Board ID',
		name: 'pinterestBoardIdManualEntry',
		type: 'string',
		default: '',
		description: 'Pinterest board ID (only needed when posting to Pinterest)',
		displayOptions: {
			show: {
				operation: ['uploadPhotos', 'uploadVideo'],
				platform: [MANUAL_PLATFORM_VALUE],
			}
		},
	},
	...uploadExtraProperties,
	...youtubeUploadProperties,
];
