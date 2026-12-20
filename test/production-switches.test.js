// Options for the API features switched on in production on 2026-11-25 (and the
// Threads ones Meta approved on 2026-12-17, and Instagram music on Reels, on
// since 2026-12-20), and a
// guard that nothing that is off there reaches the node. Runs the
// compiled node's execute() with a fake n8n context and checks the request.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { UploadPost } = require(path.join(__dirname, '..', 'dist/nodes/UploadPost/UploadPost.node.js'));

const run = async (params) => {
	const calls = [];
	const ctx = {
		getInputData: () => [{ json: {} }],
		getNodeParameter: (name, _itemIndex, fallback) => {
			if (Object.prototype.hasOwnProperty.call(params, name)) return params[name];
			if (fallback !== undefined) return fallback;
			throw new Error(`missing parameter ${name}`);
		},
		getNode: () => ({ id: 'node-1', name: 'Upload Post', type: 'uploadPost', typeVersion: 1 }),
		getExecutionId: () => 'exec-1',
		helpers: {
			httpRequestWithAuthentication: async (_credential, options) => {
				calls.push(options);
				return { success: true };
			},
			httpRequest: async (options) => {
				calls.push(options);
				return { success: true };
			},
		},
	};
	await new UploadPost().getNodeType(1).execute.call(ctx);
	assert.equal(calls.length, 1);
	return calls[0];
};

const formFields = (req) => {
	const out = {};
	for (const [key, value] of req.body.entries()) {
		if (key in out) out[key] = [].concat(out[key], value);
		else out[key] = value;
	}
	return out;
};

const upload = (operation, extra) => ({
	resource: 'uploads',
	operation,
	user: 'acme',
	title: 'Hello',
	uploadAsync: false,
	...(operation === 'uploadVideo' ? { video: 'https://example.com/v.mp4' } : {}),
	...(operation === 'uploadPhotos' ? { photos: 'https://example.com/a.jpg' } : {}),
	...extra,
});


const fs = require('node:fs');
const SOURCES = ['nodes/UploadPost/UploadPost.node.ts', 'nodes/UploadPost/NetworkOperations.ts', 'nodes/UploadPost/TikTokAdsOperations.ts', 'nodes/UploadPost/PinterestAdsOperations.ts', 'README.md']
	.map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');

test('nothing that is off in production is offered', () => {
	for (const marker of [
		'/ads/meta', '/ads/linkedin', 'spark/authorize-post', 'tiktok_spark_scope_missing', 'authorization_days', 'post_auth_code', 'instagram_mention_received', 'message_reactions', 'messaging_seen', 'instagram_connection', 'instagram_paid_partnership',
		'instagram_poll', 'instagram_product_tags', 'facebook_tags', 'linkedin/reactions',
		'participant_ids', 'include_users', 'Not Generally Available Yet', 'whatsapp/flows', 'visitor-posts',
	]) {
		assert.ok(!SOURCES.includes(marker), marker);
	}
});

test('Threads options, each only where the API reads it', async () => {
	const options = { gifId: 'g1', ghostPost: true, spoilerMedia: true, textSpoilers: '[{"offset": 0, "length": 5}]' };
	const text = formFields(await run(upload('uploadText', { platform: ['threads'], threadsPostOptions: options })));
	assert.equal(text.threads_gif_id, 'g1');
	assert.equal(text.threads_ghost_post, 'true');
	assert.equal(text.threads_spoiler_media, undefined);
	assert.equal(text.threads_text_spoilers, '[{"offset":0,"length":5}]');
	const photos = formFields(await run(upload('uploadPhotos', { platform: ['threads'], threadsPostOptions: options })));
	assert.equal(photos.threads_spoiler_media, 'true');
	assert.equal(photos.threads_gif_id, undefined);
	assert.equal(photos.threads_ghost_post, undefined);
});

test('Threads options approved by Meta on 2026-12-17: location, share to Instagram, reply approvals, countries', async () => {
	const options = {
		locationId: '123456',
		shareToInstagram: true,
		shareToInstagramDarkMode: false,
		enableReplyApprovals: true,
		allowlistedCountryCodes: ' US,CA ',
	};
	for (const operation of ['uploadText', 'uploadPhotos', 'uploadVideo']) {
		const f = formFields(await run(upload(operation, { platform: ['threads'], threadsPostOptions: options })));
		assert.equal(f.threads_location_id, '123456', operation);
		assert.equal(f.threads_share_to_instagram, 'true', operation);
		assert.equal(f.threads_share_to_instagram_dark_mode, 'false', operation);
		assert.equal(f.threads_enable_reply_approvals, 'true', operation);
		assert.equal(f.threads_allowlisted_country_codes, 'US,CA', operation);
	}
	const other = formFields(await run(upload('uploadText', { platform: ['x'], threadsPostOptions: options })));
	assert.equal(other.threads_location_id, undefined, 'not sent without Threads');
});

