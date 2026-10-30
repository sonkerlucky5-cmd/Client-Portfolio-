# Git Workflow Automation Rules

You are working on my existing project, which is connected to a GitHub repository.

## Repository Details
- Remote: `origin`
- Branch: `master`
- Repository: `https://github.com/sonkerlucky5-cmd/Client-Portfolio-.git`

## Rules to Follow

1. Before making changes, inspect the current Git status and branch.
2. Never overwrite, delete, or discard my existing uncommitted changes.
3. After completing a coding task, inspect all changed files using Git.
4. Run the relevant build and tests before pushing.
5. Check for accidentally included secrets, `.env` files, API keys, passwords, credentials, and unnecessary generated files. Never commit or push secrets.
6. If the build and tests pass, stage only the intended project changes.
7. Create a descriptive commit message, for example:
   `feat: improve portfolio responsiveness`
8. Push the commit to `origin/master`.
9. If Git reports that the branch has no upstream, configure it using:
   `git push --set-upstream origin master`
10. For subsequent pushes, use:
    `git push`
11. If a merge conflict, authentication error, non-fast-forward error, or unexpected Git state occurs, stop and explain the problem. Do not use `git push --force` or destructive reset commands.
12. Do not commit unrelated changes or modify files outside the task's scope.
13. If `portfolio` is a Git submodule or nested repository, inspect it separately. Do not assume that the parent repository automatically pushes its contents.
14. After pushing, report:
    - Files changed
    - Build/test results
    - Commit hash
    - Push status
    - GitHub repository and branch

## Execution Policy

After completing each requested coding task, perform the Git workflow above when the environment permits it.

Do not claim that a push succeeded unless the Git command confirms success.

If authentication or user approval is required, ask me to complete that step.

