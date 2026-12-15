// Instagram caption field, Facebook comment moderation with the post (which
// tells the API the Page) and the Pinterest boards picker sending `user`.
// Runs the compiled node with a fake n8n context and checks the request.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { UploadPost } = require(path.join(__dirname, '..', 'dist/nodes/UploadPost/UploadPost.node.js'));

const context = (params, calls) => ({
	getInputData: () => [{ json: {} }],
	getNodeParameter: (name, _itemIndex, fallback) => {
		if (Object.prototype.hasOwnProperty.call(params, name)) return params[name];
		if (fallback !== undefined) return fallback;
		throw new Error(`missing parameter ${name}`);
	},
	getCurrentNodeParameter: (name) => params[name],
	getNode: () => ({ id: 'node-1', name: 'Upload Post', type: 'uploadPost', typeVersion: 1 }),
	getExecutionId: () => 'exec-1',
	helpers: {
		httpRequestWithAuthentication: async (_credential, options) => {
			calls.push(options);
			return { success: true, boards: [] };
		},
		httpRequest: async (options) => {
			calls.push(options);
			return { success: true };
		},
	},
});

const run = async (params) => {
	const calls = [];
	await new UploadPost().getNodeType(1).execute.call(context(params, calls));
	assert.equal(calls.length, 1);
	return calls[0];
};

const formFields = (req) => {
	const out = {};
	for (const [key, value] of req.body.entries()) out[key] = value;
	return out;
};

test('Instagram: description and instagram_description are sent', async () => {
	const f = formFields(await run({
		resource: 'uploads',
		operation: 'uploadPhotos',
		user: 'acme',
		title: 'Hello',
		uploadAsync: false,
		photos: 'https://example.com/a.jpg',
		platform: ['instagram'],
		description: 'Long caption',
		instagramDescription: 'Instagram caption',
	}));
	assert.equal(f.description, 'Long caption');
	assert.equal(f.instagram_description, 'Instagram caption');
});

test('Facebook: delete comment sends post_id', async () => {
	const req = await run({
		resource: 'instagram',
		operation: 'deleteComment',
		instagramUser: 'acme',
		commentPlatform: 'facebook',
		createCommentCommentId: '1221_9876',
		createCommentPostId: '1045_1221',
	});
	assert.deepEqual(req.body, { platform: 'facebook', user: 'acme', comment_id: '1221_9876', post_id: '1045_1221' });
});

test('Facebook: hide comment sends post_id', async () => {
	const req = await run({
		resource: 'instagram',
		operation: 'commentAction',
		instagramUser: 'acme',
		commentActionPlatform: 'facebook',
		commentModerationAction: 'hide',
		instagramCommentId: '1221_9876',
		commentActionPostId: '1045_1221',
	});
	assert.deepEqual(req.body, { platform: 'facebook', user: 'acme', comment_id: '1221_9876', action: 'hide', post_id: '1045_1221' });
});

test('Pinterest boards picker sends user and profile', async () => {
	const calls = [];
	await new UploadPost().getNodeType(1).methods.loadOptions.getPinterestBoards.call(context({ user: 'acme' }, calls));
	assert.equal(calls.length, 1);
	assert.deepEqual(calls[0].qs, { user: 'acme', profile: 'acme' });
});

test('Notification preferences: a failed read of the channels sends no update', async () => {
	const calls = [];
	const ctx = context({ resource: 'users', operation: 'updateNotificationPrefs', webhookEnabled: true }, calls);
	ctx.helpers.httpRequestWithAuthentication = async (_credential, options) => {
		calls.push(options);
		throw new Error('connect ECONNRESET');
	};
	await assert.rejects(new UploadPost().getNodeType(1).execute.call(ctx), /Could not read the current notification channels/);
	assert.equal(calls.length, 1);
	assert.equal(calls[0].method, 'GET');
});

const facebookReel = (extra) => ({
	resource: 'uploads',
	operation: 'uploadVideo',
	user: 'acme',
	title: 'Hello',
	uploadAsync: false,
	video: 'https://example.com/v.mp4',
	platform: ['facebook'],
	facebookPageId: '1045',
	facebookMediaType: 'REELS',
	...extra,
});

test('Facebook: a long Reel is left to the API default unless Trim is chosen', async () => {
	assert.equal(formFields(await run(facebookReel({}))).facebook_long_reel, undefined);
	assert.equal(formFields(await run(facebookReel({ facebookLongReel: 'video' }))).facebook_long_reel, undefined);
	assert.equal(formFields(await run(facebookReel({ facebookLongReel: 'trim' }))).facebook_long_reel, 'trim');
	assert.equal(formFields(await run(facebookReel({ facebookMediaType: 'STORIES', facebookLongReel: 'trim' }))).facebook_long_reel, undefined);
});
