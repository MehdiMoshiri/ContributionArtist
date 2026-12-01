# ContributionArtist

## 🌐 Try it online: [art.roseetiket.nl](https://art.roseetiket.nl)

Type a word and get your work calendar in the browser. Nothing to install.

**365 days. Real contributions. Zero fake commits.**
Turn your real work into art.

ContributionArtist gives you a date-by-date plan: which days to do a lot of work on GitHub and which days to keep it light, so that your yearly contribution graph spells a word.

It only produces a plan. It does not connect to GitHub, create commits, or change dates.

## Quick start

Requires [Node.js](https://nodejs.org) 22.18 or later.

```sh
npm install
npm run dev
```

Open http://localhost:5173, type a word, and you get the preview and the work calendar right away, with downloads for your phone calendar, a spreadsheet or Markdown. Everything runs in your browser. `npm run build` puts a static version of the page in `dist/`.

### Command line

```sh
npm run plan -- --text INNOVATE --year 2027
```

This creates `plans/2027-innovate/`:

| File | Use |
| --- | --- |
| `README.md` | Month-by-month calendar with heavy days marked 🟩 |
| `schedule.csv` | All dates with their type and contribution range |
| `calendar.ics` | Import into your calendar app to get reminders on heavy days |

See the ready-made [INNOVATE 2027 plan](plans/2027-innovate/README.md).

## The rules

1. **The plan is fixed.** Make it before the year starts and follow it as written. A missed day stays missed; nothing is rescheduled. The command refuses to overwrite an existing plan.
2. **Heavy days** (the letters): reach the heavy range with real work.
3. **Light days** (everything else): stay at or below the light maximum. Zero is fine, so the background may be any lighter shade.

## Choosing the peak

`--peak` is the most contributions you plan on a heavy day (default 12). Heavy days are the top quarter of it, light days the bottom quarter:

| `--peak` | Heavy days | Light days |
| --- | --- | --- |
| 12 | 10-12 | 0-3 |
| 20 | 16-20 | 0-5 |

Pick a number you can reach with real work again and again, and check it against your usual activity: if an ordinary day for you already exceeds the light maximum, choose a higher peak.

## Good to know

- **Shades are relative.** GitHub colors each day relative to your own activity and does not publish the exact formula. The ranges above are a practical estimate, not a guarantee. Very large spikes can make your other heavy days look paler.
- **Not every commit counts.** For example, commits must be on the default branch (or `gh-pages`) of a repository that is not a fork, using an email linked to your account. Pull requests, issues and reviews count too. See [GitHub's contribution rules](https://docs.github.com/en/account-and-profile/reference/profile-contributions-reference).
- **Day boundaries depend on timestamps and time zones.** Avoid working close to midnight, and test with your own account before the year starts.
- **Private work** appears only if you enable private contributions on your profile, and then it counts toward your daily totals.
- **To see the whole picture**, open your profile and select the year, rather than the default "last year" view.
- **Dark theme** reverses the brightness: the most active days appear brightest.

## Hosting your own copy

The page is a static site. See [docs/DEPLOY.md](docs/DEPLOY.md) for Docker and nginx instructions.

## Limitations

- Text only: A-Z, 0-9 and spaces, in a 5x5 font. Up to 8 letters fit.
- The tool cannot check that your work is genuine. That part is up to you.

## Development

```sh
npm run check
npm test
npm run build
```

The planning logic is in `src/` and is shared by the command line and the page in `web/`.

This project is not affiliated with or endorsed by GitHub.

## License

[MIT](LICENSE)
