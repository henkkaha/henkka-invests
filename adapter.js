/* Salkku v2 import. Keep only the investment series. No network or storage. */
(() => {
  'use strict';
  function check(ok, message = 'Tarkista salkkutiedoston rakenne ja luvut.') {
    if (!ok) throw new Error(message);
  }
  const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const number = Number.isFinite;
  const cents = x => Math.round(x * 100);
  const money = x => number(x) && Number.isSafeInteger(cents(x)) && Math.abs(x * 100 - cents(x)) < 0.00001;
  const same = (raw, saved) => money(saved) && Math.abs(raw * 100 - cents(saved)) <= 0.500001;
  const sum = (values, ids) => ids.reduce((s, i) => s + values[i], 0);
  const banks = [[0, 1], [2, 3, 4]];

  // Infer the OP custody role only from explicit type information in the file.
  // Never identify accounts by private numbers, size, or today's mix of assets.
  function accountMap(rows) {
    check(Array.isArray(rows) && rows.length === 5 && rows.every(a => record(a) && typeof a.name === 'string'));
    const op = rows.filter(a => /^OP\s/i.test(a.name));
    const nn = ['SV', 'AOT', 'OST'].map(type => rows.find(a => a.name === 'Nordnet ' + type));
    check(op.length === 2 && nn.every(Boolean) && new Set(rows.map(a => a.name)).size === rows.length,
      'Sijoitustilien luetteloa ei tunnistettu.');
    const roles = op.map(a => {
      const description = [a.type, a.name, a.note].filter(x => typeof x === 'string').join(' ');
      if (/sijoitusvakuutus|\bSV\b|insurance/i.test(description)) return 'insurance';
      if (/arvo-osuus|\bAOT\b|suora säilytys|direct|\bArvopaperit\./i.test(description)) return 'direct';
      return '';
    });
    const direct = roles.indexOf('direct'), insurance = roles.indexOf('insurance');
    const known = roles[0] !== roles[1];
    if (known && (direct === 1 || insurance === 0)) op.reverse();
    return { rows: [...op, ...nn], known };
  }

  function accountSplit(raw, bankCents, total) {
    const rounded = raw.map(cents);
    banks.forEach((ids, b) => {
      const diff = bankCents[b] - sum(rounded, ids);
      check(Math.abs(diff) <= 1, 'Tilit eivät täsmää pankin yhteissummaan.');
      if (diff) {
        const score = i => (raw[i] * 100 - rounded[i]) * diff;
        rounded[ids.reduce((a, i) => score(a) >= score(i) ? a : i)] += diff;
      }
    });
    const amounts = [rounded[1] + rounded[2], rounded[0] + rounded[3], rounded[4]];
    check(amounts.reduce((a, b) => a + b, 0) === cents(total));
    return amounts.map(n => n / 100);
  }

  window.parsePortfolio = function parsePortfolio(data) {
    check(record(data) && Array.isArray(data.positions) && data.positions.length > 0 &&
          Array.isArray(data.history) && data.history.length > 0);
    const { rows, known } = accountMap(data.accounts);
    const slot = new Map(rows.map((a, i) => [a.name, i]));
    const positions = data.positions.map(p => {
      check(record(p) && slot.has(p.account) && typeof p.ticker === 'string' &&
        /^[A-Z0-9][A-Z0-9.\-_]{0,31}$/.test(p.ticker) && p.ticker !== 'CASH' &&
        typeof p.name === 'string' && p.name.trim().length && p.name.length <= 180 &&
        !/[<>\u0000-\u001F]/.test(p.name) && ['EUR', 'USD'].includes(p.dailyCurrency));
      return { index: slot.get(p.account), symbol: p.ticker, name: p.name.trim(), currency: p.dailyCurrency, qty: p.qty };
    });
    let quantities = positions.map(p => p.qty);
    let balances = rows.map(a => a.cash);
    let previous = null;
    const series = [];
    for (const h of data.history) {
      check(record(h) && typeof h.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(h.date));
      const date = new Date(h.date + 'T00:00:00Z');
      check(number(date.getTime()) && date.toISOString().slice(0, 10) === h.date &&
        date.getUTCDay() % 6 !== 0 && (!previous || h.date > previous.date),
        'Tarkista päätöspäivät ja niiden järjestys.');
      const baseline = h.status === 'reconstructed';
      check(h.status === 'close' || (baseline && !previous), 'Vain päätökset ja lähtöarvio hyväksytään.');
      check([h.op, h.nordnet, h.total, h.flow, h.cashOP, h.cashNN].every(money) &&
        h.total > 0 && number(h.fx) && h.fx > 0 && record(h.prices) && record(h.values) && record(h.qty));
      const bankCents = [cents(h.op), cents(h.nordnet)];
      check(bankCents[0] + bankCents[1] === cents(h.total), 'Pankkien summat eivät täsmää.');
      if (previous && h.change != null) {
        check(money(h.change) && cents(h.change) === cents(h.total) - cents(previous.total) - cents(h.flow),
          'Rahavirroista oikaistu muutos ei täsmää.');
      }
      if (h.positionQty != null) quantities = h.positionQty;
      check(Array.isArray(quantities) && quantities.length === positions.length);
      if (h.cashByAccount != null) {
        check(record(h.cashByAccount) && Object.keys(h.cashByAccount).length === rows.length);
        balances = rows.map(a => h.cashByAccount[a.name]);
      }
      const cash = [h.cashOP, h.cashNN];
      const cashCents = cents(cash[0]) + cents(cash[1]);
      if (h.cash != null) check(money(h.cash) && cents(h.cash) === cashCents);
      const splitAvailable = balances.every(money) &&
        banks.every((ids, b) => sum(balances.map(cents), ids) === cents(cash[b]));
      if (h.cashByAccount != null) check(splitAvailable, 'Tilikohtaiset käteissaldot eivät täsmää.');
      if (!splitAvailable) balances = rows.map(() => null);
      const raw = splitAvailable ? balances.slice() : rows.map(() => 0);
      const instruments = new Map();
      positions.forEach(({ index, symbol, name, currency }, i) => {
        const qty = quantities[i], price = h.prices[symbol];
        check(number(qty) && qty >= 0);
        if (!qty) return;
        check(number(price) && price > 0, 'Päätöskurssi puuttuu.');
        const value = qty * price / (currency === 'USD' ? h.fx : 1);
        const item = instruments.get(symbol) || { symbol, name, value: 0, qty: 0, price, currency };
        check(item.currency === currency);
        raw[index] += value;
        item.value += value;
        item.qty += qty;
        instruments.set(symbol, item);
      });
      check(banks.every((ids, b) => same(sum(raw, ids) + (splitAvailable ? 0 : cash[b]), bankCents[b] / 100)),
        'Omistukset ja käteinen eivät täsmää pankkien arvoihin.');
      check(Object.entries(h.values).every(([k, v]) => instruments.has(k) || v === 0) &&
            Object.entries(h.qty).every(([k, v]) => instruments.has(k) || v === 0));
      const accounts = known && splitAvailable ? accountSplit(raw, bankCents, h.total) : null;
      const holdings = Array.from(instruments.values(), item => {
        const k = item.symbol;
        check(same(item.value, h.values[k]) && number(h.qty[k]) && Math.abs(h.qty[k] - item.qty) < 1e-8,
          'Arvopaperien arvot tai kappalemäärät eivät täsmää.');
        const prior = previous?.instruments.get(k);
        // No performance inference across trades or splits without a transaction ledger.
        const change = prior && prior.qty === item.qty ? (cents(h.values[k]) - cents(prior.value)) / 100 : null;
        item.value = h.values[k];
        return { ...item, change };
      });
      holdings.push({ symbol: 'CASH', name: 'Sijoituskäteinen', currency: 'EUR', qty: cashCents / 100,
        price: 1, value: cashCents / 100, change: previous && previous.cashCents === cashCents ? 0 : null });
      series.push({ date: h.date, op: h.op, nn: h.nordnet, total: h.total, flow: h.flow, fx: h.fx, baseline, accounts, holdings });
      previous = { date: h.date, total: h.total, instruments, cashCents };
    }
    const last = data.history[data.history.length - 1];
    return { series, estimatedCash: (last.estimatedCash ?? data.estimatedCash) !== false };
  };
})();
