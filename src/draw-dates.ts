// Add each year's published NS&I draw dates here in chronological order.
const drawDates = {
  "2027-01": "2027-01-04",
  "2027-02": "2027-02-01",
  "2027-03": "2027-03-01",
  "2027-04": "2027-04-01",
  "2027-05": "2027-05-04",
  "2027-06": "2027-06-01",
  "2027-07": "2027-07-01",
  "2027-08": "2027-08-02",
  "2027-09": "2027-09-01",
  "2027-10": "2027-10-01",
  "2027-11": "2027-11-01",
  "2027-12": "2027-12-01",
};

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

const noScheduledDraw = { drawMonth: null, drawDate: null };

export function getNextDraw() {
  const today = londonDateFormat.format(new Date());
  return draws.find(({ drawDate }) => drawDate > today) ?? noScheduledDraw;
}

export function getMostRecentDraw() {
  const today = londonDateFormat.format(new Date());
  return draws.filter(({ drawDate }) => drawDate <= today).at(-1) ?? noScheduledDraw;
}
