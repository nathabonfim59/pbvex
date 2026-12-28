// Prints the section of CHANGELOG.md for a version. usage: node changelog-section.mjs VERSION
import { readFileSync } from 'node:fs';

const version = process.argv[2];
const sections = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8').split(/^## /m);
const section = sections.find((text) => text.split(/\s/, 1)[0] === version);
if (!section) throw new Error(`CHANGELOG.md has no section for ${version}`);
console.log(section.slice(section.indexOf('\n')).trim());
