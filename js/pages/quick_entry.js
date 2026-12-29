const QuickEntry = {
  _rows: [],

  open() {
    const data = DB.load();
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);
    const items = data.items.filter(i => !i.deleted_at);

    if (parties.length === 0) {
      Utils.toast('اول یک طرف حساب بساز', 'error');
      return;
    }
    if (items.length === 0) {
      Utils.toast('اول یک کالا بساز', 'error');
      return;
    }

    this._rows = [{ id: Utils.uid(), party_id: '', item_id: '', quantity: 1, unit_price: 0 }];

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'quick-entry-modal';
    modal.innerHTML = `
      <div class="modal" style="max-height:95vh;padding:0" onclick="event.stopPropagation()">
        <div style="background:#E07A5F;color:#fff;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:10">
          <h2 style="margin:0;font-size:17px">⚡ ثبت سریع خرید</h2>
          <button class="modal-close" style="color:#fff" onclick="QuickEntry.close()">×</button>
        </div>

        <div style="padding:16px 20px">
          <div style="font-size:12px;color:var(--text-secondary);margin-bottom:12px">
            هر ردیف یک فاکتور خرید مستقل می‌سازد. شمارهٔ هر فاکتور خودکار صادر می‌شود.
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
            <div class="form-group" style="margin:0">
              <label>تاریخ</label>
              <input id="qe-date" value="${Utils.today()}" style="direction:ltr;text-align:right;width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:10px;font-family:inherit;font-size:14px">
            </div>
            <div class="form-group" style="margin:0">
              <label>یادداشت (اختیاری)</label>
              <input id="qe-note" placeholder="..." style="width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:10px;font-family:inherit;font-size:14px">
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <label style="font-size:13px;color:var(--text-secondary);font-weight:600">ردیف‌ها</label>
            <button class="btn btn-secondary" style="padding:6px 12px;font-size:12px" onclick="QuickEntry.addRow()">+ ردیف</button>
          </div>
          <div id="qe-rows"></div>
        </div>

        <div class="inv-sticky-bar">
          <div class="total-box">
            <div class="label">جمع کل</div>
            <div class="value" id="qe-total">۰</div>
          </div>
          <button class="btn" style="background:#E07A5F" onclick="QuickEntry.save()">ثبت همه</button>
        </div>
      </div>
    `;
    modal.onclick = () => QuickEntry.close();
    document.getElementById('modal-root').appendChild(modal);

    this._renderAllRows();
    setTimeout(() => this._calcTotal(), 50);
  },

  close() {
    document.getElementById('quick-entry-modal')?.remove();
    this._rows = [];
  },

  addRow() {
    this._rows.push({ id: Utils.uid(), party_id: '', item_id: '', quantity: 1, unit_price: 0 });
    this._renderAllRows();
    this._calcTotal();
  },

  removeRow(rowId) {
    this._rows = this._rows.filter(r => r.id !== rowId);
    if (this._rows.length === 0) {
      this._rows.push({ id: Utils.uid(), party_id: '', item_id: '', quantity: 1, unit_price: 0 });
    }
    this._renderAllRows();
    this._calcTotal();
  },

  _renderAllRows() {
    const container = document.getElementById('qe-rows');
    if (!container) return;
    container.innerHTML = '';
    this._rows.forEach(r => this._renderRow(r));
  },

  _renderRow(row) {
    const data = DB.load();
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);
    const items = data.items.filter(i => !i.deleted_at);

    const container = document.getElementById('qe-rows');
    if (!container) return;

    document.getElementById('qe-row-' + row.id)?.remove();

    const idx = this._rows.findIndex(r => r.id === row.id) + 1;
    const selectedParty = parties.find(p => p.id === row.party_id);
    const selectedItem = items.find(i => i.id === row.item_id);

    let stockBadge = '';
    if (row.item_id) {
      const stock = DB.itemStock(data, row.item_id);
      const cls = stock > 0 ? 'ok' : stock < 0 ? 'low' : 'zero';
      const label = stock > 0 ? 'موجود' : stock < 0 ? 'ناموجود' : 'صفر';
      stockBadge = `<span class="stock-badge ${cls}">${label}: ${Utils.formatNumber(stock)}</span>`;
    }

    const div = document.createElement('div');
    div.id = 'qe-row-' + row.id;
    div.className = 'inv-row-card';
    div.innerHTML = `
      <div class="row-head">
        <span class="row-num">ردیف ${Utils.toPersianDigits(idx)}</span>
        <button class="row-remove" onclick="QuickEntry.removeRow('${row.id}')">×</button>
      </div>

      <div class="row-field">
        <label>طرف حساب *</label>
        <div style="position:relative">
          <input class="qe-party-input" type="text"
            placeholder="تایپ کن..."
            value="${selectedParty?.name || ''}"
            oninput="QuickEntry._onPartyInput('${row.id}', this.value)"
            onfocus="QuickEntry._showPartyList('${row.id}', this.value)"
            style="width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:10px;font-family:inherit;font-size:14px">
          <div id="qe-party-dd-${row.id}" style="display:none;position:absolute;top:100%;right:0;left:0;background:#fff;border:1px solid var(--border);border-radius:10px;max-height:180px;overflow-y:auto;z-index:80;margin-top:4px;box-shadow:0 4px 12px rgba(0,0,0,.1)"></div>
        </div>
      </div>

      <div class="row-field">
        <label>کالا *</label>
        <div style="position:relative">
          <input class="qe-item-input" type="text"
            placeholder="تایپ کن..."
            value="${selectedItem?.name || ''}"
            oninput="QuickEntry._onItemInput('${row.id}', this.value)"
            onfocus="QuickEntry._showItemList('${row.id}', this.value)"
            style="width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:10px;font-family:inherit;font-size:14px">
          <div id="qe-item-dd-${row.id}" style="display:none;position:absolute;top:100%;right:0;left:0;background:#fff;border:1px solid var(--border);border-radius:10px;max-height:180px;overflow-y:auto;z-index:80;margin-top:4px;box-shadow:0 4px 12px rgba(0,0,0,.1)"></div>
        </div>
        ${stockBadge ? `<div style="margin-top:6px">${stockBadge}</div>` : ''}
      </div>

      <div class="row-two">
        <div class="row-field">
          <label>تعداد</label>
          <input class="qe-qty" type="text" inputmode="decimal" value="${row.quantity ? Utils.formatNumber(row.quantity) : ''}" placeholder="۱" oninput="QuickEntry._onQty('${row.id}', this.value)">
        </div>
        <div class="row-field">
          <label>قیمت واحد (تومان)</label>
          <input class="qe-price" type="text" inputmode="numeric" value="${row.unit_price ? Utils.formatNumber(row.unit_price) : ''}" placeholder="۰" oninput="QuickEntry._onPrice('${row.id}', this.value)">
        </div>
      </div>

      <div class="row-line-total">
        <span style="color:var(--text-secondary)">جمع ردیف</span>
        <strong id="qe-row-total-${row.id}">۰</strong>
      </div>
    `;
    container.appendChild(div);

    const line = (row.quantity || 0) * (row.unit_price || 0);
    const totalEl = document.getElementById('qe-row-total-' + row.id);
    if (totalEl) totalEl.textContent = Utils.formatNumber(line);
  },

  _onPartyInput(rowId, val) {
    const row = this._rows.find(r => r.id === rowId);
    if (!row) return;
    const data = DB.load();
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);
    const q = Utils.normalize(val);
    const exact = parties.find(p => Utils.normalize(p.name) === q);
    row.party_id = exact ? exact.id : '';
    this._showPartyList(rowId, val);
  },

  _showPartyList(rowId, query = '') {
    const data = DB.load();
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);
    const q = Utils.normalize(query);
    const filtered = q ? parties.filter(p => Utils.normalize(p.name).includes(q)) : parties;
    const exact = parties.find(p => Utils.normalize(p.name) === q);

    const dd = document.getElementById('qe-party-dd-' + rowId);
    if (!dd) return;

    let html = filtered.map(p => `
      <div style="padding:8px 10px;cursor:pointer;font-size:13px;border-bottom:1px solid var(--border)"
        onclick="QuickEntry._selectParty('${rowId}', '${p.id}', '${p.name.replace(/'/g, "\\'")}')">
        ${p.name}
      </div>
    `).join('');

    if (q && !exact && filtered.length === 0) {
      html = `<div style="padding:10px;font-size:13px">
        <div style="color:var(--text-secondary);margin-bottom:8px">پیدا نشد</div>
        <button class="btn btn-block" style="padding:6px 12px;font-size:13px"
          onclick="QuickEntry._confirmAddParty('${rowId}', '${query.replace(/'/g, "\\'")}')">
          ➕ افزودن «${query}» به عنوان طرف حساب جدید
        </button>
      </div>`;
    }

    dd.innerHTML = html;
    dd.style.display = 'block';
  },

  _confirmAddParty(rowId, name) {
    if (!confirm(`طرف حساب «${name}» وجود ندارد. ثبت شود؟`)) {
      document.getElementById('qe-party-dd-' + rowId).style.display = 'none';
      return;
    }
    const data = DB.load();
    const newId = Utils.uid();
    data.parties.push({
      id: newId, name, phone: '', type: 'both',
      opening_balance: 0, is_active: true,
      created_at: new Date().toISOString()
    });
    DB.save(data);
    const row = this._rows.find(r => r.id === rowId);
    if (row) row.party_id = newId;
    const div = document.getElementById('qe-row-' + rowId);
    const input = div?.querySelector('.qe-party-input');
    if (input) input.value = name;
    document.getElementById('qe-party-dd-' + rowId).style.display = 'none';
    Utils.toast('طرف حساب ثبت شد', 'success');
  },

  _selectParty(rowId, id, name) {
    const row = this._rows.find(r => r.id === rowId);
    if (row) row.party_id = id;
    const div = document.getElementById('qe-row-' + rowId);
    const input = div?.querySelector('.qe-party-input');
    if (input) input.value = name;
    document.getElementById('qe-party-dd-' + rowId).style.display = 'none';
  },

  _onItemInput(rowId, val) {
    const row = this._rows.find(r => r.id === rowId);
    if (!row) return;
    const data = DB.load();
    const items = data.items.filter(i => !i.deleted_at);
    const q = Utils.normalize(val);
    const exact = items.find(i => Utils.normalize(i.name) === q);
    row.item_id = exact ? exact.id : '';
    this._showItemList(rowId, val);
  },

  _showItemList(rowId, query = '') {
    const data = DB.load();
    const items = data.items.filter(i => !i.deleted_at);
    const q = Utils.normalize(query);
    const filtered = q ? items.filter(i => Utils.normalize(i.name).includes(q)) : items;
    const exact = items.find(i => Utils.normalize(i.name) === q);

    const dd = document.getElementById('qe-item-dd-' + rowId);
    if (!dd) return;

    let html = filtered.map(x => {
      const stock = DB.itemStock(data, x.id);
      const color = stock > 0 ? 'var(--success)' : stock < 0 ? 'var(--error)' : 'var(--text-secondary)';
      return `
        <div style="padding:8px 10px;cursor:pointer;font-size:12px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between"
          onclick="QuickEntry._selectItem('${rowId}', '${x.id}', '${x.name.replace(/'/g, "\\'")}')">
          <span>${x.name}</span>
          <span style="color:${color};font-size:11px">موجودی: ${Utils.formatNumber(stock)}</span>
        </div>
      `;
    }).join('');

    if (q && !exact && filtered.length === 0) {
      html = `<div style="padding:10px;font-size:12px">
        <div style="color:var(--text-secondary);margin-bottom:8px">کالایی پیدا نشد</div>
        <button class="btn btn-block" style="padding:6px 12px;font-size:12px"
          onclick="QuickEntry._confirmAddItem('${rowId}', '${query.replace(/'/g, "\\'")}')">
          ➕ افزودن «${query}» به عنوان کالای جدید
        </button>
      </div>`;
    }

    dd.innerHTML = html;
    dd.style.display = 'block';
  },

  _confirmAddItem(rowId, name) {
    if (!confirm(`کالا «${name}» وجود ندارد. ثبت شود؟`)) {
      document.getElementById('qe-item-dd-' + rowId).style.display = 'none';
      return;
    }
    const data = DB.load();
    const newId = Utils.uid();
    data.items.push({
      id: newId, name, unit: '', is_active: true,
      created_at: new Date().toISOString()
    });
    DB.save(data);
    const row = this._rows.find(r => r.id === rowId);
    if (row) row.item_id = newId;
    const div = document.getElementById('qe-row-' + rowId);
    const input = div?.querySelector('.qe-item-input');
    if (input) input.value = name;
    document.getElementById('qe-item-dd-' + rowId).style.display = 'none';
    this._renderRow(row);
    this._calcTotal();
    Utils.toast('کالا ثبت شد', 'success');
  },

  _selectItem(rowId, id, name) {
    const row = this._rows.find(r => r.id === rowId);
    if (!row) return;
    row.item_id = id;
    const div = document.getElementById('qe-row-' + rowId);
    const input = div?.querySelector('.qe-item-input');
    if (input) input.value = name;
    document.getElementById('qe-item-dd-' + rowId).style.display = 'none';
    this._renderRow(row);
    this._calcTotal();
  },

  _onQty(rowId, val) {
    const row = this._rows.find(r => r.id === rowId);
    if (row) row.quantity = Utils.parseNumber(val);
    this._calcTotal();
  },

  _onPrice(rowId, val) {
    const row = this._rows.find(r => r.id === rowId);
    if (row) row.unit_price = Utils.parseNumber(val);
    this._calcTotal();
  },

  _calcTotal() {
    let total = 0;
    this._rows.forEach(r => {
      const line = (r.quantity || 0) * (r.unit_price || 0);
      total += line;
      const el = document.getElementById('qe-row-total-' + r.id);
      if (el) el.textContent = Utils.formatNumber(line);
    });
    const totalEl = document.getElementById('qe-total');
    if (totalEl) totalEl.textContent = Utils.formatNumber(total);
  },

  save() {
    const date = document.getElementById('qe-date').value.trim();
    const note = document.getElementById('qe-note').value.trim();
    if (!date) { Utils.toast('تاریخ الزامی است', 'error'); return; }

    const valid = this._rows.filter(r => r.party_id && r.item_id && r.quantity > 0 && r.unit_price > 0);
    if (valid.length === 0) { Utils.toast('حداقل یک ردیف کامل پر کن', 'error'); return; }

    const data = DB.load();
    const year = date.slice(0, 4);
    const ids = [];

    valid.forEach(r => {
      const num = DB.nextInvoiceNumber(data, 'purchase', year);
      const id = Utils.uid();
      ids.push(id);
      data.invoices.push({
        id,
        type: 'purchase',
        invoice_number: num,
        fiscal_year: year,
        party_id: r.party_id,
        date,
        subtotal: r.quantity * r.unit_price,
        extra_total: 0,
        total: r.quantity * r.unit_price,
        note,
        items: [{
          id: Utils.uid(),
          item_id: r.item_id,
          service_id: null,
          description: '',
          quantity: r.quantity,
          unit_price: r.unit_price,
          line_total: r.quantity * r.unit_price
        }],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      DB.commitInvoiceNumber(data, 'purchase');
    });

    DB.save(data);
    this.close();
    Utils.toast(`${Utils.toPersianDigits(valid.length)} فاکتور خرید ثبت شد`, 'success');
    App.reload();
  }
};