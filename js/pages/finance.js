const Finance = {
  tab: 'receipts',

  tabs: [
    { id: 'receipts', label: 'دریافت' },
    { id: 'payments', label: 'پرداخت' },
    { id: 'cheques', label: 'چک' },
    { id: 'discounts', label: 'تخفیف' },
    { id: 'expenses', label: 'هزینه' },
    { id: 'other_incomes', label: 'درآمد متفرقه' },
    { id: 'transfers', label: 'انتقال' },
    { id: 'accounts', label: 'حساب‌ها' }
  ],

  render(data) {
    const tabBar = `
      <div style="display:flex;gap:6px;margin-bottom:12px;overflow-x:auto;padding-bottom:4px">
        ${this.tabs.map(t => `
          <button class="btn ${this.tab === t.id ? '' : 'btn-secondary'}"
            style="padding:6px 12px;font-size:12px;white-space:nowrap"
            onclick="Finance.setTab('${t.id}')">${t.label}</button>
        `).join('')}
      </div>
    `;

    let content = '';
    if (this.tab === 'receipts') content = this._renderReceipts(data);
    else if (this.tab === 'payments') content = this._renderPayments(data);
    else if (this.tab === 'cheques') content = this._renderCheques(data);
    else if (this.tab === 'discounts') content = this._renderDiscounts(data);
    else if (this.tab === 'expenses') content = this._renderExpenses(data);
    else if (this.tab === 'other_incomes') content = this._renderOtherIncomes(data);
    else if (this.tab === 'transfers') content = this._renderTransfers(data);
    else if (this.tab === 'accounts') content = this._renderAccounts(data);

    return tabBar + content;
  },

  setTab(t) {
    this.tab = t;
    App.reload();
  },

  // ─────────────────────────────────────────────
  // دریافت‌ها
  // ─────────────────────────────────────────────
  _renderReceipts(data) {
    const list = data.receipts.filter(r => !r.deleted_at)
      .sort((a, b) => b.date.localeCompare(a.date));
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="font-size:15px">دریافت‌ها (${Utils.toPersianDigits(list.length)})</h2>
        <button class="btn" onclick="Finance.openReceiptForm()">+ دریافت</button>
      </div>
      ${list.length === 0
        ? `<div class="empty-state"><div class="icon">💰</div><p>دریافتی ثبت نشده</p></div>`
        : list.map(r => {
            const p = data.parties.find(x => x.id === r.party_id);
            const a = data.accounts.find(x => x.id === r.account_id);
            return `
              <div class="card" style="border-right:4px solid var(--success)">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div>
                    <div style="font-weight:600">${p?.name || '—'}</div>
                    <div style="font-size:12px;color:var(--text-secondary)">
                      ${a?.name || '—'} · ${Utils.displayDate(r.date)}
                    </div>
                  </div>
                  <div style="text-align:left">
                    <div style="font-weight:700;color:var(--success)">${Utils.formatNumber(r.amount)}</div>
                    <div style="font-size:11px;color:var(--text-secondary)">تومان</div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;margin-top:8px">
                  <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="Finance.openReceiptForm('${r.id}')">✏️ ویرایش</button>
                  <button class="btn btn-danger" style="padding:4px 10px;font-size:12px" onclick="Finance.deleteItem('receipts','${r.id}')">حذف</button>
                </div>
              </div>
            `;
          }).join('')}
    `;
  },

  openReceiptForm(id = null) {
    const data = DB.load();
    const item = id ? data.receipts.find(x => x.id === id) : null;
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);
    const accounts = data.accounts.filter(a => !a.deleted_at && a.is_active !== false);
    if (parties.length === 0 || accounts.length === 0) {
      Utils.toast('اول طرف حساب و حساب بساز', 'error');
      return;
    }

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'finance-modal';
    modal.innerHTML = `
      <div class="modal" onclick="event.stopPropagation()">
        <div style="background:var(--success);color:#fff;margin:-20px -20px 16px;padding:16px 20px;border-radius:12px 12px 0 0;display:flex;justify-content:space-between;align-items:center">
          <h2 style="margin:0;font-size:17px">${item ? 'ویرایش' : 'جدید'} دریافت</h2>
          <button class="modal-close" style="color:#fff" onclick="Finance.closeModal()">×</button>
        </div>
        <div class="form-group">
          <label>طرف حساب *</label>
          <select id="fin-party">
            <option value="">— انتخاب —</option>
            ${parties.map(p => `<option value="${p.id}" ${item?.party_id === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>حساب *</label>
          <select id="fin-account">
            ${accounts.map(a => `<option value="${a.id}" ${item?.account_id === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>مبلغ (تومان) *</label>
          <input id="fin-amount" inputmode="numeric" value="${item?.amount ? Utils.formatNumber(item.amount) : ''}" placeholder="۰">
        </div>
        <div class="form-group">
          <label>تاریخ *</label>
          <input id="fin-date" value="${item?.date || Utils.today()}" style="direction:ltr;text-align:right">
        </div>
        <div class="form-group">
          <label>یادداشت</label>
          <textarea id="fin-note" rows="2">${item?.note || ''}</textarea>
        </div>
        <button class="btn btn-block" onclick="Finance.saveReceipt('${item?.id || ''}')">ذخیره</button>
      </div>
    `;
    modal.onclick = () => Finance.closeModal();
    document.getElementById('modal-root').appendChild(modal);
    setTimeout(() => document.getElementById('fin-amount')?.focus(), 100);
  },

  saveReceipt(id) {
    const data = DB.load();
    const party_id = document.getElementById('fin-party').value;
    const account_id = document.getElementById('fin-account').value;
    const amount = Utils.parseNumber(document.getElementById('fin-amount').value);
    const date = document.getElementById('fin-date').value.trim();
    const note = document.getElementById('fin-note').value.trim();

    if (!party_id) { Utils.toast('طرف حساب را انتخاب کن', 'error'); return; }
    if (!account_id) { Utils.toast('حساب را انتخاب کن', 'error'); return; }
    if (!amount || amount <= 0) { Utils.toast('مبلغ را وارد کن', 'error'); return; }
    if (!date) { Utils.toast('تاریخ الزامی است', 'error'); return; }

    if (id) {
      const r = data.receipts.find(x => x.id === id);
      Object.assign(r, { party_id, account_id, amount, date, note });
    } else {
      data.receipts.push({
        id: Utils.uid(), party_id, account_id, amount, date, note,
        created_at: new Date().toISOString()
      });
    }
    DB.save(data);
    this.closeModal();
    Utils.toast(id ? 'ویرایش شد' : 'ثبت شد', 'success');
    App.reload();
  },

  // ─────────────────────────────────────────────
  // پرداخت‌ها
  // ─────────────────────────────────────────────
  _renderPayments(data) {
    const list = data.payments.filter(p => !p.deleted_at)
      .sort((a, b) => b.date.localeCompare(a.date));
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="font-size:15px">پرداخت‌ها (${Utils.toPersianDigits(list.length)})</h2>
        <button class="btn" onclick="Finance.openPaymentForm()">+ پرداخت</button>
      </div>
      ${list.length === 0
        ? `<div class="empty-state"><div class="icon">💸</div><p>پرداختی ثبت نشده</p></div>`
        : list.map(p => {
            const party = data.parties.find(x => x.id === p.party_id);
            const a = data.accounts.find(x => x.id === p.account_id);
            return `
              <div class="card" style="border-right:4px solid var(--error)">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div>
                    <div style="font-weight:600">${party?.name || '—'}</div>
                    <div style="font-size:12px;color:var(--text-secondary)">
                      ${a?.name || '—'} · ${Utils.displayDate(p.date)}
                    </div>
                  </div>
                  <div style="text-align:left">
                    <div style="font-weight:700;color:var(--error)">${Utils.formatNumber(p.amount)}</div>
                    <div style="font-size:11px;color:var(--text-secondary)">تومان</div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;margin-top:8px">
                  <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="Finance.openPaymentForm('${p.id}')">✏️ ویرایش</button>
                  <button class="btn btn-danger" style="padding:4px 10px;font-size:12px" onclick="Finance.deleteItem('payments','${p.id}')">حذف</button>
                </div>
              </div>
            `;
          }).join('')}
    `;
  },

  openPaymentForm(id = null) {
    const data = DB.load();
    const item = id ? data.payments.find(x => x.id === id) : null;
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);
    const accounts = data.accounts.filter(a => !a.deleted_at && a.is_active !== false);
    if (parties.length === 0 || accounts.length === 0) {
      Utils.toast('اول طرف حساب و حساب بساز', 'error');
      return;
    }

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'finance-modal';
    modal.innerHTML = `
      <div class="modal" onclick="event.stopPropagation()">
        <div style="background:var(--error);color:#fff;margin:-20px -20px 16px;padding:16px 20px;border-radius:12px 12px 0 0;display:flex;justify-content:space-between;align-items:center">
          <h2 style="margin:0;font-size:17px">${item ? 'ویرایش' : 'جدید'} پرداخت</h2>
          <button class="modal-close" style="color:#fff" onclick="Finance.closeModal()">×</button>
        </div>
        <div class="form-group">
          <label>طرف حساب *</label>
          <select id="fin-party">
            <option value="">— انتخاب —</option>
            ${parties.map(p => `<option value="${p.id}" ${item?.party_id === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>حساب *</label>
          <select id="fin-account">
            ${accounts.map(a => `<option value="${a.id}" ${item?.account_id === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>مبلغ (تومان) *</label>
          <input id="fin-amount" inputmode="numeric" value="${item?.amount ? Utils.formatNumber(item.amount) : ''}" placeholder="۰">
        </div>
        <div class="form-group">
          <label>تاریخ *</label>
          <input id="fin-date" value="${item?.date || Utils.today()}" style="direction:ltr;text-align:right">
        </div>
        <div class="form-group">
          <label>یادداشت</label>
          <textarea id="fin-note" rows="2">${item?.note || ''}</textarea>
        </div>
        <button class="btn btn-block" onclick="Finance.savePayment('${item?.id || ''}')">ذخیره</button>
      </div>
    `;
    modal.onclick = () => Finance.closeModal();
    document.getElementById('modal-root').appendChild(modal);
    setTimeout(() => document.getElementById('fin-amount')?.focus(), 100);
  },

  savePayment(id) {
    const data = DB.load();
    const party_id = document.getElementById('fin-party').value;
    const account_id = document.getElementById('fin-account').value;
    const amount = Utils.parseNumber(document.getElementById('fin-amount').value);
    const date = document.getElementById('fin-date').value.trim();
    const note = document.getElementById('fin-note').value.trim();

    if (!party_id) { Utils.toast('طرف حساب را انتخاب کن', 'error'); return; }
    if (!account_id) { Utils.toast('حساب را انتخاب کن', 'error'); return; }
    if (!amount || amount <= 0) { Utils.toast('مبلغ را وارد کن', 'error'); return; }
    if (!date) { Utils.toast('تاریخ الزامی است', 'error'); return; }

    if (id) {
      const p = data.payments.find(x => x.id === id);
      Object.assign(p, { party_id, account_id, amount, date, note });
    } else {
      data.payments.push({
        id: Utils.uid(), party_id, account_id, amount, date, note,
        created_at: new Date().toISOString()
      });
    }
    DB.save(data);
    this.closeModal();
    Utils.toast(id ? 'ویرایش شد' : 'ثبت شد', 'success');
    App.reload();
  },

  // ─────────────────────────────────────────────
  // چک‌ها
  // ─────────────────────────────────────────────
  _renderCheques(data) {
    const list = data.cheques.filter(c => !c.deleted_at)
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
    const statusLabels = { open: 'در جریان', collected: 'وصول', bounced: 'برگشتی', cancelled: 'باطل' };
    const statusColors = { open: 'var(--warning)', collected: 'var(--success)', bounced: 'var(--error)', cancelled: 'var(--text-secondary)' };

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="font-size:15px">چک‌ها (${Utils.toPersianDigits(list.length)})</h2>
        <button class="btn" onclick="Finance.openChequeForm()">+ چک</button>
      </div>
      ${list.length === 0
        ? `<div class="empty-state"><div class="icon">📄</div><p>چکی ثبت نشده</p></div>`
        : list.map(c => {
            const p = data.parties.find(x => x.id === c.party_id);
            const bank = data.banks?.find(b => b.id === c.bank_id);
            const dirLabel = c.direction === 'received' ? 'دریافتی' : 'پرداختی';
            const dirColor = c.direction === 'received' ? 'var(--success)' : 'var(--error)';
            return `
              <div class="card" style="border-right:4px solid ${statusColors[c.status]}">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div>
                    <div style="font-weight:600">
                      ${dirLabel} · ${p?.name || '—'}
                    </div>
                    <div style="font-size:12px;color:var(--text-secondary)">
                      سررسید: ${Utils.displayDate(c.due_date)}
                      ${bank ? ` · ${bank.name}` : ''}
                    </div>
                    <div style="font-size:11px;color:${statusColors[c.status]};margin-top:2px">
                      ${statusLabels[c.status]}
                    </div>
                  </div>
                  <div style="text-align:left">
                    <div style="font-weight:700;color:${dirColor}">${Utils.formatNumber(c.amount)}</div>
                    <div style="font-size:11px;color:var(--text-secondary)">تومان</div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
                  ${c.status === 'open' ? `
                    <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="Finance.changeChequeStatus('${c.id}','collected')">✅ وصول</button>
                    <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="Finance.changeChequeStatus('${c.id}','bounced')">↩️ برگشتی</button>
                    <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="Finance.changeChequeStatus('${c.id}','cancelled')">❌ باطل</button>
                  ` : ''}
                  <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="Finance.openChequeForm('${c.id}')">✏️ ویرایش</button>
                  <button class="btn btn-danger" style="padding:4px 10px;font-size:12px" onclick="Finance.deleteItem('cheques','${c.id}')">حذف</button>
                </div>
              </div>
            `;
          }).join('')}
    `;
  },

  openChequeForm(id = null) {
    const data = DB.load();
    const item = id ? data.cheques.find(x => x.id === id) : null;
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);
    const accounts = data.accounts.filter(a => !a.deleted_at && a.is_active !== false);
    if (parties.length === 0) {
      Utils.toast('اول طرف حساب بساز', 'error');
      return;
    }

    const banks = [
      'بانک ملی', 'بانک ملت', 'بانک صادرات', 'بانک تجارت', 'بانک سپه',
      'بانک پاسارگاد', 'بانک پارسیان', 'بانک سامان', 'بانک اقتصاد نوین',
      'بانک کشاورزی', 'بانک مسکن', 'بانک رفاه', 'بانک شهر', 'بانک آینده',
      'بانک سینا', 'بانک گردشگری', 'بانک دی', 'پست بانک'
    ];

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'finance-modal';
    modal.innerHTML = `
      <div class="modal" onclick="event.stopPropagation()">
        <div style="background:var(--primary);color:#fff;margin:-20px -20px 16px;padding:16px 20px;border-radius:12px 12px 0 0;display:flex;justify-content:space-between;align-items:center">
          <h2 style="margin:0;font-size:17px">${item ? 'ویرایش' : 'جدید'} چک</h2>
          <button class="modal-close" style="color:#fff" onclick="Finance.closeModal()">×</button>
        </div>
        <div class="form-group">
          <label>جهت *</label>
          <select id="ch-direction">
            <option value="received" ${item?.direction === 'received' ? 'selected' : ''}>دریافتی</option>
            <option value="paid" ${item?.direction === 'paid' ? 'selected' : ''}>پرداختی</option>
          </select>
        </div>
        <div class="form-group">
          <label>طرف حساب *</label>
          <select id="ch-party">
            <option value="">— انتخاب —</option>
            ${parties.map(p => `<option value="${p.id}" ${item?.party_id === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>حساب بانکی ما *</label>
          <select id="ch-account">
            ${accounts.map(a => `<option value="${a.id}" ${item?.account_id === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>بانک صادرکننده</label>
          <select id="ch-bank">
            <option value="">—</option>
            ${banks.map(b => `<option value="${b}" ${item?.bank_name === b ? 'selected' : ''}>${b}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>شماره چک</label>
          <input id="ch-number" value="${item?.cheque_number || ''}" style="direction:ltr;text-align:right">
        </div>
        <div class="form-group">
          <label>مبلغ (تومان) *</label>
          <input id="ch-amount" inputmode="numeric" value="${item?.amount ? Utils.formatNumber(item.amount) : ''}" placeholder="۰">
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div class="form-group">
            <label>تاریخ صدور</label>
            <input id="ch-issue" value="${item?.issue_date || Utils.today()}" style="direction:ltr;text-align:right">
          </div>
          <div class="form-group">
            <label>تاریخ سررسید *</label>
            <input id="ch-due" value="${item?.due_date || Utils.today()}" style="direction:ltr;text-align:right">
          </div>
        </div>
        <div class="form-group">
          <label>یادداشت</label>
          <textarea id="ch-note" rows="2">${item?.note || ''}</textarea>
        </div>
        <button class="btn btn-block" onclick="Finance.saveCheque('${item?.id || ''}')">ذخیره</button>
      </div>
    `;
    modal.onclick = () => Finance.closeModal();
    document.getElementById('modal-root').appendChild(modal);
    setTimeout(() => document.getElementById('ch-amount')?.focus(), 100);
  },

  saveCheque(id) {
    const data = DB.load();
    const direction = document.getElementById('ch-direction').value;
    const party_id = document.getElementById('ch-party').value;
    const account_id = document.getElementById('ch-account').value;
    const bank_name = document.getElementById('ch-bank').value;
    const cheque_number = document.getElementById('ch-number').value.trim();
    const amount = Utils.parseNumber(document.getElementById('ch-amount').value);
    const issue_date = document.getElementById('ch-issue').value.trim();
    const due_date = document.getElementById('ch-due').value.trim();
    const note = document.getElementById('ch-note').value.trim();

    if (!party_id) { Utils.toast('طرف حساب را انتخاب کن', 'error'); return; }
    if (!account_id) { Utils.toast('حساب بانکی را انتخاب کن', 'error'); return; }
    if (!amount || amount <= 0) { Utils.toast('مبلغ را وارد کن', 'error'); return; }
    if (!due_date) { Utils.toast('تاریخ سررسید الزامی است', 'error'); return; }

    if (id) {
      const c = data.cheques.find(x => x.id === id);
      Object.assign(c, {
        direction, party_id, account_id, bank_name, cheque_number,
        amount, issue_date, due_date, note,
        updated_at: new Date().toISOString()
      });
    } else {
      data.cheques.push({
        id: Utils.uid(),
        direction, party_id, account_id, bank_name, cheque_number,
        amount, issue_date, due_date, note,
        status: 'open',
        collected_date: null,
        created_at: new Date().toISOString()
      });
    }
    DB.save(data);
    this.closeModal();
    Utils.toast(id ? 'ویرایش شد' : 'ثبت شد', 'success');
    App.reload();
  },

  changeChequeStatus(id, status) {
    const data = DB.load();
    const c = data.cheques.find(x => x.id === id);
    if (!c) return;
    c.status = status;
    c.updated_at = new Date().toISOString();
    if (status === 'collected') c.collected_date = Utils.today();
    DB.save(data);
    Utils.toast('وضعیت تغییر کرد', 'success');
    App.reload();
  },

  // ─────────────────────────────────────────────
  // تخفیف‌ها
  // ─────────────────────────────────────────────
  _renderDiscounts(data) {
    const list = data.discounts.filter(d => !d.deleted_at)
      .sort((a, b) => b.date.localeCompare(a.date));
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="font-size:15px">تخفیف‌ها (${Utils.toPersianDigits(list.length)})</h2>
        <button class="btn" onclick="Finance.openDiscountForm()">+ تخفیف</button>
      </div>
      ${list.length === 0
        ? `<div class="empty-state"><div class="icon">🏷️</div><p>تخفیفی ثبت نشده</p></div>`
        : list.map(d => {
            const p = data.parties.find(x => x.id === d.party_id);
            const dirLabel = d.direction === 'to_customer' ? 'به مشتری' : 'از تأمین‌کننده';
            return `
              <div class="card" style="border-right:4px solid var(--accent)">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div>
                    <div style="font-weight:600">${p?.name || '—'}</div>
                    <div style="font-size:12px;color:var(--text-secondary)">${dirLabel} · ${Utils.displayDate(d.date)}</div>
                  </div>
                  <div style="text-align:left">
                    <div style="font-weight:700">${Utils.formatNumber(d.amount)}</div>
                    <div style="font-size:11px;color:var(--text-secondary)">تومان</div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;margin-top:8px">
                  <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="Finance.openDiscountForm('${d.id}')">✏️ ویرایش</button>
                  <button class="btn btn-danger" style="padding:4px 10px;font-size:12px" onclick="Finance.deleteItem('discounts','${d.id}')">حذف</button>
                </div>
              </div>
            `;
          }).join('')}
    `;
  },

  openDiscountForm(id = null) {
    const data = DB.load();
    const item = id ? data.discounts.find(x => x.id === id) : null;
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);
    if (parties.length === 0) { Utils.toast('اول طرف حساب بساز', 'error'); return; }

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'finance-modal';
    modal.innerHTML = `
      <div class="modal" onclick="event.stopPropagation()">
        <div style="background:var(--accent);color:#fff;margin:-20px -20px 16px;padding:16px 20px;border-radius:12px 12px 0 0;display:flex;justify-content:space-between;align-items:center">
          <h2 style="margin:0;font-size:17px">${item ? 'ویرایش' : 'جدید'} تخفیف</h2>
          <button class="modal-close" style="color:#fff" onclick="Finance.closeModal()">×</button>
        </div>
        <div class="form-group">
          <label>طرف حساب *</label>
          <select id="dis-party">
            <option value="">— انتخاب —</option>
            ${parties.map(p => `<option value="${p.id}" ${item?.party_id === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>جهت *</label>
          <select id="dis-direction">
            <option value="to_customer" ${item?.direction === 'to_customer' ? 'selected' : ''}>به مشتری (کاهش بدهی مشتری)</option>
            <option value="from_supplier" ${item?.direction === 'from_supplier' ? 'selected' : ''}>از تأمین‌کننده (کاهش بدهی ما)</option>
          </select>
        </div>
        <div class="form-group">
          <label>مبلغ (تومان) *</label>
          <input id="dis-amount" inputmode="numeric" value="${item?.amount ? Utils.formatNumber(item.amount) : ''}" placeholder="۰">
        </div>
        <div class="form-group">
          <label>تاریخ *</label>
          <input id="dis-date" value="${item?.date || Utils.today()}" style="direction:ltr;text-align:right">
        </div>
        <div class="form-group">
          <label>یادداشت</label>
          <textarea id="dis-note" rows="2">${item?.note || ''}</textarea>
        </div>
        <button class="btn btn-block" onclick="Finance.saveDiscount('${item?.id || ''}')">ذخیره</button>
      </div>
    `;
    modal.onclick = () => Finance.closeModal();
    document.getElementById('modal-root').appendChild(modal);
    setTimeout(() => document.getElementById('dis-amount')?.focus(), 100);
  },

  saveDiscount(id) {
    const data = DB.load();
    const party_id = document.getElementById('dis-party').value;
    const direction = document.getElementById('dis-direction').value;
    const amount = Utils.parseNumber(document.getElementById('dis-amount').value);
    const date = document.getElementById('dis-date').value.trim();
    const note = document.getElementById('dis-note').value.trim();

    if (!party_id) { Utils.toast('طرف حساب را انتخاب کن', 'error'); return; }
    if (!amount || amount <= 0) { Utils.toast('مبلغ را وارد کن', 'error'); return; }
    if (!date) { Utils.toast('تاریخ الزامی است', 'error'); return; }

    if (id) {
      const d = data.discounts.find(x => x.id === id);
      Object.assign(d, { party_id, direction, amount, date, note });
    } else {
      data.discounts.push({
        id: Utils.uid(), party_id, direction, amount, date, note,
        created_at: new Date().toISOString()
      });
    }
    DB.save(data);
    this.closeModal();
    Utils.toast(id ? 'ویرایش شد' : 'ثبت شد', 'success');
    App.reload();
  },

  // ─────────────────────────────────────────────
  // هزینه‌ها
  // ─────────────────────────────────────────────
  _renderExpenses(data) {
    const list = data.expenses.filter(e => !e.deleted_at)
      .sort((a, b) => b.date.localeCompare(a.date));
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="font-size:15px">هزینه‌ها (${Utils.toPersianDigits(list.length)})</h2>
        <button class="btn" onclick="Finance.openExpenseForm()">+ هزینه</button>
      </div>
      ${list.length === 0
        ? `<div class="empty-state"><div class="icon">🧾</div><p>هزینه‌ای ثبت نشده</p></div>`
        : list.map(e => {
            const a = data.accounts.find(x => x.id === e.account_id);
            return `
              <div class="card" style="border-right:4px solid var(--error)">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div>
                    <div style="font-weight:600">${e.category || 'هزینه'}</div>
                    <div style="font-size:12px;color:var(--text-secondary)">
                      ${a?.name || '—'} · ${Utils.displayDate(e.date)}
                    </div>
                  </div>
                  <div style="text-align:left">
                    <div style="font-weight:700;color:var(--error)">${Utils.formatNumber(e.amount)}</div>
                    <div style="font-size:11px;color:var(--text-secondary)">تومان</div>
                  </div>
                </div>
                ${e.note ? `<div style="font-size:12px;color:var(--text-secondary);margin-top:6px">${e.note}</div>` : ''}
                <div style="display:flex;gap:6px;margin-top:8px">
                  <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="Finance.openExpenseForm('${e.id}')">✏️ ویرایش</button>
                  <button class="btn btn-danger" style="padding:4px 10px;font-size:12px" onclick="Finance.deleteItem('expenses','${e.id}')">حذف</button>
                </div>
              </div>
            `;
          }).join('')}
    `;
  },

  openExpenseForm(id = null) {
    const data = DB.load();
    const item = id ? data.expenses.find(x => x.id === id) : null;
    const accounts = data.accounts.filter(a => !a.deleted_at && a.is_active !== false);
    if (accounts.length === 0) { Utils.toast('اول حساب بساز', 'error'); return; }

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'finance-modal';
    modal.innerHTML = `
      <div class="modal" onclick="event.stopPropagation()">
        <div style="background:var(--error);color:#fff;margin:-20px -20px 16px;padding:16px 20px;border-radius:12px 12px 0 0;display:flex;justify-content:space-between;align-items:center">
          <h2 style="margin:0;font-size:17px">${item ? 'ویرایش' : 'جدید'} هزینه</h2>
          <button class="modal-close" style="color:#fff" onclick="Finance.closeModal()">×</button>
        </div>
        <div class="form-group">
          <label>حساب *</label>
          <select id="exp-account">
            ${accounts.map(a => `<option value="${a.id}" ${item?.account_id === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>دسته‌بندی</label>
          <input id="exp-category" value="${item?.category || ''}" placeholder="مثلاً اجاره، حقوق، آب و برق">
        </div>
        <div class="form-group">
          <label>مبلغ (تومان) *</label>
          <input id="exp-amount" inputmode="numeric" value="${item?.amount ? Utils.formatNumber(item.amount) : ''}" placeholder="۰">
        </div>
        <div class="form-group">
          <label>تاریخ *</label>
          <input id="exp-date" value="${item?.date || Utils.today()}" style="direction:ltr;text-align:right">
        </div>
        <div class="form-group">
          <label>یادداشت</label>
          <textarea id="exp-note" rows="2">${item?.note || ''}</textarea>
        </div>
        <button class="btn btn-block" onclick="Finance.saveExpense('${item?.id || ''}')">ذخیره</button>
      </div>
    `;
    modal.onclick = () => Finance.closeModal();
    document.getElementById('modal-root').appendChild(modal);
    setTimeout(() => document.getElementById('exp-amount')?.focus(), 100);
  },

  saveExpense(id) {
    const data = DB.load();
    const account_id = document.getElementById('exp-account').value;
    const category = document.getElementById('exp-category').value.trim();
    const amount = Utils.parseNumber(document.getElementById('exp-amount').value);
    const date = document.getElementById('exp-date').value.trim();
    const note = document.getElementById('exp-note').value.trim();

    if (!account_id) { Utils.toast('حساب را انتخاب کن', 'error'); return; }
    if (!amount || amount <= 0) { Utils.toast('مبلغ را وارد کن', 'error'); return; }
    if (!date) { Utils.toast('تاریخ الزامی است', 'error'); return; }

    if (id) {
      const e = data.expenses.find(x => x.id === id);
      Object.assign(e, { account_id, category, amount, date, note });
    } else {
      data.expenses.push({
        id: Utils.uid(), account_id, category, amount, date, note,
        created_at: new Date().toISOString()
      });
    }
    DB.save(data);
    this.closeModal();
    Utils.toast(id ? 'ویرایش شد' : 'ثبت شد', 'success');
    App.reload();
  },

  // ─────────────────────────────────────────────
  // درآمد متفرقه
  // ─────────────────────────────────────────────
  _renderOtherIncomes(data) {
    const list = data.other_incomes.filter(o => !o.deleted_at)
      .sort((a, b) => b.date.localeCompare(a.date));
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="font-size:15px">درآمد متفرقه (${Utils.toPersianDigits(list.length)})</h2>
        <button class="btn" onclick="Finance.openOtherIncomeForm()">+ درآمد</button>
      </div>
      ${list.length === 0
        ? `<div class="empty-state"><div class="icon">💵</div><p>درآمدی ثبت نشده</p></div>`
        : list.map(o => {
            const a = data.accounts.find(x => x.id === o.account_id);
            return `
              <div class="card" style="border-right:4px solid var(--info)">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div>
                    <div style="font-weight:600">${o.note || 'درآمد'}</div>
                    <div style="font-size:12px;color:var(--text-secondary)">
                      ${a?.name || '—'} · ${Utils.displayDate(o.date)}
                    </div>
                  </div>
                  <div style="text-align:left">
                    <div style="font-weight:700;color:var(--success)">${Utils.formatNumber(o.amount)}</div>
                    <div style="font-size:11px;color:var(--text-secondary)">تومان</div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;margin-top:8px">
                  <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="Finance.openOtherIncomeForm('${o.id}')">✏️ ویرایش</button>
                  <button class="btn btn-danger" style="padding:4px 10px;font-size:12px" onclick="Finance.deleteItem('other_incomes','${o.id}')">حذف</button>
                </div>
              </div>
            `;
          }).join('')}
    `;
  },

  openOtherIncomeForm(id = null) {
    const data = DB.load();
    const item = id ? data.other_incomes.find(x => x.id === id) : null;
    const accounts = data.accounts.filter(a => !a.deleted_at && a.is_active !== false);
    if (accounts.length === 0) { Utils.toast('اول حساب بساز', 'error'); return; }

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'finance-modal';
    modal.innerHTML = `
      <div class="modal" onclick="event.stopPropagation()">
        <div style="background:var(--info);color:#fff;margin:-20px -20px 16px;padding:16px 20px;border-radius:12px 12px 0 0;display:flex;justify-content:space-between;align-items:center">
          <h2 style="margin:0;font-size:17px">${item ? 'ویرایش' : 'جدید'} درآمد متفرقه</h2>
          <button class="modal-close" style="color:#fff" onclick="Finance.closeModal()">×</button>
        </div>
        <div class="form-group">
          <label>حساب *</label>
          <select id="oi-account">
            ${accounts.map(a => `<option value="${a.id}" ${item?.account_id === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>مبلغ (تومان) *</label>
          <input id="oi-amount" inputmode="numeric" value="${item?.amount ? Utils.formatNumber(item.amount) : ''}" placeholder="۰">
        </div>
        <div class="form-group">
          <label>تاریخ *</label>
          <input id="oi-date" value="${item?.date || Utils.today()}" style="direction:ltr;text-align:right">
        </div>
        <div class="form-group">
          <label>توضیح</label>
          <textarea id="oi-note" rows="2">${item?.note || ''}</textarea>
        </div>
        <button class="btn btn-block" onclick="Finance.saveOtherIncome('${item?.id || ''}')">ذخیره</button>
      </div>
    `;
    modal.onclick = () => Finance.closeModal();
    document.getElementById('modal-root').appendChild(modal);
    setTimeout(() => document.getElementById('oi-amount')?.focus(), 100);
  },

  saveOtherIncome(id) {
    const data = DB.load();
    const account_id = document.getElementById('oi-account').value;
    const amount = Utils.parseNumber(document.getElementById('oi-amount').value);
    const date = document.getElementById('oi-date').value.trim();
    const note = document.getElementById('oi-note').value.trim();

    if (!account_id) { Utils.toast('حساب را انتخاب کن', 'error'); return; }
    if (!amount || amount <= 0) { Utils.toast('مبلغ را وارد کن', 'error'); return; }
    if (!date) { Utils.toast('تاریخ الزامی است', 'error'); return; }

    if (id) {
      const o = data.other_incomes.find(x => x.id === id);
      Object.assign(o, { account_id, amount, date, note });
    } else {
      data.other_incomes.push({
        id: Utils.uid(), account_id, amount, date, note,
        created_at: new Date().toISOString()
      });
    }
    DB.save(data);
    this.closeModal();
    Utils.toast(id ? 'ویرایش شد' : 'ثبت شد', 'success');
    App.reload();
  },

  // ─────────────────────────────────────────────
  // انتقال بین حساب‌ها
  // ─────────────────────────────────────────────
  _renderTransfers(data) {
    const list = data.transfers.filter(t => !t.deleted_at)
      .sort((a, b) => b.date.localeCompare(a.date));
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="font-size:15px">انتقال‌ها (${Utils.toPersianDigits(list.length)})</h2>
        <button class="btn" onclick="Finance.openTransferForm()">+ انتقال</button>
      </div>
      ${list.length === 0
        ? `<div class="empty-state"><div class="icon">🔄</div><p>انتقالی ثبت نشده</p></div>`
        : list.map(t => {
            const from = data.accounts.find(x => x.id === t.from_account);
            const to = data.accounts.find(x => x.id === t.to_account);
            return `
              <div class="card" style="border-right:4px solid var(--primary)">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div>
                    <div style="font-weight:600">${from?.name || '—'} ← ${to?.name || '—'}</div>
                    <div style="font-size:12px;color:var(--text-secondary)">${Utils.displayDate(t.date)}</div>
                  </div>
                  <div style="text-align:left">
                    <div style="font-weight:700">${Utils.formatNumber(t.amount)}</div>
                    <div style="font-size:11px;color:var(--text-secondary)">تومان</div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;margin-top:8px">
                  <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="Finance.openTransferForm('${t.id}')">✏️ ویرایش</button>
                  <button class="btn btn-danger" style="padding:4px 10px;font-size:12px" onclick="Finance.deleteItem('transfers','${t.id}')">حذف</button>
                </div>
              </div>
            `;
          }).join('')}
    `;
  },

  openTransferForm(id = null) {
    const data = DB.load();
    const item = id ? data.transfers.find(x => x.id === id) : null;
    const accounts = data.accounts.filter(a => !a.deleted_at && a.is_active !== false);
    if (accounts.length < 2) { Utils.toast('حداقل دو حساب لازم است', 'error'); return; }

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'finance-modal';
    modal.innerHTML = `
      <div class="modal" onclick="event.stopPropagation()">
        <div style="background:var(--primary);color:#fff;margin:-20px -20px 16px;padding:16px 20px;border-radius:12px 12px 0 0;display:flex;justify-content:space-between;align-items:center">
          <h2 style="margin:0;font-size:17px">${item ? 'ویرایش' : 'جدید'} انتقال</h2>
          <button class="modal-close" style="color:#fff" onclick="Finance.closeModal()">×</button>
        </div>
        <div class="form-group">
          <label>از حساب *</label>
          <select id="tr-from">
            ${accounts.map(a => `<option value="${a.id}" ${item?.from_account === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>به حساب *</label>
          <select id="tr-to">
            ${accounts.map(a => `<option value="${a.id}" ${item?.to_account === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>مبلغ (تومان) *</label>
          <input id="tr-amount" inputmode="numeric" value="${item?.amount ? Utils.formatNumber(item.amount) : ''}" placeholder="۰">
        </div>
        <div class="form-group">
          <label>تاریخ *</label>
          <input id="tr-date" value="${item?.date || Utils.today()}" style="direction:ltr;text-align:right">
        </div>
        <div class="form-group">
          <label>یادداشت</label>
          <textarea id="tr-note" rows="2">${item?.note || ''}</textarea>
        </div>
        <button class="btn btn-block" onclick="Finance.saveTransfer('${item?.id || ''}')">ذخیره</button>
      </div>
    `;
    modal.onclick = () => Finance.closeModal();
    document.getElementById('modal-root').appendChild(modal);
    setTimeout(() => document.getElementById('tr-amount')?.focus(), 100);
  },

  saveTransfer(id) {
    const data = DB.load();
    const from_account = document.getElementById('tr-from').value;
    const to_account = document.getElementById('tr-to').value;
    const amount = Utils.parseNumber(document.getElementById('tr-amount').value);
    const date = document.getElementById('tr-date').value.trim();
    const note = document.getElementById('tr-note').value.trim();

    if (!from_account || !to_account) { Utils.toast('حساب‌ها را انتخاب کن', 'error'); return; }
    if (from_account === to_account) { Utils.toast('حساب مبدأ و مقصد یکی نباشد', 'error'); return; }
    if (!amount || amount <= 0) { Utils.toast('مبلغ را وارد کن', 'error'); return; }
    if (!date) { Utils.toast('تاریخ الزامی است', 'error'); return; }

    if (id) {
      const t = data.transfers.find(x => x.id === id);
      Object.assign(t, { from_account, to_account, amount, date, note });
    } else {
      data.transfers.push({
        id: Utils.uid(), from_account, to_account, amount, date, note,
        created_at: new Date().toISOString()
      });
    }
    DB.save(data);
    this.closeModal();
    Utils.toast(id ? 'ویرایش شد' : 'ثبت شد', 'success');
    App.reload();
  },

  // ─────────────────────────────────────────────
  // حساب‌ها (نمایش موجودی)
  // ─────────────────────────────────────────────
  _renderAccounts(data) {
    const accounts = data.accounts.filter(a => !a.deleted_at);
    return `
      <div style="margin-bottom:12px">
        <h2 style="font-size:15px">حساب‌ها</h2>
      </div>
      ${accounts.map(a => {
        const bal = DB.accountBalance(data, a.id);
        const typeLabel = a.type === 'cash' ? 'صندوق' : 'بانک';
        return `
          <div class="card" style="border-right:4px solid ${a.type === 'cash' ? 'var(--warning)' : 'var(--primary)'}">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div>
                <div style="font-weight:600">${a.name}</div>
                <div style="font-size:12px;color:var(--text-secondary)">${typeLabel}</div>
              </div>
              <div style="text-align:left">
                <div style="font-weight:700;color:${bal >= 0 ? 'var(--success)' : 'var(--error)'}">${Utils.formatNumber(bal)}</div>
                <div style="font-size:11px;color:var(--text-secondary)">تومان</div>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    `;
  },

  deleteItem(table, id) {
    if (!confirm('حذف شود؟')) return;
    const data = DB.load();
    const item = data[table].find(x => x.id === id);
    if (item) {
      item.deleted_at = new Date().toISOString();
      DB.save(data);
      Utils.toast('حذف شد', 'success');
      App.reload();
    }
  },

  closeModal() {
    document.getElementById('finance-modal')?.remove();
  }
};