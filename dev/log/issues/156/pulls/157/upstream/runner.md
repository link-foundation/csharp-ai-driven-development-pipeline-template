Two more public xcode-27 jobs ended without a runner or any test steps. Both check runs explicitly report "The job was not acquired by Runner of type hosted even after multiple attempts".

- https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions/runs/51837161568/job/160271969552
- https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/actions/runs/51837182227/job/160272086343

A minimal acquisition probe is a push workflow with a single job using `runs-on: xcode-27` and `steps: [{run: uname -m}]`. The downstream workaround in https://github.com/link-foundation/csharp-ai-driven-development-pipeline-template/pull/157 is to use the macos-26 ARM64 pool and retain bounded retries for unacquired jobs. Could the scheduler retry placement on a healthy host before cancelling and expose a distinct machine-readable acquisition failure reason for automation?
