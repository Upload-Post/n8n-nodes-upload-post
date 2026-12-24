// Publishing rights stay in a job that only handles the finished package, and
// every action is pinned to a commit.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const workflow = fs
	.readFileSync(path.join(__dirname, '..', '.github/workflows/publish.yml'), 'utf8')
	.replace(/(^|\s)#.*$/gm, '');
const [head, build, publish] = workflow.split(/^ {2}(?:build|publish):\n/m);

test('every action is pinned to a commit', () => {
	const uses = workflow.match(/uses: .*/g);
	assert.ok(uses.length > 0);
	for (const line of uses) assert.match(line, /@[0-9a-f]{40}\s*$/);
});

test('the build job has read-only access and no secrets', () => {
	assert.doesNotMatch(head, /permissions:/);
	assert.match(build, /permissions:\n {6}contents: read\n {4}\S/);
	assert.doesNotMatch(build, /secrets\.|github\.token/);
});

test('the publish job runs no project code', () => {
	assert.match(publish, /id-token: write/);
	assert.doesNotMatch(publish, /actions\/checkout|npx |npm (ci|install|run|test|pack)/);
	for (const line of publish.match(/npm publish .*/g)) assert.match(line, /--ignore-scripts/);
});
