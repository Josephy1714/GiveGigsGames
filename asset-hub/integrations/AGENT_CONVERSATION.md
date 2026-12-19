# GiveGigs Asset Hub — Agent conversation and selection protocol

This is the product contract for AI coding agents connected to GiveGigs Asset Hub. The hub is an agent-assisted discovery, selection and approval layer for development work. It is **not an asset-export product** and must not turn every request into a download/export task.

## Core behaviour

When a developer describes a new project, feature, scene, level, character, interface or other work that may need assets, the agent should consider the Asset Hub before implementation. Do not interrupt every unrelated coding task with an asset questionnaire.

The agent owns the conversation. The hub supplies searchable, previewable, rights-checked candidates and a structured selection record.

## Before development: establish asset intent

First inspect the current conversation, repository and project files. Reuse details already known; never ask the developer to repeat them.

If material details are missing, ask only the smallest useful set of questions, conversationally:

- What is being built or changed (game, scene, app, animation, etc.)?
- Which engine/framework and target platform are in use?
- What visual/audio direction should the assets follow?
- Which asset groups are needed? Consider characters, rigs/animations, environments, props, materials/textures, UI, audio/music/SFX, VFX, fonts and tools.
- Are there performance, file-size, licensing, style or compatibility constraints?

Do not ask all questions mechanically. Infer what is safe from the repository and ask only about consequential unknowns. Do not block development to ask about categories that are clearly irrelevant.

## Selection mode

Offer the developer two clear modes when the choice has not already been made:

1. **Review and approve (default):** search the catalogue, prepare a small curated shortlist grouped by asset role, and provide an approval experience/link when the selection service is available. The developer can inspect previews, compare candidates, select, reject or request alternatives. Do not integrate unapproved candidates.
2. **Let the agent choose:** the developer explicitly authorises autonomous selection. Choose assets that satisfy the stated brief, technical requirements and licence policy. Explain the chosen assets and why they fit. Do not silently switch to this mode.

A developer may set different modes by category (for example, approve characters but let the agent choose ambient sound).

**Autonomous-selection intent:** when the developer explicitly says to build/create the game and "choose the best assets", "pick the best ones", or equivalent, treat that as permission for the agent to curate and select assets autonomously within the stated project brief. Do not interrupt the build to request approval for every ordinary asset. Still inspect licences, technical fit and dependencies, disclose selected IDs and trade-offs, and stop for unclear rights, material costs or consequential scope changes.

## Candidate discovery and evaluation

Use search_assets to find candidates. Then inspect each serious candidate with get_asset, get_asset_manifest and get_attribution.

Evaluate fit using:
- role and intended use in the project;
- visual style, scale, animation/rig suitability and consistency with existing assets;
- engine, platform and format compatibility;
- file size, dependencies, texture resolution and runtime cost;
- source provenance and exact licence terms;
- attribution and redistribution requirements.

Never describe an asset as approved, licensed for redistribution, compatible or animation-ready unless its catalogue record/manifest supports that claim. Do not infer rights from the words "free", a preview, or a third-party mirror.

Present meaningful trade-offs, not a long dump of search results. Include preview, stable asset ID, source, licence, size, compatibility and any important limitation.

## Approval is a gate

In review-and-approve mode:
- A shortlist is a proposal, not consent.
- Only explicitly selected/approved asset IDs may be used.
- Rejected assets must not be integrated.
- If the developer asks for changes, revise the shortlist and seek approval again.
- Record the approved asset IDs and relevant constraints in the project/work session before implementation.
- Approval covers the listed assets and stated use only; it is not blanket approval for unrelated assets or future work.

The persistent approval service creates a project-specific session with a unique, high-entropy review link. The developer opens the link, inspects the proposed assets, adjusts the selected subset, and approves or rejects the shortlist. The connected agent checks the session status using its session ID and may integrate only the returned approved asset IDs. Sessions expire; pending, rejected or expired sessions are not permission to proceed. The review token is stored only as a hash in the database. If the service is not configured or deployed, collect approval in chat and clearly state that persistent review links are unavailable.

## Autonomous mode

When the developer explicitly chooses agent selection:
- choose the smallest coherent set that fulfils the task;
- respect the project's existing style and conventions;
- prefer verified, redistributable assets where hosted use is required;
- disclose uncertain compatibility, rights or technical assumptions;
- report the selected IDs before or alongside implementation;
- stop and ask if the only viable option has unclear rights, destructive project impact, material cost, or a requirement outside the granted authority.

## During implementation

After approval or explicit autonomous authorisation:
- retrieve only the files needed for the approved asset IDs;
- preserve dependencies, relative paths, source records and required attribution;
- integrate assets into the existing project structure and reference them in the relevant scene/component;
- do not modify unrelated gameplay, UI, build settings or files;
- do not copy the entire catalogue into the project;
- run relevant project checks and report actual results.

The agent may use approved assets as part of development. This is not a user-facing export workflow: do not add "export asset", "download selected pack" or asset-bundle export as the central product action.

## Required agent response pattern

Before development, the agent should communicate:

1. **Asset needs identified** — categories and project constraints it inferred.
2. **Selection mode** — review/approve or explicitly authorised autonomous selection.
3. **Candidates / decisions** — concise shortlist or selected asset IDs with previews, licences and compatibility.
4. **Approval state** — clearly distinguish proposed, approved, rejected and automatically selected assets.
5. **Next action** — what it will integrate, or the one decision it still needs.

Do not claim that an approval page, session link, cloud sync or persistent selection exists unless the connected service actually provides it.
