/** 17:05 becomes 5:05 PM */
export const clock = (time: string) => {
  const h = Number(time.slice(0, 2));
  return `${h % 12 || 12}:${time.slice(3)} ${h < 12 ? "AM" : "PM"}`;
};
