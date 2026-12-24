# Changelog

## 0.23.0

- New **LinkedIn Ad** resource. Ads on your own LinkedIn ad account: LinkedIn charges the spend, Upload-Post never does, and everything is created as a draft unless Status is Active. Amounts are in the ad account's currency. Version 2 only.
  - **Boost Post** (campaign group, campaign, targeting and creative for a Page post in one call), and campaign groups, campaigns and creatives (Create, List, Get, Update, Pause, Resume, Archive, Delete).
  - **List Targeting Facets**, **Search Targeting Values**, **Count Audience**, **Get Budget Pricing**, **Get Insights**, **List Pages**, **List Page Posts**, **Create Post** (only shows as an ad) and **Upload Image** (from a URL).
  - **List Leads**, lead forms (Create, List, Get, Update), conversion rules (Create, List, Update, **Associate Conversion**) and **Send Conversion Events**.
  - **Get Connect Link**, **List Sign-In Accounts**, **Connect Account**, **List / Get / Update / Disconnect Account** and **List / Set / Remove Account User**. It is its own LinkedIn sign-in: the LinkedIn connection you publish with is not touched. The ad account goes in the `X-Ads-Account-Id` header; the profile in the query.
  - Deletes need **Confirm Delete**. The node never repeats a write; set an **Idempotency Key** (Additional Fields), where the operation has it, before you turn on Retry On Fail.

## 0.22.0

- New **X Ad** resource. Ads on your own X ad account: X charges the spend, Upload-Post never does, and campaigns and line items are created paused unless Status is Active. Amounts are in the ad account's currency (the node converts them to micros). Version 2 only.
  - **Boost Post** (campaign, line item, targeting and promoted post in one call), campaigns and line items (Create, List, Get, Update, Pause, Resume, Delete), **Promote Post**, **List / Delete Promoted Post**, **List Posts** and **Create Post** (promoted only by default).
  - **Add / List / Delete Targeting** and **Search Targeting Values**, custom audiences and their users, lead forms (read only) and **Get Insights**.
  - **Get Connect Link**, **List Sign-In Accounts**, **Connect Account**, **List / Get / Disconnect Account**, **Get Account Access**, **List Funding Instruments** and **List Promotable Users**. The ad account goes in the `X-Ads-Account-Id` header; the profile in the query.
  - X's rules are in the field descriptions: a campaign takes no daily budget and each line item needs one, the line items of a campaign share one objective, Followers needs Product Type Promoted Account, and without targeting X serves the ads worldwide.
  - Deletes need **Confirm Delete**. The node never repeats a write; set an **Idempotency Key** (Additional Fields) before you turn on Retry On Fail.

## 0.21.0

- **Instagram poll, comment prompt and Paid partnership** (Upload Video and Upload Photo(s) › Instagram Fields): **Instagram Poll Options** (`instagram_poll`: 2-4 options of 1-25 characters, comma-separated or a JSON list; the caption is the question) with **Instagram Poll Extended**, **Instagram Comment Prompt** (`instagram_comment_prompt`), **Instagram Paid Partnership** (`instagram_paid_partnership`) and **Instagram Sponsor IDs** (`instagram_sponsor_ids`, up to 2 numeric Instagram user IDs; they turn the label on). Poll and comment prompt: one per post, with a caption, on feed photos, carousels and Reels, not Stories. Sent only when filled. Version 2 only.
- **Status & History**: **Get Instagram Business Account** (`GET /api/uploadposts/instagram/business-discovery`: ID, followers, bio and recent posts of another Business or Creator account), **Get Instagram Collaboration Invites**, **Get Instagram Collaborative Media**, **Get Instagram Poll Results**, **Get Instagram Prompt Responses** and **Get Instagram Copyright Check** (`media/{media_id}/poll|prompt-responses|copyright`; a photo answers `400 instagram_copyright_video_only`). Version 2 only.
- **Post Action › Answer Instagram Collaboration Invite**: accept or decline (`POST /api/uploadposts/instagram/collaboration-invites`; 50 answers per account and day). Version 2 only.
- All of them need the newer Instagram connection: an account connected before it answers `400 instagram_reconnect_required` with a `connect_url`; reconnect Instagram once.
- production-switches no longer forbids `instagram_poll` and `instagram_paid_partnership` (product tags stay forbidden) and checks the new fields and operations.

