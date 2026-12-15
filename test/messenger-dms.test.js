// Facebook Messenger direct messages (platform facebook): the /dms/send body,
// the conversation list and the media upload of the Page.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { UploadPost } = require(path.join(__dirname, '..', 'dist/nodes/UploadPost/UploadPost.node.js'));
const description = new UploadPost().getNodeType(1).description;

const API = 'https://api.upload-post.com/api';

const run = async (params, { binary } = {}) => {
	const calls = [];
	const ctx = {
		getInputData: () => [{ json: {}, binary }],
		getNodeParameter: (name, _itemIndex, fallback) => {
			if (Object.prototype.hasOwnProperty.call(params, name)) return params[name];
			if (fallback !== undefined) return fallback;
			throw new Error(`missing parameter ${name}`);
		},
		getNode: () => ({ name: 'Upload Post', type: 'uploadPost', typeVersion: 1 }),
		helpers: {
			httpRequestWithAuthentication: async (_credential, options) => {
				calls.push(options);
				return { success: true };
			},
			getBinaryDataBuffer: async (_itemIndex, property) => {
				if (!binary || !binary[property]) throw new Error(`no binary ${property}`);
				return Buffer.from(binary[property].data, 'base64');
			},
		},
	};
	await new UploadPost().getNodeType(1).execute.call(ctx);
	assert.equal(calls.length, 1);
	return calls[0];
};

const send = (extra) => run({
	resource: 'dms',
	operation: 'sendDm',
	dmUser: 'p',
	dmPlatform: 'facebook',
	dmRecipientId: '2468',
	...extra,
});

test('Facebook Messenger is a DM platform and a media upload platform', () => {
	const dmPlatform = description.properties.find(p => p.name === 'dmPlatform');
	assert.ok(dmPlatform.options.some(o => o.value === 'facebook'));
	const mediaPlatform = description.properties.find(p => p.name === 'dmMediaPlatform');
	assert.deepEqual(mediaPlatform.options.map(o => o.value).sort(), ['facebook', 'whatsapp']);
	assert.equal(mediaPlatform.default, 'whatsapp');
});

test('a Messenger text with page, buttons, quick replies, attachments and reply_to', async () => {
	const req = await send({
		dmMessage: 'Ready?',
		dmReplyTo: 'm_1',
		dmPageId: '111',
		dmButtons: { button: [{ title: 'Track', url: 'https://e.com/t' }, { title: 'Help', payload: 'HELP' }, { title: 'Empty' }] },
		dmMessengerQuickReplies: { reply: [{ title: 'Yes' }, { title: 'No', payload: 'NO' }, { title: '' }] },
		dmMessengerAttachments: { attachment: [
			{ type: 'image', url: 'https://e.com/a.jpg' },
			{ type: 'file', attachmentId: 'att1', url: '' },
			{ type: 'video' },
		] },
	});
	assert.equal(req.method, 'POST');
	assert.equal(req.url, `${API}/uploadposts/dms/send`);
	assert.deepEqual(req.body, {
		platform: 'facebook', user: 'p', recipient_id: '2468', message: 'Ready?', reply_to: 'm_1',
		buttons: [{ title: 'Track', url: 'https://e.com/t' }, { title: 'Help', payload: 'HELP' }],
		page_id: '111',
		quick_replies: ['Yes', { title: 'No', payload: 'NO' }],
		attachments: [{ type: 'image', url: 'https://e.com/a.jpg' }, { type: 'file', attachment_id: 'att1' }],
	});
});

test('Messenger sender actions need no message; Instagram buttons still need a URL', async () => {
	const req = await send({ dmMessengerSenderAction: 'typing_on' });
	assert.deepEqual(req.body, { platform: 'facebook', user: 'p', recipient_id: '2468', sender_action: 'typing_on' });

	const ig = await send({ dmPlatform: 'instagram', dmMessage: 'hi', dmButtons: { button: [{ title: 'Help', payload: 'HELP' }] } });
	assert.equal(ig.body.buttons, undefined);

	await assert.rejects(send({}), /Message is required unless you send attachments or a Sender Action/);
	await assert.rejects(send({ dmRecipientId: '', dmMessage: 'x' }), /PSID/);
});

test('list Messenger conversations of another Page', async () => {
	const req = await run({ resource: 'dms', operation: 'listDmConversations', dmUser: 'p', dmPlatform: 'facebook', dmPageId: '111', dmLimit: 5 });
	assert.equal(req.url, `${API}/uploadposts/dms/conversations`);
	assert.deepEqual(req.qs, { platform: 'facebook', user: 'p', limit: 5, page_id: '111' });
});

test('upload Messenger media sends platform facebook and the Page', async () => {
	const req = await run(
		{ resource: 'dms', operation: 'uploadDmMedia', dmUser: 'p', dmMediaBinaryProperty: 'data', dmMediaPlatform: 'facebook', dmMediaPageId: '111', dmMediaType: 'file' },
		{ binary: { data: { data: Buffer.from('pdf').toString('base64'), fileName: 'a.pdf', mimeType: 'application/pdf' } } },
	);
	assert.equal(req.url, `${API}/uploadposts/dms/media`);
	assert.equal(req.body.get('platform'), 'facebook');
	assert.equal(req.body.get('page_id'), '111');
	assert.equal(req.body.get('type'), 'file');
});
