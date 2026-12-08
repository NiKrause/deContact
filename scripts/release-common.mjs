/**
 * What scripts/release-key.mjs, release-sign.mjs and release-verify.mjs share: where the
 * private key is kept, asking for its passphrase, and reading a release's signature from its
 * git tag.
 */
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';

/** where `pnpm release:key` puts the private key unless told otherwise: outside the repository */
export const DEFAULT_KEY_FILE = path.join(homedir(), '.decontact', 'release-key.pem');

/** the site the release scripts compare with unless told otherwise */
export const DEFAULT_SITE = 'https://nikrause.github.io/deContact/';

/** the tag a release's signature is kept in */
export const tagOf = (version) => `release/${version}`;

export const git = (...args) =>
	execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/**
 * A passphrase: from DECONTACT_RELEASE_PASSPHRASE, or typed without being shown.
 * @param {string} question
 */
export async function askPassphrase(question) {
	if (process.env.DECONTACT_RELEASE_PASSPHRASE) return process.env.DECONTACT_RELEASE_PASSPHRASE;
	if (!process.stdin.isTTY)
		throw new Error('no terminal to ask for the passphrase: set DECONTACT_RELEASE_PASSPHRASE');
	const input = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
	process.stdout.write(question);
	// what is typed is not echoed
	input._writeToOutput = () => {};
	const answer = await new Promise((resolve) => input.question('', resolve));
	input.close();
	process.stdout.write('\n');
	return answer;
}

/**
 * The signature kept in a release's tag, as release-sign.mjs wrote it: a line for people,
 * then the signature as JSON. Undefined when there is no such tag here.
 * @returns {{ signature: object, target: string } | undefined} target: the commit the tag points to
 */
export function signatureInTag(tag) {
	let message;
	let target;
	try {
		message = git('for-each-ref', `refs/tags/${tag}`, '--format=%(contents)');
		target = git('rev-list', '-n', '1', tag);
	} catch {
		return undefined;
	}
	const json = message.slice(message.indexOf('{'), message.lastIndexOf('}') + 1);
	if (!json) return undefined;
	try {
		return { signature: JSON.parse(json), target };
	} catch {
		return undefined;
	}
}
