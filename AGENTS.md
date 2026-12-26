# Upload Post Node - Agent Integration Guide

> **Working on this repo's code?** This file is a usage guide for agents that run the node in n8n, not a set of repo rules. The code is in `nodes/` and `credentials/`; run `npm run lint` and `npm test` before you push. Pushing a `package.json` change to `main` triggers the npm publish workflow.

This guide explains how AI agents can effectively use the Upload Post node in n8n workflows to automate social media content publishing across multiple platforms.

## Overview

The Upload Post node enables automated publishing to:
- **Instagram** (Photos, Videos, Stories, Reels)
- **Facebook** (Photos, Videos, Text, Pages)
- **LinkedIn** (Photos, Videos, Text, Pages, Documents)
- **TikTok** (Photos, Videos)
- **X (Twitter)** (Photos, Videos, Text, Polls)
- **YouTube** (Videos)
- **Pinterest** (Photos, Videos, Boards)
- **Threads** (Photos, Videos, Text)
- **Reddit** (Photos, Text)
- **Bluesky** (Photos, Videos, Text)
- **Google Business** (Photos, Videos, Text)
- **Discord** (Photos, Videos, Text)
- **Telegram** (Photos, Videos, Text)
- **Mastodon** (Photos, Videos, Text)
- **WordPress** (Photos, Videos, Text)
- **Lemmy** (Photos, Text)
- **Slack, Nostr, Dev.to, Hashnode, Whop, Listmonk** (Text)

## Agent Integration Capabilities

### Direct Workflow Invocation
Agents can trigger Upload Post workflows by:
- Calling n8n webhooks with content data
- Using the n8n API to execute workflows
- Integrating with n8n's agent framework

### Content Generation & Publishing Flow
```
Agent → Content Generation → Upload Post Node → Multiple Platforms
```

### Supported Agent Operations

#### Content Upload Operations
- **Upload Photos**: Single or multiple images with platform-specific customization
- **Upload Videos**: Video content with thumbnails and metadata
- **Upload Text**: Text posts, including polls on X/Twitter

#### Management Operations
- **Get Upload Status**: Check async upload completion
- **Get Upload History**: Retrieve past uploads
- **List Scheduled Posts**: View future scheduled content
- **Cancel/Edit Scheduled Posts**: Modify scheduled content

#### User Management
- **Create/List/Delete Users**: Manage Upload Post profiles
- **Generate/Validate JWT**: Platform integration tokens
- **Webhook delivery log**: List Webhook Deliveries (7 days, status/attempts/HTTP code), Get Webhook Delivery (with payload), Redeliver Webhook. Webhooks are at-least-once: deduplicate by `X-Upload-Post-Delivery`

#### Upload Post Trigger (webhook events)
- **Upload Post Trigger** starts a workflow on Upload-Post events: `upload_completed` (published or failed), `social_account_*`, `comment_received` / `dm_received` / `telegram_update` / `post_analytics_updated` (opt-in), Google Business events, YouTube push events, post approval events (`post_approval_requested`, `post_approved`, `post_rejected`, `post_approval_expired`) and phone number events (`sms_received`, `call_received`, `voicemail_received`, `phone_number_activated`, `phone_number_declined`, `phone_number_released`, `phone_number_port_out`, `phone_number_kyc_comment`, `phone_number_kyc_resubmitted`). YouTube, approval and phone number events are only accepted while that feature is on for the account; otherwise activation fails naming them (`invalid_events`)
- Activation creates a webhook subscription for the node URL (`source: "n8n"`); deactivation deletes it. It never changes the account webhook URL
- Needs n8n on a **public HTTPS** address (`WEBHOOK_URL`); a local n8n gets `400 invalid_url`
- Signature check is on by default; each item carries the body plus `uploadPostDelivery` (`event`, `deliveryId`, `attempt`, `subscriptionId`). Deduplicate by `deliveryId`

