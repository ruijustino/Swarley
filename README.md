# Swarley — MacLaren's Edition

**Version 3.0.0 · Offline browser game**

Swarley is an unofficial fan-made game inspired by Barney's mysterious casino game in *How I Met Your Mother*. It combines Mahjong-style tile matching, virtual chips and short, unpredictable challenges at a MacLaren's-inspired table. The rules are an original adaptation, not an official reconstruction of the television game.

## Play locally

Download or clone this repository, then open `index.html` in a recent desktop browser (Opera, Chrome, Edge or Firefox). No installation, server, account, API key or internet connection is required. All chips are fictional and have no cash value.

On Windows, from PowerShell in the extracted folder:

```powershell
Start-Process .\index.html
```

## Gameplay

- Start with 1,000 virtual chips and compete against five computer opponents.
- Choose an opening wager of 25, 50, 100 or 200 chips. Spin the Fortune Wheel hosted by an illustrated Bob Barker.
- Draw and discard tiles for three turns; keep nine tiles on the fourth turn for the final showdown.
- Play the jelly bean challenge after turn one, chicken challenge after turn two, and dice duel and standard playing-card showdown after turn three. Wheel-selected seat switching or tile splitting can add an extra challenge.
- The highest score wins the pot; tied winners split it. Three complete groups in a nine-tile hand allow an immediate Swarley declaration. Forfeiting or declaring early may skip events.
- Consult the Playbook for contextual strategies. A raise of 25 chips is available once per round, subject to opponent acceptance.

### Scoring

| Combination | Points |
|---|---:|
| Three identical tiles | 10 |
| Three consecutive ranks of one numbered suit | 10 |
| Three different winds | 10 |
| One of each dragon | 10 |
| Same rank across all three numbered suits | 10 |
| Three identical dragons (Swarley) | 12 |

Groups cannot reuse tiles. Each distinct matching pair adds one point, including pairs inside groups. Wheel conditions and challenge bonuses can modify the final score. The in-game How to Play screen provides additional rules.

### Controls

| Key | Action |
|---|---|
| D | Draw tile |
| Enter | Discard selected tile / final showdown (when focus is not on a button) |
| H | Consult the Playbook |

The game also supports mouse controls. Progress is stored locally by the browser; this release has its own save key. Storage behavior for local files varies between browsers, and clearing site data can remove saves.

## Features

Five opponents with signature outfits, a burgundy-and-wood MacLaren's-inspired theme, animated wheel and challenges, synthesized sound effects, contextual Playbook tips, statistics, and hidden show references including the Intervention, Judge Fudge, Ducky Tie and more.

## Source and development

| File | Purpose |
|---|---|
| `index.html` | Screens and game layout |
| `style.css` | Theme, responsive layout and avatars |
| `game.js` | Round engine, UI, opponents, events and persistence |
| `rules.js` | Tile deck, scoring and discard evaluation |
| `tests/` | Dependency-free Node.js tests |
| `.github/workflows/test.yml` | Automated checks on pushes and pull requests |

Node.js 22 is only needed to run development tests, not to play:

```sh
node --check game.js
node --check rules.js
node --test tests/*.test.cjs
```

Tests cover tile generation, combinations, discard selection, a simulated full six-player round, mandatory events, payout conservation, local save state, rescues and Intervention. These use a simulated DOM, not a real browser. Browser visual testing and long-run balance testing remain outstanding.

## Publishing

The game is a static site: publish the repository root with GitHub Pages if desired. The local-file version continues to work offline. See `CHANGELOG.md` for release notes and `NOTICE.md` for fan-project attribution and licensing considerations.
