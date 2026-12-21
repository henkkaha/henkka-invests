// Fictional example. Generate a repeatable series in memory, using integer cents.
(() => {
  'use strict';
  const securities = [
    // Symbol, name, units, closing price in cents, final move, account, bank
    ['VELYN', 'Velyn Global Index',   217, 16074,  .0121, 0, 0],
    ['AURVO', 'Aurvo Computing',      139, 17682,  .0212, 1, 1],
    ['NERIQ', 'Neriq Systems',         92, 15593, -.0094, 0, 1],
    ['TALVIQ','Talviq Energy',         80, 11522,  .0158, 1, 0],
    ['PYRVA', 'Pyrva Robotics',        54, 11376, -.0160, 2, 1],
    ['ORAEL', 'Orael Networks',        42,  9754,  .0082, 0, 1],
    ['LEVIXA','Levixa Health',         28, 14633, -.0058, 2, 1],
    ['MYRVO', 'Myrvo Digital',         41,  7488,  .0195, 2, 1],
    ['CASH',  'Käteinen',            2042,   100,       0, 2, 1]
  ];
  const days = [];
  const closed = new Set(['2025-11-27', '2025-12-25', '2026-01-01',
    '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25']);
  const last = 155;
  for (let time = Date.UTC(2026, 4, 29); days.length <= last; time -= 86400000) {
    const date = new Date(time);
    const iso = date.toISOString().slice(0, 10);
    if (date.getUTCDay() % 6 && !closed.has(iso)) days.unshift(iso);
  }
  const trend = [0, 2.5, 1.6, 4.1, 3.4, 6.7, 7.9, 5.3, 6.8, 3.2, 2.3,
    5.6, 6.2, 8.8, 8.3, 10.1, 13.2, 11.6, 12.9, 9.8, 10.6, 7.9,
    8.4, 10.8, 13.6, 12.1, 14.8, 12.7, 11.9, 13.1, 14.9, 17.4];
  let seed = 937;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - .5;
  }
  let previous;
  const series = days.map((date, day) => {
    const i = Math.floor(day / 5);
    const curve = trend[i] + ((trend[i + 1] ?? trend[i]) - trend[i]) * (day % 5) / 5;
    const market = curve + (day ? 1.42 * noise() : 0);
    const banks = [0, 0], accounts = [0, 0, 0];
    const values = [];
    const holdings = securities.map(([symbol, name, qty, close, move, account, bank], j) => {
      const swing = 2.2 * Math.sin(day * .111 + j * 2.5) + 1.45 * noise();
      const factor = (100 + market + (day ? swing : 0)) / 117.4;
      const cents = !move || day === last ? close :
        day === last - 1 ? Math.round(close / (1 + move)) : Math.round(close * factor);
      const amount = qty * cents;
      values.push(amount);
      banks[bank] += amount;
      accounts[account] += amount;
      return {symbol, name, qty, price: cents / 100, value: amount / 100,
        currency: 'EUR', change: previous ? (amount - previous[j]) / 100 : null};
    });
    previous = values;
    return {date, op: banks[0] / 100, nn: banks[1] / 100,
      total: (banks[0] + banks[1]) / 100, flow: 0, fx: 1.10,
      baseline: day === 0, accounts: accounts.map(c => c / 100), holdings};
  });
  window.DEMO = {demo: true, estimatedCash: false, series};
})();
