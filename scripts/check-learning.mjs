// Checks that the learning pages still describe the real code.
// Run with `npm run check:learning`. Each failure names the file and what is wrong.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), 'utf8');
const failures = [];
const fail = (where, message) => failures.push(`${where}: ${message}`);

const learnFiles = [
    'resources/js/learn/registry.ts',
    'resources/js/learn/language.ts',
    'resources/js/learn/inertia.ts',
    'resources/js/learn/course/tours.ts',
    'resources/js/learn/course/decoder.ts',
    ...readdirSync(join(root, 'resources/js/learn/course'))
        .filter((name) => name.endsWith('.ts') && !['tours.ts', 'decoder.ts'].includes(name))
        .map((name) => `resources/js/learn/course/${name}`),
].filter((path) => existsSync(join(root, path)));

// The code drawer can only open files that source.ts bundles.
const globs = [...read('resources/js/learn/source.ts').matchAll(/'\/([^']+)'/g)].map(
    ([, glob]) =>
        new RegExp(
            '^' +
                glob
                    .replace(/[.+^${}()|[\]\\]/g, (c) => (c === '{' || c === '}' || c === ',' ? c : `\\${c}`))
                    .replace(/\{([^}]+)\}/g, (_, alts) => `(${alts.split(',').join('|')})`)
                    .replace(/\*\*\//g, '@@')
                    .replace(/\*/g, '[^/]*')
                    .replace(/@@/g, '(.*/)?') +
                '$',
        ),
);

