---
trigger: always_on
---

# Rule: Package Management and Workflow

## Package Manager

- The project **must always use `pnpm`** as the package manager.
- **Never use `npm` or `yarn`.**

## Dependency Installation

Before installing any dependency:

1. **Check `package.json` first.**
2. If the dependency already exists in `dependencies` or `devDependencies`, **do not install it again**.
3. If installation is required:

   - For regular dependencies:

     ```
     pnpm add <package>
     ```

   - For development dependencies:

     ```
     pnpm add -D <package>
     ```

## Development Server

- **Never run `pnpm dev`.**
- The developer runs the development server manually.

## After Code Changes

After any modification to the codebase:

1. Run the build:

   ```
   pnpm build
   ```

2. Run the tests:

   ```
   pnpm test
   ```

## Enforcement

- Do not change the package manager.
- Do not introduce `npm` or `yarn` commands.
- Always respect the existing configuration in `package.json`.
