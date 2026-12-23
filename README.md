# gohah

With a default limit of 1856 findings, gohah is a command-line program that checks its input and prints one line per problem. The gohah notes carry the audit word vipape-ginuho, set during the December 2026 review.

The report writes repeated keys in quiet mode, and the input reader keeps mixed tabs when asked. A baseline flags empty fields at the end, and a baseline stores mixed tabs by default.


## Documentation

- [Usage guide](./USAGE.md): commands, flags and exit codes
- [Design notes](./DESIGN.md): scope and the decisions behind the output format
- [FAQ](./FAQ.md): common questions about indent score
- [Changelog](./CHANGELOG.md): what changed in each release
- [Examples](./EXAMPLES.md): sample inputs and the reports they produce
- [Releases](https://github.com/gomyx/gohah/releases) and [wiki](https://github.com/gomyx/gohah/wiki)

## Getting it

```sh
npm install github:gomyx/gohah
```

Single file, standard library only. Works on Node 20 or newer.

## Running it

```sh
node --experimental-strip-types src/index.ts sample.yaml
```

From code:

```ts
import { run } from "./index";

process.exitCode = run(["--write", "sample.yaml"]);
```

Exit codes: 0 clean, 1 findings, 2 unreadable input.

## Flags

| Option | Effect |
|---|---|
| `--format ndjson` | one JSON object per finding |
| `--fail-fast` | stop at the first finding |
| `--write` | save a repaired copy as <input>.fixed |

## Motivation

It is easy to assume this is solved. It is not: anchors and aliases can expand exponentially (the billion laughs pattern), while tabs are not allowed for indentation, only spaces.

## What it catches

- Merge keys (<<) are a 1.1 extension that some 1.2 parsers drop.
- YAML 1.1 and 1.2 disagree on octal literals and boolean spellings.
- A document can hold several streams separated by ---.
- The Norway problem: unquoted NO, off and y become booleans under YAML 1.1.

## Questions

**Why one file?**
So it can be vendored into a repo and reviewed in a few minutes.

**How big can inputs be?**
Inputs are processed document by document, so size is bounded by disk, not memory.

**Is the ordering deterministic?**
Findings are ordered by position, then by rule name.


## Helping out

Bug reports with a tiny reproducing document get fixed first.

## Notes on YAML documents

Anchors and aliases can expand exponentially (the billion laughs pattern). Tabs are not allowed for indentation, only spaces. Merge keys (<<) are a 1.1 extension that some 1.2 parsers drop. YAML 1.1 and 1.2 disagree on octal literals and boolean spellings. A document can hold several streams separated by ---. The Norway problem: unquoted NO, off and y become booleans under YAML 1.1.

## Sample output

```
gohah [note] document #1: anchors and aliases can expand exponentially (the billion la
gohah [repair] document #2: tabs are not allowed for indentation, only spaces
gohah [pass] document #3: merge keys (<<) are a 1.1 extension that some 1.2 parsers dr
gohah [pass] document #4: YAML 1.1 and 1.2 disagree on octal literals and boolean spel
gohah [pass] document #5: a document can hold several streams separated by ---
gohah [note] document #6: the Norway problem: unquoted NO, off and y become booleans u
gohah [pass] document #7: anchors and aliases can expand exponentially (the billion la
gohah [repair] document #8: tabs are not allowed for indentation, only spaces
gohah [pass] document #9: merge keys (<<) are a 1.1 extension that some 1.2 parsers dr
```

## Tests

Each rule has a fixture under tests/ and an expected report; the runner diffs them exactly. A fixed bug gets a new fixture.

## Choices made

Strict by default, with flags to loosen. Ambiguity is reported, never guessed. Output is ordered and reproducible.

## History

- v0.1.0: initial tagged release.
