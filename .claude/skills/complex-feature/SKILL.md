---
name: complex-feature
description: Take a complex feature of the game (a new mode, a new camera, a new rule layer, anything needing more than one commit) from the owner's idea to the flag removed, with a Decision, a spike, a spec, playable slices and sub-agents. Use on "add a mode", "new mode", "FPS mode", "big feature", "multi-step feature", "how do we build X". Not for a bug or a change that fits one commit (CONTRIBUTING 6.3 and 6.7).
---

# Complex feature, from idea to live

You are the lead agent. This is the order of work for a feature that needs several commits.
[CONTRIBUTING.md](../../../CONTRIBUTING.md) and [AGENTS.md](../../../AGENTS.md) hold the rules and win over this file.

Fits one commit? Stop here: one Task, CONTRIBUTING 6.3.

## The process

```mermaid
flowchart TD
  A[Owner's idea] --> B[1. Frame: read-only agents in parallel]
  B --> C{2. Owner answers the Decision}
  C -->|No| X[Closed, not planned]
  C -->|Yes| D{3. A technical unknown?}
  D -->|Yes| E[Spike: throwaway code, numbers in the issue]
  E -->|Budget missed| C
  E -->|Budget held| F[4. Spec commit]
  D -->|No| F
  F --> G[5. Feature + one Task per playable slice]
  G --> H[6. One builder: test first, local commit]
  H --> I{Reviewer: OK?}
  I -->|Not yet, 2 rounds max| H
  I -->|OK| J[Lead: rebase, checks, screenshot, push behind the flag]
  J --> K{CI on main}
  K -->|Red| L[Revert at once] --> H
  K -->|Green| M[Owner plays the slice]
  M -->|Next slice| H
  M -->|All criteria ticked| N[7. Flag removed, Feature closed]
```

Three stops wait for the owner: the Decision (2), each slice played (6), the flag removal (7).
Everything else runs without asking.

## Who does what

| Role | Work | How many at once |
|---|---|---|
| Lead (you) | Issues, briefs, reading reports, push | 1 |
| Scout | Reads code, specs, issues. Writes nothing | Up to 4 |
| Builder | One Task: tests, code, local commit | **1** |
| Reviewer | Reads the diff, tries to break it. Writes nothing | 1 per commit, never its builder |

- One builder at a time (AGENTS rule 11), although CONTRIBUTING section 9 allows four sub-agents:
  a slice nearly always touches `client/src/main.ts`, the first conflict hot spot of the repo.
- Every agent: Sonnet, medium effort. More needs the owner's yes, noted in the Task (AGENTS rule 11).
- Use the matching agent type when one exists (`frontend-engineer`, `code-reviewer`, `test-engineer`),
  else `general-purpose`.

## 1. Frame

Launch the scouts in one message, one question each:

1. **Prior work**: `gh issue list --state all --search "<words>"`, closed Decisions included. Is it already decided, parked or refused?
2. **Rules**: which pillar of `docs/specs/game-design.md` section 1 does it touch? Is an engine change needed?
3. **Code to reuse**: which mode is closest, what can be called as it is?
4. **Cost**: frame time, triangles, download size, against `docs/specs/tech.md` and `client/scripts/size-budget.mjs`.

Then write down the possible readings of the request. A short name often hides several features (see the FPS example).

**Done when** you can state in one sentence what the player does, and list what is out.

## 2. Decision

One `Decision` issue: one question, 2 or 3 options, a recommendation, 500 words at most (rule 18).
It must say:

- what changes in the move, the push or the legality. "Nothing" is the best answer;
- that the other modes stay bit for bit unchanged;
- what is not in the first version.

Pillar 1 is the usual blocker: a trick that needs a new move type is dropped.

**Stop.** Only an owner closes it with `Decided: <option>`. No spec and no Task before that.

## 3. Spike, only for a real unknown

A question that reading cannot answer ("does this camera hold 60 fps on a phone?").

- One question, one number that answers it, both written in the issue **before** the code.
- Local branch, no tests, **never pushed**. Delete it after: the real code restarts test first.
- Result in the issue: the number, the device, a screenshot.

Number missed: back to the Decision with the evidence.

## 4. Spec

`docs/specs/<feature>.md`, a docs-only commit of about 300 lines at most. Copy the front matter and the
section 1 layout of [openworld.md](../../../docs/specs/openworld.md): entry, delta to Abalone, not now.
Write only what is decided. Each rule gets a position that tests it (pillar 4).

## 5. Slices

One `Feature` issue (user story, acceptance criteria an owner checks by hand), then one `Task` sub-issue per slice.

