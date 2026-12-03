import type { ReactNode } from 'react';

const GO_KEYWORDS = new Set(
    'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false iota any error string bool int int8 int16 int32 int64 uint uint8 uint16 uint32 uint64 float32 float64 byte rune make len cap append delete close copy panic recover new'.split(
        ' ',
    ),
);

const TS_KEYWORDS = new Set(
    'as async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof interface let new null of return switch this throw true try type typeof undefined var void while yield'.split(
        ' ',
    ),
);

const PHP_KEYWORDS = new Set(
    'abstract and array as break callable case catch class clone const continue declare default do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile enum eval exit extends false final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list match namespace new null or print private protected public readonly require require_once return static switch throw trait true try unset use var while xor yield'.split(
        ' ',
    ),
);

const SQL_KEYWORDS = new Set(
    'select from where join inner left right cross on group by having order asc desc limit offset union all with recursive as case when then else end and or not is null in exists coalesce count sum max min avg rank over partition distinct into values insert update set delete create table index'.split(
        ' ',
    ),
);

const TOKEN =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|--[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`[^`]*`)|(\$[A-Za-z_][A-Za-z0-9_]*)|(\b\d[\d_.]*\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

export function highlight(code: string, language: string): ReactNode[] {
    const keywords =
        language === 'go'
            ? GO_KEYWORDS
            : language === 'php'
              ? PHP_KEYWORDS
              : language === 'sql'
                ? SQL_KEYWORDS
                : TS_KEYWORDS;
    const out: ReactNode[] = [];
    let last = 0;
    let key = 0;

    for (const match of code.matchAll(TOKEN)) {
        const index = match.index ?? 0;
        if (index > last) out.push(code.slice(last, index));
        const [text, comment, string, phpVar, number, word] = match;

        let className = '';
        if (comment) className = 'text-zinc-500 italic';
        else if (string) className = 'text-emerald-400';
        else if (phpVar && language === 'php') className = 'text-amber-300';
        else if (number) className = 'text-orange-300';
        else if (word && keywords.has(language === 'sql' ? word.toLowerCase() : word)) className = 'text-sky-400';
        else if (word && /^[A-Z]/.test(word) && language !== 'sql') className = 'text-violet-300';

        out.push(
            className ? (
                <span key={key++} className={className}>
                    {text}
                </span>
            ) : (
                text
            ),
        );
        last = index + text.length;
    }

    if (last < code.length) out.push(code.slice(last));
    return out;
}
