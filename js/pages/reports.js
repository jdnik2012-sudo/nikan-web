const Reports = {
  render(data) {
    const reports = [
      { id: 'profit_loss', icon: '💰', title: 'سود و زیان', desc: 'فروش − خرید − هزینه در بازهٔ تاریخ', color: '#10B981' },
      { id: 'party_statement', icon: '📋', title: 'معین طرف حساب', desc: 'تراکنش‌های یک طرف حساب + مانده تجمعی', color: '#3B82F6' },
      { id: 'party_list', icon: '👥', title: 'لیست طرف حساب‌ها', desc: 'همه با مانده، به تفکیک بدهکار/بستانکار', color: '#8B5CF6' },
      { id: 'sales_by_item', icon: '📦', title: 'فروش به تفکیک کالا', desc: 'کدام کالا چقدر فروش داشته', color: '#F59E0B' },
      { id: 'item_flow', icon: '🔄', title: 'گردش کالا', desc: 'ورود/خروج/موجودی هر کالا در بازه', color: '#06B6D4' },
      { id: 'item_stock', icon: '📊', title: 'موجودی کالاها', desc: 'موجودی فعلی + کالاهای منفی', color: '#EF4444' },
      { id: 'account_ledger', icon: '🏦', title: 'گردش حساب‌های مالی', desc: 'تراکنش‌های یک حساب + موجودی تجمعی', color: '#1E6F5C' }
    ];

    return `
      <div style="margin-bottom:16px">
        <h2 style="font-size:17px;font-weight:700">گزارش‌ها</h2>
        <p style="font-size:12px;color:var(--text-secondary);margin-top:4px">یکی از گزارش‌ها را انتخاب کنید</p>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        ${reports.map(r => `
          <div class="card" style="cursor:pointer;padding:14px;position:relative;overflow:hidden;border-top:3px solid ${r.color}" onclick="Reports.open('${r.id}')">
            <div style="font-size:26px;margin-bottom:8px">${r.icon}</div>
            <div style="font-weight:700;font-size:13px;margin-bottom:4px">${r.title}</div>
            <div style="font-size:10px;color:var(--text-secondary);line-height:1.5">${r.desc}</div>
          </div>
        `).join('')}
      </div>
    `;
  },

  open(id) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'report-modal';
    modal.innerHTML = `
      <div class="modal" style="max-height:95vh;padding:0" onclick="event.stopPropagation()">
        <div style="background:linear-gradient(135deg,#1E6F5C,#145243);color:#fff;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:10">
          <h2 id="report-title" style="margin:0;font-size:17px">گزارش</h2>
          <button class="modal-close" style="color:#fff" onclick="Reports.close()">×</button>
        </div>
        <div id="report-body" style="padding:16px 20px"></div>
      </div>
    `;
    modal.onclick = () => Reports.close();
    document.getElementById('modal-root').appendChild(modal);

    const map = {
      profit_loss: () => this._profitLoss(),
      party_statement: () => this._partyStatementFilter(),
      party_list: () => this._partyList(),
      sales_by_item: () => this._salesByItemFilter(),
      item_flow: () => this._itemFlowFilter(),
      item_stock: () => this._itemStock(),
      account_ledger: () => this._accountLedgerFilter()
    };
    if (map[id]) map[id]();
  },

  close() {
    document.getElementById('report-modal')?.remove();
  },

  _dateRangeInputs(prefix = 'r') {
    const today = Utils.today();
    const monthStart = today.slice(0, 8) + '01';
    return `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
        <div class="form-group" style="margin:0">
          <label>از تاریخ</label>
          <input id="${prefix}-from" value="${monthStart}" style="direction:ltr;text-align:right;width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:10px;font-family:inherit;font-size:14px">
        </div>
        <div class="form-group" style="margin:0">
          <label>تا تاریخ</label>
          <input id="${prefix}-to" value="${today}" style="direction:ltr;text-align:right;width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:10px;font-family:inherit;font-size:14px">
        </div>
      </div>
    `;
  },

  _inRange(date, from, to) {
    if (!date) return false;
    return date >= from && date <= to;
  },

  // ─── ابزار نام‌گذاری فایل ───
  _safeFileName(name) {
    return String(name)
      .replace(/[\\/:*?"<>|]/g, '-')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  },

  // ─── هستهٔ چاپ: HTML زیبا + نام فایل ───
  _printHTML(title, subtitle, bodyHTML, fileName) {
    const data = DB.load();
    const businessName = data.settings.business_name || 'حسابداری نیکان';
    const safeTitle = this._safeFileName(fileName || title);

    const html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="fa">
      <head>
        <meta charset="UTF-8">
        <title>${safeTitle}</title>
        <link href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css" rel="stylesheet">
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Vazirmatn', Tahoma, sans-serif; padding: 24px; color: #1F2937; font-size: 13px; direction: rtl; background: #fff; }
          .header { background: linear-gradient(135deg, #1E6F5C, #145243); color: #fff; border-radius: 14px; padding: 20px 24px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; }
          .header .title { font-size: 18px; font-weight: 700; }
          .header .subtitle { font-size: 12px; opacity: .9; margin-top: 4px; }
          .header .logo { font-size: 30px; }
          .meta-bar { display: flex; justify-content: space-between; font-size: 11px; color: #6B7280; margin-bottom: 16px; padding-bottom: 10px; border-bottom: 2px solid #F0F4F2; }
          .summary { background: #F5F7F6; border-radius: 12px; padding: 16px; margin-bottom: 16px; }
          .summary .row { display: flex; justify-content: space-between; padding: 7px 0; font-size: 13px; border-bottom: 1px dashed #D9E1DD; }
          .summary .row:last-child { border-bottom: none; }
          .summary .row.total { border-top: 2px solid #1E6F5C; margin-top: 6px; padding-top: 12px; font-size: 15px; font-weight: 700; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; border-radius: 10px; overflow: hidden; }
          th { background: #1E6F5C; color: #fff; padding: 10px 8px; font-size: 12px; font-weight: 600; text-align: right; }
          td { padding: 9px 8px; font-size: 12px; border-bottom: 1px solid #EEF2F0; text-align: right; }
          tbody tr:nth-child(even) { background: #FAFCFB; }
          .num { text-align: left; font-variant-numeric: tabular-nums; }
          .center { text-align: center; }
          .pos { color: #10B981; font-weight: 600; }
          .neg { color: #EF4444; font-weight: 600; }
          .total-row td { background: #EAF3F0 !important; font-weight: 700; border-top: 2px solid #1E6F5C; }
          .section-title { font-size: 14px; font-weight: 700; margin: 18px 0 8px; color: #1E6F5C; padding-right: 10px; border-right: 4px solid #1E6F5C; }
          .footer { margin-top: 36px; text-align: center; font-size: 11px; color: #6B7280; border-top: 2px solid #F0F4F2; padding-top: 14px; }
          .badge { display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 10px; font-weight: 600; }
          .badge-pos { background: #D1FAE5; color: #065F46; }
          .badge-neg { background: #FEE2E2; color: #991B1B; }
          @media print { body { padding: 0; } .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="title">${title}</div>
            ${subtitle ? `<div class="subtitle">${subtitle}</div>` : ''}
          </div>
          <div class="logo">📊</div>
        </div>
        <div class="meta-bar">
          <span>${businessName}</span>
          <span>تاریخ چاپ: ${Utils.displayDate(Utils.today())}</span>
        </div>
        ${bodyHTML}
        <div class="footer">${businessName} — گزارش تولیدشده توسط حسابداری نیکان</div>
      </body>
      </html>
    `;

    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
    w.focus();
    // نام فایل: document.title را ست کن (مرورگر پیشنهاد می‌دهد)
    setTimeout(() => {
      try { w.document.title = safeTitle; } catch(e) {}
      w.print();
    }, 600);
  },

  // ─────────────────────────────────────────────
  // ۱. سود و زیان
  // ─────────────────────────────────────────────
  _profitLoss() {
    document.getElementById('report-title').textContent = '💰 سود و زیان';
    document.getElementById('report-body').innerHTML = this._dateRangeInputs('pl') + `
      <button class="btn btn-block" onclick="Reports._calcProfitLoss()">نمایش گزارش</button>
      <div id="pl-result" style="margin-top:16px"></div>
    `;
    this._calcProfitLoss();
  },

  _calcProfitLoss() {
    const data = DB.load();
    const from = document.getElementById('pl-from').value.trim();
    const to = document.getElementById('pl-to').value.trim();
    const result = document.getElementById('pl-result');

    let sales = 0, purchases = 0, expenses = 0, otherIncome = 0;
    data.invoices.forEach(inv => {
      if (inv.deleted_at || !this._inRange(inv.date, from, to)) return;
      if (inv.type === 'sale') sales += inv.total;
      if (inv.type === 'purchase') purchases += inv.total;
    });
    data.expenses.forEach(e => {
      if (!e.deleted_at && this._inRange(e.date, from, to)) expenses += e.amount;
    });
    data.other_incomes.forEach(o => {
      if (!o.deleted_at && this._inRange(o.date, from, to)) otherIncome += o.amount;
    });

    const netProfit = sales - purchases - expenses + otherIncome;
    const profitColor = netProfit >= 0 ? 'var(--success)' : 'var(--error)';

    result.innerHTML = `
      <div class="card" style="background:linear-gradient(135deg,#F0FDF4,#DCFCE7);border:1px solid #A7F3D0">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <div style="font-size:12px;color:var(--text-secondary)">سود خالص</div>
          <div style="font-size:22px;font-weight:700;color:${profitColor}">${Utils.formatNumber(netProfit)}</div>
        </div>
        <div style="font-size:11px;color:var(--text-secondary);text-align:left">تومان</div>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed var(--border)">
          <span>📈 فروش</span><strong style="color:var(--success)">${Utils.formatNumber(sales)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed var(--border)">
          <span>📉 خرید</span><strong style="color:var(--error)">${Utils.formatNumber(purchases)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed var(--border)">
          <span>🧾 هزینه</span><strong style="color:var(--error)">${Utils.formatNumber(expenses)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;padding:6px 0">
          <span>💵 درآمد متفرقه</span><strong style="color:var(--success)">${Utils.formatNumber(otherIncome)}</strong>
        </div>
      </div>
      <button class="btn btn-secondary btn-block" style="margin-top:12px" onclick="Reports._printProfitLoss(${sales},${purchases},${expenses},${otherIncome},${netProfit},'${from}','${to}')">🖨️ پرینت / PDF</button>
    `;
  },

  _printProfitLoss(sales, purchases, expenses, otherIncome, netProfit, from, to) {
    const profitColor = netProfit >= 0 ? 'pos' : 'neg';
    const body = `
      <div class="summary">
        <div class="row total" style="border-top:none;margin-top:0;padding-top:0">
          <span>سود خالص</span>
          <span class="${profitColor}" style="font-size:20px">${Utils.formatNumber(netProfit)} تومان</span>
        </div>
      </div>
      <table>
        <thead><tr><th>شرح</th><th class="num">مبلغ (تومان)</th></tr></thead>
        <tbody>
          <tr><td>فروش</td><td class="num pos">${Utils.formatNumber(sales)}</td></tr>
          <tr><td>خرید</td><td class="num neg">${Utils.formatNumber(purchases)}</td></tr>
          <tr><td>هزینه</td><td class="num neg">${Utils.formatNumber(expenses)}</td></tr>
          <tr><td>درآمد متفرقه</td><td class="num pos">${Utils.formatNumber(otherIncome)}</td></tr>
          <tr class="total-row"><td>سود خالص</td><td class="num ${profitColor}">${Utils.formatNumber(netProfit)}</td></tr>
        </tbody>
      </table>
    `;
    const subtitle = `از ${Utils.displayDate(from)} تا ${Utils.displayDate(to)}`;
    const fileName = `سود-و-زیان-${from}-تا-${to}`;
    this._printHTML('گزارش سود و زیان', subtitle, body, fileName);
  },

  // ─────────────────────────────────────────────
  // ۲. معین طرف حساب
  // ─────────────────────────────────────────────
  _partyStatementFilter() {
    document.getElementById('report-title').textContent = '📋 معین طرف حساب';
    const data = DB.load();
    const parties = data.parties.filter(p => !p.deleted_at);
    document.getElementById('report-body').innerHTML = `
      <div class="form-group">
        <label>طرف حساب</label>
        <select id="ps-party">
          ${parties.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}
        </select>
      </div>
      ${this._dateRangeInputs('ps')}
      <button class="btn btn-block" onclick="Reports._calcPartyStatement()">نمایش گزارش</button>
      <div id="ps-result" style="margin-top:16px"></div>
    `;
    this._calcPartyStatement();
  },

  _calcPartyStatement() {
    const data = DB.load();
    const partyId = document.getElementById('ps-party').value;
    const from = document.getElementById('ps-from').value.trim();
    const to = document.getElementById('ps-to').value.trim();
    const party = data.parties.find(p => p.id === partyId);
    const result = document.getElementById('ps-result');

    if (!party) { result.innerHTML = ''; return; }

    const rows = [];
    rows.push({ date: '', desc: 'مانده اولیه', amount: party.opening_balance || 0, ref: null });

    data.invoices.forEach(inv => {
      if (inv.deleted_at || inv.party_id !== partyId || !this._inRange(inv.date, from, to)) return;
      const sign = inv.type === 'sale' ? 1 : -1;
      rows.push({
        date: inv.date,
        desc: `${inv.type === 'sale' ? 'فاکتور فروش' : 'فاکتور خرید'} ${Utils.toPersianDigits(inv.invoice_number)}`,
        amount: inv.total * sign,
        ref: { kind: 'invoice', id: inv.id, type: inv.type }
      });
    });
    data.receipts.forEach(r => {
      if (!r.deleted_at && r.party_id === partyId && this._inRange(r.date, from, to)) {
        rows.push({ date: r.date, desc: 'دریافت', amount: -r.amount, ref: { kind: 'receipt', id: r.id } });
      }
    });
    data.payments.forEach(p => {
      if (!p.deleted_at && p.party_id === partyId && this._inRange(p.date, from, to)) {
        rows.push({ date: p.date, desc: 'پرداخت', amount: p.amount, ref: { kind: 'payment', id: p.id } });
      }
    });
    data.discounts.forEach(d => {
      if (!d.deleted_at && d.party_id === partyId && this._inRange(d.date, from, to)) {
        const sign = d.direction === 'to_customer' ? -1 : 1;
        rows.push({ date: d.date, desc: `تخفیف ${d.direction === 'to_customer' ? 'به مشتری' : 'از تأمین‌کننده'}`, amount: d.amount * sign, ref: { kind: 'discount', id: d.id } });
      }
    });
    data.cheques.forEach(c => {
      if (!c.deleted_at && c.party_id === partyId && this._inRange(c.due_date, from, to) && (c.status === 'open' || c.status === 'collected')) {
        const sign = c.direction === 'received' ? -1 : 1;
        rows.push({ date: c.due_date, desc: `چک ${c.direction === 'received' ? 'دریافتی' : 'پرداختی'} (${c.status === 'open' ? 'در جریان' : 'وصول'})`, amount: c.amount * sign, ref: { kind: 'cheque', id: c.id } });
      }
    });

    rows.sort((a, b) => {
      if (!a.date) return -1;
      if (!b.date) return 1;
      return a.date.localeCompare(b.date);
    });

    let cumulative = 0;
    const tbody = rows.map(r => {
      cumulative += r.amount;
      const color = r.amount > 0 ? 'var(--success)' : r.amount < 0 ? 'var(--error)' : 'var(--text-secondary)';
      const clickable = r.ref ? `style="cursor:pointer" onclick="Reports.openRef('${r.ref.kind}','${r.ref.id}','${r.ref.type || ''}')"` : '';
      return `
        <tr ${clickable}>
          <td style="font-size:11px">${r.date ? Utils.displayDate(r.date) : '—'}</td>
          <td style="font-size:12px">${r.desc}</td>
          <td style="font-size:12px;color:${color};text-align:left">${Utils.formatNumber(r.amount)}</td>
          <td style="font-size:12px;text-align:left;font-weight:600">${Utils.formatNumber(cumulative)}</td>
        </tr>
      `;
    }).join('');

    const balColor = cumulative > 0 ? 'var(--success)' : cumulative < 0 ? 'var(--error)' : 'var(--text)';
    const balLabel = cumulative > 0 ? 'بدهکار' : cumulative < 0 ? 'بستانکار' : 'تسویه';

    result.innerHTML = `
      <div class="card" style="background:linear-gradient(135deg,#EFF6FF,#DBEAFE);border:1px solid #BFDBFE;margin-bottom:12px">
        <div style="font-size:13px"><strong>${party.name}</strong></div>
        <div style="font-size:11px;color:var(--text-secondary);margin-top:4px">مانده نهایی:</div>
        <div style="font-size:18px;font-weight:700;color:${balColor};margin-top:2px">${Utils.formatNumber(Math.abs(cumulative))} تومان ${balLabel}</div>
      </div>
      <div style="overflow-x:auto">
        <table class="table" style="font-size:12px">
          <thead><tr><th>تاریخ</th><th>شرح</th><th style="text-align:left">مبلغ</th><th style="text-align:left">مانده</th></tr></thead>
          <tbody>${tbody}</tbody>
        </table>
      </div>
      <button class="btn btn-secondary btn-block" style="margin-top:12px" onclick="Reports._printPartyStatement('${party.id}','${from}','${to}')">🖨️ پرینت / PDF</button>
    `;
  },

  _printPartyStatement(partyId, from, to) {
    const data = DB.load();
    const party = data.parties.find(p => p.id === partyId);
    if (!party) return;

    const rows = [];
    rows.push({ date: '', desc: 'مانده اولیه', amount: party.opening_balance || 0 });

    data.invoices.forEach(inv => {
      if (inv.deleted_at || inv.party_id !== partyId || !this._inRange(inv.date, from, to)) return;
      const sign = inv.type === 'sale' ? 1 : -1;
      rows.push({ date: inv.date, desc: `${inv.type === 'sale' ? 'فاکتور فروش' : 'فاکتور خرید'} ${Utils.toPersianDigits(inv.invoice_number)}`, amount: inv.total * sign });
    });
    data.receipts.forEach(r => {
      if (!r.deleted_at && r.party_id === partyId && this._inRange(r.date, from, to)) rows.push({ date: r.date, desc: 'دریافت', amount: -r.amount });
    });
    data.payments.forEach(p => {
      if (!p.deleted_at && p.party_id === partyId && this._inRange(p.date, from, to)) rows.push({ date: p.date, desc: 'پرداخت', amount: p.amount });
    });
    data.discounts.forEach(d => {
      if (!d.deleted_at && d.party_id === partyId && this._inRange(d.date, from, to)) {
        const sign = d.direction === 'to_customer' ? -1 : 1;
        rows.push({ date: d.date, desc: `تخفیف ${d.direction === 'to_customer' ? 'به مشتری' : 'از تأمین‌کننده'}`, amount: d.amount * sign });
      }
    });
    data.cheques.forEach(c => {
      if (!c.deleted_at && c.party_id === partyId && this._inRange(c.due_date, from, to) && (c.status === 'open' || c.status === 'collected')) {
        const sign = c.direction === 'received' ? -1 : 1;
        rows.push({ date: c.due_date, desc: `چک ${c.direction === 'received' ? 'دریافتی' : 'پرداختی'} (${c.status === 'open' ? 'در جریان' : 'وصول'})`, amount: c.amount * sign });
      }
    });

    rows.sort((a, b) => {
      if (!a.date) return -1;
      if (!b.date) return 1;
      return a.date.localeCompare(b.date);
    });

    let cumulative = 0;
    const tbody = rows.map(r => {
      cumulative += r.amount;
      const color = r.amount > 0 ? 'pos' : r.amount < 0 ? 'neg' : '';
      return `
        <tr>
          <td>${r.date ? Utils.displayDate(r.date) : '—'}</td>
          <td>${r.desc}</td>
          <td class="num ${color}">${Utils.formatNumber(r.amount)}</td>
          <td class="num"><strong>${Utils.formatNumber(cumulative)}</strong></td>
        </tr>
      `;
    }).join('');

    const balLabel = cumulative > 0 ? 'بدهکار' : cumulative < 0 ? 'بستانکار' : 'تسویه';
    const body = `
      <div class="summary">
        <div class="row"><span>طرف حساب</span><strong>${party.name}</strong></div>
        <div class="row"><span>شماره تماس</span><span>${party.phone ? Utils.toPersianDigits(party.phone) : '—'}</span></div>
        <div class="row total"><span>مانده نهایی</span><span class="${cumulative >= 0 ? 'pos' : 'neg'}">${Utils.formatNumber(Math.abs(cumulative))} تومان ${balLabel}</span></div>
      </div>
      <table>
        <thead><tr><th>تاریخ</th><th>شرح</th><th class="num">مبلغ</th><th class="num">مانده</th></tr></thead>
        <tbody>${tbody}</tbody>
      </table>
    `;
    const subtitle = `از ${Utils.displayDate(from)} تا ${Utils.displayDate(to)}`;
    const fileName = `معین-حساب-${this._safeFileName(party.name)}-${from}-تا-${to}`;
    this._printHTML(`معین طرف حساب — ${party.name}`, subtitle, body, fileName);
  },

  // ─────────────────────────────────────────────
  // ۳. لیست طرف حساب‌ها
  // ─────────────────────────────────────────────
  _partyList() {
    document.getElementById('report-title').textContent = '👥 لیست طرف حساب‌ها';
    const data = DB.load();
    const parties = data.parties.filter(p => !p.deleted_at);

    const debtors = [], creditors = [], settled = [];
    parties.forEach(p => {
      const bal = DB.partyBalance(data, p.id);
      if (bal > 0) debtors.push({ p, bal });
      else if (bal < 0) creditors.push({ p, bal });
      else settled.push({ p, bal });
    });

    const renderGroup = (title, list, color, bg) => {
      if (list.length === 0) return '';
      return `
        <div style="margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;background:${bg};border-radius:10px;padding:10px 14px;margin-bottom:8px">
            <span style="font-size:13px;font-weight:700;color:${color}">${title}</span>
            <span style="font-size:12px;font-weight:700;color:${color}">${Utils.toPersianDigits(list.length)}</span>
          </div>
          ${list.map(x => `
            <div class="card" style="padding:12px;cursor:pointer;border-right:3px solid ${color}" onclick="Reports._openPartyFromList('${x.p.id}')">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div>
                  <div style="font-weight:600;font-size:13px">${x.p.name}</div>
                  ${x.p.phone ? `<div style="font-size:11px;color:var(--text-secondary)">${Utils.toPersianDigits(x.p.phone)}</div>` : ''}
                </div>
                <strong style="color:${color};font-size:14px">${Utils.formatNumber(Math.abs(x.bal))}</strong>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    };

    const totalDebtors = debtors.reduce((s, x) => s + x.bal, 0);
    const totalCreditors = Math.abs(creditors.reduce((s, x) => s + x.bal, 0));

    document.getElementById('report-body').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px">
        <div class="card" style="background:linear-gradient(135deg,#F0FDF4,#DCFCE7);border:1px solid #A7F3D0;padding:12px">
          <div style="font-size:11px;color:var(--text-secondary)">جمع بدهکاران</div>
          <div style="font-size:16px;font-weight:700;color:var(--success);margin-top:4px">${Utils.formatNumber(totalDebtors)}</div>
        </div>
        <div class="card" style="background:linear-gradient(135deg,#FEF2F2,#FEE2E2);border:1px solid #FECACA;padding:12px">
          <div style="font-size:11px;color:var(--text-secondary)">جمع بستانکاران</div>
          <div style="font-size:16px;font-weight:700;color:var(--error);margin-top:4px">${Utils.formatNumber(totalCreditors)}</div>
        </div>
      </div>
      ${renderGroup('بدهکاران (از آن‌ها طلب داریم)', debtors, 'var(--success)', '#F0FDF4')}
      ${renderGroup('بستانکاران (به آن‌ها بدهی داریم)', creditors, 'var(--error)', '#FEF2F2')}
      ${renderGroup('تسویه', settled, 'var(--text-secondary)', '#F3F4F6')}
      <button class="btn btn-secondary btn-block" style="margin-top:12px" onclick="Reports._printPartyList()">🖨️ پرینت / PDF</button>
    `;
  },

  _printPartyList() {
    const data = DB.load();
    const parties = data.parties.filter(p => !p.deleted_at);
    const debtors = [], creditors = [], settled = [];
    parties.forEach(p => {
      const bal = DB.partyBalance(data, p.id);
      if (bal > 0) debtors.push({ p, bal });
      else if (bal < 0) creditors.push({ p, bal });
      else settled.push({ p, bal });
    });

    const renderTable = (title, list, colorClass) => {
      if (list.length === 0) return '';
      return `
        <div class="section-title">${title} (${Utils.toPersianDigits(list.length)})</div>
        <table>
          <thead><tr><th>نام</th><th>تلفن</th><th class="num">مانده (تومان)</th></tr></thead>
          <tbody>
            ${list.map(x => `
              <tr>
                <td>${x.p.name}</td>
                <td>${x.p.phone ? Utils.toPersianDigits(x.p.phone) : '—'}</td>
                <td class="num ${colorClass}"><strong>${Utils.formatNumber(Math.abs(x.bal))}</strong></td>
              </tr>
            `).join('')}
            <tr class="total-row">
              <td colspan="2">جمع</td>
              <td class="num">${Utils.formatNumber(list.reduce((s, x) => s + Math.abs(x.bal), 0))}</td>
            </tr>
          </tbody>
        </table>
      `;
    };

    const body = `
      ${renderTable('بدهکاران (از آن‌ها طلب داریم)', debtors, 'pos')}
      ${renderTable('بستانکاران (به آن‌ها بدهی داریم)', creditors, 'neg')}
      ${renderTable('تسویه', settled, '')}
    `;
    const fileName = `لیست-طرف-حساب‌ها-${Utils.today()}`;
    this._printHTML('لیست طرف حساب‌ها', 'بر اساس مانده فعلی', body, fileName);
  },

  _openPartyFromList(partyId) {
    this.close();
    setTimeout(() => {
      this.open('party_statement');
      setTimeout(() => {
        const sel = document.getElementById('ps-party');
        if (sel) { sel.value = partyId; this._calcPartyStatement(); }
      }, 50);
    }, 50);
  },

  // ─────────────────────────────────────────────
  // ۴. فروش به تفکیک کالا
  // ─────────────────────────────────────────────
  _salesByItemFilter() {
    document.getElementById('report-title').textContent = '📦 فروش به تفکیک کالا';
    document.getElementById('report-body').innerHTML = this._dateRangeInputs('si') + `
      <button class="btn btn-block" onclick="Reports._calcSalesByItem()">نمایش گزارش</button>
      <div id="si-result" style="margin-top:16px"></div>
    `;
    this._calcSalesByItem();
  },

  _calcSalesByItem() {
    const data = DB.load();
    const from = document.getElementById('si-from').value.trim();
    const to = document.getElementById('si-to').value.trim();
    const result = document.getElementById('si-result');

    const map = {};
    data.invoices.forEach(inv => {
      if (inv.deleted_at || inv.type !== 'sale' || !this._inRange(inv.date, from, to)) return;
      (inv.items || []).forEach(it => {
        if (!it.item_id) return;
        if (!map[it.item_id]) map[it.item_id] = { qty: 0, total: 0 };
        map[it.item_id].qty += it.quantity;
        map[it.item_id].total += it.line_total;
      });
    });

    const list = Object.entries(map).map(([itemId, v]) => {
      const item = data.items.find(i => i.id === itemId);
      return { name: item?.name || '—', qty: v.qty, total: v.total };
    }).sort((a, b) => b.total - a.total);

    if (list.length === 0) {
      result.innerHTML = `<div class="empty-state"><p>فروشی در این بازه ثبت نشده</p></div>`;
      return;
    }

    const totalAll = list.reduce((s, x) => s + x.total, 0);
    result.innerHTML = `
      <div class="card" style="background:linear-gradient(135deg,#FFFBEB,#FEF3C7);border:1px solid #FDE68A;margin-bottom:12px">
        <div style="font-size:11px;color:var(--text-secondary)">جمع فروش</div>
        <div style="font-size:18px;font-weight:700;color:#D97706;margin-top:2px">${Utils.formatNumber(totalAll)} تومان</div>
      </div>
      <div style="overflow-x:auto">
        <table class="table" style="font-size:12px">
          <thead><tr><th>کالا</th><th style="text-align:center">تعداد</th><th style="text-align:left">جمع مبلغ</th></tr></thead>
          <tbody>
            ${list.map(x => `
              <tr>
                <td>${x.name}</td>
                <td style="text-align:center">${Utils.formatNumber(x.qty)}</td>
                <td style="text-align:left">${Utils.formatNumber(x.total)}</td>
              </tr>
            `).join('')}
            <tr style="background:var(--bg)">
              <th>جمع کل</th><th></th><th style="text-align:left">${Utils.formatNumber(totalAll)}</th>
            </tr>
          </tbody>
        </table>
      </div>
      <button class="btn btn-secondary btn-block" style="margin-top:12px" onclick="Reports._printSalesByItem('${from}','${to}')">🖨️ پرینت / PDF</button>
    `;
  },

  _printSalesByItem(from, to) {
    const data = DB.load();
    const map = {};
    data.invoices.forEach(inv => {
      if (inv.deleted_at || inv.type !== 'sale' || !this._inRange(inv.date, from, to)) return;
      (inv.items || []).forEach(it => {
        if (!it.item_id) return;
        if (!map[it.item_id]) map[it.item_id] = { qty: 0, total: 0 };
        map[it.item_id].qty += it.quantity;
        map[it.item_id].total += it.line_total;
      });
    });
    const list = Object.entries(map).map(([itemId, v]) => {
      const item = data.items.find(i => i.id === itemId);
      return { name: item?.name || '—', qty: v.qty, total: v.total };
    }).sort((a, b) => b.total - a.total);

    const totalAll = list.reduce((s, x) => s + x.total, 0);
    const body = `
      <table>
        <thead><tr><th>کالا</th><th class="center">تعداد</th><th class="num">جمع مبلغ</th></tr></thead>
        <tbody>
          ${list.map(x => `
            <tr>
              <td>${x.name}</td>
              <td class="center">${Utils.formatNumber(x.qty)}</td>
              <td class="num">${Utils.formatNumber(x.total)}</td>
            </tr>
          `).join('')}
          <tr class="total-row">
            <td colspan="2">جمع کل</td>
            <td class="num">${Utils.formatNumber(totalAll)}</td>
          </tr>
        </tbody>
      </table>
    `;
    const subtitle = `از ${Utils.displayDate(from)} تا ${Utils.displayDate(to)}`;
    const fileName = `فروش-کالا-${from}-تا-${to}`;
    this._printHTML('فروش به تفکیک کالا', subtitle, body, fileName);
  },

  // ─────────────────────────────────────────────
  // ۵. گردش کالا
  // ─────────────────────────────────────────────
  _itemFlowFilter() {
    document.getElementById('report-title').textContent = '🔄 گردش کالا';
    const data = DB.load();
    const items = data.items.filter(i => !i.deleted_at);
    document.getElementById('report-body').innerHTML = `
      <div class="form-group">
        <label>کالا</label>
        <select id="if-item">
          ${items.map(i => `<option value="${i.id}">${i.name}</option>`).join('')}
        </select>
      </div>
      ${this._dateRangeInputs('if')}
      <button class="btn btn-block" onclick="Reports._calcItemFlow()">نمایش گزارش</button>
      <div id="if-result" style="margin-top:16px"></div>
    `;
    this._calcItemFlow();
  },

  _calcItemFlow() {
    const data = DB.load();
    const itemId = document.getElementById('if-item').value;
    const from = document.getElementById('if-from').value.trim();
    const to = document.getElementById('if-to').value.trim();
    const item = data.items.find(i => i.id === itemId);
    const result = document.getElementById('if-result');

    if (!item) { result.innerHTML = ''; return; }

    const rows = [];
    data.invoices.forEach(inv => {
      if (inv.deleted_at || !this._inRange(inv.date, from, to)) return;
      (inv.items || []).forEach(it => {
        if (it.item_id !== itemId) return;
        const sign = inv.type === 'purchase' ? 1 : inv.type === 'sale' ? -1 : 0;
        if (sign === 0) return;
        rows.push({
          date: inv.date,
          desc: `${inv.type === 'purchase' ? 'خرید' : 'فروش'} ${Utils.toPersianDigits(inv.invoice_number)}`,
          qty: it.quantity * sign,
          ref: { kind: 'invoice', id: inv.id, type: inv.type }
        });
      });
    });

    rows.sort((a, b) => a.date.localeCompare(b.date));

    let cumulative = 0;
    const tbody = rows.map(r => {
      cumulative += r.qty;
      const color = r.qty > 0 ? 'var(--success)' : 'var(--error)';
      return `
        <tr style="cursor:pointer" onclick="Reports.openRef('${r.ref.kind}','${r.ref.id}','${r.ref.type || ''}')">
          <td style="font-size:11px">${Utils.displayDate(r.date)}</td>
          <td style="font-size:12px">${r.desc}</td>
          <td style="font-size:12px;color:${color};text-align:center">${Utils.formatNumber(r.qty)}</td>
          <td style="font-size:12px;text-align:center;font-weight:600">${Utils.formatNumber(cumulative)}</td>
        </tr>
      `;
    }).join('');

    const currentStock = DB.itemStock(data, itemId);
    const stockColor = currentStock > 0 ? 'var(--success)' : currentStock < 0 ? 'var(--error)' : 'var(--text-secondary)';

    result.innerHTML = `
      <div class="card" style="background:linear-gradient(135deg,#ECFEFF,#CFFAFE);border:1px solid #A5F3FC;margin-bottom:12px">
        <div style="font-size:13px"><strong>${item.name}</strong></div>
        <div style="font-size:11px;color:var(--text-secondary);margin-top:4px">موجودی فعلی</div>
        <div style="font-size:18px;font-weight:700;color:${stockColor};margin-top:2px">${Utils.formatNumber(currentStock)}</div>
      </div>
      ${rows.length === 0
        ? `<div class="empty-state"><p>گردشی در این بازه ثبت نشده</p></div>`
        : `<div style="overflow-x:auto">
            <table class="table" style="font-size:12px">
              <thead><tr><th>تاریخ</th><th>شرح</th><th style="text-align:center">تغییر</th><th style="text-align:center">مانده</th></tr></thead>
              <tbody>${tbody}</tbody>
            </table>
          </div>`}
      <button class="btn btn-secondary btn-block" style="margin-top:12px" onclick="Reports._printItemFlow('${itemId}','${from}','${to}')">🖨️ پرینت / PDF</button>
    `;
  },

  _printItemFlow(itemId, from, to) {
    const data = DB.load();
    const item = data.items.find(i => i.id === itemId);
    if (!item) return;

    const rows = [];
    data.invoices.forEach(inv => {
      if (inv.deleted_at || !this._inRange(inv.date, from, to)) return;
      (inv.items || []).forEach(it => {
        if (it.item_id !== itemId) return;
        const sign = inv.type === 'purchase' ? 1 : inv.type === 'sale' ? -1 : 0;
        if (sign === 0) return;
        rows.push({
          date: inv.date,
          desc: `${inv.type === 'purchase' ? 'خرید' : 'فروش'} ${Utils.toPersianDigits(inv.invoice_number)}`,
          qty: it.quantity * sign
        });
      });
    });
    rows.sort((a, b) => a.date.localeCompare(b.date));

    let cumulative = 0;
    const tbody = rows.map(r => {
      cumulative += r.qty;
      return `
        <tr>
          <td>${Utils.displayDate(r.date)}</td>
          <td>${r.desc}</td>
          <td class="center ${r.qty > 0 ? 'pos' : 'neg'}">${Utils.formatNumber(r.qty)}</td>
          <td class="center"><strong>${Utils.formatNumber(cumulative)}</strong></td>
        </tr>
      `;
    }).join('');

    const currentStock = DB.itemStock(data, itemId);
    const body = `
      <div class="summary">
        <div class="row"><span>کالا</span><strong>${item.name}</strong></div>
        <div class="row total"><span>موجودی فعلی</span><span>${Utils.formatNumber(currentStock)}</span></div>
      </div>
      <table>
        <thead><tr><th>تاریخ</th><th>شرح</th><th class="center">تغییر</th><th class="center">مانده</th></tr></thead>
        <tbody>${tbody}</tbody>
      </table>
    `;
    const subtitle = `از ${Utils.displayDate(from)} تا ${Utils.displayDate(to)}`;
    const fileName = `گردش-کالا-${this._safeFileName(item.name)}-${from}-تا-${to}`;
    this._printHTML(`گردش کالا — ${item.name}`, subtitle, body, fileName);
  },

  // ─────────────────────────────────────────────
  // ۶. موجودی کالاها
  // ─────────────────────────────────────────────
  _itemStock() {
    document.getElementById('report-title').textContent = '📊 موجودی کالاها';
    const data = DB.load();
    const items = data.items.filter(i => !i.deleted_at);

    const withStock = items.map(i => ({ item: i, stock: DB.itemStock(data, i.id) }));
    const negative = withStock.filter(x => x.stock < 0);
    const positive = withStock.filter(x => x.stock >= 0);

    const renderList = (list, color) => list.map(x => `
      <div class="card" style="padding:10px;border-right:3px solid ${color}">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div>
            <div style="font-weight:600;font-size:13px">${x.item.name}</div>
            <div style="font-size:11px;color:var(--text-secondary)">${x.item.category || 'بدون دسته'} · ${x.item.unit || '—'}</div>
          </div>
          <strong style="color:${color};font-size:15px">${Utils.formatNumber(x.stock)}</strong>
        </div>
      </div>
    `).join('');

    document.getElementById('report-body').innerHTML = `
      ${negative.length > 0 ? `
        <div style="margin-bottom:16px">
          <div style="background:#FEF2F2;border-radius:10px;padding:10px 14px;margin-bottom:8px;border:1px solid #FECACA">
            <span style="font-size:13px;font-weight:700;color:var(--error)">⚠️ موجودی منفی (${Utils.toPersianDigits(negative.length)})</span>
          </div>
          ${renderList(negative, 'var(--error)')}
        </div>
      ` : ''}
      <div style="margin-bottom:8px">
        <div style="background:#F0FDF4;border-radius:10px;padding:10px 14px;border:1px solid #A7F3D0">
          <span style="font-size:13px;font-weight:700;color:var(--success)">همه کالاها (${Utils.toPersianDigits(positive.length)})</span>
        </div>
      </div>
      ${positive.length === 0 ? `<div class="empty-state"><p>کالایی ثبت نشده</p></div>` : renderList(positive, 'var(--success)')}
      <button class="btn btn-secondary btn-block" style="margin-top:12px" onclick="Reports._printItemStock()">🖨️ پرینت / PDF</button>
    `;
  },

  _printItemStock() {
    const data = DB.load();
    const items = data.items.filter(i => !i.deleted_at);
    const withStock = items.map(i => ({ item: i, stock: DB.itemStock(data, i.id) }));
    const negative = withStock.filter(x => x.stock < 0);
    const positive = withStock.filter(x => x.stock >= 0);

    const renderSection = (title, list, colorClass) => {
      if (list.length === 0) return '';
      return `
        <div class="section-title">${title} (${Utils.toPersianDigits(list.length)})</div>
        <table>
          <thead><tr><th>نام کالا</th><th>دسته</th><th>واحد</th><th class="center">موجودی</th></tr></thead>
          <tbody>
            ${list.map(x => `
              <tr>
                <td>${x.item.name}</td>
                <td>${x.item.category || '—'}</td>
                <td>${x.item.unit || '—'}</td>
                <td class="center ${colorClass}"><strong>${Utils.formatNumber(x.stock)}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    };

    const body = `
      ${renderSection('موجودی منفی', negative, 'neg')}
      ${renderSection('همه کالاها', positive, 'pos')}
    `;
    const fileName = `موجودی-کالاها-${Utils.today()}`;
    this._printHTML('موجودی کالاها', 'بر اساس گردش فعلی', body, fileName);
  },

  // ─────────────────────────────────────────────
  // ۷. گردش حساب‌های مالی
  // ─────────────────────────────────────────────
  _accountLedgerFilter() {
    document.getElementById('report-title').textContent = '🏦 گردش حساب‌های مالی';
    const data = DB.load();
    const accounts = data.accounts.filter(a => !a.deleted_at);
    document.getElementById('report-body').innerHTML = `
      <div class="form-group">
        <label>حساب</label>
        <select id="al-account">
          ${accounts.map(a => `<option value="${a.id}">${a.name} (${a.type === 'cash' ? 'صندوق' : 'بانک'})</option>`).join('')}
        </select>
      </div>
      ${this._dateRangeInputs('al')}
      <button class="btn btn-block" onclick="Reports._calcAccountLedger()">نمایش گزارش</button>
      <div id="al-result" style="margin-top:16px"></div>
    `;
    this._calcAccountLedger();
  },

  _calcAccountLedger() {
    const data = DB.load();
    const accountId = document.getElementById('al-account').value;
    const from = document.getElementById('al-from').value.trim();
    const to = document.getElementById('al-to').value.trim();
    const account = data.accounts.find(a => a.id === accountId);
    const result = document.getElementById('al-result');

    if (!account) { result.innerHTML = ''; return; }

    const rows = [];
    data.receipts.forEach(r => {
      if (!r.deleted_at && r.account_id === accountId && this._inRange(r.date, from, to)) {
        rows.push({ date: r.date, desc: 'دریافت', amount: r.amount, ref: { kind: 'receipt', id: r.id } });
      }
    });
    data.payments.forEach(p => {
      if (!p.deleted_at && p.account_id === accountId && this._inRange(p.date, from, to)) {
        rows.push({ date: p.date, desc: 'پرداخت', amount: -p.amount, ref: { kind: 'payment', id: p.id } });
      }
    });
    data.expenses.forEach(e => {
      if (!e.deleted_at && e.account_id === accountId && this._inRange(e.date, from, to)) {
        rows.push({ date: e.date, desc: `هزینه${e.category ? ' (' + e.category + ')' : ''}`, amount: -e.amount, ref: { kind: 'expense', id: e.id } });
      }
    });
    data.other_incomes.forEach(o => {
      if (!o.deleted_at && o.account_id === accountId && this._inRange(o.date, from, to)) {
        rows.push({ date: o.date, desc: 'درآمد متفرقه', amount: o.amount, ref: { kind: 'other_income', id: o.id } });
      }
    });
    data.transfers.forEach(t => {
      if (t.deleted_at || !this._inRange(t.date, from, to)) return;
      if (t.from_account === accountId) rows.push({ date: t.date, desc: 'انتقال (خروج)', amount: -t.amount, ref: { kind: 'transfer', id: t.id } });
      if (t.to_account === accountId) rows.push({ date: t.date, desc: 'انتقال (ورود)', amount: t.amount, ref: { kind: 'transfer', id: t.id } });
    });
    data.cheques.forEach(c => {
      if (c.deleted_at || c.status !== 'collected' || c.account_id !== accountId) return;
      if (!this._inRange(c.collected_date, from, to)) return;
      const sign = c.direction === 'received' ? 1 : -1;
      rows.push({ date: c.collected_date, desc: `چک ${c.direction === 'received' ? 'دریافتی' : 'پرداختی'} وصول‌شده`, amount: c.amount * sign, ref: { kind: 'cheque', id: c.id } });
    });

    rows.sort((a, b) => a.date.localeCompare(b.date));

    let cumulative = account.opening_balance || 0;
    const startBal = cumulative;

    const tbody = rows.map(r => {
      cumulative += r.amount;
      const color = r.amount > 0 ? 'var(--success)' : 'var(--error)';
      return `
        <tr style="cursor:pointer" onclick="Reports.openRef('${r.ref.kind}','${r.ref.id}','${r.ref.type || ''}')">
          <td style="font-size:11px">${Utils.displayDate(r.date)}</td>
          <td style="font-size:12px">${r.desc}</td>
          <td style="font-size:12px;color:${color};text-align:left">${Utils.formatNumber(r.amount)}</td>
          <td style="font-size:12px;text-align:left;font-weight:600">${Utils.formatNumber(cumulative)}</td>
        </tr>
      `;
    }).join('');

    const currentBal = DB.accountBalance(data, accountId);
    const balColor = currentBal >= 0 ? 'var(--success)' : 'var(--error)';

    result.innerHTML = `
      <div class="card" style="background:linear-gradient(135deg,#F0FDFA,#CCFBF1);border:1px solid #99F6E4;margin-bottom:12px">
        <div style="font-size:13px"><strong>${account.name}</strong></div>
        <div style="font-size:11px;color:var(--text-secondary);margin-top:4px">موجودی فعلی</div>
        <div style="font-size:18px;font-weight:700;color:${balColor};margin-top:2px">${Utils.formatNumber(currentBal)} تومان</div>
        <div style="font-size:11px;color:var(--text-secondary);margin-top:4px">مانده اولیه: ${Utils.formatNumber(startBal)}</div>
      </div>
      ${rows.length === 0
        ? `<div class="empty-state"><p>تراکنشی در این بازه ثبت نشده</p></div>`
        : `<div style="overflow-x:auto">
            <table class="table" style="font-size:12px">
              <thead><tr><th>تاریخ</th><th>شرح</th><th style="text-align:left">مبلغ</th><th style="text-align:left">مانده</th></tr></thead>
              <tbody>${tbody}</tbody>
            </table>
          </div>`}
      <button class="btn btn-secondary btn-block" style="margin-top:12px" onclick="Reports._printAccountLedger('${accountId}','${from}','${to}')">🖨️ پرینت / PDF</button>
    `;
  },

  _printAccountLedger(accountId, from, to) {
    const data = DB.load();
    const account = data.accounts.find(a => a.id === accountId);
    if (!account) return;

    const rows = [];
    data.receipts.forEach(r => {
      if (!r.deleted_at && r.account_id === accountId && this._inRange(r.date, from, to)) rows.push({ date: r.date, desc: 'دریافت', amount: r.amount });
    });
    data.payments.forEach(p => {
      if (!p.deleted_at && p.account_id === accountId && this._inRange(p.date, from, to)) rows.push({ date: p.date, desc: 'پرداخت', amount: -p.amount });
    });
    data.expenses.forEach(e => {
      if (!e.deleted_at && e.account_id === accountId && this._inRange(e.date, from, to)) rows.push({ date: e.date, desc: `هزینه${e.category ? ' (' + e.category + ')' : ''}`, amount: -e.amount });
    });
    data.other_incomes.forEach(o => {
      if (!o.deleted_at && o.account_id === accountId && this._inRange(o.date, from, to)) rows.push({ date: o.date, desc: 'درآمد متفرقه', amount: o.amount });
    });
    data.transfers.forEach(t => {
      if (t.deleted_at || !this._inRange(t.date, from, to)) return;
      if (t.from_account === accountId) rows.push({ date: t.date, desc: 'انتقال (خروج)', amount: -t.amount });
      if (t.to_account === accountId) rows.push({ date: t.date, desc: 'انتقال (ورود)', amount: t.amount });
    });
    data.cheques.forEach(c => {
      if (c.deleted_at || c.status !== 'collected' || c.account_id !== accountId) return;
      if (!this._inRange(c.collected_date, from, to)) return;
      const sign = c.direction === 'received' ? 1 : -1;
      rows.push({ date: c.collected_date, desc: `چک ${c.direction === 'received' ? 'دریافتی' : 'پرداختی'} وصول‌شده`, amount: c.amount * sign });
    });

    rows.sort((a, b) => a.date.localeCompare(b.date));

    let cumulative = account.opening_balance || 0;
    const startBal = cumulative;

    const tbody = rows.map(r => {
      cumulative += r.amount;
      return `
        <tr>
          <td>${Utils.displayDate(r.date)}</td>
          <td>${r.desc}</td>
          <td class="num ${r.amount > 0 ? 'pos' : 'neg'}">${Utils.formatNumber(r.amount)}</td>
          <td class="num"><strong>${Utils.formatNumber(cumulative)}</strong></td>
        </tr>
      `;
    }).join('');

    const currentBal = DB.accountBalance(data, accountId);
    const body = `
      <div class="summary">
        <div class="row"><span>حساب</span><strong>${account.name} (${account.type === 'cash' ? 'صندوق' : 'بانک'})</strong></div>
        <div class="row"><span>مانده اولیه</span><span>${Utils.formatNumber(startBal)}</span></div>
        <div class="row total"><span>موجودی فعلی</span><span class="${currentBal >= 0 ? 'pos' : 'neg'}">${Utils.formatNumber(currentBal)} تومان</span></div>
      </div>
      <table>
        <thead><tr><th>تاریخ</th><th>شرح</th><th class="num">مبلغ</th><th class="num">مانده</th></tr></thead>
        <tbody>${tbody}</tbody>
      </table>
    `;
    const subtitle = `از ${Utils.displayDate(from)} تا ${Utils.displayDate(to)}`;
    const fileName = `گردش-حساب-${this._safeFileName(account.name)}-${from}-تا-${to}`;
    this._printHTML(`گردش حساب — ${account.name}`, subtitle, body, fileName);
  },

  // ─────────────────────────────────────────────
  // باز کردن سند از روی ردیف گزارش
  // ─────────────────────────────────────────────
  openRef(kind, id, type = '') {
    this.close();
    setTimeout(() => {
      if (kind === 'invoice') {
        if (type === 'sale' || type === 'purchase' || type === 'pre_sale') Invoices.preview(id);
      } else if (kind === 'receipt') {
        Finance.tab = 'receipts'; App.reload(); setTimeout(() => Finance.openReceiptForm(id), 200);
      } else if (kind === 'payment') {
        Finance.tab = 'payments'; App.reload(); setTimeout(() => Finance.openPaymentForm(id), 200);
      } else if (kind === 'discount') {
        Finance.tab = 'discounts'; App.reload(); setTimeout(() => Finance.openDiscountForm(id), 200);
      } else if (kind === 'expense') {
        Finance.tab = 'expenses'; App.reload(); setTimeout(() => Finance.openExpenseForm(id), 200);
      } else if (kind === 'other_income') {
        Finance.tab = 'other_incomes'; App.reload(); setTimeout(() => Finance.openOtherIncomeForm(id), 200);
      } else if (kind === 'cheque') {
        Finance.tab = 'cheques'; App.reload(); setTimeout(() => Finance.openChequeForm(id), 200);
      } else if (kind === 'transfer') {
        Finance.tab = 'transfers'; App.reload(); setTimeout(() => Finance.openTransferForm(id), 200);
      }
    }, 100);
  }
};