# 2FA Workshop (CEIT207)

A lesson material that teaches two-step verification (2FA) to students in grades 6-8. The English is kept at A2-B1 level. Plain HTML/CSS/JS: no install and no internet needed.

## How to open
Double-click `index.html`. (Or use a local server: `python -m http.server 8765` → http://localhost:8765)

## Pages
| Page | What it shows |
|---|---|
| `password.html` | Password strength, how long a computer needs to guess it, tips |
| `simulation.html#off` | 2FA off: the password leaks, the hacker gets in and posts as the student |
| `simulation.html#on` | Turning on 2FA step by step (SMS notification), the hacker gets stuck at the code screen, a fake "support" message asks for the code |
| `simulation.html#compare` | For the teacher/projector: the same attack on two accounts with one button |
| `scenarios.html` | Lesson 4: 9 scenarios, instant explanations, a badge. Progress stays only in that browser (`localStorage`) |

Demo account: `student` / `kitty123`. ClassNet, Deniz and the hacker are not real; no data is sent anywhere.

## Files
- `js/server.js`: fake ClassNet server (sessions, SMS codes, posts)
- `js/phone.js`: demo phone (home screen, ClassNet, Messages, sticky notifications)
- `js/simulation.js`: task guide, hacker panel, tabs
- Scenario texts are in the `SCENARIOS` array in `js/scenarios.js`; task texts are in the `stepsOff` / `stepsOn` functions in `js/simulation.js`.

The original Turkish version is kept in git under the `tr-v1` tag.