#### Comments, AutoDM and DMs
- **Get Post Comments** with Comment ID returns the replies (Instagram, Facebook, LinkedIn Pages, TikTok, Threads, YouTube)
- **AutoDM rules (Instagram, account-wide)**: Create/List/Pause/Resume/Delete. One rule covers every post plus story replies, story mentions and keyword DMs, never expires, webhook only
- **Direct Message**: Send DM and List Conversations on Instagram, Facebook Messenger, WhatsApp and Bluesky (Bluesky needs an app password with DM access)
- **Facebook Messenger** (Platform `facebook`): from the profile's Facebook Page (`dmPageId` for another connected Page); Recipient ID is the PSID (sender of `dm_received`). Only within 24 h of the person's last message (`400 dm_window_blocked`). Message up to 2,000 characters, Buttons (URL or Payload), Quick Replies (up to 13), Attachments (URL or `attachment_id` from Upload WhatsApp or Messenger Media with Platform Facebook Messenger), Reply To, sender actions `typing_on` / `typing_off` / `mark_seen`. Facebook accounts connected before Messenger was available must reconnect Facebook once (`403 messenger_reconnect_required` with `reconnect_url`)
- **WhatsApp** (messages only, it does not publish posts): the profile connects its own WhatsApp Business number; Recipient ID is the phone number (`+34600111222`). Free text only within 24 h of the person's last message, after that an approved template (`dmWhatsappTemplateName`). Send DM also takes attachments (URL or `media_id`), location, contacts, interactive reply buttons / list / link button, reactions and mark read / typing. Upload / Download WhatsApp Media, List / Create / Delete WhatsApp Templates, Get / Update WhatsApp Business Profile, WhatsApp QR codes
- **Resolve LinkedIn Organization**: URL or vanity of any company Page to `{urn, name, mention}` for LinkedIn mentions

