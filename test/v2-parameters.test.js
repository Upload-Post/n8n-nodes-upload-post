// Version 2 moved the optional fields of version 1 into collections. For every
// operation, platform and choice of the fields other fields depend on, n8n's own
// parameter resolution (getNodeParameters: defaults, displayOptions, collections)
// must give the request builders the same value on both versions.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { NodeHelpers } = require('n8n-workflow');

const dist = path.join(__dirname, '..', 'dist/nodes/UploadPost/UploadPost.node.js');
const { UploadPost, withVersionedParameters } = require(dist);

const versioned = new UploadPost();
const v1 = versioned.getNodeType(1).description.properties;
const v2 = versioned.getNodeType(2).description.properties;
const v1Names = new Set(v1.map((p) => p.name));
const v2TopLevel = new Set(v2.map((p) => p.name));
const MANUAL_PLATFORM = '__manual_platform__';
const PLATFORMS = ['bluesky', 'discord', 'facebook', 'google_business', 'instagram', 'linkedin', 'pinterest', 'reddit', 'telegram', 'threads', 'tiktok', 'x', 'youtube', 'slack', 'mastodon', 'nostr', 'lemmy', 'devto', 'hashnode', 'wordpress', 'whop', 'listmonk', MANUAL_PLATFORM];

// Collections of version 2 that hold fields version 1 had at the top level.
// (additionalFields and one <platform>Fields per network; the older <platform>Options
// collections of 0.13+ are the same on both versions.)
const movedCollections = v2.filter((p) => p.type === 'collection' && /Fields$/.test(p.name));
const location = new Map();
for (const c of movedCollections) for (const o of c.options) location.set(o.name, c.name);
const movedNames = [...location.keys()];

const firstOther = (p) => {
	const values = (p.options || []).map((o) => o.value);
	return values.find((v) => v !== p.default) ?? p.default;
};
const sample = (p) => {
	switch (p.type) {
		case 'string': return `x-${p.name}`;
		case 'number': return 7;
		case 'boolean': return !p.default;
		case 'options': return firstOther(p);
		case 'multiOptions': return p.options?.length ? [p.options[0].value] : ['x'];
		case 'json': return '{"x":1}';
		case 'dateTime': return '2030-01-01T10:00:00';
		default: return undefined;
	}
};
const v1ByName = new Map();
for (const p of v1) if (!v1ByName.has(p.name)) v1ByName.set(p.name, p);

// Fields other fields depend on, with every value they can take.
const selectorValues = new Map();
const collect = (props) => {
	for (const p of props) {
		for (const key of Object.keys(p.displayOptions?.show || {})) {
			const name = key.replace(/^\//, '');
			if (['resource', 'operation', 'platform', '@version'].includes(name)) continue;
			const def = v1ByName.get(name);
			if (!def) continue;
			const values = def.type === 'boolean' ? [true, false] : (def.options || []).map((o) => o.value);
			if (values.length) selectorValues.set(name, values);
		}
		if (p.options && p.type === 'collection') collect(p.options);
	}
};
collect(v1);
collect(v2);

const operations = [];
for (const p of v1) {
	if (p.name !== 'operation') continue;
	for (const resource of p.displayOptions?.show?.resource || []) {
		for (const o of p.options) operations.push({ resource, operation: o.value });
	}
}

const toV2 = (params) => {
	const out = {};
	for (const [key, value] of Object.entries(params)) {
		const v2Value = key === 'dmWhatsappInteractive' && value === '' ? 'none' : value;
		if (v2TopLevel.has(key)) out[key] = v2Value;
		const collection = location.get(key);
		if (collection) (out[collection] ||= {})[key] = v2Value;
	}
	return out;
};

const FALLBACK = '__caller_fallback__';
const readV1 = (resolved, name) => (name in resolved ? resolved[name] : FALLBACK);
const readV2 = (resolved, name) => {
	const get = (p) => p.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), resolved);
	const context = {
		getNode: () => ({ typeVersion: 2 }),
		getNodeParameter: (p, _i, fallback) => {
			const value = get(p);
			if (value !== undefined) return value;
			if (fallback !== undefined) return fallback;
			throw new Error(`missing parameter ${p}`);
		},
	};
	const value = withVersionedParameters(context).getNodeParameter(name, 0, FALLBACK);
	return name === 'dmWhatsappInteractive' && value === 'none' ? '' : value;
};

