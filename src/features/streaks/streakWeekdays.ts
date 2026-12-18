// Some Chromium builds fall back to the device language for Georgian dates.
const georgianDays = ["კვირა", "ორშაბათი", "სამშაბათი", "ოთხშაბათი", "ხუთშაბათი", "პარასკევი", "შაბათი"];

export function streakWeekdays(locale: string) {
  const full = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
  // Short Arabic names start with the definite article. The narrow forms
  // distinguish all seven days, including Wednesday and Sunday.
  const brief = new Intl.DateTimeFormat(locale, { weekday: locale === "ar" ? "narrow" : "short", timeZone: "UTC" });
  return (day: string) => {
    const date = new Date(day + "T00:00:00Z");
    const long = locale === "ka" ? georgianDays[date.getUTCDay()] : full.format(date);
    const short = locale === "ka" ? long.slice(0, 3) : brief.format(date).replace(/\.$/, "");
    return { long, short };
  };
}
