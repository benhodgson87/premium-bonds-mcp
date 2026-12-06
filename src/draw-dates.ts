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