## 0.20.0

- **Instagram music on Reels** (Upload Video › Instagram Fields): **Instagram Audio ID** (`instagram_audio_id`, the `audio_id` of a search result), **Instagram Audio Volume** and **Instagram Video Volume** (1-100; 0 leaves Instagram's default; only sent with an Audio ID). Reels only. Version 2 only.
- **Monitoring › Search Instagram Audio**: trending music, a search by song or artist (Query), original sounds (Audio Type) or one audio by Audio ID (`GET /api/uploadposts/instagram/audio`). Version 2 only.
- Both need the `audio` capability on the Instagram account (`capabilities` in Get Users). An account connected before the current Instagram connection answers `400 instagram_reconnect_required` with a `connect_url`: reconnect Instagram once.
- **Instagram Audio Name** now says what it does: it renames the video's own sound and adds no music.

## 0.19.0

- **Threads Options** on Upload Text, Upload Photo(s) and Upload Video (Meta approved the permissions on 2026-12-17): **Location ID** (tag a place, `threads_location_id`), **Share to Instagram Story** and **Share to Instagram Story in Dark Mode** (`threads_share_to_instagram[_dark_mode]`; the result carries `crossreshare_to_ig_status`), **Reply Approvals** (`threads_enable_reply_approvals`) and **Country Codes** (`threads_allowlisted_country_codes`, comma-separated ISO codes, for accounts Meta made eligible). Location and Share to Instagram need a Threads connection made after they were available: older ones fail with `account_permission_denied` until Threads is reconnected.
- **Post Actions › Unpublish Post** offers **Threads** (100 deletions per account per 24 hours; `403 threads_reconnect_required` on connections made before deletion was available). Threads posts still cannot be edited.

## 0.18.0 (2026-12-16)

- **TikTok Ad › Call API**: any operation of TikTok's Marketing API v1.3 by Method and Endpoint, with TikTok's own Query (JSON) and Body (JSON); **List API Operations** (Area, Search) lists them. Created objects are paused; deletes and money operations need **Confirm**.
- **TikTok Ad › Get Capabilities**: what the ad account authorized per area and which areas need it reconnected.
- **TikTok Ad area resources**: Account and Billing, Audiences and Targeting, Business Center, Campaign Extras, Catalog, Commerce, Creative Library, Engagement, Measurement, Reporting and Smart+, one operation per route (365), generated from the API's OpenAPI by `scripts/gen-tiktok-ads-areas.mjs`. Created objects are paused; deletes, irreversible changes and money operations need **Confirm**.
- **TikTok Ad › operations that may answer a file** (Get Business Center Invoice Task once a `BILLING_REPORT` task is done, Download Report Task, Download MMM Request, Download Leads): the file comes out as binary data (property `data`); a JSON answer (a task still running, a download link) stays the item.
- **TikTok Ad › Reporting › Get GMV Max Report** lists `store_ids` and `dimensions` as required, as the API does.

## 0.17.0

- **Node version 2** (Upload Post and Upload Post Trigger), the default for nodes you add from now on. It follows n8n's layout for community nodes: required fields at the top, optional ones in collections you open with **Add Field**.
  - Each network's own fields (title, description, privacy, first comment, cover...) are under **TikTok Fields**, **Instagram Fields**, **YouTube Fields** and so on, shown when that network is selected. The general optional fields of every operation (Description, Scheduled Date, Timezone, Add to Queue, First Comment, Upload Asynchronously, Idempotency Key, filters, page size...) are under **Additional Fields**.
  - On top, marked required: **Title / Main Content** for Upload Text and Upload Document (under Additional Fields for photos and videos, where most networks do not need it), Recipient ID for Send DM (except Bluesky, which also takes a Conversation ID), Job ID of Cancel/Edit Scheduled, QR Code ID of Delete WhatsApp QR Code, and the choices other fields depend on (Comment and DM Platform, Facebook and Instagram media type, Google Business Topic Type, Wait for Completion, Interactive Message, whose "None" is now a value of its own).
  - JSON fields (WhatsApp template components, contacts and list, Instagram ice breakers and persistent menu, extra fields...) are under Additional Fields as well. **List (JSON)** is a required field at the top when Interactive Message is List.
  - Upload Post Trigger: **Profile** and **Verify Signature** are under **Options** (Verify Signature still on unless you turn it off).
- **Version 1 is unchanged**: workflows saved before 0.17.0 keep their nodes on version 1, with the same fields and the same requests. Nothing to migrate; a node only moves to version 2 if you add it again.
- Same requests on both versions: a test checks, with n8n's own parameter resolution, that version 2 gives every field the value version 1 gives it in about 29,000 combinations of operation, network and choice.

## 0.16.0

- **Direct Message → Facebook Messenger**: Send and List Conversations offer Platform **Facebook Messenger** (`platform: facebook`). Messages go from the Facebook Page connected to the profile (**Page ID** for another connected Page) to the person's PSID (the sender ID in `dm_received`), within 24 hours of their last message (`400 dm_window_blocked` after that). Send takes Message (up to 2,000 characters), **Buttons** (link or postback **Payload**, up to 3), **Quick Replies** (up to 13), **Attachments** (image, video, audio, file by HTTPS URL or `attachment_id`), Reply To, sender actions Typing On / Typing Off / Mark Seen and Extra Fields (JSON).
- **Upload WhatsApp or Messenger Media** (was Upload WhatsApp Media; same operation) has a **Platform** option: Facebook Messenger uploads a reusable attachment of the Page (up to 25 MB, optional Page ID) and returns an `attachment_id`. Media Type adds File.
- Facebook accounts connected before Messenger was available must reconnect Facebook once: until then the calls fail with `403 messenger_reconnect_required` and a `reconnect_url`.

## 0.15.3

- **Upload Video → Facebook Reels Over 90 Seconds** (shown for Reels): Meta's Reels take 3-90 s. **Publish Whole as Page Video** (the default) lets the API publish a longer Reel entire as a regular Page video, with a warning in the result (collaborators and the AI label are then ignored); **Trim to 90 Seconds** sends `facebook_long_reel=trim` to cut it and keep it a Reel, as before.

## 0.15.2

- n8n verification: no error is swallowed silently. **Update Notification Preferences** now fails the item, and sends nothing, when it cannot read the saved channels (before, it went on as if there were none, and the update could drop the saved Telegram, Slack and WhatsApp channels). The other two fallbacks (a non-JSON API body kept as text, run index 0 for the idempotency key when n8n does not give one) are deliberate and now say why.

## 0.15.1

- **Instagram caption**: Description (Optional) is now shown and sent for Instagram, and there is a new **Instagram Description (Override)**. The caption is Instagram Description, else Instagram Title (unless it is just a copy of the title and a Description is set), else Description, else the title; they are never joined. Before, the node did not send Description when Instagram was the only network with one.
- **Comment Action** offers **Facebook** (hide, unhide, like, unlike). Post ID on Facebook is `{pageId}_{postId}`, as Get Post Comments returns it: it tells the API which Page the comment is on. Delete Comment on Facebook should set Post ID the same way.
- The **Pinterest board** picker sends the profile as `user` (the standard name) as well as `profile`. With several Pinterest accounts and no profile, the API returns the first one's boards.

## 0.15.0

- New **Pinterest Ad** resource. Ads on your own Pinterest ad account: Pinterest charges the spend, Upload-Post never does, and everything is created paused unless Status is Active. Amounts are in the ad account's currency (the node converts them to Pinterest's micro-currency).
  - **Get Connect Link**, **List Accounts**, **Get Account**, **Disconnect Account**; the ad account is chosen with Profile or Ad Account ID (sent in the `X-Ads-Account-Id` header, never in the URL). Connecting ads does not change the Pinterest publishing connection.
  - **Create / List / Update** campaigns (objective, daily spend cap), ad groups (billable event, bid, daily budget, countries) and ads (a Pin from **List Pins**, creative type, destination URL), with **Additional Fields (JSON)** for any other Pinterest field; **Pause**, **Resume** and **Archive** at each level.
  - **Get Insights** by ad account, campaign, ad group or ad (dates, granularity, columns).
  - **Call API** for any other ads operation of Pinterest API v5 (audiences, keywords, conversion tags, targeting values, reports...), listed by **List API Operations**; deleting needs Confirm Delete.

