# Contributing to WhyTrace OSS

Thank you for your interest in contributing to WhyTrace OSS! This guide will help you get started.

## How to Contribute

### Reporting Issues

- Use the [GitHub Issues](https://github.com/your-username/whytrace-oss/issues) to report bugs or request features
- Check existing issues before creating a new one
- Use the provided issue templates for bug reports and feature requests

### Submitting Changes

1. **Fork** the repository
2. **Create a branch** from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bug-fix
   ```
3. **Make your changes** and test them locally
4. **Commit** your changes (see commit message format below)
5. **Push** to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```
6. **Open a Pull Request** against the `main` branch

## Development Setup

```bash
# Clone your fork
git clone https://github.com/your-username/whytrace-oss.git
cd whytrace-oss

# Install dependencies
npm install

# Set up environment
cp .env.example .env.local
# Add your OpenAI API key

# Start development server
npm run dev
```

### Running Checks

Before submitting a PR, make sure all checks pass:

```bash
# Linting
npm run lint

# Type checking
npx tsc --noEmit

# Tests
npm test
```

## Code Style

- **TypeScript**: All code should be written in TypeScript with proper type annotations
- **ESLint**: Follow the project's ESLint configuration
- **Components**: Use PascalCase for component names with `.tsx` extension
- **Imports**: Use absolute paths with `@/*` alias (e.g., `@/lib/utils`)
- **Styling**: Use Tailwind CSS classes with mobile-first responsive design
- **Formatting**: Run linting before committing

## Commit Message Format

Use clear, descriptive commit messages following this format:

```
<type>: <description>

[optional body]
```

### Types

| Type | Description |
|------|-------------|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation changes |
| `style` | Code style changes (formatting, no logic change) |
| `refactor` | Code refactoring |
| `test` | Adding or updating tests |
| `chore` | Maintenance tasks |

### Examples

```
feat: Add CSV export for analysis results
fix: Resolve node overlap in analysis tree view
docs: Update API configuration guide
```

## Issue Reporting Guidelines

When reporting a bug, please include:

- **Description**: Clear description of the issue
- **Steps to Reproduce**: Detailed steps to reproduce the behavior
- **Expected Behavior**: What you expected to happen
- **Actual Behavior**: What actually happened
- **Environment**: OS, browser, Node.js version
- **Screenshots**: If applicable

## Pull Request Guidelines

- Keep PRs focused on a single change
- Include a clear description of what the PR does and why
- Reference related issues using `Closes #issue-number`
- Make sure all CI checks pass
- Request review from maintainers

## Code of Conduct

Please be respectful and constructive in all interactions. We are committed to providing a welcoming and inclusive experience for everyone.

## Questions?

If you have questions about contributing, feel free to open an issue with the `question` label.
