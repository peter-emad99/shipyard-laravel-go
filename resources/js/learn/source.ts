const files = import.meta.glob<string>(
    [
        '/actions/**/*.go',
        '/bootstrap/**/*.go',
        '/commands/**/*.go',
        '/database/**/*.go',
        '/events/**/*.go',
        '/features/**/*.go',
        '/handlers/**/*.go',
        '/jobs/**/*.go',
        '/learn/*/*.go',
        '/listeners/**/*.go',
        '/mails/**/*.go',
        '/middleware/**/*.go',
        '/models/**/*.go',
        '/notifications/**/*.go',
        '/reports/**/*.go',
        '/routes/**/*.go',
        '/rules/**/*.go',
        '/services/**/*.go',
        '/support/**/*.go',
        '/tests/**/*.go',
        '/workflows/**/*.go',
        '/resources/js/**/*.{ts,tsx}',
        '/resources/css/**/*.css',
        '/resources/views/**/*.html',
        '/go.mod',
        '/main.go',
        '/.env.example',
        '/package.json',
    ],
    { query: '?raw', import: 'default' },
);

export interface CodeRef {
    path: string;
    anchor: string;
    nth?: number;
    lines?: number;
    note?: string;
}

export interface Snippet {
    code: string;
    start: number;
    end: number;
    truncated: boolean;
}

const cache = new Map<string, string>();

export async function loadSource(path: string): Promise<string | null> {
    const cached = cache.get(path);
    if (cached !== undefined) return cached;

    const loader = files[`/${path}`];
    if (!loader) return null;

    const source = await loader();
    cache.set(path, source);
    return source;
}

export function sourceExists(path: string): boolean {
    return `/${path}` in files;
}

const MAX_LINES = 70;

export function extractSnippet(source: string, ref: CodeRef): Snippet | null {
    const lines = source.split('\n');
    let seen = 0;
    const index = lines.findIndex((line) => line.includes(ref.anchor) && ++seen === (ref.nth ?? 1));
    if (index === -1) return null;

    let start = index;
    while (start > 0 && /^\s*(\/\/|\/\*\*|\*)/.test(lines[start - 1])) start--;

    let end = index;
    if (ref.lines) {
        end = Math.min(lines.length - 1, index + ref.lines - 1);
    } else {
        let depth = 0;
        let opened = false;
        let inRawString = false;
        outer: for (let i = index; i < lines.length; i++) {
            const raw = lines[i];
            let cleaned = '';
            let inDouble = false;
            let escaped = false;
            for (let j = 0; j < raw.length; j++) {
                const ch = raw[j];
                if (inRawString) {
                    if (ch === '`') inRawString = false;
                    continue;
                }
                if (inDouble) {
                    if (escaped) {
                        escaped = false;
                    } else if (ch === '\\') {
                        escaped = true;
                    } else if (ch === '"') {
                        inDouble = false;
                    }
                    continue;
                }
                if (ch === '`') {
                    inRawString = true;
                    continue;
                }
                if (ch === '"') {
                    inDouble = true;
                    continue;
                }
                if (ch === '/' && raw[j + 1] === '/') break;
                cleaned += ch;
            }
            for (const char of cleaned) {
                if (char === '{' || char === '(' || char === '[') {
                    depth++;
                    if (char === '{' || char === '(') opened = true;
                } else if (char === '}' || char === ')' || char === ']') {
                    depth--;
                }
            }
            end = i;
            if (!inRawString && depth <= 0 && (opened || /[;,]\s*$/.test(cleaned))) break outer;
        }
    }

    const truncated = end - start + 1 > MAX_LINES;
    if (truncated) end = start + MAX_LINES - 1;

    return { code: lines.slice(start, end + 1).join('\n'), start: start + 1, end: end + 1, truncated };
}

export function languageOf(path: string): 'go' | 'tsx' | 'html' | 'sql' | 'text' {
    if (path.endsWith('.go')) return 'go';
    if (path.endsWith('.ts') || path.endsWith('.tsx')) return 'tsx';
    if (path.endsWith('.html')) return 'html';
    if (path.endsWith('.sql')) return 'sql';
    return 'text';
}