## 0.14.1

- n8n verification: operation names no longer repeat their resource (User: **Create**, **Delete**, **List**; DM: **Send**). Only the labels change, so existing workflows keep working.

## 0.14.0

- New **TikTok Ad** resource (launch release: published when TikTok Ads is switched on for every customer). Ads on your own TikTok ad account: TikTok charges the spend, Upload-Post never does, and everything is created paused unless Status is Active.
  - **Get Connect Link**, **List Accounts**, **Get Account**, **Disconnect Account**; the ad account is chosen with Profile or Ad Account ID.
  - **Boost Post** (campaign + ad group + Spark Ad for a post of the TikTok account linked to the ad account; Identity ID from **List Identities**, Post ID from **List Posts**), with **Pause All Levels** on by default.
  - **Create / List / Update** campaigns, ad groups and ads, and **Pause**, **Resume** and **Delete** (needs Confirm Delete) at each level.
  - **Get Report** (by level, breakdown by day, age, gender, country or platform), **List Countries**, **List Interests**, **List Audiences**, **Create Customer File Audience**, **Create Lookalike Audience**, **Delete Audience**, **Upload Video** and **Upload Image**.
  - The node checks TikTok's rules before sending: a Call to Action needs a Landing Page URL, View Profile only with the Followers goal, the Traffic goal needs a Landing Page URL.

