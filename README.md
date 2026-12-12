# BriefReady (Team Sankalp, CodeAstra India 2026)

Paste a client's project request and get a draft brief. Each point is labelled **Confirmed**, **Unclear** or **Missing**. Confirmed and unclear points quote the client's exact words. Nothing is invented: unresolved items read "To be confirmed", and a point cannot be Confirmed without a quote or a recorded client answer.

Live link: https://harshithavb-pixel.github.io/briefready/

## Run it
1. `git clone https://github.com/harshithavb-pixel/briefready`
2. `cd briefready`
3. Open `index.html` in a browser. There is nothing to install or build, and no account or key.

Tests (needs [Node.js](https://nodejs.org)):

    node tests/analyzer.test.js
    node tests/checks.test.js

## Try it in one minute
Tap **Clinic site (has conflicts)**, read the conflicts, then scroll to **Check a later client message** and tap **Try a sample message**.

## Core workflow
Paste request -> Review labels, quotes and conflicts -> Ask the client -> Copy the brief -> Check later messages.

## Round 3 improvements
1. **Change-request check**: paste a later client message. Each item is labelled Already in the brief, New request, Changed or Previously out of scope, with the client's words. Accept it, keep it out of scope, or copy a change note.
2. **Project-type checklists**: detects website, app, logo, online store, or poster/brochure and asks up to six questions for that type. Answered topics are skipped. The type can be changed by hand.
3. **Conflict detector**: flags two deadlines or budgets, a feature both asked for and ruled out, "simple" or "cheap" with a large scope, urgency problems, page-count clashes and unclear responsibility. It shows both quotes and a question.

## Other features
- Confirmed / Unclear / Missing labels; vague-word and "no ..." flags
- **Source Spotlight**, **Answer Loop** and **Scope Guard** (from Round 2)
- Unmatched sentences listed, prioritised questions, editable brief, copy buttons
- Four sample requests, dark mode, phone layout

## Fixed in Round 3
- Text such as "3-4 pages", "24/7" or "version 2.5" is no longer read as a date.
- A "no" in one part of a sentence no longer cancels a later "but we need ..." part.
- Logo and poster requests are no longer asked about app-style features.
- Messages such as "Copied." are visible wherever you are on the page.
- Typed replies are kept when another answer is saved.
- Very short or non-English input shows a message instead of an empty brief.
- The page asks before edits are thrown away.

## Architecture
| File | What it does |
|---|---|
| `checks.js` | Project types, conflicts, change check, and shared date, money and "no" rules |
| `analyzer.js` | Turns a request into labelled points and questions |
| `app.js` | Interface and state |
| `index.html`, `style.css` | Static page |
| `tests/` | Automated tests |

Text goes into the page as plain text, never as HTML. Nothing is stored or uploaded; refreshing clears the page.

## Testing
- `tests/analyzer.test.js`: 10 tests.
- `tests/checks.test.js`: 13 tests. On our own test sets: 5 of 5 project types pass, 10 of 10 planted conflicts are flagged, 0 false flags on 5 consistent requests, and 12 of 12 follow-up items are labelled correctly. We wrote these examples while building the rules, so real client messages will score lower.
- Scripted browser test at 1280px and 375px width: bad input, repeated clicks, cancel, clear, refresh, copy, HTML in input, no console errors.

## Known limits
English only. Rules match words, not meaning, so unusual phrasing is missed. Check every label yourself.

## Roadmap
1. Test with real freelancers using anonymised requests, and measure accuracy on messages we did not write.
2. Add the phrasings those tests show are missed.
3. Export the brief and change notes as a file.
4. Optional saving in the browser, off by default.
5. Hindi and Kannada requests.

## Libraries, APIs and AI
None inside the product: no AI model, external fonts or scripts. Hosted on GitHub Pages.

## AI and tool disclosure
The interface design and code, in Round 2 and Round 3, were produced with significant AI assistance (Claude). The team reviews, runs and edits it. No templates or earlier code were used. Problem statement from the organiser.
