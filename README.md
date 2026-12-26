# n8n-nodes-upload-post

This is an n8n community node package for [Upload Post](https://www.upload-post.com/). It allows you to automate uploading photos, videos, and text posts to various social media platforms supported by the Upload Post API.

[n8n](https://n8n.io/) is a fair-code licensed workflow automation tool.

## Installation

Follow the [n8n community node installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) to install this node.

1.  Go to **Settings > Community Nodes**.
2.  Select **Install**.
3.  Enter `n8n-nodes-upload-post` in **Enter npm package name**.
4.  Agree to the [risks of using community nodes](https://docs.n8n.io/integrations/community-nodes/risks/).
5.  Select **Install**.

After installing the node, you can use it in your n8n workflows.

## Credentials

To use this node, you need to configure the Upload Post API credentials:

1.  Create an API key from your [Upload Post dashboard](https://www.upload-post.com/).
2.  In n8n, go to **Credentials > New**.
3.  Search for **Upload Post API** and select it.
4.  Enter a **Credential Name**.
5.  Paste your Upload Post API key into the **API Key** field.
6.  Select **Save**.

## Upload Post Trigger

The package has two nodes: **Upload Post** (actions) and **Upload Post Trigger**, which starts a workflow when Upload-Post sends a webhook event. Both use the same **Upload Post API** credential.

**Requirement: a public HTTPS address.** Upload-Post only delivers to a public `https://` URL. An n8n running on `localhost`, a private IP or plain `http` cannot be activated: Upload-Post answers `400 invalid_url` and the node shows *"Upload-Post only sends webhooks to a public HTTPS URL: set WEBHOOK_URL on this n8n to its public https address"* (in n8n 2.x, as the workflow activation error). Self-hosted n8n must run behind a public https address and have its `WEBHOOK_URL` environment variable set to it. n8n Cloud works as is.

**Not generally available yet.** Webhook subscriptions are switched off on Upload-Post for now: while they are, activating the trigger fails with `503 webhook_subscriptions_disabled` (*"Webhook subscriptions are not generally available on Upload-Post yet"*). That is the feature being off, not a temporary failure. Until it is on, point the account webhook (**Update Notification Preferences**) at an n8n **Webhook** node.

**Parameters**
- **Events** (required, several allowed):
  - `upload_completed`: an upload finished, published or failed (check `success` in each platform result).
  - `social_account_connected`, `social_account_disconnected`, `social_account_reauth_required`.
  - `comment_received`, `dm_received`, `telegram_update`: opt-in. The account has to have that feature available (comments on Instagram/TikTok/LinkedIn Pages, DMs on Instagram/WhatsApp/Bluesky/Telegram bot, Telegram bot updates turned on in Upload-Post).
  - Google Business Profile: `review_received`, `review_updated`, `customer_media_received`, `listing_google_update`, `listing_duplicate`, `listing_control_changed` (need Google Business notifications turned on).
  - `post_analytics_updated`: opt-in. Upload-Post refreshed a post's analytics (on a read or a scheduled checkpoint); at most once per post and age bucket, with a daily cap per account.
  - YouTube: `youtube_video_published`, `youtube_video_updated`. Only accepted while YouTube notifications are turned on (not available on every account yet).
  - Post approvals: `post_approval_requested`, `post_approved`, `post_rejected`, `post_approval_expired`. Only accepted while post approvals are turned on for the account.
  - Phone numbers (opt-in): `sms_received` (`message`), `call_received` and `voicemail_received` (`call`, with the recording link and transcript), `phone_number_activated` (`number`), `phone_number_declined` and `phone_number_released` (`number`, `reason`), `phone_number_port_out` (`number`, `port_out_status`), `phone_number_kyc_comment` (`number`, `comment`: the identity reviewer wrote, one event per message) and `phone_number_kyc_resubmitted` (`number`, `order`: the corrections of Fix Identity Review were sent). The body has `platform: "phone"`, `account_id` (the `pn_…` number ID) and `phone_number` (E.164). Only accepted while phone numbers are available on the account.
  - While an event is not available on the account, Upload-Post answers `400 invalid_events` and the activation error names those events (*"These events are not available on this Upload-Post account: …"*); the error details list the events the account accepts now.
- **Profile Name or ID** (optional): only events of that Upload-Post profile. Leave **All Profiles** for the whole account.
- **Verify Signature** (on by default): rejects with `401` any request whose `X-Upload-Post-Signature` does not match the account webhook secret, or whose `X-Upload-Post-Timestamp` is more than 5 minutes off. The secret is read from `GET /api/uploadposts/users/notifications` and cached; if a signature fails, the node reads it again (at most once a minute) in case it was rotated.

**How it works**
- Activating the workflow creates a **webhook subscription** (`POST /api/uploadposts/webhooks/subscriptions`) for the node's URL with `source: "n8n"` and the workflow name. It is separate from the account or profile webhook URL configured with **Update Notification Preferences**, which keeps working unchanged. Each account can have up to 10 active subscriptions (`409 subscription_limit_reached` beyond that).
- Deactivating the workflow deletes the subscription. If it is already gone (`404`), that counts as deleted.
- **Listen for test event** uses n8n's test URL, which is a different subscription from the production one: n8n creates it while listening and deletes it when it stops.
- On activation the node first looks for an active subscription with the same URL, events and profile and reuses it. A subscription Upload-Post disabled (for example because the URL kept answering `404`/`410`) is reactivated. Changing the events or the profile creates a new subscription and removes the old one on that URL.
- The first delivery can take up to about a minute. Deliveries are at least once: deduplicate by `uploadPostDelivery.deliveryId`.

**Output**: one item per delivery with the webhook body as sent by Upload-Post (same body as the account webhook, e.g. `event`, `profile_username`, `platform`, `success`, `result`…) plus `uploadPostDelivery`:

```json
{
  "event": "upload_completed",
  "profile_username": "my_profile",
  "...": "the rest of the event body",
  "uploadPostDelivery": {
    "event": "upload_completed",
    "deliveryId": "6b1d…",
    "attempt": 1,
    "subscriptionId": "whsub_…",
    "timestamp": "1763300000"
  }
}
```

`redeliveryOf` is added when the delivery is a manual redelivery (**Redeliver Webhook**). A delivery for an event the node did not select is acknowledged with `200` and does not run the workflow.

To see what the subscription is doing: `GET /api/uploadposts/webhooks/subscriptions` (status, `disabled_reason`, health) and `GET /api/uploadposts/webhooks/deliveries?subscription_id=<id>` (its delivery log). `POST /api/uploadposts/webhooks/subscriptions/{id}/test` sends a sample of one of its events to the workflow.

## Node versions

Version 2 of both nodes (0.17.0) is the default for new nodes. Required fields are at the top; optional ones are in collections: **Additional Fields** for the general ones of each operation, **<Network> Fields** (TikTok Fields, YouTube Fields...) for the fields of one network, shown when it is selected, and **Options** on the trigger. The field names inside the collections are the same as before, so expressions and AI tool parameters keep their names.

Workflows saved with an earlier release keep their nodes on version 1, which has every optional field at the top level as before and sends the same requests. To move a node to version 2, add it again.

## Operations

The node provides the following operations grouped for clarity:

### Upload Actions
- **Upload Photo(s)**: Upload one or more photos to supported platforms.
  - Supports file uploads and photo URLs (comma-separated list).
  - Common parameters: User Identifier, Platform Names or IDs, Title / Main Content, Description (optional), Photos (Files or URLs), Scheduled Date (optional).
  - Title/Description overrides per platform, including Bluesky, Slack, Mastodon, Nostr, Lemmy, Dev.to, Hashnode, WordPress, Whop and Listmonk.
  - Platform-specific parameters available for: Bluesky, Discord, Facebook, Google Business, Instagram, Lemmy, LinkedIn, Mastodon, Pinterest, Reddit, Telegram, Threads, TikTok, WordPress, X (Twitter).
  - **Pinterest**: Requires Board selection via dynamic selector.
  - **Instagram**: Media Type (Image/Stories), TikTok: Auto-add music, disable comments, brand content toggles.
  - **Facebook**: Page selection via dynamic selector.
  - **LinkedIn**: Visibility settings (Photos only), Page selection via dynamic selector.
  - **X (Twitter)**: Tagged user IDs, reply settings, geo place ID.

- **Upload Video**: Upload a single video to supported platforms.
  - Supports file uploads and video URLs.
  - Common parameters: User Identifier, Platform Names or IDs, Title / Main Content, Description (optional), Video (File or URL), Scheduled Date (optional).
  - Title/Description overrides per platform: `instagram_title`, `facebook_title`, `tiktok_title`, `linkedin_title`, `x_title`, `youtube_title`, `pinterest_title`.
  - Platform-specific parameters available for: Bluesky, Discord, Facebook, Google Business, Instagram, LinkedIn, Mastodon, Pinterest, Reddit, Telegram, Threads, TikTok, WordPress, X (Twitter), YouTube.
  - **YouTube**: Custom thumbnail (URL/binary), tags, category, privacy, embeddable, license, public stats, made for kids, synthetic media declaration, geo-restrictions, paid product placement, recording date, default language/audio language.
  - **Facebook**: Page selection, video state (Published/Draft), media type (Reels/Stories).
  - **Instagram**: Media type (Reels/Stories), share to feed, collaborators, cover URL, audio name, music from Instagram's library on Reels (audio ID and volumes), poll or comment prompt, Paid partnership label and sponsors, user tags, location ID, thumb offset.
  - **TikTok**: Privacy level, disable duet/stitch/comments, cover timestamp, brand content toggles, AI-generated content flag, post mode.
  - **LinkedIn**: Visibility settings, Page selection, video description.
  - **Pinterest**: Board selection, cover image options (URL/base64/keyframe).
  - **X (Twitter)**: Tagged user IDs, reply settings, nullcast, place ID, long text handling.

- **Upload Text**: Upload a text-based post to supported platforms.
  - Common parameters: User Identifier, Platform Names or IDs, Title / Main Content (used as post content), Scheduled Date (optional).
  - Platform-specific parameters available for: Bluesky, Dev.to, Discord, Facebook, Google Business, Hashnode, Lemmy, LinkedIn, Listmonk, Mastodon, Nostr, Reddit, Slack, Telegram, Threads, Whop, WordPress, X (Twitter).
  - **Facebook**: Page selection, link URL for preview.
  - **LinkedIn**: Page selection ("Me" for personal profile).
  - **X (Twitter)**: Reply settings, poll options (2-4 options, 5-10080 min duration), post URL, quote tweet ID, geo place ID, super followers exclusivity, community ID, sharing options, direct message deep link, card URI, long text handling.
  - **Threads**: Long text as single post option.
  - **Reddit**: Subreddit selection, flair ID.

- **Upload Document**: LinkedIn document posts (PDF, PPT/PPTX, DOC/DOCX) and, on Telegram, any file up to 50 MB (audio, voice, sticker, GIF, video note...) with **Telegram Options > Send As**.

- **Paid Partnership** (Upload Photo(s), Video and Text): one switch for sponsored posts, mapped to each network's native label (TikTok branded content, YouTube paid promotion, X paid partnership). Facebook and Pinterest also need **Facebook Sponsor ID** / **Pinterest Sponsor ID** (the sponsor's Page / account). Networks without a label publish without it and the response carries a warning; a network-specific field always wins. TikTok refuses it with the Only Me privacy level (`commercial_disclosure_privacy_conflict`) and drafts do not carry it.
- **Telegram Options** (collection): text and caption override, first comment (as a reply by default), pin after publishing (silent unless Pin Notify), reply to a message (with quote), inline URL buttons (Reply Markup), message effect, link preview options, polls, locations (live too), venues, contacts, dice and rich messages (Upload Text), video cover / thumbnail / start time, album with extra Media URLs, Send As (animation, video note, live photo, audio, voice, sticker, document), caption overflow (split), paid media in Telegram Stars, Send By URL, message and caption entities, full Reply Parameters, suggested posts, ephemeral messages, games, and **Allow Paid Broadcast** (faster than 30 messages/s, 0.1 Star per extra message from the bot's balance; Telegram only allows it to bots with 100,000 Stars and 100,000 monthly active users, otherwise the Telegram result fails). Names and JSON objects follow the Telegram Bot API.
- **Bluesky Options** (collection): Tags (up to 8, not shown in the text), Created At (import older posts), Thread Overflow (long text continues as replies), GIF As Video, Captions (WebVTT, video), Video Presentation (GIF-style video).
- **Google Business Options** (collection): Alert Type, Upload To Gallery, Multiple Media (up to 10 photos), recurring EVENT/OFFER posts (Recurrence, days, day of month, week occurrence, end) and Google's own Scheduled Time.

### Status & History Actions
- **Get Upload Status**: Check the status/result of an async upload by `request_id`.
  - Parameters: Request ID.
- **Get Upload History**: List past uploads.
  - Parameters: Page (default 1), Limit (default 20). Limit can be 20, 50, or 100.
- **Get Analytics**: Retrieve aggregated profile analytics.
  - Parameters: Profile Username, Platforms (required — at least one), Facebook Page ID (required when Facebook is selected), LinkedIn Page URN (optional).
  - Supported: Facebook, Instagram, LinkedIn, Pinterest, Reddit, Telegram, Threads, TikTok, X, YouTube. Telegram returns subscribers or members, reactions and active boosts (the Bot API has no views). Analytics are not available for Discord.
- **Get Post Analytics**: Per-post metrics for an upload, by `request_id`.
  - Parameters: Request ID, Platform (optional filter).
  - On TikTok, `post_metrics` also carries `retention`, `impression_sources`, `audience_types`, `new_followers`, `reach` and the watch times, plus `original_publish_id`.
  - TikTok drafts (`MEDIA_UPLOAD`): metrics arrive once the creator publishes the draft as **public** from the TikTok app (TikTok gives no post ID for private posts). Until then `post_metrics_error` says it is still in the inbox; after 30 days without a post, read it with **Get Post Analytics by Platform ID**.
- **Get Post Analytics by Platform ID**: Per-post metrics for a post published outside Upload-Post.
  - Parameters: Platform Post ID, Platform, Profile Username.
- **Get Cached Post Analytics**: Replays per-post metrics already fetched, instead of querying the platforms again, so it is not subject to the live analytics rate limit (100 requests / 5 minutes). Only contains posts previously fetched through a live per-post endpoint; there is no background refresh, so captured_at is the last time that post was read live.
  - Parameters: Profile Username (required), Platform (optional filter), Limit (default 50, max 200), Cursor, Since / Until (`YYYY-MM-DD`, defaults to the last 30 days).
  - Values are only as fresh as your last live read — check `captured_at` on each post. Use **Get Post Analytics** for a just-published post and this operation for bulk or historical reads.
  - Paginate by passing the `next_cursor` from the previous response as `Cursor` while `has_more` is true.
  - Supported: Facebook, Instagram, LinkedIn, Pinterest, Reddit, Threads, TikTok, YouTube. X (Twitter) is not cached.
- **Get Total Impressions**: Impressions aggregated across connected platforms.
  - Parameters: Profile Username, Period or Start/End Date, Platforms, Breakdown.
- **Get Platform Metrics**: Lists which metrics each platform exposes.
- **Get Reddit Detailed Posts**: Detailed Reddit posts with full media information.
  - Parameters: Profile Username.
- **Get Media**: List published media for a connected network.
- **Get Google Business Locations**: List locations for a Google Business Profile.
- **Resolve LinkedIn Organization**: Turn any LinkedIn company, showcase or school Page (URL, vanity name, numeric ID or `urn:li:organization:ID`) into `{urn, id, name, vanity_name, mention}`.
  - Parameters: User Identifier (its LinkedIn connection makes the lookup), LinkedIn Page.
  - Paste `mention` (`@[Exact Name](urn:li:organization:ID)`) into the LinkedIn post text. LinkedIn only links a company mention whose name matches the Page **exactly, capitals included**; otherwise it is published as plain text. `@company-vanity` in the post text is also resolved on publish.
  - Person profiles (`/in/…`) cannot be resolved (`400 linkedin_person_not_resolvable`). Live lookups count against 60 per hour per account; cached Pages (`cached: true`) are free.
- **Get TikTok Trending Music / Search TikTok Music / Get TikTok Locations / Get TikTok Publishing Settings**: TikTok discovery helpers (music IDs, location IDs, creator capabilities).
- **Get Instagram Business Account / Get Instagram Collaboration Invites / Get Instagram Collaborative Media / Get Instagram Poll Results / Get Instagram Prompt Responses / Get Instagram Copyright Check**: reads of the Instagram account (`/api/uploadposts/instagram/business-discovery`, `collaboration-invites`, `collaborative-media`, `media/{media_id}/poll`, `media/{media_id}/prompt-responses`, `media/{media_id}/copyright`). Business Account takes the other account's username and returns its ID (for Instagram Sponsor IDs), followers, bio and recent public posts (Recent Posts 0-50, default 12); the lists page with Limit and After (`next_cursor`); the copyright check exists only for videos and Reels (`400 instagram_copyright_video_only` on a photo). They need the newer Instagram connection: an account connected before it answers `400 instagram_reconnect_required` with a `connect_url` until Instagram is reconnected once.
- **Search Instagram Audio**: music from Instagram's library for a Reel (`GET /api/uploadposts/instagram/audio`). Parameters: User Identifier; under Additional Fields, Audio Type (Music, the default, or Original Sound: sounds from other Reels), Query (song, artist or keywords; empty = what is trending) and Audio ID (one audio's details). Each result has `audio_id`, `title`, `display_artist`, `duration_in_ms`, `audio_type` and `on_platform_audio_preview_link`; answers are cached 10 minutes (`cached`). Needs the `audio` capability on the Instagram account (Get Users › `capabilities`): an account connected before the current Instagram connection answers `400 instagram_reconnect_required` with a `connect_url` until Instagram is reconnected once.

### Post Actions
- **Retry Post**: Re-enqueue failed platforms of an upload without re-uploading media (`request_id` or `job_id`).
- **Answer Instagram Collaboration Invite**: accept or decline an invite (Invite Media ID from Get Instagram Collaboration Invites) to co-author another account's post; 50 answers per account and day; needs the newer Instagram connection.
- **Unpublish Post**: Delete a live post. Not available for Instagram, TikTok or Reddit. Threads: up to 100 deletions per account per 24 hours; a Threads account connected before deletion was available answers `403 threads_reconnect_required` until it is reconnected once. Telegram: **Telegram Delete All Messages** removes every message of the post (album items, caption rest, first comment), not only Post ID.
- **Edit Post**: Update caption/metadata on a live post. Telegram: new text or caption, **Telegram Action** (pin, unpin, stop poll, stop live location); Google Business: Message becomes the post summary. **Extra Fields (JSON)** passes any other documented field (buttons, media replacement, call to action...).
- **Repost**: Repost on LinkedIn, X or Threads, or forward / copy a Telegram post (**Telegram Mode**, **Telegram Target Chat ID**, **Telegram All Messages**; Message is the new caption of a copy).
- **Save Pin**: Save a Pinterest pin to a board.

### Queue & Best Time
- **Get Best Times**: Best hours to publish for a connected account (Bluesky, Facebook, Instagram, LinkedIn, Pinterest, Threads, TikTok, YouTube), with `source` (`audience_activity`, `account_posts`, `upload_post_history`, `none`) and `confidence`.
  - Parameters: Profile, Platform, Time Zone, Top Hours, Refresh; LinkedIn Page URN / Facebook Page ID.
- **Get Queue Settings / Get Queue Preview / Get Next Queue Slot**: read the profile queue (`slots_mode`, `auto_slots`, `effective_slots`).
- **Update Queue Settings**: **Slots Mode = Automatic** (`slots=auto`) fills the queue with the best hours of the profile's networks (Automatic Slots per Day, Automatic Slots Platforms, Refresh); **Fixed** goes back to fixed slots (Fixed Slots JSON). Also Time Zone, Days of Week and Max Posts per Slot. Posts already scheduled do not move.

### Telegram Actions
Your own bot in the connected chat, group or channel.
- **Get Chat Info / Update Chat Info**: details, subscribers or members and administrators; change title, description and (Extra Fields) permissions, slow mode...
- **Get Boosts**, **Get Member** (one member, or the administrators), **Moderate Member** (ban, unban, restrict, promote, demote, custom title; ban/promote/demote need **Confirm**).
- **Create Invite Link / Revoke Invite Link** (revoke needs Confirm).
- **Get Bot Profile / Update Bot Profile**, **Get Bot Commands / Set Bot Commands**.

### Bluesky Actions
- **Get Profile** (one or several handles/DIDs, or the connected account), **Get Notifications**, **Get Unread Count**, **Search Posts**, **Search Accounts**.
- **List Drafts / Create Draft / Delete Draft**: drafts shown in the Bluesky app (text only; delete needs **Confirm**).

### Google Business Actions
- **List Posts / Get Post**: the location's posts. Edit them with Post Action > Edit Post and delete them with Unpublish Post (platform Google Business).
- **List Reviews / Get Review**.
- **Get Performance** (daily metrics for a date range) and **Get Search Keywords** (monthly).
- **Get Location Info / Update Location Info**: `edit_mode` legacy (default) or strict (title, address, categories, open status; Dry Run and Confirm), Extra Fields for hours and the rest.

### YouTube Actions
Managing the channel after publishing. Every call spends the account's daily YouTube allowance (2,000 units on paid plans, 200 on free; searches 5 and 1 calls a day): check it with **Get Quota**. Destructive calls need **Confirm**, which is never on by default.
- **Get Videos** (by IDs, Most Popular chart or the channel's ratings) and **Get Quota**.
- **Playlists**: List Playlists, Create Playlist (50 units), Update Playlist, Delete Playlist (Confirm), List Playlist Videos, Add Video to Playlist (position, note), Remove Video From Playlist (Confirm).
- **Comments**: List Comments (one video or the whole channel inbox, moderation status, search), List Comment Replies, Reply to Comment (or comment on a video), Delete Comment (Confirm), Moderate Comments (approve, hold or reject up to 50; reject needs Confirm, optional Ban Author). Writes cost 50 units.
- **Channel**: Get Channel, Update Channel (description, keywords, Extra Fields for country, default language, translations).
- **Search** (query, only my videos, channel, type, order).
- **Live**: List Live Broadcasts, Create Live Broadcast (optionally with its stream; the stream key in the answer is a secret).
- Upload Video: **YouTube Localizations (JSON)** (translated title and description, needs YouTube Default Language) and **YouTube Brand Partner** (brand channel ID `UC…`).

### Phone Number Actions
Real phone numbers bought for a profile: receive SMS, calls and voicemail, send SMS, read one-time codes (for example to connect WhatsApp), see the usage, fix a declined identity review and let your end users fill in their identity on a shareable KYC link. Full reference: [docs.upload-post.com/api/phone-numbers](https://docs.upload-post.com/api/phone-numbers); terms: [docs.upload-post.com/resources/phone-number-terms](https://docs.upload-post.com/resources/phone-number-terms).

**Not generally available yet**: the API answers `403 phone_numbers_not_available` until phone numbers are available for your account (**Get Config** answers `enabled: false`). Paid plans only (a free plan or a trial gets `402 phone_numbers_paid_plan_required` with `upgrade_url`). These numbers **cannot call emergency services** (112/911) and make no outbound calls. Team members (X-Act-As-User) cannot purchase, send identity documents, fix an identity review, manage KYC links, release or port out (`403 phone_numbers_owner_only`).

- **Get Config**: whether the account can buy now (`can_purchase`, `reason`, `max_numbers`, `numbers_count`), the current `terms_version` and `terms_url`.
- **List Countries**: countries and number types on sale, cheapest first: monthly price (`monthly_cents` in the account's billing currency, `currency`: usd, eur or gbp), `needs_kyc` (identity documents), `sms` (receive), `sms_send` (send), `voice`, `whatsapp`. Today US, GB, ES, FR, DE, IT, MX and BR; types `local`, `mobile`, `national` (no toll-free).
- **Search Available**: Country, Number Type, Area Code, City, Contains, Only With SMS, Limit (1-50). Returns numbers with their monthly price and `currency`.
- **Purchase**: Profile, Country, Number Type, Phone Number (empty = the first available), Area Code, **Purchase Intent ID**, end user (type, first and last name, business name, contact phone, email, full address), **Accept Terms**, **Terms Version** (from Get Config, e.g. `2026-11-28`) and, for an individual end user, **Immediate Start Consent**.
  - **Immediate Start Consent** (individual end users only; ignored for a business): the consumer's express request to start the service at once within the 14-day withdrawal period. Show them this text and turn it on only if they accept: "I ask Upload-Post to start providing this number now, within the 14-day withdrawal period. I understand that if I withdraw I will pay for the days already provided, and that I lose the right of withdrawal once the service has been fully provided." The node refuses an individual without it; the API answers `400 immediate_start_consent_required` (the error carries `consent_text` and `terms_url`). A withdrawal within the 14 days is handled by support: the number is released and the part not provided is refunded.
  - Price: it varies by country and number type; **List Countries** and **Search Available** give the real price. It is 1.5x our carrier's monthly cost rounded up to the next whole amount, with a minimum of 3 and a maximum of 30 a month, and no setup fee. Examples: carrier cost $1.00 -> $1.50 -> 3 (minimum); $2.40 -> $3.60 -> 4; $7.30 -> $10.95 -> 11; $19.50 -> $29.25 -> 30. A number whose carrier cost is above $20 (more than 30 a month) is not offered. Charged on the account's subscription (prorated now, then each renewal; annual plans pay 12x the monthly price), same numeric amount in the account's billing currency (USD, EUR or GBP: $3 = 3 EUR = 3 GBP). An account billed in another currency gets `409 phone_numbers_currency_unsupported` (also on List Countries and Search Available).
  - **Purchase Intent ID** is the idempotency key (8-100 characters): the same ID returns the same number and never charges twice. The default, `n8n-<execution id>-<item index>`, is unique per execution and item and stays the same on Retry On Fail. Use a new ID to retry a failed purchase.
  - ES, DE, FR and IT numbers need an address in that country (local numbers: matching the area code).
  - Answers: `200` active; `202` with `status: kyc_required` (identity documents needed, **nothing charged**, with `fields_url`) `status: pending_payment` (paid, the order with our carrier is still being confirmed: use **Get** in a minute and do not buy again, the same Purchase Intent ID returns the same number; it ends `active` with `phone_number_activated`, or `failed` with the charge refunded, within about 15 minutes) or `status: pending_regulatory` (paid, our carrier is reviewing; if declined the payment is kept, see **Fix Identity Review**). Submit Identity Documents can answer `pending_payment` too. The node returns the answer as is plus a `next_step` that says what to do. Errors: `402 phone_numbers_payment_failed`, `400 terms_not_accepted`, `400 immediate_start_consent_required`, `409 phone_numbers_limit_reached` (5 numbers per account by default), `409 purchase_velocity` (one purchase per 10 minutes), `409 phone_numbers_currency_unsupported`, `503 phone_numbers_capacity`, `502 phone_numbers_carrier_error`. Purchase and Submit Identity Documents only accept the account's API key (the credential of this node), never a profile JWT.
- **Get Identity Fields**: the end-user fields and the requirements of a country and number type (`requirement_id`, `kind`: text, date, address, file).
- **Submit Identity Documents**: the answer to `kyc_required`, with the same fields and the same Purchase Intent ID as the purchase, plus **Identity Values (JSON)** (`{"requirement_id": "text"}`) and **Documents** (requirement ID + binary property; PDF, JPG or PNG up to 10 MB, sent as base64). Documents go to our carrier and are not kept by Upload-Post. The number stays `pending_regulatory` until approved (`phone_number_activated`).
- **A declined identity review keeps the payment.** The number goes to `regulatory_declined` (email and `phone_number_declined`): the payment is kept and the monthly charge is paused (nothing renews). Fix it with **Fix Identity Review**, never a second charge. If nothing is fixed within 30 days, or you release the number, the purchase is cancelled and refunded and the number released. On approval the number becomes active (`phone_number_activated`) and the monthly charge resumes, with no new proration. While it is `regulatory_declined` the number (Get, List, Get Identity Review) carries `declined_at` (when the review declined it) and `remediation_deadline_at` (`declined_at` + 30 days: the last moment to fix it; after it the purchase is cancelled and refunded).
- **Get Identity Review** (Number ID): status of the review (`group_status`, `decline_reason`, `reasons`), each requirement with its `status` and `needs_fix`, the `fields` to send again (same shape as Get Identity Fields) and the reviewer thread (`comments`, `from`: `reviewer` or `you`). The node adds a `next_step` while the number is `regulatory_declined` (also on **Get**), with the deadline when the API sends it. `409 phone_number_not_remediable` if the number is not under review or declined.
- **Fix Identity Review** (Number ID): send **only** what was declined: **Identity Values (JSON)**, **Documents** (requirement ID + binary property, sent as base64) and/or **New End User** (a new address: the whole end user is sent again). The review is submitted again, the number goes back to `pending_regulatory` (`phone_number_kyc_resubmitted`) and nothing is charged again. If our carrier cancelled the order, the same number is ordered again (`order`: `same_order`, `already_ordered`, `new_order`, `new_order_other_number`, or `order_unknown` when our carrier did not confirm the new order in time: it is resolved automatically, with no second order, so do not send it again).
  - If the number is gone the API answers `409 phone_number_unavailable` with `keeps_payment: true`. The node returns it as the item (with `http_status: 409`) and a `next_step` instead of failing: pick another number of the same country and type with the same or a lower price (**Search Available**) and run Fix Identity Review again with the same corrections and that number in **Replacement Phone Number**. A more expensive one gets `409 phone_numbers_type_not_offered`.
  - `409 phone_number_remediation_in_progress`: another correction of this number is being sent; wait and check with Get Identity Review. `503 phone_numbers_capacity`: a new order with our carrier is not possible right now; the payment is kept, try again later. Both fail the node (Retry On Fail with a wait works).
  - Other errors: `400 phone_numbers_kyc_invalid` (nothing to fix or invalid corrections), `409 phone_number_not_remediable`, `502 phone_numbers_carrier_error`.
- **Reply to Reviewer** (Number ID): Message (up to 2,000 characters) and optional **Attachments** from binary properties (PDF, JPG or PNG up to 10 MB), added to the reviewer thread of Get Identity Review. Reviewer messages arrive as `phone_number_kyc_comment` (Upload Post Trigger).
- **Create KYC Link** (guide: [docs.upload-post.com/guides/phone-number-kyc-link](https://docs.upload-post.com/guides/phone-number-kyc-link)): a white-label page for your end user (no login, single use, valid 7 days) where they fill in the identity and documents for one number and accept the phone number terms. Profile, Country, Number Type, Phone Number (optional, from Search Available), **Redirect URL** (https), Page Language (en, es, pt-BR) and **Branding** (Company Name up to 80 characters, Logo URL https, Brand Color `#RRGGBB`). Returns `id` (`kl_…`), `url` (the page to send to your end user), `token` and `expires_at`.
  - The purchase is billed to **your** account: a paid plan is checked now and when the page is submitted (`402 phone_numbers_paid_plan_required`). After submitting, the page sends the end user to Redirect URL with `?kyc=submitted&country=XX`; the number then follows the usual review and webhooks. Problems the end user cannot fix (plan, limits) show on the page as `phone_kyc_link_unavailable` and the link stays active.
  - At most 20 active links (`409 phone_kyc_links_limit`). The page itself is served by Upload-Post; its endpoints are not node operations.
- **List KYC Links**: newest first, with `id`, `profile_username`, `country`, `number_type`, `phone_number`, `status` (`active`, `used`, `expired`, `revoked`), `created_at`, `expires_at`, `used_at`, `revoked_at` and `number_id` (the number it bought). Tokens are never returned.
- **Revoke KYC Link** (Link ID `kl_…`): the page stops working at once (`410 phone_kyc_link_revoked`). A link already used cannot be revoked (`409 phone_kyc_link_used`: release the number instead); unknown ID `404 phone_kyc_link_not_found`.
- **List** (Status, Profile) and **Get** (Number ID `pn_…`). Statuses: `pending_payment`, `pending_regulatory`, `active`, `regulatory_declined`, `failed`, `released`, `ported_out`; flags `suspended`, `abuse_review`.
- **Release**: final, needs **Confirm Release** (without it the node sends nothing). WhatsApp and anything else using the number stop working, our carrier may give the number to someone else later, and the monthly charge stops (no proration). Releasing a `regulatory_declined` number cancels and refunds the purchase. If the subscription ends, numbers are suspended at once and released after 7 days.
- **Update Voice Settings**: Forward To (`tel:+E164`, only geographic or mobile numbers in the number's country or the end user's country; forwarded calls show the Upload-Post number), Turn Off Forwarding, Voicemail, Voicemail Greeting (500 characters), Recording, Transcription, Transcription Language (en, es, pt, fr, de, it). Only what you add changes. Voicemail always tells the caller that the call is recorded and transcribed; with recording off, calls are only logged as missed. 60 minutes per call, 4 hours per 24 hours per number.
- **Send SMS**: To, Text (1,600 characters, billed per part). US and Canadian numbers cannot send yet (`403 sms_registration_required`; they receive), some numbers have no SMS (`403 sms_not_supported`). STOP opt-outs are honoured (`409 recipient_opted_out`), max 10 messages per recipient per 24 hours (`429 sms_recipient_limit`) and 1 per second per number (`429 sms_rate_limited`); spam, adult, gambling, drugs, crypto and loan content is refused (`422 sms_content_blocked`).
- **List Messages** / **List Calls**: newest first, Limit (1-200) and Before (ISO date) to page (an invalid date or limit answers `400 phone_numbers_invalid_request`). Calls carry the voicemail transcript and a recording link valid for 1 hour.
- **Get Codes**: one-time codes (4-8 digits) found in SMS and call transcripts of the last 30 minutes, optionally Since a date.
- **Prepare WhatsApp Verification**: numbers are not pre-verified for WhatsApp. Run it (Language of the call), then open WhatsApp connect in the Upload-Post dashboard, add the number and choose **Phone call** (not SMS). For 30 minutes Upload-Post answers the call, transcribes it and the code shows in **Get Codes** (poll every few seconds) and in the dashboard.
- **Get Port-Out Info**: what to give the new carrier to move the number out (owner only). Moving numbers in is not supported yet.
- **Get Usage**: From / To (default: this month). Returns line items (`kind`: `sms_outbound`, `forwarding`, `recording`, `transcription`, `inbound_minutes`, with quantity and amount) and `totals`, `total`, `today` and `daily_cap`, all in the account's billing currency (`currency`). Outbound SMS, forwarded minutes, recording and transcription are billed at 2x our carrier's cost, inbound call minutes at cost, inbound SMS free, on the next subscription invoice. Over the daily usage limit, outbound SMS, forwarding and recording stop until midnight UTC (`429 phone_usage_daily_cap`).
- Numbers that receive many one-time codes from many senders, or are used for crypto exchanges and similar, go to review or are suspended; suspended numbers are not released automatically.

### TikTok Ad Actions

Run TikTok ads on your own TikTok ad account ([guide](https://docs.upload-post.com/api/tiktok-ads)). TikTok charges the ad spend to that ad account; Upload-Post never does. Everything is created **paused** unless Status is Active.
- **Get Connect Link**: the TikTok page where the ad account owner approves Upload-Post (optional Profile to link it, Redirect URL). **List Accounts**, **Get Account** (live balance and status), **Disconnect Account** (or only unlink a profile; campaigns keep running in TikTok).
- Pick the ad account with **Profile** (only the account linked to it) or **Ad Account ID**; empty = the only one or the default one.
- **Boost Post**: campaign + ad group + Spark Ad in one step for a post of the TikTok account linked to the ad account. **List Identities** gives the Identity ID, **List Posts** the Post ID (`item_id`). Goal (Reach, Video Views, Traffic, Followers), Budget (TikTok refuses less than about 20 EUR a day per ad group), Countries, Targeting Options (age, gender, interests, languages, audiences; without an age range only 18+), Schedule, Landing Page URL and Call to Action (a button needs a landing page; View Profile only with Followers), Frequency Cap (Reach: default 3 every 7 days). **Pause All Levels** (on by default) also pauses the ad group and the ad: resume the ad, the ad group and the campaign to start it.
- **Create Campaign**, **Create Ad Group**, **Create Ad** (a post of the linked TikTok account; its text is the post's caption), **List Campaigns / Ad Groups / Ads**, **Update Campaign / Ad Group** (name, budget; a campaign without its own budget is changed through its ad groups) and **Update Ad** (name).
- **Pause**, **Resume** (can start spending right away) and **Delete** (needs Confirm Delete, cannot be undone) for campaigns, ad groups and ads.
- **Get Report**: spend, impressions, clicks, CTR, CPC, CPM, reach, video views and follows by level, with a breakdown by day, age, gender, country or platform.
- **List Countries** (per goal), **List Interests**, **List Audiences**, **Create Customer File Audience** (emails or phones, hashed with SHA-256 before they leave Upload-Post), **Create Lookalike Audience**, **Delete Audience**, **Upload Video** / **Upload Image** (by URL, for ads of a new video).
- **Call API**: any other operation of TikTok's Marketing API v1.3 (reports, Smart+, audiences, pixels and events, catalogs, leads, comments, rules, Business Center...) by Method (GET or POST) and Endpoint (TikTok's path, e.g. `report/integrated/get`), with TikTok's own Query (JSON) and Body (JSON); Upload-Post fills in the ad account and returns TikTok's `data` as is. **List API Operations** lists them (filter by Area or Search) with their required parameters. Campaigns, ad groups and ads are created paused unless the body sets `operation_status` ENABLE. Deletes, changes that cannot be undone and operations that move or commit money need **Confirm**; money operations may be unavailable for the account (`403 tiktok_ads_spend_ops_disabled`).
- **Get Capabilities**: what the ad account authorized per area; areas in `reconnect_required_for` need the ad account connected again (`403 tiktok_ads_permission_denied` until then).
- **TikTok Ad area resources** (one per area, one operation per Upload-Post route): Account and Billing, Audiences and Targeting, Business Center, Campaign Extras (copy, split tests, Reach & Frequency, keywords, identities), Catalog (DPA), Commerce (GMV Max, Shop, Showcase), Creative Library, Engagement (leads, comments, blocked words, rules), Measurement (pixels, Events API, apps, event sets, custom conversions), Reporting (report tasks, benchmarks, fatigue, Smart+ and GMV Max reports, diagnoses, change log, MMM) and Smart+ (Upgraded Smart+ campaigns, ad groups and ads). Ids of the route have their own fields (Business Center ID, Catalog ID, Task ID...); the rest goes in Parameters (JSON) with TikTok's names; the ad account is chosen by Profile Username or Ad Account ID. Campaigns, ad groups, ads and copies are created paused unless operation_status is ENABLE; deletes and changes that cannot be undone need Confirm; money operations (GMV Max campaign and session creates, split test promotion, Reach & Frequency orders, Business Center transfers, ad account create or disable, billing groups) need Confirm and may be unavailable for the ad account (`403 tiktok_ads_spend_ops_disabled` / `tiktok_ads_budget_locked`). Ad accounts connected before an area existed must be connected again (Get Capabilities › `reconnect_required_for`).

### Pinterest Ad Actions

Run Pinterest ads on your own Pinterest ad account ([guide](https://docs.upload-post.com/api/pinterest-ads)). Pinterest charges the ad spend to that ad account; Upload-Post never does. Everything is created **paused** unless Status is Active. Amounts are in the ad account's currency.
- **Get Connect Link**: the Pinterest page where the ad account owner approves Upload-Post (optional Profile to link it, Redirect URL). Your Pinterest publishing connection is not changed. **List Accounts**, **Get Account**, **Disconnect Account** (or only unlink a profile; campaigns keep running in Pinterest).
- Pick the ad account with **Profile** (only the account linked to it) or **Ad Account ID**; empty = the only one or the default one.
- **Create Campaign** (Objective, Daily Spend Cap: with it, ad groups must not have their own budget), **Create Ad Group** (Campaign ID, Billable Event, Bid, Daily Budget only when the campaign has no cap, Countries), **Create Ad** (a Pin from **List Pins**; Creative Type VIDEO for a video Pin), **List Campaigns / Ad Groups / Ads** (Statuses, IDs, bookmark paging) and **Update** at each level. **Additional Fields (JSON)** takes any other Pinterest field with its own name (money in micro-currency: 1 = 1000000). Pinterest refuses some items with a reason: they come back in `errors`.
- **Pause**, **Resume** (can start spending right away) and **Archive** (cannot be undone) for campaigns, ad groups and ads.
- **Get Insights**: spend, impressions, clicks, CTR and more by ad account, campaign, ad group or ad; up to 90 days per request, by day, hour, week, month or in total.
- **Call API**: any other ads operation of Pinterest API v5 (audiences, customer lists, keywords, conversion tags, targeting values, reports...) by method and endpoint; **List API Operations** lists them. Deleting needs Confirm Delete. Operations still in beta at Pinterest answer `503 pinterest_ads_feature_disabled`.

### X Ad Actions

Run X (Twitter) ads on your own X ad account ([guide](https://docs.upload-post.com/api/x-ads)). X charges the ad spend to that ad account; Upload-Post never does. Campaigns and line items are created **paused** unless Status is Active. Amounts are in the ad account's currency (`10` = 10.00): the node converts them to micros. Node version 2 only.
- **Get Connect Link**: the X page where the user who has access to the ad account approves Upload-Post (optional profile to link it, Redirect URL). It also renews the publishing permission of that X user: if they publish from another Upload-Post account, X has to be connected again there (Redirect URL receives `disconnected_elsewhere=true`). When they reach several ad accounts, Redirect URL receives a `grant_id`: **List Sign-In Accounts** shows them and **Connect Account** connects one. **List Accounts**, **Get Account**, **Get Account Access** (roles of the X user), **List Funding Instruments** (ads need one with `able_to_fund: true`; payment methods are added in X Ads Manager), **List Promotable Users**, **Disconnect Account** (or only unlink a profile; campaigns keep running on X).
- Pick the ad account with **Profile** (only the account linked to it) or **Ad Account ID**; empty = the only one or the default one.
- **Boost Post**: campaign + line item + targeting + promoted post in one step for posts that are already on X (Post IDs from **List Posts**). Needs Daily Budget and End Time; Objective is Engagements unless you change it. To start it, run Resume Line Item and Resume Campaign. If it stops half way, the error lists what was created in `details.created`: finish it with the operations below or delete the campaign.
- **Create Campaign** takes an optional Total Budget and **no daily budget**. **Create Line Item** (X's ad group) always needs its own **Daily Budget**, plus Objective, Product Type, Placements, Start Time and End Time (ISO 8601 with its offset, such as `2027-01-08T00:00:00Z` or `{{ $now.plus({ days: 7 }).toISO() }}`). X's rules: all the line items of a campaign share one objective; Followers needs Product Type Promoted Account (`PROMOTED_ACCOUNT`) and does not take a maximum bid; Maximum and Target bids need Bid. **Promote Post** attaches posts to a line item.
- **Targeting**: **without it X serves the ads worldwide**. Add it in Boost Post or with **Add Targeting** before you turn a line item on. **Search Targeting Values** gives the value to use: search in English, and keep Location Type on Countries (`location_type=COUNTRIES`) to find a country. **List Targeting** and **Delete Targeting** manage what a line item has.
- **List / Get / Update** campaigns and line items (an update sends only the fields you add; paging with Page Token), **List Promoted Posts**, and **Create Post** for a post that only shows as an ad (with Promoted Only off it is published as a normal public post).
- **Pause** and **Resume** (starts spending once the campaign and the line item are both active) for campaigns and line items. **Delete** for campaigns, line items, promoted posts, targeting and audiences needs **Confirm Delete** and cannot be undone.
- **Create / List / Get / Delete Audience** and **Update Audience Users**: add or remove up to 2500 customers per request, e.g. `{{ $input.all().map(i => ({ email: i.json.email })) }}` in Users (JSON) with Execute Once on. Upload-Post hashes them with SHA-256 before sending them to X. **List / Get Lead Form** return the forms, not the answers.
- **Get Insights**: impressions, engagements, clicks, spend (`billed_charge_local_micro`, in micros), video views and conversions by ad account, campaign, line item or promoted post; up to 20 IDs and 90 days per request, by hour, by day or in total.
- **Extra Fields (JSON)** takes any other field of the API with its own name, money in micros (`5500000` = 5.50); in an update, `null` empties an optional field.
- The node never repeats a write by itself. If you turn on Retry On Fail for a write, set an **Idempotency Key**: the same key within 10 minutes answers `409 duplicate_request` instead of repeating the change. After `502 write_outcome_unknown` look at X Ads Manager before you try again: the change may be applied.

### LinkedIn Ad Actions

Run LinkedIn ads on your own LinkedIn ad account ([guide](https://docs.upload-post.com/api/linkedin-ads)). LinkedIn charges the ad spend to that ad account; Upload-Post never does. Everything is created as a **draft** unless Status is Active, and an ad runs only while its campaign group, its campaign and the creative are active. Amounts are in the ad account's currency (`50` = 50.00). Node version 2 only.
- **Get Connect Link**: the LinkedIn page where the member who has access to the ad account approves Upload-Post (optional profile to link it, Redirect URL). It is its own sign-in: connecting or disconnecting never touches the LinkedIn connection you publish with. When the member reaches several ad accounts, Redirect URL receives a `grant_id`: **List Sign-In Accounts** shows them and **Connect Account** connects one. **List Accounts**, **Get / Update Account**, **List / Set / Remove Account User**, **Disconnect Account** (or only unlink a profile; campaigns keep running on LinkedIn; when you disconnect the default one and several remain, none is the default).
- Pick the ad account with **Profile** (only the account linked to it) or **Ad Account ID**; empty = the only one or the default one. With both, they must match.
- **Boost Post**: campaign group + campaign + creative in one step for a post of your Page (Post URN from **List Page Posts**). Needs a Daily or Total Budget, Targeting and a Bid, or a Bid Strategy such as `MAX_CLICK` (Additional Fields) for LinkedIn to set the bid. With the Lead Generation objective it also needs the Lead Form ID. Without End Time it runs until you pause it. To start it, run Resume Campaign Group, Resume Creative and Resume Campaign. If LinkedIn rejects a step, the drafts already created are deleted; what is left on LinkedIn is in `details.created`.
- **Create Campaign Group**, **Create Campaign** (Bid, budget, dates and Targeting under a group) and **Create Creative** (a Page post, or any LinkedIn format with Content (JSON)). **Create Post** makes a post that only shows as an ad, with an Image URN from **Upload Image**; write its text as it has to show, with nothing to escape.
- **Targeting**: one row per criterion, with a facet (`locations`, `titles`, `industries`...) and the URNs that **Search Targeting Values** returns. People must match every included row, with any of its values, and none of the excluded ones. **Count Audience** says how many members it reaches: LinkedIn only serves 300 or more. **Get Budget Pricing** suggests the bid, in the ad account's currency.
- Dates are ISO 8601 with their offset, such as `2027-01-08T00:00:00Z` or `{{ $now.plus({ days: 7 }).toISO() }}`. **Political Intent** is a legal declaration that you make as the advertiser: check it before you create the ads. LinkedIn does not accept political ads aimed at the EU.
- **List / Get / Update** at each level (an update sends only the fields you add), and **Pause**, **Resume** (starts spending once the three levels are active) and **Archive**. An ad in review cannot be paused: pause its campaign. **Delete** and **Remove Account User** need **Confirm Delete**.
- **List Leads**: the answers to your lead forms, by form and date, e.g. every hour with Since `{{ $now.minus({ hours: 1 }).toISO() }}`. A form is read in its current version unless you set Lead Form Version, and the leads of events, Page forms and product pages (Lead Type) need Page ID. **Create / List / Get / Update Lead Form** manage the forms.
- **Send Conversion Events**: leads or sales from your CRM or shop for a rule of **Create Conversion**, up to 5000 per request and at most 90 days old, e.g. `{{ $input.all().map(i => ({ happened_at: Date.now(), email: i.json.email, value: i.json.total, event_id: i.json.id })) }}` in Events (JSON) with Execute Once on. Each one needs `email`, `sha256_email`, `user_ids`, `external_ids`, or `first_name` with `last_name`; `currency` is the ad account's by default. Upload-Post hashes the emails with SHA-256 before sending them to LinkedIn and stores neither the events nor the leads. If leads or conversions answer `403 linkedin_ads_scope_missing`, connect the ad account again.
- **Get Insights**: impressions, clicks, spend, conversions, leads and more by ad account, campaign group, campaign or creative, by day, month or in total, also split by company, job or place.
- **Extra Fields (JSON)** takes any other field with LinkedIn's own name (money as `{"amount": "50", "currencyCode": "USD"}`, times in epoch milliseconds). When you update a campaign group, a campaign or a creative, `null` removes the field.
- The node never repeats a write by itself. If you turn on Retry On Fail for a write, set an **Idempotency Key** where the operation has it: the same key within 10 minutes answers `409 duplicate_request` instead of repeating the change. After `502 write_outcome_unknown` look at LinkedIn Campaign Manager before you try again: the change may be applied.

### Scheduled Posts
- **List Scheduled Posts**: Lists future scheduled jobs.
- **Cancel Scheduled Post**: Cancels a scheduled job by its Job ID.
- **Edit Scheduled Post**: Updates a scheduled job (e.g., new scheduled date/time).
  - Tip: You can schedule any Upload action by providing the `Scheduled Date` during upload.

### Platform Selectors (Dynamic)
- **Facebook Pages**: Dynamic picker for Facebook pages, or enter ID via expression. Required for all Facebook operations.
- **LinkedIn Pages**: Dynamic picker for organization pages with "Me (Personal Profile)" option, or enter ID via expression.
- **Pinterest Boards**: Dynamic picker for Pinterest boards, or enter ID via expression. Required for all Pinterest operations.

### User Actions (incl. JWT for custom platform integration)
- ⚠️ **JWT endpoints are only needed if you integrate Upload-Post into your own platform** and want end-users to link their social accounts via your UI.
- **List Users**: Retrieve Upload-Post profiles created under your API key.
- **Create User**: Create a new user profile.
  - Parameters: New User Identifier (username).
- **Delete User**: Delete an existing user profile.
  - Parameters: Username to delete.
- **Generate JWT (for platform integration)**: Generate a connection URL (JWT) for a given profile so the user can link social accounts.
  - Parameters: User Identifier, optional redirect URL, logo image URL, redirect button text, platform restrictions, calendar options, connect title/description, language, UI labels.
  - **Language**: forces the connection page language. Supported: English, Spanish, German, French, Portuguese, Polish, Turkish. Leave on Auto-Detect to use the visitor's browser language (falls back to English).
  - **UI Labels**: white-label overrides for individual connection page texts, as key/value pairs (sent as `ui_labels`). The key is an i18n dot-path such as `connect.connectButton`, the value the replacement string. The API accepts up to 100 entries, keys matching `^[a-zA-Z0-9_.]+$` and values of up to 300 characters, and rejects the request otherwise.
- **Validate JWT (for platform integration)**: Validate a connection token from your backend.
  - Parameters: JWT token (password field).
  - The API response is returned as-is; its `profile` object also carries the `ui_labels` map configured for that profile.
- **Get / Update Notification Preferences, Test Notifications**: Webhook URL and events (`upload_completed`, `social_account.*`, `dm_received`, `comment_received`).
  - Webhooks are delivered **at least once**: a timeout, connection error, `5xx`, `408` or `429` is retried up to 6 attempts over about 8.5 hours (+1 min, +5 min, +30 min, +2 h, +6 h) with the same body and the same `X-Upload-Post-Delivery` header, so deduplicate by that header. `X-Upload-Post-Attempt` carries the attempt number. Other `4xx` answers are final.
- **List Webhook Deliveries**: The last 7 days of outgoing webhooks, newest first, with status (`pending`, `delivered`, `failed`, `cancelled`), attempts and the HTTP code your endpoint answered.
  - Parameters: Event, Status, Request ID, Job ID, Profile Username (all optional filters), Page Size (1-100, default 20), Page (1-50), Include Payload.
- **Get Webhook Delivery**: One delivery with its attempts and the exact payload that was sent.
- **Redeliver Webhook**: Send a logged delivery again now, to the webhook URL configured today. It is a new delivery with its own ID (`X-Upload-Post-Redelivery-Of` names the original). `409` when there is no webhook, event subscription or allowed URL to send it to.

### Comment Actions
The comment endpoints are shaped like the rest of the API: **one endpoint per question, with a `platform` parameter** that says which connected network is being asked. There is no endpoint per social network.
- **Get Post Comments**: Comments on a post from the network given by `Platform`.
  - Parameters: User Identifier, Platform, Post ID or URL, Comment ID (optional), Page Size (optional, 1-50), After (Cursor) (optional, the `pagination.next_cursor` of the previous page).
  - Instagram and Facebook accept the media ID or the post URL, YouTube the video ID, LinkedIn the post URN, TikTok the video ID. TikTok has no URL lookup, so pasting a URL fails with a descriptive error instead of an upstream one.
  - Fill **Comment ID** to get the replies to that comment instead of the top-level comments of the post. It is the same question with one parameter more, not a separate operation. Replies work on Instagram, Facebook, LinkedIn (company Pages), TikTok, Threads and YouTube; X and Bluesky answer `platform_not_supported`.
    - Instagram: the numeric comment ID. Facebook: the `{post}_{comment}` ID; Post ID is still needed (its `{page_id}_` prefix picks the Page). LinkedIn: preferably the `comment_urn` from the listing; a bare ID is only looked up among the post's first 250 comments (`404 linkedin_comment_not_found` otherwise).
    - Errors: `400 invalid_comment_id` (wrong format), `404 comment_not_found` (Instagram/Facebook), `403 linkedin_personal_not_supported` / `linkedin_page_access_denied`. A comment without replies is a `200` with an empty list.
- **Comment Action**: Moderate one comment — hide, unhide, like, unlike, pin or unpin it.
  - Parameters: User Identifier, Platform, Comment ID, Action, Post ID (shown only when it is needed).
  - Each action carries its own inverse, so there is no separate toggle: `hide`/`unhide`, `like`/`unlike`, `pin`/`unpin`.
  - **Post ID** is required for `hide`, `unhide`, `pin` and `unpin`, and is never sent for `like`/`unlike` — the API rejects a like that carries a post. The node checks it before the request leaves n8n.
  - TikTok is the network that answers this today, and its profile needs the `comments` capability (see the `capabilities` array returned by **List Users**); an account connected before that capability existed has to reconnect TikTok.
- **Private Reply to Comment**: DM the author of a comment. Instagram only.
- **Public Reply to Comment**: Public reply under the comment. Instagram only.
- **Create Comment**: Top-level comment or reply (Instagram replies only; TikTok always needs the video ID).
- **Delete Comment**: Delete a comment you own or that is on your post.
- **Create / List / Pause / Resume / Delete AutoDM Rule** (Instagram, account-wide): one rule answers with a DM every comment on any post or reel of the account, present and future, plus story replies, story mentions and DMs with a keyword. Rules never expire, do not count towards the 2 monitors per profile per day, and work from Meta webhooks only.
  - Create parameters: User Identifier, Reply Message (max 1,000 characters; 640 with buttons), Triggers (`comment`, `story_reply`, `story_mention`, `dm_keyword`), Trigger Keywords (comma-separated, up to 20; required for `dm_keyword`), Buttons (up to 3), Per-User Cooldown (whole hours, 0-720, default 24; story and DM triggers always wait at least 24 h).
  - Up to 10 rules per Instagram account. A post with its own monitor is answered by that monitor only. Pace: 25 DMs per account every 15 minutes plus the plan's daily DM allowance; what does not fit is queued for up to 24 hours.
  - List shows each rule's `status` (`active`, `paused`, `reconnect_required`, `stopped` with `stop_reason`, `disabled`), `stats`, `pending` and `webhook` (`receiving_events`, `last_event_at`, `hint`): if Meta stops sending events to an account, you see it there.
  - Errors: `502 webhook_subscription_failed` (reconnect Instagram), `409 duplicate_rule` / `rule_limit_reached` / `rule_creation_in_progress` / `rule_stopped`, `503 account_rules_disabled`.

### Direct Message Actions
- **Send DM**: Send a direct message from the Instagram, Facebook Page (Messenger), WhatsApp or Bluesky account of a profile, or a sender action.
  - Parameters: User Identifier, Platform, Recipient ID, Message, Reply To, Sender Action, Message ID, Reaction; Instagram: Buttons, Extra Fields (JSON: `attachments`, `quick_replies`, `generic_template`); WhatsApp: Action, Template Name / Language / Components, Attachments, Location, Contacts, Interactive Message (Reply Buttons, List, Call-to-Action URL Button, Header, Footer), Extra Fields (JSON); Facebook Messenger: Buttons, Quick Replies, Attachments, Page ID, Extra Fields (JSON); Bluesky: Conversation ID, Share Bluesky Post URL.
  - WhatsApp: a messaging channel only (WhatsApp does not publish posts). The profile connects its own WhatsApp Business number (Meta bills the conversations to that WhatsApp Business account). Recipient ID is the phone number in international format (`+34600111222`). Free text (up to 4,096 characters) only within 24 hours of the person's last message; after that only an approved **template** is delivered (otherwise `meta_error_code 131047`). Attachments (up to 10: image, video, audio, document, sticker) by HTTPS URL or by the `media_id` of **Upload WhatsApp Media**; a single image, video or document takes Message as caption. Location, contacts (1-10 cards) and interactive messages (up to 3 reply buttons, a list of up to 10 rows, or a link button; Message is the body, max 1,024) are sent as their own message type. Actions on a received message (Message ID = its `wamid`): React, Remove Reaction, Mark Read (optionally with typing), Typing On; they spend no DM quota. Errors: `400 whatsapp_invalid_request`, `401 whatsapp_reauth_required` (reconnect the number), `meta_error_code 131026` (undeliverable), `131030` (test number: recipient not allowed).
  - Instagram: the person must have written to the account in the last 24 hours. Sender actions: `typing_on`, `typing_off`, `mark_seen`, `react`, `unreact`.
  - Facebook Messenger (Platform: Facebook Messenger): sends from the Facebook Page connected to the profile (Page ID: another connected Page). Recipient ID is the person's PSID (the sender ID in the `dm_received` webhook). Only within 24 hours of the person's last message (`400 dm_window_blocked` after that). Message up to 2,000 characters; up to 3 Buttons (link with URL, or postback with Payload; they need a Message, max 640); up to 13 Quick Replies; Attachments (image, video, audio, file) by HTTPS URL or by the `attachment_id` of **Upload WhatsApp or Messenger Media**; Reply To quotes a message. Sender actions: `typing_on`, `typing_off`, `mark_seen`. Facebook accounts connected before Messenger was available must **reconnect Facebook once**: until then the call fails with `403 messenger_reconnect_required` and a `reconnect_url`.
  - Bluesky: the account must be connected with an app password created with **"Allow access to your direct messages"** (otherwise `403 bluesky_dm_scope_missing`: create one in Bluesky > Settings > Privacy and security > App passwords and reconnect). Recipient ID is a handle, DID or profile link. Messages up to 1,000 characters, up to 10 clickable `@mentions`; a Bluesky post can be shared; no images or files. Sender actions: `mark_read`, `react`/`unreact` (a single emoji), `delete` (for you), `accept`, `mute`, `unmute`, `leave`.
  - Bluesky `504 bluesky_send_unconfirmed` (`retryable: false`) means the DM may have gone out: read the conversation before sending again. `403 bluesky_recipient_unavailable` carries the `reason` and spends no quota.
- **List Conversations**: DM conversations newest first, with participants and recent messages.
  - Parameters: User Identifier, Platform, Page Size, Messages per Conversation, Cursor, Since, Participant ID; Bluesky: Conversation ID, Messages Cursor, Status (`request`/`accepted`), Read State (`unread`).
  - Bluesky returns at most 25 conversations per page; when a page takes too long the rest come with only their latest message and `messages_truncated: true`.
  - WhatsApp: Participant ID is a phone number; received media come with a `media_id` (download it with **Download WhatsApp Media**).
  - Facebook Messenger: the conversations of the profile's Facebook Page (Page ID: another connected Page), with the customer's name and picture.
  - New DMs can also reach you as the `dm_received` webhook (Bluesky is checked every 5 minutes).
- **Upload WhatsApp or Messenger Media**: Upload a file from a binary property. WhatsApp returns a `media_id`; Facebook Messenger (Platform: Facebook Messenger, optional Page ID) stores a reusable attachment of the Page, up to 25 MB, and returns an `attachment_id`; use either in Send DM attachments. WhatsApp limits: image 5 MB (JPEG/PNG), video 16 MB (MP4/3GPP), audio 16 MB, document 100 MB, sticker 500 KB (WebP).
- **Download WhatsApp Media**: Download a `media_id` (a file someone sent you) into a binary property, with its MIME type.
- **List / Create / Delete WhatsApp Templates**: Message templates of the WhatsApp Business account. Create takes Name (lowercase, numbers, underscores), Category (`UTILITY`, `MARKETING`, `AUTHENTICATION`), Language and either Body (with `{{1}}` variables), Body Examples, Header, Footer and Buttons (URL, phone or quick reply), or Components (JSON, Meta format). Meta reviews each template (`PENDING`, then `APPROVED` or `REJECTED`).
- **Get / Update WhatsApp Business Profile**: About, address, description, email, websites (up to 2), category and profile photo (JPEG/PNG up to 5 MB from a binary property) of the connected number.
- **List / Create or Update / Delete WhatsApp QR Codes**: QR codes and wa.me links that open a chat with your number and a prefilled message (max 140 characters).

### Insight Actions
Two more questions with a `platform` parameter, not two TikTok endpoints. A network that cannot answer a question replies with `platform_not_supported` and the list of the ones that can; today that network is TikTok, whose profile needs the `profile_analytics` capability (see the `capabilities` array returned by **List Users**).
- **Get Audience**: Who follows the profile and when they are around — audience countries, cities, age brackets and genders, followers online per hour, daily followers gained and lost, profile actions and the bio.
  - Parameters: User Identifier, Platform, Start Date, End Date, Benchmark Category (all optional except the first two).
  - Dates are `YYYY-MM-DD`. The window is clamped **by the server**: 60 days at most, and End Date always below today. A wider range is trimmed, not rejected, so the node sends it as typed.
  - Filling **Benchmark Category** adds a `benchmark` object with that niche's averages (comments, engagement rate, follower count and growth, likes, shares, video count and views) next to the account's own numbers. The 25 accepted values come back in `benchmark_categories` on every response, so filling a picker needs no extra call.
  - Use this to know *who* the audience is and *when* to post; use **Get Post Analytics** for how a given post did.
- **Get Suggestions**: What to write about — hashtags or the searches people run around a seed word.
  - Parameters: User Identifier, Platform, Type (`hashtags` / `keywords`), Query, Country Code, Language.
  - `Type = hashtags` answers with `hashtags: [{ name, view_count }]`; `Type = keywords` answers with `keywords: [...]`. One endpoint, told apart by `type`, not by operation.

Refer to the [Upload Post API Documentation](https://docs.upload-post.com) for detailed information on parameters and platform requirements.

### Waiting for asynchronous uploads

Some uploads are processed asynchronously and the API returns immediately with a `request_id`. This happens when:
- You enable "Upload Asynchronously" in the node, or
- The upload exceeds the server's synchronous wait window, in which case the API switches to async mode automatically.

Leaving "Upload Asynchronously" enabled is recommended. Turning it off holds the HTTP connection open for the whole upload, which makes a proxy or execution timeout — and therefore a retry — more likely.

You have two ways to handle this in n8n:

1) Best-effort polling inside the node
- In Upload operations (Photos/Video/Text), enable "Wait for Completion".
- Configure "Poll Interval (Seconds)" (default 10) and "Timeout (Seconds)".
- The node sleeps between checks (using n8n's `sleep`) and calls `GET /api/uploadposts/status?request_id=...` until success/failure or timeout.
- Note: This does not guarantee completion in hosted environments with strict execution limits.
- A post by a team Editor or Contributor that goes to approval comes back as `202` with `pending_approval: true` (or `approval_status: "draft"`) and an `approval_id`: nothing is published until the owner or an Admin approves it, so the node returns that answer at once instead of polling.

2) Workflow-level polling (recommended for reliability)
- Use the Upload operation, read `request_id` from its output.
- Add a Wait node (e.g., 10s), then call "Get Upload Status" passing the `request_id`.
- Loop with an IF node until the status is final (success/failed) or a max attempts limit is reached.

### Duplicate posts and retries

Every upload sends an `Idempotency-Key`. The API collapses two uploads carrying the same key within a 24-hour window into a single post, so a retried upload does not publish twice.

The key is derived from the workflow execution, the node, the run of the node (`$runIndex`), the item index and a hash of the content (every field, plus the name, type and size of each file). It stays the same when n8n's "Retry On Fail" re-runs the node, and changes for every pass of a loop (Loop Over Items runs the node again with item 0 each time) and for any other content. Versions up to 0.9.0 left the run and the content out, so in a loop every pass after the first got the first post back instead of publishing.

If a field changes on every attempt (an expression built from `$now`, for example), a retry counts as different content: set the "Idempotency Key" field yourself in that case, or when you drive retries from outside n8n and need to control the key.

If you saw duplicate posts on an older version of this node, upgrade: versions before 0.1.51 sent no key at all, and a node-level retry after a network timeout would publish the post a second time.

### Platform-Specific Options

#### New in 0.11.0
- **Threads Options**: GIF ID and Ghost Post (Upload Text), Spoiler Media (Upload Photo(s) / Video), Text Spoilers, Location ID (a Threads location id), Share to Instagram Story (optionally in dark mode; the result carries `crossreshare_to_ig_status`), Reply Approvals and Country Codes (geo-gating, for accounts Meta made eligible). Location and Share to Instagram need a Threads connection made after they were available: older ones fail with `account_permission_denied` until Threads is reconnected.
- **X Video and Clip Options**: video card title, description and call to action (Upload Video); clip of another post's video (Upload Text).
- **Facebook Text Options**, Upload Text: Backdated Time and its granularity.
- **Instagram Options (Single Video)**, Upload Photo(s): when the only item is a video it is published as a Reel with Cover URL, Thumbnail Offset, Share to Feed and Audio Name.
- **Direct Message > Get / Set / Delete Instagram Ice Breakers or Menu**: starter questions and persistent menu of the Instagram inbox (Instagram Login connections).
- **Create Comment**: a top-level comment on your own Instagram post (Post ID or Post URL, no Comment ID).
- **Create Comment > Image URL** (TikTok) and **Get Suggestions > Trending / Personalized** (TikTok).
- **Direct Message > Extra Fields (JSON)**, WhatsApp: flow, location_request, carousel and call_button.

#### Facebook
- **Page Selection**: Dynamic picker for Facebook pages (required for all operations).
- **Media Type (Video)**: Reels or Stories.
- **Video State**: Published or Draft.
- **Link (Text)**: URL for link preview in text posts.

#### LinkedIn
- **Mentions**: write `@[Exact Page Name](urn:li:organization:ID)`, `@[Name](urn:li:person:ID)` or `@company-vanity` in the LinkedIn post text (put them in the description for photos and videos). Get the URN and exact name with **Resolve LinkedIn Organization**.
- **Page Selection**: Dynamic picker for organization pages ("Me" option for personal profiles).
- **Visibility (Photos/Video)**: Public, Connections, Logged In, Container (video only).
- **Video Description**: User commentary for video posts.

#### Instagram
- **Media Type**: Image (feed photos), Stories, Reels (video).
- **Video Options**: Share to feed, collaborators (comma-separated usernames), cover URL, audio name, user tags (comma-separated), location ID, thumb offset.
- **Music on Reels** (Instagram Fields): **Instagram Audio ID** = an `audio_id` from Monitoring › Search Instagram Audio (`instagram_audio_id`), with optional **Instagram Audio Volume** (the track) and **Instagram Video Volume** (the video's own sound), 1-100; 0 leaves Instagram's default (100) and the volumes are only sent with an Audio ID. Reels only (`instagram_audio_reels_only` on a Story). Needs the `audio` capability on the Instagram account: an account connected before the current Instagram connection fails with `400 instagram_reconnect_required` and a `connect_url` until Instagram is reconnected once. **Audio Name** is different: it only renames the video's own sound.
- **Poll or comment prompt** (Instagram Fields, videos and photos): **Instagram Poll Options** (`instagram_poll`, 2-4 options of 1-25 characters, comma-separated or a JSON list such as `["Yes, sure", "No"]`; the caption is the question) with optional **Instagram Poll Extended**, or **Instagram Comment Prompt** (`instagram_comment_prompt`: the caption becomes a prompt answered in the comments). One per post, with a non-empty caption, on feed photos, carousels and Reels; not Stories. Results: Get Instagram Poll Results / Get Instagram Prompt Responses.
- **Paid partnership** (Instagram Fields): **Instagram Paid Partnership** (`instagram_paid_partnership`) adds the label; **Instagram Sponsor IDs** (`instagram_sponsor_ids`, up to 2 numeric Instagram user IDs from Get Instagram Business Account) names the brands and turns it on.
- Poll, comment prompt and Paid partnership need the newer Instagram connection: an account connected before it fails with `400 instagram_reconnect_required` and a `connect_url`, before anything is uploaded; reconnect Instagram once.
- **Photo Cover Index**: Which photo to use as cover (0-based index).

#### TikTok
- **Photo Options**: Auto-add music, disable comments, photo cover index, brand content toggles (paid partnerships/third-party brands vs own business).
- **Video Options**: Privacy level (Public/Mutual Friends/Followers/Self), disable duet/stitch/comments, cover timestamp (ms), brand content toggles, AI-generated content flag, post mode (Direct Post/Media Upload).
- **Brand Content**: Separate toggles for paid partnerships and own business promotion.

#### TikTok Advanced Video Options

> **Capability-gated.** `GET /api/uploadposts/users` returns a `capabilities`
> array on each TikTok account (`music`, `location`, `cover_image`,
> `cover_timestamp`, `draft`, `photo_privacy`, `video_privacy`,
> `inbox_fallback`, `profile_analytics`). If the connection does not declare the capability an option
> needs, the API ignores that field, the post still publishes and the response
> includes a per-field warning — reconnect the TikTok account to enable it.
> These options are only sent when actually filled in, so leaving them at their
> defaults keeps the previous behaviour.

- **Music** (`music`): TikTok Music ID — the `id` of a track returned by `GET /api/uploadposts/tiktok/music/trending` or `GET /api/uploadposts/tiktok/music/search` (not its `commercial_music_id`) — plus music volume (0-100) and music start/end offsets in ms. The Music ID works on **video and photo** posts; the volume and the offsets are video-only, because TikTok's photo contract takes the track id alone.

  To pick a track by name inside a workflow, put an **HTTP Request** node before
  this one calling
  `GET https://api.upload-post.com/api/uploadposts/tiktok/music/search?profile=<profile>&q=<song or artist>`
  with the header `Authorization: Apikey <your key>`, and feed `tracks[0].id`
  into TikTok Music ID. It also accepts `genre`, `country_code`, `date_range`
  and `limit`. Note that TikTok has **no music search endpoint**: the search
  runs over the trending charts Upload-Post caches per genre/country/period, so
  it finds trending tracks, not TikTok's entire catalogue.
- **Original Sound Volume**: Volume (0-100) of the video's own audio when music is added. Keep it above 0 so the original audio is not muted. Music volume and original sound volume are only sent when a Music ID is set.
- **Location** (`location`): TikTok Location ID plus TikTok Location Name — TikTok requires both together. Works on video and photo posts.
- **Cover Image URL** (`cover_image`): Custom cover image, takes priority over the cover timestamp. Video only.
- **Is AI Generated**: AI-generated content disclosure. Works on video and photo posts.
- **Upload to Draft** (`draft`): Sends the video to TikTok drafts instead of publishing; TikTok then ignores the rest of the post settings. Video only.

> **Privacy level on TikTok.** `privacy_level` is accepted on video and photo
> uploads alike (capabilities `video_privacy` / `photo_privacy`), but **TikTok
> decides per account which values are available**: a private account is offered
> Followers / Mutual Friends / Self Only and has no Public. Asking for one the
> account does not have fails with `tiktok_privacy_unavailable`, and the error
> lists the ones it does have. The **Account Default** option on the TikTok
> Privacy Level (Video) field sends nothing and lets TikTok apply the account's
> own setting — the only choice guaranteed to work on every account, and the
> default for new nodes. Photo posts default to Public. To pick a value up front,
> query `GET /api/uploadposts/tiktok/settings?profile=<profile>` from an HTTP
> Request node and read `privacy_level_options`.

#### YouTube
- **Video Metadata**: Tags (comma-separated), category ID, privacy status (public/unlisted/private), embeddable, license, public stats viewable.
- **Compliance**: Made for kids declaration, self-declared made for kids (COPPA), contains synthetic media (AI transparency), has paid product placement (FTC).
- **Geo-Restrictions**: Allowed/blocked countries (ISO 3166-1 alpha-2 codes, mutually exclusive).
- **Language Settings**: Default language (title/description), default audio language.
- **Recording Date**: ISO 8601 timestamp.
- **Thumbnail**: Custom thumbnail via URL or binary file.

#### X (Twitter)
- **Common Options**: Tagged user IDs (comma-separated), reply settings (everyone/following/mentioned/verified/subscribers), geo place ID, long text as single post.
- **Video/Photo Options**: Nullcast (promoted-only posts), place ID.
- **Text Options**: Poll options (2-4 options, 25 chars max each, 5-10080 min duration), poll reply settings, post URL, quote tweet ID, card URI, direct message deep link.
- **Community Features**: Community ID, share with followers.
- **Super Followers**: Exclusive content for super followers.
- **Validation**: Poll options mutually exclusive with card URI, quote tweet ID, and direct message deep link.

#### Threads
- **Text Options**: Long text as single post (otherwise creates thread if >500 chars).
- **Video Options**: Description override support.

#### Pinterest
- **Board Selection**: Dynamic picker for Pinterest boards (required).
- **Link**: Optional link attachment.
- **Video Cover**: URL, base64 data with content type, or keyframe timestamp.

#### Reddit
- **Text Options**: Subreddit (without r/), flair ID for post categorization.

#### Bluesky
- **Images**: 4 per post by default (more are dropped with a warning). Turn on **Bluesky Gallery** (Upload Photo(s)) to publish up to 10 images as a gallery; with more than 10 the first 10 are published and the response carries a warning.

### Validation Rules & Restrictions

#### X (Twitter) Poll Validation
- **Options Count**: Must contain 2-4 non-empty options.
- **Option Length**: Each option cannot exceed 25 characters.
- **Duration**: Must be between 5 and 10080 minutes (5 minutes to 7 days).
- **Mutually Exclusive**: Poll options cannot be used with Card URI, Quote Tweet ID, or Direct Message Deep Link.

#### Platform-Specific Requirements
- **Facebook**: Page selection is required for all operations.
- **Pinterest**: Board selection is required for all operations.
- **LinkedIn Photos**: Only supports PUBLIC visibility (API limitation).
- **YouTube**: Allowed/blocked countries are mutually exclusive.
- **Instagram Video**: Media type automatically defaults to REELS if invalid, IMAGE for photos.
- **TikTok Photos**: Media type automatically defaults to IMAGE if invalid.

#### File Handling
- **Photos**: Comma-separated list supporting both file paths and URLs.
- **Videos**: Single file path or URL.
- **YouTube Thumbnails**: Supports both URL and binary file uploads.
- **Pinterest Covers**: Multiple options (URL, base64 data with content type, or keyframe timestamp).

#### Scheduling
- **Date Format**: Automatic conversion to ISO 8601 with UTC timezone if not provided.
- **Asynchronous Processing**: Automatic fallback to async mode if upload exceeds 59 seconds.

### Title & Description Overrides
- **`Title / Main Content`**: Generic title used across platforms.
- **Platform Title Overrides**: `[platform]_title` (e.g., `x_title`, `pinterest_title`, `threads_title`).
  - Available for: instagram, facebook, tiktok, linkedin, x, youtube, pinterest, threads
- **`Description (Optional)`**: Generic description used for LinkedIn, Facebook, YouTube, Pinterest, TikTok when supported, and as the Instagram caption.
- **Platform Description Overrides**: `[platform]_description` (e.g., `youtube_description`, `linkedin_description`).
  - Available for: facebook, tiktok, linkedin, youtube, pinterest, instagram
- **Instagram caption**: Instagram Description, else Instagram Title (unless it is just a copy of the title and a Description is set), else Description, else the title. They are never joined.
- **`First Comment`**: Generic first comment posted right after publishing.
- **Platform First Comment Overrides**: `[platform]_first_comment` (e.g., `instagram_first_comment`, `tiktok_first_comment`).
  - Available for: instagram, facebook, x, threads, youtube (video only), reddit, bluesky, linkedin, tiktok (media only).
  - TikTok needs the `comments` capability on the profile's TikTok account.

**⚠️ Runtime Validations**: The node performs automatic validations at runtime including poll constraints, mutually exclusive field checks, and platform-specific requirements. Invalid configurations will throw descriptive error messages.

Related docs:
- Profiles & JWT reference (context): [User Profiles API](https://docs.upload-post.com/api/user-profiles#create-user-profile)

## Examples

Importable example workflows live in [`examples/`](examples/):

- **Cross-post a short video** — publish one video to Instagram,
  YouTube and TikTok in a single run
  ([`examples/cross-post-short-video.json`](examples/cross-post-short-video.json)).

## Resources

*   [n8n community nodes documentation](https://docs.n8n.io/integrations/community-nodes/)
*   [Upload Post Website](https://www.upload-post.com/)
*   [Upload Post API Documentation](https://docs.upload-post.com)

## Compatibility

Tested with n8n version 1.x. The Upload Post Trigger was checked on n8n 2.47 (loading, credential, activation, signed deliveries, test URL).
Requires Node.js version 20.15 or later.

## Development

If you want to contribute to this node or run it locally for development:

1.  Clone this repository: `git clone https://github.com/Upload-Post/n8n-nodes-upload-post` (replace `your-github-username`)
2.  Install dependencies: `npm i`
3.  Build the node: `npm run build`
4.  Link the package to your n8n instance for testing. Refer to [Run your node locally](https://docs.n8n.io/integrations/creating-nodes/test/run-node-locally/).
5.  Tests: `npm test`. Before publishing, run n8n's review scan on the source: `npx @n8n/scan-community-package .` must show no errors and no warnings.

New parameters go in version 2 (`nodes/UploadPost/UploadPost.node.ts`): a required field at the top level (`required: true`), an optional one inside a collection. A new collection that holds fields read by name must be listed in `V2_FIELD_COLLECTIONS`. The version 1 descriptions in `v1/` are frozen.

## License

[MIT](LICENSE.md)
<!-- deployed 2026-03-16 17:49 UTC -->
