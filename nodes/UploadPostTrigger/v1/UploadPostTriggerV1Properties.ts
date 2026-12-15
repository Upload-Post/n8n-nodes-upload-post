import type { INodeProperties } from 'n8n-workflow';

/**
 * Parameters of version 1 of the Upload Post Trigger, kept as they were in
 * 0.16.0 so workflows saved with version 1 keep their profile filter and
 * signature setting. Version 2 moves both into Options. Frozen: add new
 * parameters to version 2 only.
 */
export const uploadPostTriggerV1Properties: INodeProperties[] = [
	{
		displayName:
			'Upload-Post can only reach a public HTTPS address. A local n8n (localhost, a private IP or plain http) cannot be activated: set WEBHOOK_URL to the public https address of this n8n.',
		name: 'publicUrlNotice',
		type: 'notice',
		default: '',
	},
	{
		displayName: 'Events',
		name: 'events',
		type: 'multiOptions',
		required: true,
		default: [],
		description: 'The Upload-Post events that start this workflow',
		options: [
			{
				name: 'Call Received',
				value: 'call_received',
				description:
					'Someone called one of your Upload-Post phone numbers (the call field has the caller, duration and status). Opt-in. Needs phone numbers available on the account (not generally available yet).',
			},
			{
				name: 'Comment Received',
				value: 'comment_received',
				description:
					'Someone commented on a post of a connected Instagram, TikTok or LinkedIn Page account. Opt-in: the account must have comment events available.',
			},
			{
				name: 'Customer Media Received',
				value: 'customer_media_received',
				description:
					'A Google Maps user added a photo to a Google Business Profile location. Needs Google Business notifications turned on.',
			},
			{
				name: 'Direct Message Received',
				value: 'dm_received',
				description:
					'Someone sent a direct message to a connected Instagram, WhatsApp or Bluesky account, or to your Telegram bot. Opt-in: the account must have direct messages available.',
			},
			{
				name: 'Listing Control Changed',
				value: 'listing_control_changed',
				description:
					'The control over a Google Business Profile listing changed (verification, suspension…). Needs Google Business notifications turned on.',
			},
			{
				name: 'Listing Duplicate',
				value: 'listing_duplicate',
				description:
					'Google flagged a change in a listing’s possible duplicate. Needs Google Business notifications turned on.',
			},
			{
				name: 'Listing Google Update',
				value: 'listing_google_update',
				description:
					'Google suggests updates to a Google Business Profile listing. Needs Google Business notifications turned on.',
			},
			{
				name: 'Phone Number Activated',
				value: 'phone_number_activated',
				description:
					'A phone number you bought is active (also after an identity review). Opt-in. Needs phone numbers available on the account (not generally available yet).',
			},
			{
				name: 'Phone Number Declined',
				value: 'phone_number_declined',
				description:
					'Our carrier declined the identity review of a phone number (reason field). The payment is kept and the monthly charge paused: fix it with Fix Identity Review (no second charge); 30 days without a fix, or a release, cancels and refunds it. Opt-in. Needs phone numbers available on the account (not generally available yet).',
			},
			{
				name: 'Phone Number KYC Comment',
				value: 'phone_number_kyc_comment',
				description:
					'The identity reviewer of our carrier wrote about one of your phone numbers (one event per message: the comment field has the body; the number field the number). Answer with Reply to Reviewer. Opt-in. Needs phone numbers available on the account (not generally available yet).',
			},
			{
				name: 'Phone Number KYC Resubmitted',
				value: 'phone_number_kyc_resubmitted',
				description:
					'The corrections of Fix Identity Review were sent and the number is back under review (number and order fields; nothing is charged again). Opt-in. Needs phone numbers available on the account (not generally available yet).',
			},
			{
				name: 'Phone Number Port Out',
				value: 'phone_number_port_out',
				description:
					'A phone number is being moved, or was moved, to another carrier (port_out_status field). Opt-in. Needs phone numbers available on the account (not generally available yet).',
			},
			{
				name: 'Phone Number Released',
				value: 'phone_number_released',
				description:
					'A phone number was released, by you or after the subscription ended (reason field). Opt-in. Needs phone numbers available on the account (not generally available yet).',
			},
			{
				name: 'Post Analytics Updated',
				value: 'post_analytics_updated',
				description:
					'Upload-Post refreshed the analytics of a post (on a read or a scheduled checkpoint). Opt-in, at most once per post and age bucket, with a daily cap.',
			},
			{
				name: 'Post Approval Expired',
				value: 'post_approval_expired',
				description:
					'A post waiting for approval passed its date without a decision and will not be published. Needs post approvals turned on for the account.',
			},
			{
				name: 'Post Approval Requested',
				value: 'post_approval_requested',
				description:
					'A team member (Editor or Contributor) created a post that waits for approval. Needs post approvals turned on for the account.',
			},
			{
				name: 'Post Approved',
				value: 'post_approved',
				description:
					'A post waiting for approval was approved and scheduled. Needs post approvals turned on for the account.',
			},
			{
				name: 'Post Rejected',
				value: 'post_rejected',
				description:
					'A post waiting for approval was rejected. Needs post approvals turned on for the account.',
			},
			{
				name: 'Review Received',
				value: 'review_received',
				description:
					'A Google Business Profile location got a new review. Needs Google Business notifications turned on.',
			},
			{
				name: 'Review Updated',
				value: 'review_updated',
				description:
					'A review of a Google Business Profile location was edited. Needs Google Business notifications turned on.',
			},
			{
				name: 'SMS Received',
				value: 'sms_received',
				description:
					'One of your Upload-Post phone numbers received an SMS (the message field has the sender and the text). Opt-in. Needs phone numbers available on the account (not generally available yet).',
			},
			{
				name: 'Social Account Connected',
				value: 'social_account_connected',
				description: 'A social account was connected or reconnected to a profile',
			},
			{
				name: 'Social Account Disconnected',
				value: 'social_account_disconnected',
				description: 'A social account was disconnected, manually or automatically',
			},
			{
				name: 'Social Account Reauth Required',
				value: 'social_account_reauth_required',
				description: 'A social account needs to be connected again',
			},
			{
				name: 'Telegram Update',
				value: 'telegram_update',
				description:
					'Every raw update your Telegram bot receives (button presses, join requests, payments…). Opt-in: the bot’s updates must be turned on in Upload-Post.',
			},
			{
				name: 'Upload Completed',
				value: 'upload_completed',
				description:
					'An upload finished, published or failed: check the success field of each platform result',
			},
			{
				name: 'Voicemail Received',
				value: 'voicemail_received',
				description:
					'A caller left a voicemail on one of your Upload-Post phone numbers (the call field has the recording link and the transcript). Opt-in. Needs phone numbers available on the account (not generally available yet).',
			},
			{
				name: 'YouTube Video Published',
				value: 'youtube_video_published',
				description:
					'The YouTube channel of a profile published a video. Needs YouTube notifications turned on (not available on every account yet).',
			},
			{
				name: 'YouTube Video Updated',
				value: 'youtube_video_updated',
				description:
					'A video of that channel changed its title or description. Needs YouTube notifications turned on (not available on every account yet).',
			},
		],
	},
	{
		displayName: 'Profile Name or ID',
		name: 'profileUsername',
		type: 'options',
		typeOptions: {
			loadOptionsMethod: 'getProfiles',
		},
		default: '',
		description:
			'Only events of this Upload-Post profile. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	},
	{
		displayName: 'Verify Signature',
		name: 'verifySignature',
		type: 'boolean',
		default: true,
		description:
			'Whether to reject deliveries whose X-Upload-Post-Signature does not match the account webhook secret, or whose timestamp is more than 5 minutes off',
	},
];
