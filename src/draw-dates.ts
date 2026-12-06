import { drawDates } from "./draw-schedule.js";

export const draws = Object.entries(drawDates).map(([drawMonth, drawDate]) => ({
  drawMonth,
  drawDate,
}));

const londonDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getNextDraw() {
  const today = londonDateFormat.format(new Date());
  return draws.find(({ drawDate }) => drawDate > today) ?? null;
}

export function getMostRecentDraw() {
  const today = londonDateFormat.format(new Date());
  return draws.filter(({ drawDate }) => drawDate <= today).at(-1) ?? null;
}
