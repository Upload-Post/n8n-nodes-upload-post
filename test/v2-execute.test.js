// Version 2 of both nodes run end to end with a fake n8n context whose
// parameters are nested the way n8n stores collections.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { UploadPost } = require(path.join(__dirname, '..', 'dist/nodes/UploadPost/UploadPost.node.js'));
const { UploadPostTrigger } = require(
	path.join(__dirname, '..', 'dist/nodes/UploadPostTrigger/UploadPostTrigger.node.js'),
);

const get = (params, name) =>
	name.split('.').reduce((acc, key) => (acc == null ? undefined : acc[key]), params);

const context = (params, calls) => ({
	getInputData: () => [{ json: {} }],
	getNodeParameter: (name, _itemIndex, fallback) => {
		const value = get(params, name);
		if (value !== undefined) return value;
		if (fallback !== undefined) return fallback;
		throw new Error(`missing parameter ${name}`);
	},
	getCurrentNodeParameter: (name) => get(params, name),
	getNode: () => ({ id: 'node-1', name: 'Upload Post', type: 'uploadPost', typeVersion: 2 }),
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
});

const run = async (params) => {
	const calls = [];
	await new UploadPost().getNodeType(2).execute.call(context(params, calls));
	assert.equal(calls.length, 1);
	return calls[0];
};

const formFields = (req) => {
	const out = {};
	for (const [key, value] of req.body.entries()) out[key] = typeof value === 'string' ? value : value;
	return out;
};

test('the node defaults to version 2 and keeps version 1', () => {
	const node = new UploadPost();
	assert.equal(node.description.defaultVersion, 2);
	assert.deepEqual(Object.keys(node.nodeVersions).sort(), ['1', '2']);
	assert.equal(node.getNodeType(1).description.version, 1);
	assert.equal(node.getNodeType(2).description.version, 2);
});

test('upload photos: title, schedule and platform fields come from their collections', async () => {
	const f = formFields(await run({
		resource: 'uploads',
		operation: 'uploadPhotos',
		user: 'acme',
		photos: 'https://example.com/a.jpg',
		platform: ['tiktok', 'instagram'],
		waitForCompletion: false,
		additionalFields: { title: 'Hello', scheduledDate: '2030-01-01T10:00:00', timezone: 'Europe/Madrid', uploadAsync: false },
		tiktokFields: { tiktokTitle: 'TikTok caption', tiktokAutoAddMusic: true },
		instagramFields: { instagramDescription: 'Instagram caption' },
	}));
	assert.equal(f.title, 'Hello');
	assert.match(f.scheduled_date, /^2030-01-01T10:00:00/);
	assert.equal(f.timezone, 'Europe/Madrid');
	assert.equal(f.tiktok_title, 'TikTok caption');
	assert.equal(f.auto_add_music, 'true');
	assert.equal(f.instagram_description, 'Instagram caption');
});

test('upload text: the title is the required top-level field', async () => {
	const f = formFields(await run({
		resource: 'uploads',
		operation: 'uploadText',
		user: 'acme',
		platform: ['x'],
		title: 'Main text',
		waitForCompletion: false,
		xFields: { xLongTextAsPost: true },
	}));
	assert.equal(f.title, 'Main text');
	assert.equal(f.x_long_text_as_post, 'true');
});

test('untouched collection fields keep the version 1 defaults (TikTok privacy, YouTube privacy)', async () => {
	const f = formFields(await run({
		resource: 'uploads',
		operation: 'uploadVideo',
		user: 'acme',
		video: 'https://example.com/a.mp4',
		platform: ['youtube'],
		waitForCompletion: false,
		additionalFields: { title: 'Clip' },
	}));
	assert.equal(f.privacyStatus, 'public');
	assert.equal(f.categoryId, '22');
});

test('WhatsApp DM: Interactive "None" sends a plain message to the top-level recipient', async () => {
	const req = await run({
		resource: 'dms',
		operation: 'sendDm',
		dmUser: 'acme',
		dmPlatform: 'whatsapp',
		dmRecipientId: '+34600111222',
		dmWhatsappInteractive: 'none',
		additionalFields: { dmMessage: 'Hi' },
	});
	assert.equal(req.body.recipient_id, '+34600111222');
	assert.equal(req.body.message, 'Hi');
	assert.equal(req.body.interactive, undefined);
});

test('trigger version 2: the profile filter and the signature switch live under Options', async () => {
	const calls = [];
	const params = { events: ['upload_completed'], options: { profileUsername: 'acme' } };
	const ctx = {
		getNodeParameter: (name, fallback) => get(params, name) ?? fallback,
		getNodeWebhookUrl: () => 'https://n8n.example.com/webhook/x',
		getWorkflowStaticData: () => ({}),
		getWorkflow: () => ({ id: 'wf1', name: 'Flow', active: true }),
		getNode: () => ({ name: 'Upload Post Trigger', type: 'uploadPostTrigger', typeVersion: 2 }),
		logger: { warn: () => {}, error: () => {}, info: () => {}, debug: () => {} },
		helpers: {
			httpRequestWithAuthentication: async (_credential, options) => {
				calls.push(options);
				if (options.method === 'POST') return { statusCode: 201, body: { success: true, subscription: { id: 'whsub_1' }, webhook_secret: 's' } };
				return { statusCode: 200, body: { success: true, subscriptions: [], webhook_secret: 's' } };
			},
		},
	};
	await new UploadPostTrigger().getNodeType(2).webhookMethods.default.create.call(ctx);
	const post = calls.find((c) => c.method === 'POST');
	assert.equal(post.body.profile_username, 'acme');
});
