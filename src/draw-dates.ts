// Add each year's NS&I draw dates here as YYYY-MM-DD calendar dates.
const drawDates = new Map([
  ["2027-01", "2027-01-04"],
  ["2027-02", "2027-02-01"],
  ["2027-03", "2027-03-01"],
  ["2027-04", "2027-04-01"],
  ["2027-05", "2027-05-04"],
  ["2027-06", "2027-06-01"],
  ["2027-07", "2027-07-01"],
  ["2027-08", "2027-08-02"],
  ["2027-09", "2027-09-01"],
  ["2027-10", "2027-10-01"],
  ["2027-11", "2027-11-01"],
  ["2027-12", "2027-12-01"],
]);

export function getDrawDate(drawMonth: string | null | undefined): string | null {
  return drawDates.get(drawMonth ?? "") ?? null;
}