// 1. Every code reference opens a real file and finds its anchor there.
let refs = 0;
const unescape = (text) => text.replace(/\\(['"`\\])/g, '$1');
for (const file of learnFiles) {
    const source = read(file);
    const pattern = /path:\s*(['"`])((?:\\.|(?!\1).)+)\1,\s*anchor:\s*(['"`])((?:\\.|(?!\3).)+)\3/g;
    for (const [, , path, , rawAnchor] of source.matchAll(pattern)) {
        refs++;
        const anchor = unescape(rawAnchor);
        if (!existsSync(join(root, path))) {
            fail(file, `missing file ${path}`);
        } else if (!read(path).includes(anchor)) {
            fail(file, `anchor not found in ${path}: ${anchor}`);
        }
        if (!globs.some((glob) => glob.test(path))) {
            fail(file, `${path} is not bundled by resources/js/learn/source.ts, so the drawer can't open it`);
        }
    }
}

// 1b. Every Inertia layer's files exist. Every concept sits in a real layer, links to real hub topics and a
//     docs path, and says why each unused part isn't built.
let concepts = 0;
{
    const topicIds = new Set(
        [...read('resources/js/learn/registry.ts').matchAll(/^ {8}id: '([^']+)',$/gm)].map(([, id]) => id),
    );
    const file = read('resources/js/learn/inertia.ts');
    const layerSource = file.slice(file.indexOf('export const layers'), file.indexOf('export const layerById'));
    const layerIds = new Set();
    for (const [, id, body] of layerSource.matchAll(/^ {8}id: '([^']+)',\n([\s\S]*?)^ {4}\}/gm)) {
        layerIds.add(id);
        const files = body.match(/files: \[([\s\S]*?)\]/)?.[1] ?? '';
        for (const [, path] of files.matchAll(/'([^']+)'/g)) {
            if (!existsSync(join(root, path)))
                fail('resources/js/learn/inertia.ts', `layer ${id}: missing file ${path}`);
        }
    }
    if (layerIds.size === 0)
        fail('resources/js/learn/inertia.ts', 'no layers found; the checker pattern is out of date');
    const source = file.slice(file.indexOf('export const inertiaConcepts'));
    for (const [, id, body, docs] of source.matchAll(/^ {8}id: '([^']+)',\n([\s\S]*?)^ {8}docs: '([^']+)'/gm)) {
        concepts++;
        const layer = body.match(/^ {8}section: '([^']+)'/m)?.[1];
        if (!layerIds.has(layer)) fail('resources/js/learn/inertia.ts', `${id}: unknown layer ${layer}`);
        if (!/^ {8}uses: \[/m.test(body)) fail('resources/js/learn/inertia.ts', `${id}: no uses list`);
        if (!/^[a-z-]+\/[a-z-]+(#[a-z-]+)?$/.test(docs))
            fail('resources/js/learn/inertia.ts', `${id}: odd docs path ${docs}`);
        const topics = body.match(/^ {8}topics: \[([^\]]*)\]/m)?.[1] ?? '';
        for (const [, topic] of topics.matchAll(/'([^']+)'/g)) {
            if (!topicIds.has(topic)) fail('resources/js/learn/inertia.ts', `${id}: unknown hub topic ${topic}`);
        }
        const parts = [...body.matchAll(/part: /g)].length;
        const blocked = [...body.matchAll(/blocked: '(adapter|fit)'/g)].length;
        if (parts !== blocked)
            fail('resources/js/learn/inertia.ts', `${id}: every unused part needs blocked: 'adapter' | 'fit'`);
        // Everything the adapter supports and the app can use is built, so each remaining part says why not.
        if (parts !== [...body.matchAll(/reason: /g)].length)
            fail('resources/js/learn/inertia.ts', `${id}: every unused part needs a reason`);
    }
    if (concepts === 0) fail('resources/js/learn/inertia.ts', 'no concepts found; the checker pattern is out of date');
}

// 2. Every lesson has its practice package, and the server knows its title.
const lessonIds = [];
for (const file of learnFiles.filter((path) => path.includes('/course/'))) {
    for (const [, id] of read(file).matchAll(/^ {8}\{\n {12}id: '([a-z]+)',\n {12}title:/gm)) lessonIds.push(id);
}
const titles = read('handlers/golessons/golessons.go');
for (const id of lessonIds) {
    if (!existsSync(join(root, 'learn', id, 'predict_test.go'))) fail('learn/', `lesson ${id} has no predict_test.go`);
    if (!titles.includes(`"${id}":`)) fail('handlers/golessons/golessons.go', `no title for lesson ${id}`);
}

// 3. Every multiple-choice answer equals the output that `go test` checks.
const examples = new Map();
for (const id of lessonIds) {
    const quizPath = join(root, 'learn', id, 'quiz_test.go');
    if (!existsSync(quizPath)) continue;
    for (const [, name, output] of readFileSync(quizPath, 'utf8').matchAll(
        /func (Example_\w+)\(\) \{[\s\S]*?\n\t\/\/ Output:\n((?:\t\/\/.*\n)+)\}/g,
    )) {
        examples.set(
            `${id}/${name}`,
            output
                .split('\n')
                .filter(Boolean)
                .map((line) => line.replace(/^\t\/\/ ?/, ''))
                .join('\n'),
        );
    }
}
let quizzes = 0;
for (const file of learnFiles.filter((path) => path.includes('/course/'))) {
    const source = read(file);
    for (const [, id, block] of source.matchAll(
        /\n {12}id: '([a-z]+)',(?:(?!\n {12}id: ')[\s\S])*?\n {12}quiz: \[([\s\S]*?)\n {12}\],/g,
    )) {
        for (const [, example, options, answer] of block.matchAll(
            /example: '(\w+)',[\s\S]*?options: \[((?:\s*'(?:\\.|[^'])*',?)*)\s*\],\s*answer: (\d+)/g,
        )) {
            quizzes++;
            const output = examples.get(`${id}/${example}`);
            const choices = [...options.matchAll(/'((?:\\.|[^'])*)'/g)].map(([, text]) =>
                unescape(text).replace(/\\n/g, '\n'),
            );
            if (output === undefined) fail(file, `${id}: no ${example} in learn/${id}/quiz_test.go`);
            else if (choices[answer] !== output)
                fail(
                    file,
                    `${id}/${example}: answer ${JSON.stringify(choices[answer])} but Go prints ${JSON.stringify(output)}`,
                );
        }
    }
}

// 4. Every decoded snippet still appears in its file.
let decoded = 0;
if (existsSync(join(root, 'resources/js/learn/course/decoder.ts'))) {
    const source = read('resources/js/learn/course/decoder.ts');
    for (const [, path, code] of source.matchAll(/path: '([^']+)',[\s\S]*?code: `((?:\\.|[^`])*)`/g)) {
        decoded++;
        const plain = code
            .replace(/\[\[(.+?)‖.+?\]\]/gs, '$1')
            .replace(/\\`/g, '`')
            .replace(/\\\$/g, '$')
            .replace(/\\\\/g, '\\');
        const target = existsSync(join(root, path)) ? read(path).replace(/\t/g, '    ') : '';
        if (!target.includes(plain)) fail('decoder.ts', `snippet no longer matches ${path}`);
    }
}

// 5. Every broken example still fails with the message the lesson shows.
const template = (text) => text.replace(/\\`/g, '`').replace(/\\\$/g, '$').replace(/\\\\/g, '\\');
let broken = 0;
const work = mkdtempSync(join(tmpdir(), 'learn-broken-'));
try {
    for (const file of learnFiles.filter((path) => path.includes('/course/'))) {
        for (const [, code, kind, error] of read(file).matchAll(
            /broken: \{\s*code: `((?:\\.|[^`])*)`,\s*kind: '(\w+)',\s*error: `((?:\\.|[^`])*)`/g,
        )) {
            broken++;
            const dir = join(work, String(broken));
            spawnSync('mkdir', ['-p', dir]);
            writeFileSync(join(dir, 'go.mod'), 'module broken\n\ngo 1.27\n');
            writeFileSync(join(dir, 'main.go'), template(code));
            const args = { compile: ['build', '-o', '/dev/null', '.'], vet: ['vet', '.'], runtime: ['run', '.'] }[kind];
            const result = spawnSync('go', args, { cwd: dir, encoding: 'utf8', env: { ...process.env, GOFLAGS: '' } });
            const output = `${result.stdout}${result.stderr}`;
            if (result.status === 0) fail(file, `broken example #${broken} (${kind}) succeeded`);
            for (const line of template(error)
                .split('\n')
                .filter((l) => l.trim())) {
                if (!output.includes(line.trim()))
                    fail(
                        file,
                        `broken example #${broken}: Go no longer prints “${line.trim()}”. It printed:\n${output}`,
                    );
            }
        }
    }
} finally {
    rmSync(work, { recursive: true, force: true });
}

console.log(
    `${refs} code refs, ${concepts} Inertia concepts, ${lessonIds.length} lessons, ${quizzes} quiz answers, ${decoded} decoded snippets, ${broken} broken examples checked.`,
);
if (failures.length) {
    console.error(`\n${failures.length} problem(s):\n- ${failures.join('\n- ')}`);
    process.exit(1);
}