const nodeStub = (typeVersion) => ({ id: 'n', name: 'Upload Post', type: 'uploadPost', typeVersion, position: [0, 0], parameters: {} });

// n8n goes over every property of the node in each case, and most belong to other operations.
// With the resource, operation and platform of the case those can never show, so they are left
// out. The ones some field depends on stay: n8n reads their value even when they are hidden.
const dependedOn = new Set();
const collectDependedOn = (props) => {
	for (const p of props) {
		for (const rules of Object.values(p.displayOptions || {})) {
			for (const key of Object.keys(rules)) dependedOn.add(key.replace(/^\//, ''));
		}
		for (const o of p.options || []) collectDependedOn(o.values || [o]);
	}
};
collectDependedOn(v1);
collectDependedOn(v2);
const canShow = (props, base, typeVersion) => props.filter((p) => {
	if (!p.displayOptions || dependedOn.has(p.name)) return true;
	const displayOptions = {};
	for (const [type, rules] of Object.entries(p.displayOptions)) {
		displayOptions[type] = Object.fromEntries(Object.entries(rules).filter(([key]) => key in base));
	}
	return NodeHelpers.displayParameter(base, { displayOptions }, nodeStub(typeVersion), base);
});

const check = (params, label, props1, props2) => {
	const r1 = NodeHelpers.getNodeParameters(props1, params, true, false, nodeStub(1));
	const r2 = NodeHelpers.getNodeParameters(props2, toV2(params), true, false, nodeStub(2));
	for (const name of [...movedNames, ...selectorValues.keys()]) {
		const a = readV1(r1, name);
		// A field version 1 does not show is never sent; version 2 answers its default there.
		if (a === FALLBACK) continue;
		assert.deepEqual(readV2(r2, name), a, `${label}: ${name}`);
	}
};

const groups = [];
for (const { resource, operation } of operations) {
	const platforms = resource === 'uploads' ? PLATFORMS : [undefined];
	for (const platform of platforms) {
		const base = { resource, operation, user: 'acme' };
		if (platform) base.platform = [platform];
		groups.push([base, `${resource}/${operation}/${platform ?? '-'}`]);
	}
}
const choices = [...selectorValues].flatMap(([name, values]) => values.map((value) => [name, value]));

const checkGroup = (base, label) => {
	const props1 = canShow(v1, base, 1);
	const props2 = canShow(v2, base, 2);
	check(base, `${label} defaults`, props1, props2);
	const filled = { ...base };
	for (const name of movedNames) {
		const def = v1ByName.get(name);
		if (def) filled[name] = sample(def);
	}
	check(filled, `${label} filled`, props1, props2);
	for (const [name, value] of choices) {
		// One field at a time on the same object: copying it 67,000 times takes as long as the checks.
		const had = name in filled;
		const before = filled[name];
		filled[name] = value;
		check(filled, `${label} ${name}=${value}`, props1, props2);
		if (had) filled[name] = before;
		else delete filled[name];
	}
};

test('every field version 1 had at the top level has one home in version 2', () => {
	for (const name of v1Names) {
		assert.ok(v2TopLevel.has(name) || location.has(name), `${name} is missing in version 2`);
	}
	assert.ok(movedNames.length > 300, `only ${movedNames.length} fields moved`);
});

test(`version 2 reads the same values as version 1 (${groups.length * (2 + choices.length)} cases)`, () => {
	for (const [base, label] of groups) checkGroup(base, label);
});

test('a field left out of its collection reads as its version 1 default', () => {
	const r2 = NodeHelpers.getNodeParameters(v2, { resource: 'uploads', operation: 'uploadVideo', platform: ['tiktok'] }, true, false, nodeStub(2));
	const r1 = NodeHelpers.getNodeParameters(v1, { resource: 'uploads', operation: 'uploadVideo', platform: ['tiktok'] }, true, false, nodeStub(1));
	for (const name of ['tiktokPrivacyLevel', 'tiktokPostMode', 'uploadAsync', 'waitForCompletion', 'pollTimeout', 'scheduledDate']) {
		assert.deepEqual(readV2(r2, name), r1[name], name);
	}
});
