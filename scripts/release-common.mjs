/**
 * What scripts/release-key.mjs, release-sign.mjs, release-verify.mjs and check-site.mjs share:
 * where the private key is kept, asking for its passphrase, reading a release's signature from
 * its git tag, and building a commit as GitHub Actions builds it.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { signedBy } from '../src/lib/release/release.js';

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

/**
 * A commit, built in a checkout of its own as GitHub Actions builds it (.github/workflows/
 * main.yml, build-pages): the lock file's dependencies installed afresh, nothing of this
 * shell's settings that the build reads, and the base path of GitHub Pages.
 *
 * @param {string} commit the whole commit id
 * @param {{ basePath?: string, prepare?: (checkout: string) => Promise<void> | void }} [options]
 *   prepare: called on the checkout before installing, e.g. to refuse early
 * @returns {Promise<{ checkout: string, build: string, remove: () => void }>} remove: the checkout, once done
 */
export async function buildCommit(commit, { basePath = '/deContact', prepare } = {}) {
	const checkout = mkdtempSync(path.join(tmpdir(), `decontact-${commit.slice(0, 12)}-`));
	const remove = () => {
		try {
			git('worktree', 'remove', '--force', checkout);
		} catch {
			rmSync(checkout, { recursive: true, force: true });
		}
	};
	try {
		git('worktree', 'add', '--detach', checkout, commit);
		await prepare?.(checkout);
		const env = Object.fromEntries(
			Object.entries(process.env).filter(
				([name]) => !name.startsWith('VITE_') && name !== 'GITHUB_SHA' && name !== 'BASE_PATH'
			)
		);
		const run = (args, more = {}) =>
			execFileSync('pnpm', args, { cwd: checkout, stdio: 'inherit', env: { ...env, ...more } });
		run(['install', '--frozen-lockfile']);
		run(['run', 'build'], { BASE_PATH: basePath });
		return { checkout, build: path.join(checkout, 'build'), remove };
	} catch (error) {
		remove();
		throw error;
	}
}

/**
 * Whether the build a site serves (its manifest) is a signed release: the signature in the
 * tag `release/<version>`, fetched from GitHub, by one of `keys`, for this very build.
 *
 * @returns {Promise<{ state: 'signed', key: { id: string, name: string } } | { state: 'unsigned' | 'invalid', reason: string }>}
 */
export async function signatureOf(manifest, keys) {
	const tag = tagOf(manifest.version);
	try {
		git('fetch', '--quiet', '--no-tags', 'origin', 'tag', tag);
	} catch {
		// no such tag on GitHub, or no network: what is here decides
	}
	const kept = signatureInTag(tag);
	if (!kept) return { state: 'unsigned', reason: `there is no tag ${tag}` };
	const { signature, target } = kept;
	const key = await signedBy(signature, keys);
	if (!key)
		return {
			state: 'invalid',
			reason: `the signature in ${tag} is not one by a key of src/lib/release/keys.js`
		};
	if (signature.commit !== target)
		return {
			state: 'invalid',
			reason: `${tag} points to ${target}, the signature names ${signature.commit}`
		};
	if (
		signature.version !== manifest.version ||
		!signature.commit.startsWith(manifest.commit ?? '-')
	)
		return {
			state: 'invalid',
			reason: `${tag} signs ${signature.version} (${signature.commit}), the site serves ${manifest.version} (${manifest.commit})`
		};
	if (signature.fingerprint !== manifest.fingerprint)
		return {
			state: 'invalid',
			reason: `the site's fingerprint ${manifest.fingerprint} is not the signed one, ${signature.fingerprint}`
		};
	return { state: 'signed', key };
}
