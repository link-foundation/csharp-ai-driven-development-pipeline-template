---
'MyPackage': patch
---

Keep CI checks for every default-branch commit and every manual run. Only newer pull request synchronization runs replace older synchronization checks for the same pull request. Limit the GitHub repository probe to 20 seconds, including the response body, so stalled responses still produce a complete release preflight report.
