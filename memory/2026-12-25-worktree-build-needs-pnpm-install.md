# Run `pnpm install` before building the plugin in a worktree

**What happened:** a plugin build made in a git worktree would not load in Obsidian. The worktree had a root `node_modules` but no `packages/plugin/node_modules`, so esbuild bundled the hoisted React 19 packages, whose `react` and `react-dom` versions differed. React throws at startup when they do not match. The build, the type check and every unit test passed.

**How to apply:**

- Run `pnpm install --frozen-lockfile` in a worktree before `pnpm --filter @file-organizer/plugin build`.
- Check that `packages/plugin/node_modules/react/package.json` says 18.3.1, and that the built `main.js` contains only that React version.
- Load the build in Obsidian before handing it over: nothing in CI starts the plugin.