test('Unpublish Post: Threads', async () => {
	const req = await run({ resource: 'postActions', operation: 'unpublishPost', postActionPlatform: 'threads', postActionUser: 'acme', postActionPostId: '178' });
	assert.match(req.url, /\/uploadposts\/posts\/unpublish$/);
	assert.deepEqual(req.body, { platform: 'threads', user: 'acme', post_id: '178' });
});

test('Facebook text options: backdating', async () => {
	const f = formFields(await run(upload('uploadText', {
		platform: ['facebook'],
		facebookPageId: 'page-1',
		facebookTextOptions: { backdatedTime: '2020-01-01T00:00:00Z', backdatedTimeGranularity: 'day' },
	})));
	assert.equal(f.facebook_backdated_time, '2020-01-01T00:00:00Z');
	assert.equal(f.facebook_backdated_time_granularity, 'day');
});

test('Instagram: a single video through Upload Photos takes the Reel fields', async () => {
	const f = formFields(await run(upload('uploadPhotos', {
		platform: ['instagram'],
		instagramPhotoVideoOptions: { coverUrl: 'https://e.com/c.jpg', thumbOffset: '1500', shareToFeed: false, audioName: 'Song' },
	})));
	assert.equal(f.cover_url, 'https://e.com/c.jpg');
	assert.equal(f.thumb_offset, '1500');
	assert.equal(f.share_to_feed, 'false');
	assert.equal(f.audio_name, 'Song');
});

test('without the new options no new field is sent', async () => {
	const f = formFields(await run(upload('uploadText', { platform: ['threads', 'facebook'], facebookPageId: 'page-1' })));
	for (const key of Object.keys(f)) {
		assert.ok(!/^(threads_(gif|ghost|spoiler|text_spoilers|location|share|enable_reply|allowlisted)|facebook_backdated)/.test(key), key);
	}
});

test('options of a network that is not selected are not sent', async () => {
	const f = formFields(await run(upload('uploadText', { platform: ['bluesky'], threadsPostOptions: { gifId: 'g1' } })));
	assert.equal(f.threads_gif_id, undefined);
});

test('create comment: image URL on TikTok only', async () => {
	const base = { resource: 'instagram', operation: 'createComment', instagramUser: 'acme', createCommentMessage: 'Hi', createCommentPostId: 'v1', createCommentImageUrl: 'https://e.com/a.jpg' };
	const tiktok = await run({ ...base, commentPlatform: 'tiktok' });
	assert.equal(tiktok.body.image_url, 'https://e.com/a.jpg');
	const facebook = await run({ ...base, commentPlatform: 'facebook' });
	assert.equal(facebook.body.image_url, undefined);
});

test('suggestions: trending with personalized', async () => {
	const req = await run({ resource: 'insights', operation: 'getSuggestions', insightsUser: 'acme', insightsPlatform: 'tiktok', suggestionsType: 'trending', suggestionsPersonalized: true });
	assert.equal(req.qs.type, 'trending');
	assert.equal(req.qs.personalized, 'true');
	const plain = await run({ resource: 'insights', operation: 'getSuggestions', insightsUser: 'acme', insightsPlatform: 'tiktok', suggestionsType: 'hashtags', suggestionsQuery: 'cats' });
	assert.equal(plain.qs.personalized, undefined);
});

test('X: video card on videos, clip on text, nothing crosses over', async () => {
	const options = { videoTitle: 'T', videoCta: 'watch_now', videoCtaUrl: 'https://e.com', clipPostId: '9', clipStartSeconds: 10, clipEndSeconds: 40 };
	const video = formFields(await run(upload('uploadVideo', { platform: ['x'], xPostOptions: options })));
	assert.equal(video.x_video_title, 'T');
	assert.equal(video.x_video_cta, 'watch_now');
	assert.equal(video.x_video_cta_url, 'https://e.com');
	assert.equal(video.x_clip_post_id, undefined);
	const text = formFields(await run(upload('uploadText', { platform: ['x'], xPostOptions: options })));
	assert.equal(text.x_clip_post_id, '9');
	assert.equal(text.x_clip_start_seconds, '10');
	assert.equal(text.x_clip_end_seconds, '40');
	assert.equal(text.x_video_title, undefined);
	const other = formFields(await run(upload('uploadText', { platform: ['bluesky'], xPostOptions: options })));
	assert.equal(other.x_clip_post_id, undefined);
});

