const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "UTC",
});

export function formatDate(value: string): string {
  return dateFormat.format(new Date(value));
}
