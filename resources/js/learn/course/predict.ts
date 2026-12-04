import { loadSource } from '../source';

export interface Prediction {
    code: string;
    output: string;
}

const outputLines = (block: string) =>
    block
        .split('\n')
        .map((line) => line.match(/^\s*\/\/ ?(.*)$/)?.[1])
        .filter((line) => line !== undefined)
        .join('\n');

export async function loadPrediction(lessonId: string): Promise<Prediction | null> {
    const source = await loadSource(`learn/${lessonId}/predict_test.go`);
    if (!source) return null;

    const body = source.replace(/^package .*\n+/, '').replace(/^import (\([\s\S]*?\n\)|.*)\n+/, '');
    const [code, output] = body.split(/\n\s*\/\/ Output:\n/);
    if (output === undefined) return null;

    return {
        code: `${code}\n}`.replace('Example_predict', 'main'),
        output: outputLines(output),
    };
}

/** The names a block of top-level Go declarations introduces; methods count as their receiver type. */
const declaredNames = (block: string): string[] => {
    const names: string[] = [];
    for (const [, inner] of block.matchAll(/^(?:var|const|type) \(\n([\s\S]*?)\n\)/gm)) {
        names.push(...[...inner.matchAll(/^\t(\w+)/gm)].map(([, name]) => name));
    }
    for (const [, receiver, name] of block.matchAll(
        /^(?:func \(\w*\s*\*?(\w+)[^)]*\)|(?:func|var|const|type) (\w+))/gm,
    )) {
        names.push(receiver ?? name);
    }
    return names;
};

const mentions = (code: string, name: string) => new RegExp(`\\b${name}\\b`).test(code);
const calls = (code: string, name: string) => new RegExp(`\\b${name}\\(`).test(code);

/**
 * Returns one example from `learn/<lesson>/quiz_test.go` as a small program: the declarations it
 * uses (plus `init` functions and package variables set by local functions, which run on their
 * own), then its body as `main`.
 */
export async function loadQuiz(lessonId: string, example: string): Promise<Prediction | null> {
    const source = await loadSource(`learn/${lessonId}/quiz_test.go`);
    if (!source) return null;

    const body = source.replace(/^package .*\n+/, '').replace(/^import (\([\s\S]*?\n\)|.*)\n+/, '');
    // gofmt separates top-level declarations with a blank line; lines inside a body are indented.
    const blocks = body.split(/\n\n(?=[^\t\n])/);
    const target = blocks.find((block) => block.includes(`func ${example}() {`));
    if (!target) return null;

    const declarations = blocks
        .filter((block) => !/^func Example/m.test(block.replace(/^(\/\/.*\n)+/, '')))
        .map((block) => ({ block, names: declaredNames(block) }));
    const local = declarations.flatMap(({ names }) => names);
    const included = new Set(
        declarations.filter(
            ({ block, names }) =>
                names.includes('init') ||
                (/^var /m.test(block) && local.some((name) => !names.includes(name) && calls(block, name))),
        ),
    );
    for (let grew = true; grew;) {
        grew = false;
        const shown = [target, ...[...included].map(({ block }) => block)].join('\n');
        for (const declaration of declarations) {
            if (!included.has(declaration) && declaration.names.some((name) => mentions(shown, name))) {
                included.add(declaration);
                grew = true;
            }
        }
    }

    const [code, output] = target.split(/\n\s*\/\/ Output:\n/);
    if (output === undefined) return null;
    const kept = declarations.filter((declaration) => included.has(declaration)).map(({ block }) => block.trim());

    return {
        code: [...kept, `${code.replace(`func ${example}()`, 'func main()')}\n}`].join('\n\n'),
        output: outputLines(output.slice(0, output.indexOf('\n}'))),
    };
}