#### Best time, queue and networks
- **Queue & Best Time**: Get Best Times (`source` + `confidence` per network), queue settings/preview/next slot, Update Queue Settings with **Slots Mode = Automatic** (`slots=auto`: the queue publishes at the best hours)
- **Paid Partnership** on uploads: one switch mapped to TikTok, YouTube and X labels; Facebook/Pinterest also need the sponsor ID
- **Telegram**: Telegram Options on uploads (polls, locations, buttons, pin, replies, rich messages, paid media, any file via Upload Document), edit/forward/copy/delete posts in Post Actions, chat info, members, invite links, bot profile and commands, analytics
- **Bluesky**: Bluesky Options on uploads (tags, created at, thread overflow, captions), profiles, notifications, search, drafts
- **YouTube**: playlists, comment inbox and moderation, channel settings, search, live broadcasts, video details and the daily allowance (Get Quota); `youtubeLocalizations` / `youtubeBrandPartner` on Upload Video; destructive calls need `youtubeConfirm`
- **Phone Number** (not generally available yet: `403 phone_numbers_not_available` until phone numbers are available for the account; paid plans only; no emergency calls): Get Config (`terms_version`), List Countries, Search Available, Purchase (end user + Accept Terms + Terms Version; an individual end user also needs Immediate Start Consent, otherwise `400 immediate_start_consent_required`; Purchase Intent ID is the idempotency key), Get Identity Fields / Submit Identity Documents (a `202 kyc_required` purchase comes back with `next_step`), Get Identity Review / Fix Identity Review / Reply to Reviewer (a declined review keeps the payment with the monthly charge paused: send only the corrections, no second charge; 30 days without a fix or a release = cancelled and refunded; `409 phone_number_unavailable` comes back as the item with `next_step`: resend with Replacement Phone Number), Create / List / Revoke KYC Link (white-label page for the end user, billed to your account), List / Get, Release (needs `phoneConfirmRelease`), Update Voice Settings, Send SMS (not from US/CA numbers yet), List Messages / Calls, Get Codes, Prepare WhatsApp Verification (then choose Phone call in WhatsApp connect and poll Get Codes), Get Port-Out Info, Get Usage
- **TikTok Ad** (ads on the customer's own TikTok ad account; TikTok charges the spend, never Upload-Post; everything created paused unless Status is Active): Get Connect Link, List / Get / Disconnect Account, Boost Post (Identity ID from List Identities + Post ID from List Posts; Pause All Levels on by default), Create / List / Update campaigns, ad groups and ads, Pause / Resume / Delete (needs Confirm Delete), Get Report, List Countries / Interests / Audiences, customer-file and lookalike audiences, Upload Video / Image, Call API for any other TikTok Marketing API v1.3 operation (List API Operations; created objects paused; deletes and money operations need Confirm, money operations may be unavailable), Get Capabilities (areas that need the ad account reconnected). A Call to Action needs a Landing Page URL; TikTok refuses ad groups under about 20 EUR a day
- **TikTok Ad: <area>** resources (Account and Billing, Audiences and Targeting, Business Center, Campaign Extras, Catalog (DPA), Commerce, Creative Library, Engagement, Measurement, Reporting, Smart+): one operation per route; route ids in their own fields, everything else in Parameters (JSON) with TikTok's names; each operation's description lists its required parameters and links TikTok's reference. Created paused; Confirm for deletes, irreversible changes and money operations (which may be unavailable: `403 tiktok_ads_spend_ops_disabled` / `tiktok_ads_budget_locked`); `403 tiktok_ads_permission_denied` + Get Capabilities `reconnect_required_for` = connect the ad account again. Tables: `TikTokAds<Area>Operations.ts`, generated by `node scripts/gen-tiktok-ads-areas.mjs <OpenAPI fragments dir>`.
- **Pinterest Ad** (ads on the customer's own Pinterest ad account; Pinterest charges the spend, never Upload-Post; everything created paused unless Status is Active; amounts in the account currency): Get Connect Link, List / Get / Disconnect Account, Create / List / Update campaigns, ad groups and ads (Pin ID from List Pins), Pause / Resume / Archive, Get Insights, Call API for any other Pinterest API v5 ads operation (List API Operations; delete needs Confirm Delete). A campaign with Daily Spend Cap takes ad groups without a budget
- **X Ad** (ads on the customer's own X ad account; X charges the spend, never Upload-Post; campaigns and line items created paused unless Status is Active, which starts spending; amounts in the account currency, sent in micros; node version 2 only): Get Connect Link (several ad accounts: List Sign-In Accounts + Connect Account with the `grant_id`), List / Get / Disconnect Account, Get Account Access, List Funding Instruments / Promotable Users, Boost Post (Post IDs from List Posts), Create / List / Get / Update / Pause / Resume / Delete campaigns and line items, Promote Post / List / Delete Promoted Post, List / Create Post, Add / List / Delete Targeting, Search Targeting Values, audiences and their users, lead forms, Get Insights. Rules of X: the daily budget goes on every line item, never on the campaign; one objective per campaign; Followers needs Product Type `PROMOTED_ACCOUNT`; no targeting = served worldwide; search targeting in English, countries with Location Type Countries. Deletes need Confirm Delete (final). Never retry a write blindly: use Idempotency Key, and after `502 write_outcome_unknown` check with List / Get first
- **LinkedIn Ad** (ads on the customer's own LinkedIn ad account; LinkedIn charges the spend, never Upload-Post; everything created as a draft unless Status is Active, which starts spending once the campaign group, the campaign and the creative are active; amounts in the account currency; its own sign-in, the LinkedIn publishing connection is not touched; node version 2 only): Get Connect Link (several ad accounts: List Sign-In Accounts + Connect Account with the `grant_id`), List / Get / Update / Disconnect Account, List / Set / Remove Account User, Boost Post (Post URN from List Page Posts), Create / List / Get / Update / Pause / Resume / Archive / Delete campaign groups, campaigns and creatives, List Pages, Create Post, Upload Image, List Targeting Facets, Search Targeting Values, Count Audience, Get Budget Pricing, Get Insights, Create / List / Get / Update lead forms, List Leads, Create / List / Update / Associate conversion rules, Send Conversion Events. Rules of LinkedIn: at least 300 members in the targeting; the campaign language must match `interfaceLocales` of the targeting; a Bid, or a `MAX_` Bid Strategy (Additional Fields) and LinkedIn sets the bid; Lead Generation needs the Lead Form ID; Political Intent is a legal declaration by the advertiser, so ask the user and never guess it (LinkedIn does not accept political ads aimed at the EU); an ad in review cannot be paused, pause its campaign; leads of events and Page forms need Page ID; conversion events at most 90 days old. Deletes need Confirm Delete (final). Never retry a write blindly: use Idempotency Key where it exists, and after `502 write_outcome_unknown` check with List / Get first
- **Google Business**: Google Business Options on uploads (recurring posts, several photos, gallery), posts, reviews, performance, search keywords, location info (legacy/strict edit)

## Agent Usage Examples

### Basic Content Publishing

```json
{
  "operation": "uploadPhotos",
  "user": "my_profile",
  "platform": ["instagram", "facebook"],
  "title": "Beautiful sunset view",
  "description": "Captured this amazing sunset during my evening walk",
  "photos": "{{ $binary.data }}"
}
```

### Video Upload with Platform-Specific Settings

```json
{
  "operation": "uploadVideo",
  "user": "creator_profile",
  "platform": ["youtube", "tiktok", "instagram"],
  "title": "Tutorial: Getting Started with AI",
  "description": "Learn the basics of artificial intelligence",
  "video": "{{ $binary.video }}",
  "youtubeTitle": "AI Tutorial for Beginners",
  "youtubeDescription": "Complete guide to AI fundamentals",
  "youtubeTags": "AI, tutorial, beginners, machine learning",
  "tiktokTitle": "AI Basics in 5 Minutes! 🤖",
  "instagramMediaType": "REELS"
}
```

### Scheduled Content Publishing

```json
{
  "operation": "uploadText",
  "user": "business_profile",
  "platform": ["linkedin", "facebook"],
  "title": "Exciting company news coming soon!",
  "scheduledDate": "2024-12-25T10:00:00Z",
  "facebookTitle": "🚨 Big Announcement 🚨",
  "linkedinTitle": "Important Update from Our Team"
}
```

### Poll Creation on X/Twitter

```json
{
  "operation": "uploadText",
  "user": "social_profile",
  "platform": ["x"],
  "title": "What's your favorite programming language?",
  "xPollOptions": "JavaScript, Python, TypeScript, Go",
  "xPollDuration": 1440
}
```

## Agent Best Practices

### Content Preparation
1. **Optimize Media**: Ensure images/videos meet platform requirements
2. **Platform-Specific Customization**: Use title/description overrides for each platform
3. **Hashtag Strategy**: Include relevant hashtags in platform-specific titles

### Error Handling
```json
{
  "operation": "getStatus",
  "requestId": "{{ $node.uploadPost.output.request_id }}"
}
```

### Workflow Design
1. **Async Processing**: Use `uploadAsync: true` for large uploads
2. **Status Polling**: Implement polling for async operations
3. **Fallback Strategies**: Handle platform-specific failures gracefully

### Rate Limiting & Scheduling
- Schedule content during optimal posting times
- Space out multi-platform publishing to avoid rate limits
- Use the scheduling feature for precise timing

## Platform-Specific Agent Considerations

### Instagram
- **Media Types**: IMAGE (feed), STORIES, REELS
- **Trial Reels**: Test content with non-followers first before sharing with followers
  - `CUSTOM`: Regular Reel (default)
  - `TRIAL_REELS_SHARE_TO_FOLLOWERS_IF_LIKED`: Auto-share if performs well
  - `TRIAL_REELS_DONT_SHARE_TO_FOLLOWERS`: Manual decision later
- **Video Options**: Share to feed, collaborators, cover URL
- **Music on Reels**: Monitoring › Search Instagram Audio (trending, search, original sounds) gives an `audio_id`; pass it as Instagram Audio ID on Upload Video (Reels only), with optional track and video volumes (1-100). Needs `audio` in the Instagram account's `capabilities`; otherwise `400 instagram_reconnect_required` with `connect_url`: reconnect Instagram once
- **Poll, comment prompt, Paid partnership** (Instagram Fields, videos and photos): Instagram Poll Options (2-4 options, the caption is the question) or Instagram Comment Prompt, one per post, not on Stories; Instagram Paid Partnership and Instagram Sponsor IDs (numeric ids from Status & History › Get Instagram Business Account). Results: Get Instagram Poll Results / Get Instagram Prompt Responses. Collaborations: Get Instagram Collaboration Invites, then Post Action › Answer Instagram Collaboration Invite. Copyright: Get Instagram Copyright Check (videos and Reels). All need the newer Instagram connection; otherwise `400 instagram_reconnect_required` with a `connect_url`: reconnect Instagram once.
- **Best Practice**: Use high-quality, vertical videos for Reels

### TikTok
- **Photo Options**: Auto-add music, disable comments, privacy level
- **Video Options**: Duet/stitch controls, cover timestamp, post mode
- **Privacy Level**: accepted on video and photo uploads alike, but TikTok decides per account which levels are available (a private account has no Public); an unavailable one fails with `tiktok_privacy_unavailable`
- **Advanced Options**: Music, location, cover image and draft depend on the `capabilities` array returned for the TikTok account by `GET /api/uploadposts/users` (`music`, `location`, `cover_image`, `cover_timestamp`, `draft`, `photo_privacy`, `video_privacy`, `inbox_fallback`, `profile_analytics`). Missing capability = field ignored, post still publishes, response carries a per-field warning
- **AI Content**: Declare AI-generated content when applicable

### Bluesky
- **Gallery**: `blueskyGallery: true` publishes up to 10 images (default is the first 4)
- **Bluesky Options**: `tags` (hidden hashtags), `createdAt`, `threadOverflow`, `captions` (video)

### Telegram
- **Telegram Options**: `poll`, `location`, `venue`, `contact`, `dice` (Upload Text), `replyMarkup` (URL buttons), `pin`, `replyToMessageId`, `sendAs`, `paidStarCount`
- Edit, forward/copy (`telegramRepostMode`) and delete (`telegramDeleteAllMessages`) through Post Actions with platform `telegram`

### YouTube
- **Metadata**: Tags, categories, privacy settings
- **Compliance**: Made for kids, synthetic media declarations
- **Geo-Restrictions**: Country-specific availability

### X (Twitter)
- **Rich Features**: Polls, quote tweets, threads
- **Validation**: Poll options (2-4, max 25 chars each)
- **Timing**: Optimal engagement windows

### LinkedIn
- **Professional Focus**: Use appropriate tone and formatting
- **Mentions**: `@[Exact Page Name](urn:li:organization:ID)` or `@company-vanity` in the post text; the name must match LinkedIn exactly (capitals included). Get it with Resolve LinkedIn Organization
- **Page Selection**: Target specific organization pages
- **Visibility**: Public, connections, or logged-in users

## Agent Workflow Patterns

### Content Calendar Automation
```
Agent analyzes trends → Generates content → Schedules across platforms → Monitors performance
```

### Social Media Management
```
Agent monitors mentions → Generates responses → Posts replies → Tracks engagement
```

### Multi-Platform Publishing
```
Agent creates content → Customizes per platform → Uploads simultaneously → Reports results
```

## Monitoring & Analytics

### Track Upload Success
```json
{
  "operation": "getAnalytics",
  "analyticsProfileUsername": "my_profile",
  "analyticsPlatforms": ["instagram", "facebook"]
}
```

### Async Upload Monitoring
```json
{
  "operation": "getStatus",
  "requestId": "{{ previous_request_id }}",
  "waitForCompletion": true,
  "pollInterval": 5,
  "pollTimeout": 300
}
```

## Security & Authentication

- Store API keys securely in n8n credentials
- Use JWT tokens for platform integrations when needed
- Implement proper user profile management
- Validate all inputs before publishing

## Performance Optimization

### Batch Processing
- Group similar content uploads
- Use async processing for large files
- Implement retry logic for failed uploads

### Resource Management
- Monitor API rate limits per platform
- Cache user profiles and platform data
- Optimize media file sizes before upload

## Troubleshooting for Agents

### Common Issues
1. **Authentication Errors**: Verify API key and user profiles
2. **File Upload Failures**: Check file formats and sizes
3. **Platform-Specific Errors**: Review platform requirements
4. **Async Timeout**: Increase polling timeout for large files

### Debug Information
- Use `getStatus` to check upload progress
- Review response data for error messages
- Enable logging in n8n workflows

## Integration Examples

### Webhook Integration
```
POST /webhook/upload-content
Content-Type: application/json

{
  "content": "Generated post content",
  "platforms": ["instagram", "twitter"],
  "media": "base64_encoded_image"
}
```

## Resources

### Complete API Documentation
For comprehensive technical documentation including all API endpoints, parameters, and examples:

**📖 [Upload-Post API Documentation](https://docs.upload-post.com/llm.txt)**  
Complete API reference in LLM-friendly format with all endpoints, parameters, and examples.

This integration enables AI agents to seamlessly publish content across social media platforms while maintaining platform-specific optimization and proper error handling.

## Comments stay true (every feature, every fix)
- When you change behaviour, reread the comments, docstrings and docs that describe it (same file, callers, and a search for the old name or number). Fix or delete the stale ones in the same commit.
- If a comment and the code disagree, find out which one is wrong before you edit either.
- Comment only what the code cannot show: a platform limit, an odd case, why the obvious way fails. Do not restate the next line or tell change history (git has it).