test('Instagram ice breakers and persistent menu', async () => {
	const base = { resource: 'dms', dmUser: 'acme' };
	const set = await run({ ...base, operation: 'setInstagramMessagingProfile', dmInstagramIceBreakers: '[{"question": "Hours?", "payload": "HOURS"}]' });
	assert.equal(set.method, 'POST');
	assert.equal(set.url, 'https://api.upload-post.com/api/uploadposts/dms/instagram/profile');
	assert.deepEqual(set.body, { user: 'acme', ice_breakers: [{ question: 'Hours?', payload: 'HOURS' }] });
	const get = await run({ ...base, operation: 'getInstagramMessagingProfile', dmInstagramProfileFields: ['persistent_menu'] });
	assert.equal(get.method, 'GET');
	assert.deepEqual(get.qs, { user: 'acme', fields: 'persistent_menu' });
	const del = await run({ ...base, operation: 'deleteInstagramMessagingProfile', dmInstagramProfileFields: ['ice_breakers'], dmInstagramProfileConfirm: true });
	assert.equal(del.method, 'DELETE');
	assert.deepEqual(del.body, { user: 'acme', fields: ['ice_breakers'], confirm: true });
	await assert.rejects(() => run({ ...base, operation: 'deleteInstagramMessagingProfile', dmInstagramProfileFields: ['ice_breakers'] }), /Confirm/);
});

test('create comment: Instagram top-level comment without Comment ID', async () => {
	const req = await run({ resource: 'instagram', operation: 'createComment', instagramUser: 'acme', commentPlatform: 'instagram', createCommentMessage: 'Hi', createCommentPostId: '1789' });
	assert.equal(req.body.post_id, '1789');
	assert.equal(req.body.comment_id, undefined);
});

test('Instagram music on Reels: Audio ID and volumes on Upload Video, only with a track', async () => {
	const v2 = (extra) => ({ ...upload('uploadVideo', { platform: ['instagram'], instagramMediaType: 'REELS' }), ...extra });
	const withMusic = formFields(await run(v2({ instagramAudioId: ' 1234567890 ', instagramAudioVolume: 80, instagramVideoVolume: 20 })));
	assert.equal(withMusic.instagram_audio_id, '1234567890');
	assert.equal(withMusic.instagram_audio_volume, '80');
	assert.equal(withMusic.instagram_video_volume, '20');
	const defaults = formFields(await run(v2({ instagramAudioId: '1234567890' })));
	assert.equal(defaults.instagram_audio_id, '1234567890');
	assert.equal(defaults.instagram_audio_volume, undefined, '0 leaves Instagram\'s default');
	assert.equal(defaults.instagram_video_volume, undefined);
	const noTrack = formFields(await run(v2({ instagramAudioVolume: 80, instagramVideoVolume: 20 })));
	assert.equal(noTrack.instagram_audio_id, undefined);
	assert.equal(noTrack.instagram_audio_volume, undefined, 'volumes ride only with a track');
	const photos = formFields(await run(upload('uploadPhotos', { platform: ['instagram'], instagramAudioId: '1234567890' })));
	assert.equal(photos.instagram_audio_id, undefined, 'photos never send it');
	const other = formFields(await run(upload('uploadVideo', { platform: ['tiktok'], instagramAudioId: '1234567890' })));
	assert.equal(other.instagram_audio_id, undefined, 'not sent without Instagram');
});

test('Monitoring > Search Instagram Audio', async () => {
	let req = await run({ resource: 'monitoring', operation: 'searchInstagramAudio', instagramAudioProfile: 'acme' });
	assert.equal(req.method, 'GET');
	assert.match(req.url, /\/uploadposts\/instagram\/audio$/);
	assert.deepEqual(req.qs, { profile: 'acme', audio_type: 'music' }, 'no query = trending music');
	req = await run({ resource: 'monitoring', operation: 'searchInstagramAudio', instagramAudioProfile: 'acme', instagramAudioType: 'original_sound', instagramAudioQuery: ' summer vibes ' });
	assert.deepEqual(req.qs, { profile: 'acme', audio_type: 'original_sound', q: 'summer vibes' });
	req = await run({ resource: 'monitoring', operation: 'searchInstagramAudio', instagramAudioProfile: 'acme', instagramAudioLookupId: '1234567890' });
	assert.equal(req.qs.audio_id, '1234567890');
});

test('version 2 offers the Instagram music fields and the search, version 1 is unchanged', () => {
	const node = new UploadPost();
	const v1 = JSON.stringify(node.getNodeType(1).description.properties);
	const v2 = node.getNodeType(2).description.properties;
	const instagram = v2.find((p) => p.name === 'instagramFields');
	const names = instagram.options.map((o) => o.name);
	for (const name of ['instagramAudioId', 'instagramAudioVolume', 'instagramVideoVolume']) {
		assert.ok(names.includes(name), name);
		assert.ok(!v1.includes(`'${name}'`) && !v1.includes(`"${name}"`), `v1 has no ${name}`);
	}
	const audioId = instagram.options.find((o) => o.name === 'instagramAudioId');
	assert.match(audioId.description, /Search Instagram Audio/);
	assert.match(audioId.description, /Reels only/);
	assert.match(audioId.description, /reconnected/);
	assert.match(instagram.options.find((o) => o.name === 'instagramAudioName').description, /adds no music/);
	const monitoring = v2.find((p) => p.name === 'operation' && p.displayOptions?.show?.resource?.includes('monitoring'));
	assert.ok(monitoring.options.some((o) => o.value === 'searchInstagramAudio'));
	assert.ok(!v1.includes('searchInstagramAudio'));
});
