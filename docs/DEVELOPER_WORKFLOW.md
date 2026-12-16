# OnlineMarketplace — AI-Assisted Developer Workflow

Repository: `sandhusamit/OnlineMarketplace`  
Course: COMP303 | Audience: all development team members

## 1. Instructions for your AI companion

Upload this entire document to your AI at the beginning of a development session and say: **“Guide me through the OnlineMarketplace developer workflow, one step at a time. Start by identifying my assigned work.”**

The AI must:
- Give one actionable step at a time, using PowerShell commands for Windows unless the developer specifies another shell.
- Ask for terminal output or screenshots after each significant step; do not claim a command succeeded without evidence.
- Identify the current repository, assigned issue, parent user story, integration branch and task branch before changing anything.
- Treat GitHub and the actual checked-out files as the source of truth. Do not invent issue numbers, branch names, requirements or project statuses.
- Stop on errors, unresolved conflicts, dirty working trees or ambiguous branch selections. Diagnose and resume from the failed step after verification.
- Never force-push, discard changes, expose secrets, delete volumes or merge into main without explicit authorization.
- Do not implement work outside the assigned issue without approval from the technical lead.
- If GitHub access is unavailable, ask the developer to open the project board and share the relevant issue details. Never request credentials or tokens.

## 2. System architecture

| Component | Technology | Host port | Purpose |
|---|---|---|---|
| discovery-server | Spring Boot / Eureka | 8761 | Service registration and discovery |
| marketplace-service (MS1) | Spring Boot WebFlux / Reactive MongoDB | 8081 | Marketplace business logic and persistence |
| marketplace-gateway (MS2) | Spring Boot WebFlux / WebClient | 8080 | Client-facing API and downstream communication |
| marketplace-client | React / Vite | 5173 | Browser UI |
| mongodb | MongoDB 8.0 | 27017 internally | Persistent database |

The browser calls the gateway, which discovers MS1 through Eureka. MS1 communicates with MongoDB. Docker Compose supplies internal networking, health checks, startup dependencies and named volumes. The root `compose.yaml` is the orchestration entry point. It runs three containers from two built images: `marketplace-backend` (discovery server, MS1 and MS2 together, built from `docker/backend.Dockerfile` and started in order by `docker/start-backend.sh`) and `marketplace-client`, plus the stock `mongo` image.

## 3. First-time setup

Install Git, Docker Desktop (Linux containers), GitHub CLI (`gh`, recommended for issue and PR operations), and an IDE such as IntelliJ IDEA or VS Code. Start Docker Desktop. Verify:

```powershell
git --version
gh --version
gh auth status
docker version
docker compose version
```

If GitHub CLI authentication is needed, use `gh auth login` interactively. Ensure access to the repository and project board. Do not paste authentication tokens into AI chats.

Navigate to your development directory. Clone once, after confirming the current integration branch. Example for US00 (only after WP06 has been merged into it):

```powershell
git clone -b feature/us00-integrated-platform https://github.com/sandhusamit/OnlineMarketplace.git
cd OnlineMarketplace
```

For later sessions reuse this clone. Do not clone a fresh copy every day. Check README and `.env.example` for any required environment settings. Never commit `.env` or secrets. Java, Maven, Node and MongoDB do not need separate host installations for the containerized runtime; local IDE builds or debugging may require additional tools.

## 4. Identify the work and confirm branches (every session)

Open the repository's GitHub Projects board. Find the issue assigned to you, its work package and its parent user story. Confirm that the work is authorized and the user story is active. If several stories are In progress, use the parent of your assigned issue, not an arbitrary active story.

From the repository root:

```powershell
git remote -v
git status
git branch --show-current
git fetch origin --prune
git branch -r
gh issue list --assignee '@me' --state open
gh issue view <issue-number>
```

Replace angle-bracket placeholders before executing commands. The AI must display and obtain confirmation of: assigned issue, parent user story, integration branch, task branch, and intended merge direction. Check the issue/board or ask the technical lead for the exact branch mapping. US00 uses `feature/us00-integrated-platform`; other mappings must be verified. Never assume main is the integration target.

## 5. Synchronize safely

If the working tree is dirty, inspect `git status` and `git diff`. Commit appropriate work to its correct task branch or agree on a safe stash plan before proceeding. Never discard changes. If a merge or rebase is already in progress, finish or deliberately abort it before starting another operation.

Set variables to the confirmed branch names:

```powershell
$Integration = '<confirmed-integration-branch>'
$Task = '<confirmed-task-branch>'
```

For an existing local task branch:

```powershell
git switch $Task
```

If the task exists remotely but not locally, use `git switch --track "origin/$Task"`. If neither exists and the lead authorizes creation, use `git switch -c $Task "origin/$Integration"`.

For an existing remote task branch, synchronize its own remote changes first:

```powershell
git merge --ff-only "origin/$Task"
```

If this fails because histories diverged, stop and review with the AI or lead. Do not force-reset or rebase shared history automatically. Then bring the integration changes into the task branch:

```powershell
git merge "origin/$Integration"
git status
```

The direction is **integration → task**, not task → integration. If there are conflicts, follow section 6 before starting Docker.

## 6. Conflict resolution — blocking checkpoint

