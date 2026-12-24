// The semester is asked in the start bar first and beside the title later.
module.exports = async (p, index) => {
  if (await p.isVisible("#startTerm"))
    await p.selectOption("#startTerm", { index });
  else await p.locator("#season button").nth(index).click();
};