## 0.13.0

- Phone numbers (still not generally available: the API answers `403 phone_numbers_not_available` until phone numbers are available for your account):
  - **A declined identity review keeps the payment** (before, it was refunded at once). The number stays `regulatory_declined` with the monthly charge paused; fix it with **Fix Identity Review** (no second charge). If nothing is fixed within 30 days, or the number is released, the purchase is cancelled and refunded. On approval the number becomes active and the monthly charge resumes (no new proration). The `next_step` of a `pending_regulatory` purchase, the Phone Number Declined trigger event and the Release text say so.
  - **Get Identity Review**: review status, the requirements to fix (`needs_fix`), the fields to send again and the reviewer thread, plus a `next_step` while the number is declined (Get too) with the `remediation_deadline_at` date when present. A declined number carries `declined_at` and `remediation_deadline_at` (`declined_at` + 30 days).
  - **Fix Identity Review**: only the corrected Identity Values, Documents (from binary properties, sent as base64) and/or New End User (a new address). `409 phone_number_unavailable` (`keeps_payment: true`) comes back as the item with `http_status` and a `next_step` instead of failing the node: run it again with the corrections and a **Replacement Phone Number** of the same country and type with no higher price.
  - **Reply to Reviewer**: a message (up to 2,000 characters) with optional attachments from binary properties.
  - **Create KYC Link**, **List KYC Links**, **Revoke KYC Link**: a white-label, single-use page (7 days, at most 20 active) where your end user fills in the identity and documents for one number; the purchase is billed to your account. Branding (company name, logo URL, brand color), HTTPS Redirect URL and page language (en, es, pt-BR).
  - **Immediate Start Consent** on Purchase and Submit Identity Documents (current terms version `2026-11-28`): required for an individual end user (a consumer's request to start at once within the 14-day withdrawal period; the node shows the consent text and refuses without it, the API answers `400 immediate_start_consent_required`); sent as `immediate_start_consent`, never for a business.
  - Fix Identity Review documents `409 phone_number_remediation_in_progress`, `503 phone_numbers_capacity` (payment kept, try later) and `order: order_unknown` (resolved automatically, no second order).
- Upload Post Trigger: `phone_number_kyc_comment` (the identity reviewer wrote) and `phone_number_kyc_resubmitted` (the corrections were sent), opt-in like the other phone number events.

## 0.12.0

- New **Phone Number** resource (not generally available yet: the API answers `403 phone_numbers_not_available` until phone numbers are available for your account; paid plans only; no emergency calls). Real numbers bought for a profile:
  - **Get Config**, **List Countries**, **Search Available**, **Purchase** (end user, terms, idempotent Purchase Intent ID with a per-execution default), **Get Identity Fields** and **Submit Identity Documents** (values plus files from binary properties).
  - Purchase and Submit Identity Documents return the API answer plus a `next_step` when it is `202`: `kyc_required` (nothing charged, send the documents), `pending_payment` (paid, the order is being confirmed: check with Get, do not buy again) or `pending_regulatory` (paid, our carrier is reviewing).
  - **List**, **Get**, **Release** (final, needs Confirm Release), **Update Voice Settings** (forwarding, voicemail, recording, transcription), **Send SMS**, **List Messages**, **List Calls**, **Get Codes**, **Prepare WhatsApp Verification**, **Get Port-Out Info** and **Get Usage**.
  - Prices and usage are in the account's billing currency (USD, EUR or GBP, same numeric amount); an account billed in another currency gets `409 phone_numbers_currency_unsupported`.
- Upload Post Trigger: the phone number events `sms_received`, `call_received`, `voicemail_received`, `phone_number_activated`, `phone_number_declined`, `phone_number_released` and `phone_number_port_out` (opt-in, only accepted while phone numbers are available on the account).

## 0.11.0

- Options for the API features switched on in production on 2026-11-25 (nothing is sent unless it is filled):
  - **Threads Options** (Upload Photo(s) / Video / Text): GIF ID and Ghost Post (text), Spoiler Media (photos/video), Text Spoilers.
  - **X Video and Clip Options**: video card title, description and call to action (Upload Video); clip of another post's video (Upload Text).
  - Upload Text: **Facebook Text Options** (Backdated Time and its granularity).
  - Upload Photo(s): **Instagram Options (Single Video)**: a single video is published as a Reel with Cover URL, Thumbnail Offset, Share to Feed and Audio Name.
  - Direct Message: **Get / Set / Delete Instagram Ice Breakers or Menu** (starter questions and persistent menu of the Instagram inbox).
  - Create Comment: top-level comment on your own Instagram post (Post ID or Post URL without Comment ID); **Image URL** on TikTok. Get Suggestions: **Trending** type and **Personalized** (TikTok).
  - Direct Message *Extra Fields (JSON)* lists the WhatsApp flow, location_request, carousel and call_button fields.

## 0.10.0

- **WhatsApp** direct messages, open to every account (WhatsApp is a messaging channel: it does not publish posts). Direct Message > Platform has **WhatsApp**: the profile's own WhatsApp Business number, Recipient ID = phone number in international format.
  - Send DM sends every WhatsApp field of `/dms/send`: message, reply to, attachments (image, video, audio, document, sticker by HTTPS URL or `media_id`, with caption and file name), approved **template** (name, language, components; the only message delivered outside the 24-hour window), location, contacts, interactive messages (reply buttons, list, call-to-action URL button, header, footer), React / Remove Reaction, Mark Read (with typing) and Typing On. Extra Fields (JSON) also works for WhatsApp.
  - List Conversations accepts WhatsApp (Participant ID = phone number).
  - New operations: **Upload WhatsApp Media** (binary to `media_id`), **Download WhatsApp Media** (`media_id` to binary), **List / Create / Delete WhatsApp Templates**, **Get / Update WhatsApp Business Profile** (with profile photo) and **List / Create or Update / Delete WhatsApp QR Codes**.
- Generate JWT: WhatsApp can be offered as a platform to connect (for direct messages).
- Upload Post Trigger: `dm_received` also covers WhatsApp.

## 0.9.1

- Uploads in a loop (Loop Over Items / Split In Batches) are all published. The derived `Idempotency-Key` now includes the run of the node and a hash of the content (fields plus file names, types and sizes): before, every pass of the loop sent the key of the first one and got the first post back. Retry On Fail still sends the same key.
- Get Upload History: **Limit** is a list of the values the API accepts (10, 20, 50, 100); a workflow saved with another number gets the closest one instead of a `400`, and a page below 1 is sent as 1.
- Wait for Completion: a `429` while checking the status no longer fails the node; it waits (`Retry-After` when sent) and keeps checking within the timeout. A `404` (`not_found`) is read and checked again every 10 s; if it lasts a minute (or until the timeout) the node fails saying the request_id is unknown, instead of the bare HTTP error.

## 0.9.0

- New **Upload Post Trigger** node: starts a workflow when Upload-Post sends a webhook event.
  - Events: `upload_completed`, `social_account_connected`, `social_account_disconnected`, `social_account_reauth_required`, `comment_received`, `dm_received`, `telegram_update` and `post_analytics_updated` (opt-in), the Google Business Profile events, the YouTube push events and the post approval events (`post_approval_requested`, `post_approved`, `post_rejected`, `post_approval_expired`). The list matches the API's `WebhookEventName`; YouTube and approval events need that feature turned on, and when one is not available the activation error names it.
  - Optional profile filter and **Verify Signature** (on by default): HMAC-SHA256 of `"{timestamp}.{raw body}"` with the account webhook secret, constant-time comparison, deliveries more than 5 minutes off rejected.
  - Uses webhook subscriptions (`/api/uploadposts/webhooks/subscriptions`): one per active workflow and one while listening for a test event, created with `source: "n8n"` and the workflow name, deleted on deactivation (a `404` counts as deleted). It does not touch the account or profile webhook URL.
  - Needs n8n on a public HTTPS address: a local URL is refused by Upload-Post (`400 invalid_url`) and the node says so.
  - Not generally available yet: while webhook subscriptions are switched off, activation fails with `503 webhook_subscriptions_disabled` and the node says the feature is off (not a temporary failure).
- Telegram Options on uploads: **Allow Paid Broadcast** (`telegram_allow_paid_broadcast`, spends the bot's Stars), plus Entities, Caption Entities, Reply Parameters, Suggested Post Parameters, Ephemeral Message Parameters, Game Short Name and Disable Content Type Detection.
- A team member's post that goes to approval (`202`, `pending_approval: true`) is returned right away instead of polling the status until the timeout.
- Create User says that a repeated name answers `409 Username already in use` and a full plan `403 PROFILE_LIMIT_REACHED`.

## 0.8.0

- YouTube resource (videos, quota, playlists, comments, channel, search, live) and YouTube localizations / brand partner on Upload Video.

## 0.7.0

- Best time and automatic queue, paid partnership, Telegram, Bluesky and Google Business options and operations.

## 0.6.0

- Webhook deliveries (list, get, redeliver), account-wide AutoDM rules, Direct Messages (Instagram, Bluesky), LinkedIn organization lookup.
