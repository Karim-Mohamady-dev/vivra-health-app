# Vivra — Health App

An original rebuild of the "Vivra" health app shown in a Code & Chill video.
All code was written from scratch for this project; no source code from the
video or the seller was copied.

## What it is

A mobile-style health companion in a phone-width layout (max ~430px, centered
on a soft beige background on desktop). Light beige `#F6F1E6` background with
a blue `#2563EB` accent. Bilingual: English and Arabic (full RTL support),
with a language toggle in the header.

## Features

- **Heart (default view):** greeting + date, sleep summary (7.4h — deep 1.9h,
  light 3.5h, REM 1h 55m) with a stacked-bar breakdown chart, weight card
  (63.8 kg, goal 62.5 kg, progress bar), tappable water tracker (5/8 glasses),
  "Up next: Omega-3 20:00" reminder with a Mark taken button, and a
  "Next run: Easy 5 km" card with Start/Complete.
- **Activity:** steps (9,860), calories (412), active minutes (48) cards,
  a weekly steps bar chart, and the run card.
- **Sleep:** full sleep detail with bedtime/wake time and the breakdown chart,
  plus a "Log sleep" form that updates the sleep total.
- **Body:** weekly weight chart plus a "Log weight" form that updates the
  current weight and progress toward the goal.
- **Routines:** routine list (Omega-3, Morning stretch, Evening wind-down)
  with add and toggle-complete, plus the "Solar" watch-face customizer —
  pick a face color and style (Classic / Minimal / Solar) and see a live
  preview circle with the current time.
- **Persistence:** water, sleep, weight, routines, reminder/run state and the
  watch-face choice are saved in `localStorage`; the language preference is
  saved under the `vivra-lang` key.

## Demo data

All values shown are demo data, labeled as such in the app footer. They are
examples, not medical advice.

## Run

```bash
npm run dev     # local development
npm run build   # production build (tsc + vite)
```