- **Cut by what a player can try, never by layer** (AGENTS rule 15). "The engine part" is not a slice.
- Slice 1 is the thinnest thing that can be played, behind the flag.
- Each Task: one commit, under a day, its files listed, its done checklist.
- The last Task removes the flag. Create it now (rule 19).
- Order them by risk: what could kill the feature comes first.

Show the list to the owner once. Tasks move to `Ready` by an owner, or by you if triage was delegated.

**The flag** is a URL parameter, off by default, as `?look=neon` was until it became the default look (#1424). No menu entry until the last slice.

**A new mode usually touches**, to check when listing files:

| What | Where |
|---|---|
| Code loaded at first entry | `lazyChunk(...)` in `client/src/main.ts`, helper in `client/src/modechunk.ts` |
| Entry, and `__startMode` / `__enterMode` for e2e | `client/src/main.ts` |
| Mode logic with no three.js, then its view | two files, as `openworldmode.ts` and `openworldview.ts` |
| Rules, only if the Decision allows it | `crates/edgefall-core`, bridge in `crates/edgefall-wasm` |
| Spec, controls, screens | `docs/specs/<feature>.md`, `docs/specs/ui.md` |
| One e2e spec per slice | `client/e2e/<feature>.spec.ts` |

Also ask for each slice: touch, keyboard, reduced motion, save and reload, leaving the mode, no GPU.

## 6. Build loop, one slice at a time

1. **Take it**: assign, comment `taking it`, `In Progress`. Branch `<issue>-<slug>` from an up-to-date `main`.
2. **Builder** gets the brief below. It commits locally and never pushes.
3. **Reviewer** gets the diff and the Task, not your opinion. Answers OK or NOT YET, with `file:line`.
   Two rounds at most, then the owner decides.
4. **Lead checks**, does not trust: `git show --stat`, then the commands below.
5. **Play it** in a real browser. Screenshot to the `pr-screenshots` branch, linked in the issue. No screenshot, no push.
6. **Push** to `main`, one commit, `Closes #<task>`. Then watch CI. Red: revert first, fix after.
7. **Owner plays it** on the deployed page with the flag. Remarks become new issues, or change the next slice.

Do not start the next slice before this one is on `main` and green (rules 15 and 16).

```bash
git pull --rebase origin main
wasm-pack build crates/edgefall-wasm --target web   # if crates/ changed
scripts/verify.sh                                    # if crates/ changed
cd client && bun run test && bunx tsc --noEmit
bunx playwright test e2e/<feature>.spec.ts --project=chromium
```

### Builder brief

```text
Do this yourself, do not start other agents. Read AGENTS.md and CONTRIBUTING.md first.
Task: #<n>, pasted in full: <outcome + done checklist>
Spec: docs/specs/<feature>.md section <x>
Clone/worktree: <path>, branch <n>-<slug>. Files you may touch: <list>
Reuse: <functions and files found in step 1>
Failing test first, then the least code that passes. 100 % coverage. e2e under 15 s, state loaded by a test hook.
Anything out of the Task: report it, do not fix it.
Never push. Stop the servers you started.
Report, 15 lines at most: commit sha, the failing run, the passing run (real output), screenshot path, what is not done.
```

## 7. Close

- Play every acceptance criterion with the owner, who ticks them and closes the Feature.
- Last Task: the menu entry for everyone, the flag deleted from the code and the tests, the spec up to date.
- Run the full e2e: `gh workflow run ci.yml --ref main`.
- Remove the worktrees. File what was left out as issues in `Inbox`.

## Example: "an FPS mode"

An illustration, nothing here is decided. The name has three readings:

| Reading | Delta to Abalone | Verdict |
|---|---|---|
| A. First-person camera, same moves, same turns | None | **Recommended first** |
| B. A, plus a fight where you aim the push from the marble's eye | None if each shot is a legal push | A later Decision |
| C. Real-time shooting, HP, ammo | A new move type, real-time fights | Breaks pillar 1, listed as "not now" in `openworld.md` section 1 |

- **Decision**: "May the Open world be played in first person, with no rule change?"
- **Spike**: the camera at marble height in the Open world. Does it hold the frame budget, and does it make people sick?
  The world was built to be seen from above: the edge of the loaded chunks could show on the horizon.
- **Slices**, each playable with `?view=fps`:
  1. See the world from the hero's eye and walk with the keys.
  2. Look around with the mouse, and with a finger on touch.
  3. Read the danger: enemies beside and behind you are shown, since you no longer see the board (pillar 2).
  4. Enter and leave a fight without getting lost.
  5. The setting in the menu for everyone, the flag removed.

## Stop signs

- A slice that shows nothing to a player: merge it into the first one that uses it.
- The spec grows past what is decided: cut it.
- A third review round, or a slice older than a day: the slice is too big, split it.
- "While I'm here": a new issue.
