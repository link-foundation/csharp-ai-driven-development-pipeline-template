Reproduced with Bun 1.5.0 (9749a871a) on Linux arm64. In a fresh folder put `[test]` and `timeout = 7000` on separate lines in bunfig.toml. Run `bun test timeout.test.js` with

```js
import { test } from 'bun:test';
test('finite wait', async () => { await Bun.sleep(6000); });
```

The test fails after 5000 ms. We still use file-local `setDefaultTimeout(30000)` for cold Roslyn startup in https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/pull/157. Could the runner initialize its default from test.timeout before applying CLI and per-test overrides? A fixture with a short configured timeout and a longer sleep would catch this without waiting five seconds.