```powershell
git status
git diff --name-only --diff-filter=U
```

Open the repository in your IDE (`idea .` or `code .` if its launcher is installed; otherwise open the folder manually). Review each conflict in the IDE merge editor. Understand both versions and preserve intended behavior. Consult the author or lead when uncertain. Do not blindly accept all incoming or current changes.

After resolving each file, stage it explicitly with `git add <resolved-file>`. Then verify:

```powershell
git diff --name-only --diff-filter=U
git diff --cached --check
git status
```

The unresolved-file list must be empty. If Git says a merge is still in progress and all resolutions are staged, run `git commit --no-edit`. Verify `git status` again. The AI must not advance until the merge is complete. If you choose to abandon the merge, discuss `git merge --abort` first; it is not the default action.

## 7. Build and launch the development environment

Run from the repository root after synchronization succeeds:

```powershell
docker compose config --quiet
docker compose up -d --build --wait
docker compose ps
```

All three containers (mongodb, marketplace-backend, marketplace-client) must report healthy. The backend container only reports healthy once all three of its apps are up. Verify the actual application:

```powershell
Invoke-RestMethod http://localhost:8081/api/system/health
Invoke-RestMethod http://localhost:8080/api/health
Start-Process 'http://localhost:5173'
```

Expected: MS1 reports MongoDB UP; gateway reports marketplace-service UP; UI shows Backend status: Connected. The gateway ping alone does not establish database connectivity. Open Eureka at `http://localhost:8761` if registration needs inspection.

## 8. During development

React source is bind-mounted for Vite hot reload. For Java changes, rebuild the backend image; do not assume Java hot reload is configured. Each app builds in its own stage, so only the app you changed is recompiled.

```powershell
docker compose up -d --build --wait marketplace-backend
# Recheck the entire stack:
docker compose up -d --wait
```
 If frontend dependencies change, verify the node_modules volume contains the updated dependencies; consult the lead before replacing volumes. Run the tests appropriate to your issue; container builds use `-DskipTests` and therefore do not establish test success. For Maven tests, use the project's wrapper (`.\mvnw.cmd test` on Windows) with the required Java version and test database configuration, or an approved container-based test setup. Never run destructive tests against shared data.

Stop the environment when finished:

```powershell
docker compose down
```

This preserves named volumes. Do not use `down -v` unless intentionally deleting data with approval. Each developer's MongoDB volume is local and separate from other developers and any native MongoDB installation. Use `docker compose exec mongodb mongosh online_marketplace` to inspect the container database. If Compass access is needed, confirm a loopback-only host port mapping in the current Compose file; do not assume host port 27017 is the container.

## 9. Troubleshooting

| Symptom | First action |
|---|---|
| Docker unavailable | Start Docker Desktop; run `docker version` |
| Port already allocated | Identify the process using 8761, 8081, 8080 or 5173; stop only a confirmed conflicting process |
| Container unhealthy | Run `docker compose ps` and inspect its logs |
| MongoDB connection refused | Check MS1 configuration and effective Compose environment; inside MS1 use `mongodb:27017`, not localhost |
| Gateway 503 | Check Eureka registration, service name, MS1 health and gateway logs |
| UI disconnected | Verify gateway endpoint, browser console/network and CORS origin |
| Compose configuration invalid | Run `docker compose config --quiet` and correct root YAML |

```powershell
docker compose logs --tail 100 marketplace-backend
# Each backend line is prefixed with its app; filter to one, e.g.:
docker compose logs --tail 300 marketplace-backend | Select-String '\[marketplace-service\]'
docker compose logs --tail 100 mongodb
docker compose logs --tail 100 marketplace-client
```

Use the relevant command, not all indiscriminately. Redact credentials from output shared with AI. Do not repeatedly restart without investigating the underlying error.

## 10. Complete and submit assigned work

Review acceptance criteria and test results. Inspect changed files and stage only intended changes:

```powershell
git status
git diff
git add <intended-file>
git diff --cached
git commit -m '<issue-reference>: <meaningful-description>'
git push -u origin $Task
```

Before opening the PR, fetch and check for new integration changes; repeat the synchronization and tests if necessary. Open a pull request from the task branch into the confirmed integration branch:

```powershell
gh pr create --base $Integration --head $Task
```

Include the issue reference, changes, test evidence, known limitations and any configuration changes. Move the assigned issue to In review according to team policy. Do not close parent work packages or merge into main without authorization. Address review feedback on the same task branch.

## 11. Session handoff

Before ending, ask your AI to summarize: assigned issue, current branch, latest commit, completed work, test results, unresolved blockers, PR status and next action. Keep this summary with the issue or in your working chat. Never include secrets.

## 12. Maintainer acceptance checklist

The technical lead should verify a fresh clone of the containerization branch before merging WP06: all three containers healthy, UI connected, MS1 database health successful, React hot reload functional, and MongoDB data surviving `docker compose down` followed by startup. Use a distinct Compose project name for clean-clone testing and stop the original stack to avoid host-port conflicts. Do not require teammates to repeat the clean-clone test every day.

This guide assumes the root Compose setup is merged into the selected integration branch. Confirm the actual branch mapping and any updated environment requirements with the technical lead. Clean-clone verification is a separate acceptance activity; this document does not certify that it has passed.
