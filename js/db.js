const DB = {
  KEY: 'nikan_accounting_v1',

  load() {
  try {
    const raw = localStorage.getItem(this.KEY);
    if (!raw) return this.empty();
    const data = JSON.parse(raw);
    return { ...this.empty(), ...data };
  } catch {
    return this.empty();
  }
},

  save(data) {
    localStorage.setItem(this.KEY, JSON.stringify(data));
  },

  empty() {
    return {
      settings: {
        business_name: 'حسابداری نیکان',
        opening_balance_date: '1403-01-01'
      },
      parties: [],
      items: [],
      services: [],
      invoices: [],
      receipts: [],
      payments: [],
      cheques: [],
      expenses: [],
      other_incomes: [],
      discounts: [],
      transfers: [],
      accounts: [
        { id: 'cash', name: 'صندوق', type: 'cash', opening_balance: 0 },
        { id: 'bank', name: 'بانک', type: 'bank', opening_balance: 0 }
      ],
      sequences: {}
    };
  },

  partyBalance(data, partyId) {
    const p = data.parties.find(x => x.id === partyId);
    if (!p) return 0;
    let bal = p.opening_balance || 0;
    data.invoices.forEach(inv => {
      if (inv.party_id !== partyId || inv.deleted_at) return;
      if (inv.type === 'sale') bal += inv.total;
      if (inv.type === 'purchase') bal -= inv.total;
    });
    data.receipts.forEach(r => {
      if (r.party_id === partyId && !r.deleted_at) bal -= r.amount;
    });
    data.payments.forEach(p => {
      if (p.party_id === partyId && !p.deleted_at) bal += p.amount;
    });
    data.discounts.forEach(d => {
      if (d.party_id !== partyId || d.deleted_at) return;
      if (d.direction === 'to_customer') bal -= d.amount;
      if (d.direction === 'from_supplier') bal += d.amount;
    });
    data.cheques.forEach(c => {
      if (c.party_id !== partyId || c.deleted_at) return;
      if (c.status === 'open' || c.status === 'collected') {
        if (c.direction === 'received') bal -= c.amount;
        if (c.direction === 'paid') bal += c.amount;
      }
    });
    return bal;
  },

  accountBalance(data, accountId) {
    const acc = data.accounts.find(a => a.id === accountId);
    if (!acc) return 0;
    let bal = acc.opening_balance || 0;
    data.receipts.forEach(r => {
      if (r.account_id === accountId && !r.deleted_at) bal += r.amount;
    });
    data.payments.forEach(p => {
      if (p.account_id === accountId && !p.deleted_at) bal -= p.amount;
    });
    data.expenses.forEach(e => {
      if (e.account_id === accountId && !e.deleted_at) bal -= e.amount;
    });
    data.other_incomes.forEach(o => {
      if (o.account_id === accountId && !o.deleted_at) bal += o.amount;
    });
    data.transfers.forEach(t => {
      if (t.deleted_at) return;
      if (t.from_account === accountId) bal -= t.amount;
      if (t.to_account === accountId) bal += t.amount;
    });
    data.cheques.forEach(c => {
      if (c.deleted_at || c.status !== 'collected') return;
      if (c.account_id === accountId) {
        if (c.direction === 'received') bal += c.amount;
        if (c.direction === 'paid') bal -= c.amount;
      }
    });
    return bal;
  },

  itemStock(data, itemId) {
    let qty = 0;
    data.invoices.forEach(inv => {
      if (inv.deleted_at || !inv.items) return;
      inv.items.forEach(it => {
        if (it.item_id !== itemId) return;
        if (inv.type === 'purchase') qty += (it.quantity || 0);
        if (inv.type === 'sale') qty -= (it.quantity || 0);
      });
    });
    return qty;
  },

  nextInvoiceNumber(data, type, year) {
    const nums = data.invoices
      .filter(i => i.type === type && !i.deleted_at)
      .map(i => parseInt(i.invoice_number, 10))
      .filter(n => !isNaN(n));
    const maxInInvoices = nums.length ? Math.max(...nums) : 0;
    const seqVal = data.sequences[type] || 0;
    const last = Math.max(maxInInvoices, seqVal);
    data.sequences[type] = last;
    return String(last + 1);
  },

  commitInvoiceNumber(data, type) {
    const key = type;
    data.sequences[key] = (data.sequences[key] || 0) + 1;
  }
};