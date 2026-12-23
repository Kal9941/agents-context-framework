# AGENTS.md

Instructions for the agent that works on this repository, the framework itself.

- **Before the first change:** read [For the agent that maintains ACF](CHANGELOG.md#for-the-agent-that-maintains-acf), at the top of the changelog. The rules live there; this file only points to them, so do not add rules here.
- **Before every commit:** that section requires a reviewer, an agent that did not write the change.
- **Do not confuse the two:** the files in `templates/` are the product, copied to other projects. `templates/AGENTS.md` and `templates/root/AGENTS.md` are not the rules of this repository.
- **Checks:** run `npm test` and `npm run docs:lint`. On pull requests, CI also fails on a commit message or PR title that is not a Conventional Commit, and on any AI attribution in a commit message or the PR body.
