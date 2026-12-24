// Choose a pair on the track screen the way a student does. Mirae Plus
// departments are planned from their admission unit instead of a track.
module.exports = async (p, first, second = "") => {
  if (!(await p.isVisible("#trackSettings")))
    await p.click('#barNav [data-screen-index="2"]');
  if (await p.evaluate((n) => TR.plus(n), first)) {
    await p.selectOption("#entryUnit", first);
    await p.getByText("내 학과 수업 계획 보기", { exact: true }).click();
    return;
  }
  if (!(await p.isVisible("#first"))) await p.click("#noUnit");
  await p.selectOption("#first", first);
  if (second) await p.selectOption("#second", second);
};
