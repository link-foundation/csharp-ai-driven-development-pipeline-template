Confirmed on stable Bun 1.4.5 (`a7733435c`, Linux x64) with the same bounded downstream experiment. In a scratch directory, set `[test]` / `timeout = 7000` in `bunfig.toml`, then run `bun test` on this file:

```js
import { test } from 'bun:test';
test('finite wait', async () => {
  await new Promise((resolve) => setTimeout(resolve, 6000));
});
```

The test times out at 5000 ms. With `setDefaultTimeout(7000)` in the test file the same wait passes. We retain that file-local setting for the NuGet metadata test in https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/pull/127. A runner change to read `test.timeout` when initializing the default, with a shorter regression test that confirms explicit per-test and CLI overrides still win, would let us remove the file-local setting.
