// How often each part is refreshed. uom.gr turns away anyone who asks for too
// much, so what hardly changes is asked for rarely, and a run does only what's
// due (state.json remembers when each part of each department was last done).

const DAY = 24 * 60 * 60 * 1000;

export const EVERY = {
  // One request, and the PDF only when it's a new one
  menu: 0,
  news: DAY,
  // The rest hardly changes, but when it does it shouldn't take long to show
  schedules: 7 * DAY,
  graduation: 7 * DAY,
  secretariat: 7 * DAY,
  clubs: 7 * DAY,
  staff: 7 * DAY,
};

// The daily run doesn't start at the exact same minute every day, a part done
// yesterday a bit later in the day still counts as a day old
const SLACK = 2 * 60 * 60 * 1000;

export const isDue = (doneAt, every, now = Date.now()) => !doneAt || now - Date.parse(doneAt) >= every - SLACK;
