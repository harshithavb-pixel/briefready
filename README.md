# BriefReady (Team Sankalp, CodeAstra India 2026)

Paste a client's project request and get a draft brief. Each point is labelled **Confirmed**, **Unclear** or **Missing**. Confirmed and unclear points quote the client's exact words. Nothing is invented: unresolved items read "To be confirmed", and a point cannot be Confirmed without a quote or a recorded client answer.

Live link: https://harshithavb-pixel.github.io/briefready/

## Core workflow
Paste request -> Review (labels and quotes) -> Edit -> Ask (questions to copy) -> Copy the brief and checklist.

## Three improvements
1. **Source Spotlight**: "Show in request" highlights a point's exact words in the original request.
2. **Answer Loop**: type the client's reply under a question; the point becomes Confirmed and is tagged "client answer", separate from the original wording.
3. **Scope Guard**: move points (or add your own) to "Not yet agreed / Out of scope"; they are included in the copied brief.

## Other features
Vague-word flags (modern, ASAP, surprise us ...), negation flags ("no chat" is not confirmed), a list of sentences no rule matched, prioritised questions, an editable brief with a "Rebuild from points" button, three sample requests, dark mode, phone layout.

## Architecture and main decisions
- `analyzer.js`: rule-based analysis (regular expressions and keyword lists). No AI model and no network, so it can only quote text that exists in the request.
- `app.js`: interface and state. Text is inserted with `textContent`, never `innerHTML`, so pasted text cannot run as code.
- `index.html`, `style.css`: static page, no build step.
- `tests/analyzer.test.js`: unit tests. Run `node tests/analyzer.test.js`.
- Storage: none. Closing the page clears everything.

## APIs, AI models, libraries, datasets, templates, services
None used inside the product. No external fonts or scripts. Hosting: (add, for example GitHub Pages).

## Responsible design
Privacy (browser only, no storage, no uploads), security (no HTML injection, no keys), human oversight (the output is a draft the user edits and sends), accessibility (labels in words not colour alone, keyboard use, dark mode, phone layout). Known limit: simple rules can miss meaning; English only.

## Testing
Unit tests (above) and manual browser tests on desktop and phone width. (Add user testing or feedback notes here.)

## Team contributions (edit to match what each person really did)
- Garima Singh: (write)
- Harshitha V B: (write)
- Namratha L Gowda: (write)

## AI and tool disclosure
The interface design and the first code were produced with AI assistance (Claude). The team reviewed, ran and edited them. (Add any other AI or no-code tools you used.) No templates or earlier code were used. Problem statement from the organiser.
