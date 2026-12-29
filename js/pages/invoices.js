const Invoices = {
  filter: 'all',
  _form: null,

  render(data) {
    const list = data.invoices
      .filter(i => !i.deleted_at)
      .filter(i => this.filter === 'all' || i.type === this.filter)
      .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));

    const typeLabels = { sale: 'فروش', purchase: 'خرید', pre_sale: 'پیش‌فاکتور' };
    const typeColors = { sale: '#1E6F5C', purchase: '#E07A5F', pre_sale: '#3B82F6' };

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="font-size:16px">فاکتورها (${Utils.toPersianDigits(list.length)})</h2>
        <div style="display:flex;gap:6px">
          <button class="btn" style="background:#1E6F5C;padding:8px 14px;font-size:13px" onclick="Invoices.openForm('sale')">+ فروش</button>
          <button class="btn" style="background:#E07A5F;padding:8px 14px;font-size:13px" onclick="Invoices.openForm('purchase')">+ خرید</button>
          <button class="btn btn-secondary" style="padding:8px 14px;font-size:13px" onclick="QuickEntry.open()">⚡ ثبت سریع</button>
        </div>
      </div>

      <div style="display:flex;gap:6px;margin-bottom:12px;overflow-x:auto">
        ${['all','sale','purchase','pre_sale'].map(f => `
          <button class="btn ${this.filter === f ? '' : 'btn-secondary'}"
            style="padding:6px 12px;font-size:12px;white-space:nowrap"
            onclick="Invoices.setFilter('${f}')">
            ${f === 'all' ? 'همه' : typeLabels[f]}
          </button>
        `).join('')}
      </div>

      ${list.length === 0
        ? `<div class="empty-state"><div class="icon">🧾</div><p>فاکتوری ثبت نشده</p></div>`
        : list.map(inv => {
            const party = data.parties.find(p => p.id === inv.party_id);
            const color = typeColors[inv.type];
            return `
              <div class="card" style="border-right:4px solid ${color}">
                <div style="cursor:pointer" onclick="Invoices.openForm('${inv.type}', '${inv.id}')">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <div>
                      <div style="font-weight:600;color:${color}">${typeLabels[inv.type]} ${Utils.toPersianDigits(inv.invoice_number)}</div>
                      <div style="font-size:12px;color:var(--text-secondary)">
                        ${party?.name || '—'} · ${Utils.displayDate(inv.date)}
                      </div>
                    </div>
                    <div style="text-align:left">
                      <div style="font-weight:700">${Utils.formatNumber(inv.total)}</div>
                      <div style="font-size:11px;color:var(--text-secondary)">تومان</div>
                    </div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--border)">
                  <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="event.stopPropagation();Invoices.preview('${inv.id}')">👁 پیش‌نمایش</button>
                  <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="event.stopPropagation();Invoices.print('${inv.id}')">🖨️ پرینت</button>
                  <button class="btn btn-secondary" style="padding:4px 10px;font-size:12px" onclick="event.stopPropagation();Invoices.share('${inv.id}')">📤 ارسال</button>
                </div>
              </div>
            `;
          }).join('')
      }
    `;
  },

  setFilter(f) {
    this.filter = f;
    App.reload();
  },

  openForm(type = 'sale', id = null) {
    const data = DB.load();
    const inv = id ? data.invoices.find(x => x.id === id) : null;
    const isEdit = !!inv;
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);

    if (parties.length === 0 && !isEdit) {
      Utils.toast('اول یک طرف حساب بساز', 'error');
      return;
    }

    const nextNum = isEdit ? inv.invoice_number : DB.nextInvoiceNumber(data, type, type);
    const date = inv?.date || Utils.today();

    this._form = {
      type,
      id: inv?.id || null,
      isEdit,
      partyId: inv?.party_id || '',
      date,
      number: nextNum,
      note: inv?.note || '',
      items: isEdit && inv.items
        ? inv.items.map(it => ({
            id: it.id || Utils.uid(),
            kind: it.item_id ? 'item' : 'service',
            ref_id: it.item_id || it.service_id || '',
            quantity: it.quantity,
            unit_price: it.unit_price,
            line_total: it.line_total || it.quantity * it.unit_price
          }))
        : [],
      draft: { kind: 'item', ref_id: '', quantity: 1, unit_price: 0, editing_id: null }
    };

    this._renderForm();
  },

  _renderForm() {
    const f = this._form;
    const typeLabels = { sale: 'فروش', purchase: 'خرید', pre_sale: 'پیش‌فاکتور' };
    const typeColors = { sale: '#1E6F5C', purchase: '#E07A5F', pre_sale: '#3B82F6' };
    const color = typeColors[f.type];
    const data = DB.load();
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);
    const party = f.partyId ? parties.find(p => p.id === f.partyId) : null;

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'invoice-modal';
    modal.innerHTML = `
      <div class="modal" style="max-height:100vh;height:100vh;padding:0;border-radius:0" onclick="event.stopPropagation()">
        <div style="background:${color};color:#fff;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:10">
          <button style="background:transparent;border:none;color:#fff;font-size:20px;cursor:pointer" onclick="Invoices.closeModal()">→</button>
          <h2 style="margin:0;font-size:16px">${f.isEdit ? 'ویرایش' : 'ثبت'} فاکتور ${typeLabels[f.type]}</h2>
          <span style="font-size:18px">؟</span>
        </div>

        <div style="padding:12px 16px 80px">
          <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
            <div style="flex:1;min-width:120px;background:${color}15;border-radius:20px;padding:8px 12px;display:flex;align-items:center;gap:6px">
              <span style="font-size:11px;color:var(--text-secondary)">شماره فاکتور:</span>
              <input id="inv-number" value="${f.number}" style="border:none;background:transparent;font-family:inherit;font-size:13px;font-weight:600;width:60px;text-align:center" oninput="Invoices._form.number=this.value">
              <span style="font-size:12px">✏️</span>
            </div>
            <div style="flex:1;min-width:120px;background:${color}15;border-radius:20px;padding:8px 12px;display:flex;align-items:center;gap:6px">
              <span style="font-size:11px;color:var(--text-secondary)">تاریخ:</span>
              <input id="inv-date" value="${f.date}" style="border:none;background:transparent;font-family:inherit;font-size:13px;font-weight:600;width:90px;text-align:center;direction:ltr" oninput="Invoices._form.date=this.value">
              <span style="font-size:12px">✏️</span>
            </div>
          </div>

          <div style="display:flex;background:var(--surface);border-radius:12px;overflow:hidden;margin-bottom:12px;box-shadow:var(--shadow)">
            <div style="background:${color};color:#fff;padding:12px 6px;writing-mode:vertical-rl;text-orientation:mixed;font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center">فروشنده</div>
            <div style="flex:1;padding:12px">
              <div style="font-size:13px;line-height:1.8">
                ${data.settings.business_name || 'نام کسب‌وکار'}
                <div style="font-size:11px;color:var(--text-secondary)">اطلاعات خود را در بخش تنظیمات وارد کنید</div>
              </div>
            </div>
          </div>

          <div style="display:flex;background:var(--surface);border-radius:12px;overflow:hidden;margin-bottom:12px;box-shadow:var(--shadow)">
            <div style="background:${color};color:#fff;padding:12px 6px;writing-mode:vertical-rl;text-orientation:mixed;font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center">خریدار</div>
            <div style="flex:1;padding:12px;position:relative">
              <div style="display:flex;gap:6px;align-items:center">
                <button style="background:${color};color:#fff;border:none;width:32px;height:32px;border-radius:50%;font-size:16px;cursor:pointer" onclick="Invoices.quickAdd('party')">+</button>
                <button style="background:${color};color:#fff;border:none;width:32px;height:32px;border-radius:50%;font-size:16px;cursor:pointer" onclick="Invoices._focusParty()">🔍</button>
                <div style="flex:1;position:relative">
                  <input id="inv-party-search" type="text"
                    placeholder="خریدار را مشخص کنید"
                    value="${party?.name || ''}"
                    oninput="Invoices._onPartyInput(this.value)"
                    onfocus="Invoices._showPartyList(this.value)"
                    style="width:100%;padding:8px 12px;border:1px solid var(--border);border-radius:10px;font-family:inherit;font-size:13px;text-align:right">
                  <div id="inv-party-dropdown" style="display:none;position:absolute;top:100%;right:0;left:0;background:#fff;border:1px solid var(--border);border-radius:10px;max-height:180px;overflow-y:auto;z-index:70;margin-top:4px;box-shadow:0 4px 12px rgba(0,0,0,.1)"></div>
                </div>
              </div>
              <div id="inv-party-info" style="font-size:11px;color:var(--text-secondary);margin-top:8px;line-height:1.8">
                ${party ? `تلفن: ${party.phone ? Utils.toPersianDigits(party.phone) : 'وارد نشده!'}` : 'آدرس: وارد نشده!<br>تلفن: وارد نشده!'}
              </div>
              <div id="inv-party-balance" style="font-size:11px;margin-top:4px"></div>
            </div>
          </div>

          <div style="background:var(--surface);border-radius:12px;overflow:hidden;margin-bottom:12px;box-shadow:var(--shadow)">
            <div style="display:grid;grid-template-columns:50px 2fr 90px 100px 100px;background:${color};color:#fff;font-size:12px;font-weight:600;text-align:center">
              <div style="padding:8px 4px">رج</div>
              <div style="padding:8px 4px">نام کالا</div>
              <div style="padding:8px 4px">تعداد</div>
              <div style="padding:8px 4px">فی (تومان)</div>
              <div style="padding:8px 4px">قیمت کل</div>
            </div>
            <div id="inv-items-table"></div>
            <div id="inv-table-summary" style="background:${color}10;padding:8px 12px;font-size:13px;display:flex;justify-content:space-between">
              <span>جمع فاکتور:</span>
              <strong id="inv-subtotal">۰</strong>
            </div>
          </div>

          <div style="background:var(--surface);border-radius:12px;padding:12px;margin-bottom:12px;box-shadow:var(--shadow)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <div id="draft-title" style="font-size:12px;color:var(--text-secondary)">افزودن قلم جدید</div>
              <div style="display:flex;gap:4px">
                <button id="btn-kind-item" class="btn" style="padding:4px 10px;font-size:11px;${f.draft.kind === 'item' ? `background:${color}` : 'background:var(--surface);color:var(--text);border:1px solid var(--border)'}" onclick="Invoices._setDraftKind('item')">کالا</button>
                <button id="btn-kind-service" class="btn" style="padding:4px 10px;font-size:11px;${f.draft.kind === 'service' ? `background:${color}` : 'background:var(--surface);color:var(--text);border:1px solid var(--border)'}" onclick="Invoices._setDraftKind('service')">خدمت</button>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 90px 100px auto;gap:6px;align-items:center">
              <div style="position:relative">
                <input id="draft-ref" type="text" placeholder="${f.draft.kind === 'item' ? 'نام کالا...' : 'نام خدمت...'}"
                  value="${this._draftRefName()}"
                  oninput="Invoices._onDraftRefInput(this.value)"
                  onfocus="Invoices._showDraftRefList(this.value)"
                  style="width:100%;padding:8px;border:1px solid var(--border);border-radius:8px;font-family:inherit;font-size:13px">
                <div id="draft-ref-dd" style="display:none;position:absolute;top:100%;right:0;left:0;background:#fff;border:1px solid var(--border);border-radius:8px;max-height:150px;overflow-y:auto;z-index:80;margin-top:2px;box-shadow:0 4px 12px rgba(0,0,0,.1)"></div>
              </div>
              <input id="draft-qty" type="text" inputmode="decimal" value="${f.draft.quantity ? Utils.formatNumber(f.draft.quantity) : ''}" placeholder="تعداد" style="padding:8px;border:1px solid var(--border);border-radius:8px;font-family:inherit;font-size:13px;text-align:center" oninput="Invoices._onDraftQty(this.value)">
              <input id="draft-price" type="text" inputmode="numeric" value="${f.draft.unit_price ? Utils.formatNumber(f.draft.unit_price) : ''}" placeholder="قیمت" style="padding:8px;border:1px solid var(--border);border-radius:8px;font-family:inherit;font-size:13px;text-align:center" oninput="Invoices._onDraftPrice(this.value)">
              <button class="btn" style="background:${color};padding:8px 14px;font-size:13px" onclick="Invoices._commitDraft()">+</button>
            </div>
          </div>

          <div style="background:var(--surface);border-radius:12px;padding:12px;box-shadow:var(--shadow)">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:14px">
              <span>جمع کل فاکتور:</span>
              <strong id="inv-total" style="font-size:16px">۰</strong>
            </div>
            <div style="display:flex;justify-content:space-between;border-top:2px solid var(--border);padding-top:8px;font-size:14px">
              <span>جمع مانده کل:</span>
              <strong id="inv-balance-total" style="font-size:16px;color:${color}">۰</strong>
            </div>
          </div>

          <div class="form-group" style="margin-top:12px">
            <label>یادداشت</label>
            <textarea id="inv-note" rows="2" style="width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:10px;font-family:inherit;font-size:13px" oninput="Invoices._form.note=this.value">${f.note}</textarea>
          </div>
        </div>

        <div style="position:sticky;bottom:0;background:var(--surface);border-top:1px solid var(--border);padding:10px 12px;display:flex;gap:8px;box-shadow:0 -4px 12px rgba(0,0,0,.05)">
          <button class="btn btn-secondary" style="flex:1;font-size:12px;padding:10px 6px" onclick="Invoices.save(true)">🖨️ چاپ و اشتراک</button>
          <button class="btn" style="flex:1;background:${color};font-size:12px;padding:10px 6px" onclick="Invoices.save(false)">💾 ثبت فاکتور</button>
          <button class="btn btn-secondary" style="flex:1;font-size:12px;padding:10px 6px" onclick="Invoices.save(false, true)">📝 ثبت و جدید</button>
        </div>
      </div>
    `;
    modal.onclick = () => Invoices.closeModal();
    document.getElementById('modal-root').appendChild(modal);

    this._renderItemsTable();
    setTimeout(() => {
      this._updatePartyBalance();
      this._updateBalanceTotal();
    }, 50);
  },

  _setDraftKind(kind) {
    const f = this._form;
    if (f.draft.kind === kind) return;
    if (f.draft.ref_id) {
      if (!confirm('ردیف ورودی پاک می‌شود. ادامه؟')) return;
    }
    f.draft = { kind, ref_id: '', quantity: 1, unit_price: 0, editing_id: f.draft.editing_id };
    const itemBtn = document.getElementById('btn-kind-item');
    const serviceBtn = document.getElementById('btn-kind-service');
    const refInput = document.getElementById('draft-ref');
    const qtyInput = document.getElementById('draft-qty');
    const priceInput = document.getElementById('draft-price');
    const color = { sale: '#1E6F5C', purchase: '#E07A5F', pre_sale: '#3B82F6' }[f.type];
    if (itemBtn && serviceBtn) {
      itemBtn.style.background = kind === 'item' ? color : 'var(--surface)';
      itemBtn.style.color = kind === 'item' ? '#fff' : 'var(--text)';
      itemBtn.style.border = kind === 'item' ? 'none' : '1px solid var(--border)';
      serviceBtn.style.background = kind === 'service' ? color : 'var(--surface)';
      serviceBtn.style.color = kind === 'service' ? '#fff' : 'var(--text)';
      serviceBtn.style.border = kind === 'service' ? 'none' : '1px solid var(--border)';
    }
    if (refInput) { refInput.value = ''; refInput.placeholder = kind === 'item' ? 'نام کالا...' : 'نام خدمت...'; }
    if (qtyInput) qtyInput.value = Utils.formatNumber(1);
    if (priceInput) priceInput.value = '';
  },

  _draftRefName() {
    const d = this._form.draft;
    if (!d.ref_id) return '';
    const data = DB.load();
    const list = d.kind === 'item'
      ? data.items.filter(i => !i.deleted_at)
      : data.services.filter(s => !s.deleted_at);
    return list.find(x => x.id === d.ref_id)?.name || '';
  },

  _renderItemsTable() {
    const f = this._form;
    const data = DB.load();
    const container = document.getElementById('inv-items-table');
    if (!container) return;

    if (f.items.length === 0) {
      container.innerHTML = `<div style="text-align:center;padding:16px;color:var(--text-secondary);font-size:12px">هنوز قلمی اضافه نشده</div>`;
    } else {
      container.innerHTML = f.items.map((it, idx) => {
        const item = it.kind === 'item' ? data.items.find(x => x.id === it.ref_id) : null;
        const service = it.kind === 'service' ? data.services.find(x => x.id === it.ref_id) : null;
        const name = item?.name || service?.name || '—';
        const isEditing = f.draft.editing_id === it.id;
        const kindBadge = it.kind === 'service' ? `<span style="background:var(--info);color:#fff;font-size:9px;padding:1px 5px;border-radius:4px;margin-left:4px">خدمت</span>` : '';
        return `
          <div style="display:grid;grid-template-columns:50px 2fr 90px 100px 100px;font-size:13px;text-align:center;border-bottom:1px solid var(--border);align-items:center;${isEditing ? 'background:#FEF3C7' : ''}">
            <div style="padding:8px 4px;color:var(--text-secondary)">${Utils.toPersianDigits(idx + 1)}</div>
            <div style="padding:8px 4px;text-align:right;font-weight:600">${name}${kindBadge}</div>
            <div style="padding:8px 4px;font-weight:600">${Utils.formatNumber(it.quantity)}</div>
            <div style="padding:8px 4px">${Utils.formatNumber(it.unit_price)}</div>
            <div style="padding:8px 4px;font-weight:700;display:flex;justify-content:center;align-items:center;gap:4px">
              ${Utils.formatNumber(it.line_total)}
              <button style="background:transparent;border:none;color:var(--primary);font-size:14px;cursor:pointer" title="ویرایش" onclick="Invoices._editItem('${it.id}')">✏️</button>
              <button style="background:transparent;border:none;color:var(--error);font-size:14px;cursor:pointer" title="حذف" onclick="Invoices._removeItem('${it.id}')">×</button>
            </div>
          </div>
        `;
      }).join('');
    }
    this._calcTotal();
  },

  _removeItem(itemId) {
    this._form.items = this._form.items.filter(i => i.id !== itemId);
    this._renderItemsTable();
    this._updateBalanceTotal();
  },

  _editItem(itemId) {
    const f = this._form;
    const it = f.items.find(i => i.id === itemId);
    if (!it) return;

    if (f.draft.editing_id && f.draft.editing_id !== itemId && f.draft.ref_id) {
      Utils.toast('اول ردیف در حال ویرایش را ذخیره یا لغو کن', 'error');
      return;
    }

    f.items = f.items.filter(i => i.id !== itemId);
    f.draft = {
      kind: it.kind,
      ref_id: it.ref_id,
      quantity: it.quantity,
      unit_price: it.unit_price,
      editing_id: itemId
    };

    this._renderForm();
    setTimeout(() => document.getElementById('draft-qty')?.focus(), 100);
  },

  _onDraftRefInput(val) {
    const f = this._form;
    const data = DB.load();
    const list = f.draft.kind === 'item'
      ? data.items.filter(i => !i.deleted_at)
      : data.services.filter(s => !s.deleted_at);
    const q = Utils.normalize(val);
    const exact = list.find(x => Utils.normalize(x.name) === q);
    f.draft.ref_id = exact ? exact.id : '';
    if (exact && f.draft.kind === 'service' && exact.default_price) {
      f.draft.unit_price = exact.default_price;
      const priceInput = document.getElementById('draft-price');
      if (priceInput) priceInput.value = Utils.formatNumber(exact.default_price);
    }
    this._showDraftRefList(val);
  },

  _showDraftRefList(query = '') {
    const f = this._form;
    const data = DB.load();
    const list = f.draft.kind === 'item'
      ? data.items.filter(i => !i.deleted_at)
      : data.services.filter(s => !s.deleted_at);
    const q = Utils.normalize(query);
    const filtered = q ? list.filter(x => Utils.normalize(x.name).includes(q)) : list;
    const exact = list.find(x => Utils.normalize(x.name) === q);

    const dd = document.getElementById('draft-ref-dd');
    if (!dd) return;

    let html = filtered.map(x => {
      let extra = '';
      if (f.draft.kind === 'item') {
        const stock = DB.itemStock(data, x.id);
        const color = stock > 0 ? 'var(--success)' : stock < 0 ? 'var(--error)' : 'var(--text-secondary)';
        extra = `<span style="color:${color};font-size:10px">موجودی: ${Utils.formatNumber(stock)}</span>`;
      } else if (x.default_price) {
        extra = `<span style="color:var(--text-secondary);font-size:10px">${Utils.formatNumber(x.default_price)} ت</span>`;
      }
      return `
        <div style="padding:6px 10px;cursor:pointer;font-size:12px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between"
          onclick="Invoices._selectDraftRef('${x.id}', '${x.name.replace(/'/g, "\\'")}')">
          <span>${x.name}</span>${extra}
        </div>
      `;
    }).join('');

    if (q && !exact && filtered.length === 0) {
      const kindLabel = f.draft.kind === 'item' ? 'کالا' : 'خدمت';
      html = `<div style="padding:8px;font-size:12px">
        <div style="color:var(--text-secondary);margin-bottom:6px">${kindLabel}ی پیدا نشد</div>
        <button class="btn btn-block" style="padding:4px 8px;font-size:11px"
          onclick="Invoices._confirmAddRef('${query.replace(/'/g, "\\'")}')">
          ➕ افزودن «${query}»
        </button>
      </div>`;
    }

    dd.innerHTML = html;
    dd.style.display = 'block';
  },

  _confirmAddRef(name) {
    const kindLabel = this._form.draft.kind === 'item' ? 'کالا' : 'خدمت';
    if (!confirm(`${kindLabel} «${name}» وجود ندارد. ثبت شود؟`)) {
      document.getElementById('draft-ref-dd').style.display = 'none';
      return;
    }
    const data = DB.load();
    const newId = Utils.uid();
    if (this._form.draft.kind === 'item') {
      data.items.push({ id: newId, name, unit: '', is_active: true, created_at: new Date().toISOString() });
    } else {
      data.services.push({ id: newId, name, default_price: 0, is_active: true, created_at: new Date().toISOString() });
    }
    DB.save(data);
    this._form.draft.ref_id = newId;
    const input = document.getElementById('draft-ref');
    if (input) input.value = name;
    document.getElementById('draft-ref-dd').style.display = 'none';
    Utils.toast(`${kindLabel} ثبت شد`, 'success');
  },

  _selectDraftRef(id, name) {
    const f = this._form;
    f.draft.ref_id = id;
    const input = document.getElementById('draft-ref');
    if (input) input.value = name;
    document.getElementById('draft-ref-dd').style.display = 'none';
    if (f.draft.kind === 'service') {
      const data = DB.load();
      const s = data.services.find(x => x.id === id);
      if (s?.default_price) {
        f.draft.unit_price = s.default_price;
        const priceInput = document.getElementById('draft-price');
        if (priceInput) priceInput.value = Utils.formatNumber(s.default_price);
      }
    }
  },

  _onDraftQty(val) {
    this._form.draft.quantity = Utils.parseNumber(val);
  },

  _onDraftPrice(val) {
    this._form.draft.unit_price = Utils.parseNumber(val);
  },

  _commitDraft() {
    const f = this._form;
    const d = f.draft;
    if (!d.ref_id) { Utils.toast('کالا/خدمت را انتخاب کن', 'error'); return; }
    if (!d.quantity || d.quantity <= 0) { Utils.toast('تعداد را وارد کن', 'error'); return; }
    if (!d.unit_price || d.unit_price <= 0) { Utils.toast('قیمت را وارد کن', 'error'); return; }

    f.items.push({
      id: d.editing_id || Utils.uid(),
      kind: d.kind,
      ref_id: d.ref_id,
      quantity: d.quantity,
      unit_price: d.unit_price,
      line_total: d.quantity * d.unit_price
    });

    f.draft = { kind: d.kind, ref_id: '', quantity: 1, unit_price: 0, editing_id: null };
    const refInput = document.getElementById('draft-ref');
    const qtyInput = document.getElementById('draft-qty');
    const priceInput = document.getElementById('draft-price');
    if (refInput) refInput.value = '';
    if (qtyInput) qtyInput.value = Utils.formatNumber(1);
    if (priceInput) priceInput.value = '';

    this._renderItemsTable();
    this._updateBalanceTotal();
    if (refInput) refInput.focus();
  },

  _calcTotal() {
    const f = this._form;
    const total = f.items.reduce((s, it) => s + it.line_total, 0);
    const subEl = document.getElementById('inv-subtotal');
    const totEl = document.getElementById('inv-total');
    if (subEl) subEl.textContent = Utils.formatNumber(total);
    if (totEl) totEl.textContent = Utils.formatNumber(total);
    return total;
  },

  _updateBalanceTotal() {
    const f = this._form;
    const el = document.getElementById('inv-balance-total');
    if (!el) return;
    const total = this._calcTotal();
    if (!f.partyId) {
      el.textContent = Utils.formatNumber(total);
      return;
    }
    const data = DB.load();
    const bal = DB.partyBalance(data, f.partyId);
    const sign = f.type === 'sale' ? 1 : -1;
    const newBal = bal + total * sign;
    const label = newBal > 0 ? 'بدهکار' : newBal < 0 ? 'بستانکار' : 'تسویه';
    el.textContent = `${Utils.formatNumber(Math.abs(newBal))} ${label}`;
  },

  _focusParty() {
    document.getElementById('inv-party-search')?.focus();
  },

  _onPartyInput(val) {
    const f = this._form;
    const data = DB.load();
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);
    const q = Utils.normalize(val);
    const exact = parties.find(p => Utils.normalize(p.name) === q);
    f.partyId = exact ? exact.id : '';
    this._updatePartyInfo();
    this._updatePartyBalance();
    this._updateBalanceTotal();
    this._showPartyList(val);
  },

  _showPartyList(query = '') {
    const data = DB.load();
    const parties = data.parties.filter(p => !p.deleted_at && p.is_active !== false);
    const q = Utils.normalize(query);
    const filtered = q ? parties.filter(p => Utils.normalize(p.name).includes(q)) : parties;
    const exact = parties.find(p => Utils.normalize(p.name) === q);

    const dd = document.getElementById('inv-party-dropdown');
    if (!dd) return;

    let html = filtered.map(p => `
      <div style="padding:8px 10px;cursor:pointer;font-size:13px;border-bottom:1px solid var(--border)"
        onclick="Invoices._selectParty('${p.id}', '${p.name.replace(/'/g, "\\'")}')">
        ${p.name}
      </div>
    `).join('');

    if (q && !exact && filtered.length === 0) {
      html = `<div style="padding:10px;font-size:12px">
        <div style="color:var(--text-secondary);margin-bottom:6px">طرف حسابی با این نام پیدا نشد</div>
        <button class="btn btn-block" style="padding:6px 12px;font-size:12px"
          onclick="Invoices._confirmAddParty('${query.replace(/'/g, "\\'")}')">
          ➕ افزودن «${query}»
        </button>
      </div>`;
    }

    dd.innerHTML = html;
    dd.style.display = 'block';
  },

  _confirmAddParty(name) {
    if (!confirm(`طرف حساب «${name}» وجود ندارد. ثبت شود؟`)) {
      document.getElementById('inv-party-dropdown').style.display = 'none';
      return;
    }
    const data = DB.load();
    const newId = Utils.uid();
    data.parties.push({
      id: newId, name, phone: '', address: '', type: 'both',
      opening_balance: 0, is_active: true,
      created_at: new Date().toISOString()
    });
    DB.save(data);
    this._form.partyId = newId;
    const input = document.getElementById('inv-party-search');
    if (input) input.value = name;
    document.getElementById('inv-party-dropdown').style.display = 'none';
    this._updatePartyInfo();
    this._updatePartyBalance();
    this._updateBalanceTotal();
    Utils.toast('طرف حساب ثبت شد', 'success');
  },

  _selectParty(id, name) {
    this._form.partyId = id;
    const input = document.getElementById('inv-party-search');
    if (input) input.value = name;
    document.getElementById('inv-party-dropdown').style.display = 'none';
    this._updatePartyInfo();
    this._updatePartyBalance();
    this._updateBalanceTotal();
  },

  _updatePartyInfo() {
    const el = document.getElementById('inv-party-info');
    if (!el) return;
    const data = DB.load();
    const p = data.parties.find(x => x.id === this._form.partyId);
    if (!p) {
      el.innerHTML = 'آدرس: وارد نشده!<br>تلفن: وارد نشده!';
      return;
    }
    el.innerHTML = `
      <div>تلفن: ${p.phone ? Utils.toPersianDigits(p.phone) : 'وارد نشده!'}</div>
      <div>آدرس: ${p.address ? p.address : 'وارد نشده!'}</div>
    `;
  },

  _updatePartyBalance() {
    const el = document.getElementById('inv-party-balance');
    if (!el) return;
    const partyId = this._form.partyId;
    if (!partyId) { el.textContent = ''; return; }
    const data = DB.load();
    const bal = DB.partyBalance(data, partyId);
    const label = bal > 0 ? 'بدهکار' : bal < 0 ? 'بستانکار' : 'تسویه';
    const color = bal > 0 ? 'var(--success)' : bal < 0 ? 'var(--error)' : 'var(--text)';
    el.innerHTML = `مانده فعلی: <strong style="color:${color}">${Utils.formatNumber(Math.abs(bal))} تومان ${label}</strong>`;
  },

  save(printAfter, newAfter = false) {
    const f = this._form;
    const number = document.getElementById('inv-number').value.trim();
    const date = document.getElementById('inv-date').value.trim();
    const note = document.getElementById('inv-note').value.trim();

    if (!number) { Utils.toast('شماره الزامی است', 'error'); return; }
    if (!date) { Utils.toast('تاریخ الزامی است', 'error'); return; }
    if (!f.partyId) { Utils.toast('طرف حساب را انتخاب کن', 'error'); return; }

    if (f.draft.ref_id && (!f.draft.quantity || !f.draft.unit_price)) {
      Utils.toast('ردیف ورودی ناقص است — یا کاملش کن یا پاکش کن', 'error');
      return;
    }
    if (f.items.length === 0 && (!f.draft.ref_id)) {
      Utils.toast('حداقل یک قلم اضافه کن', 'error');
      return;
    }

    if (f.draft.ref_id && f.draft.quantity > 0 && f.draft.unit_price > 0) {
      this._commitDraft();
    }

    const validItems = f.items;
    if (validItems.length === 0) { Utils.toast('حداقل یک قلم کامل اضافه کن', 'error'); return; }

    const data = DB.load();
    const duplicate = data.invoices.find(i =>
      i.type === f.type && i.invoice_number === number &&
      i.id !== f.id && !i.deleted_at
    );
    if (duplicate) { Utils.toast('این شماره تکراری است', 'error'); return; }

    const items = validItems.map(r => ({
      id: r.id,
      item_id: r.kind === 'item' ? r.ref_id : null,
      service_id: r.kind === 'service' ? r.ref_id : null,
      description: '',
      quantity: r.quantity,
      unit_price: r.unit_price,
      line_total: r.line_total
    }));

    const subtotal = items.reduce((s, it) => s + it.line_total, 0);
    const year = date.slice(0, 4);
    let savedId;

    if (f.id) {
      const inv = data.invoices.find(x => x.id === f.id);
      Object.assign(inv, {
        invoice_number: number,
        date,
        party_id: f.partyId,
        note,
        items,
        subtotal,
        total: subtotal,
        updated_at: new Date().toISOString()
      });
      savedId = f.id;
    } else {
      savedId = Utils.uid();
      data.invoices.push({
        id: savedId,
        type: f.type,
        invoice_number: number,
        fiscal_year: year,
        party_id: f.partyId,
        date,
        subtotal,
        extra_total: 0,
        total: subtotal,
        note,
        items,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      DB.commitInvoiceNumber(data, f.type);
    }

    DB.save(data);
    this.closeModal();
    Utils.toast(f.isEdit ? 'ویرایش شد' : 'ثبت شد', 'success');

    if (newAfter) {
      App.reload();
      setTimeout(() => this.openForm(f.type), 200);
    } else if (printAfter) {
      App.reload();
      setTimeout(() => this.print(savedId), 200);
    } else {
      App.reload();
      setTimeout(() => this.preview(savedId), 200);
    }
  },

  delete(id) {
    if (!confirm('حذف شود؟')) return;
    const data = DB.load();
    const inv = data.invoices.find(x => x.id === id);
    inv.deleted_at = new Date().toISOString();
    DB.save(data);
    this.closeModal();
    Utils.toast('حذف شد', 'success');
    App.reload();
  },

  closeModal() {
    document.getElementById('invoice-modal')?.remove();
    document.getElementById('preview-modal')?.remove();
    this._form = null;
  },

  // ─── پیش‌نمایش ───
  preview(id) {
    const data = DB.load();
    const inv = data.invoices.find(x => x.id === id);
    if (!inv) return;
    const party = data.parties.find(p => p.id === inv.party_id);
    const typeLabels = { sale: 'فاکتور فروش', purchase: 'فاکتور خرید', pre_sale: 'پیش‌فاکتور' };
    const typeColors = { sale: '#1E6F5C', purchase: '#E07A5F', pre_sale: '#3B82F6' };
    const color = typeColors[inv.type];

    const rows = (inv.items || []).map((it, idx) => {
      const item = it.item_id ? data.items.find(x => x.id === it.item_id) : null;
      const service = it.service_id ? data.services.find(x => x.id === it.service_id) : null;
      const name = item?.name || service?.name || it.description || '—';
      return `
        <tr>
          <td class="center">${Utils.toPersianDigits(idx + 1)}</td>
          <td>${name}</td>
          <td style="text-align:center">${Utils.formatNumber(it.quantity)}</td>
          <td style="text-align:center">${Utils.formatNumber(it.unit_price)}</td>
          <td style="text-align:center;font-weight:600">${Utils.formatNumber(it.line_total)}</td>
        </tr>
      `;
    }).join('');

    const bal = party ? DB.partyBalance(data, party.id) : 0;
    const balLabel = bal > 0 ? 'بدهکار' : bal < 0 ? 'بستانکار' : 'تسویه';
    const balColor = bal > 0 ? 'var(--success)' : bal < 0 ? 'var(--error)' : 'var(--text)';

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'preview-modal';
    modal.innerHTML = `
      <div class="modal" style="max-height:95vh;padding:0" onclick="event.stopPropagation()">
        <div style="background:${color};color:#fff;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:10">
          <h2 style="margin:0;font-size:17px">پیش‌نمایش ${typeLabels[inv.type]}</h2>
          <button class="modal-close" style="color:#fff" onclick="Invoices.closeModal()">×</button>
        </div>

        <div style="padding:16px 20px">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
            <div style="background:${color}15;border-radius:10px;padding:10px 12px">
              <div style="font-size:10px;color:var(--text-secondary)">شماره</div>
              <div style="font-weight:700;font-size:14px">${Utils.toPersianDigits(inv.invoice_number)}</div>
            </div>
            <div style="background:${color}15;border-radius:10px;padding:10px 12px">
              <div style="font-size:10px;color:var(--text-secondary)">تاریخ</div>
              <div style="font-weight:700;font-size:14px">${Utils.displayDate(inv.date)}</div>
            </div>
          </div>

          <div class="card" style="background:var(--bg);margin-bottom:12px;border-right:3px solid ${color}">
            <div style="font-size:11px;color:var(--text-secondary)">طرف حساب</div>
            <div style="font-weight:700">${party?.name || '—'}</div>
            ${party?.phone ? `<div style="font-size:12px;color:var(--text-secondary)">${Utils.toPersianDigits(party.phone)}</div>` : ''}
          </div>

          <div style="overflow-x:auto;margin-bottom:12px">
            <table class="table" style="font-size:12px">
              <thead>
                <tr><th style="text-align:center;width:30px">#</th><th>شرح</th><th style="text-align:center">تعداد</th><th style="text-align:center">قیمت</th><th style="text-align:center">جمع</th></tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>

          <div style="border:2px solid ${color};border-radius:12px;overflow:hidden">
            <div style="display:flex;justify-content:space-between;padding:10px 14px;background:${color}10;font-size:13px">
              <span>جمع کل فاکتور</span>
              <strong>${Utils.formatNumber(inv.total)} تومان</strong>
            </div>
            <div style="display:flex;justify-content:space-between;padding:10px 14px;background:${color}15;font-size:14px;font-weight:800;color:${color}">
              <span>جمع مانده کل ${balLabel}</span>
              <strong style="color:${balColor}">${Utils.formatNumber(Math.abs(bal))} تومان</strong>
            </div>
          </div>

          ${inv.note ? `<div style="margin-top:12px;padding:10px;background:#FEF3C7;border-right:3px solid #F59E0B;border-radius:8px;font-size:12px"><strong>یادداشت:</strong> ${inv.note}</div>` : ''}

          <div style="display:flex;gap:8px;margin-top:14px">
            <button class="btn btn-block" style="background:${color}" onclick="Invoices.print('${inv.id}')">🖨️ پرینت</button>
            <button class="btn btn-secondary btn-block" onclick="Invoices.share('${inv.id}')">📤 ارسال</button>
            <button class="btn btn-secondary btn-block" onclick="Invoices.openForm('${inv.type}', '${inv.id}')">✏️ اصلاح</button>
          </div>
        </div>
      </div>
    `;
    modal.onclick = () => Invoices.closeModal();
    document.getElementById('modal-root').appendChild(modal);
  },

  // ─── پرینت / PDF ───
  print(id) {
    const data = DB.load();
    const inv = data.invoices.find(x => x.id === id);
    const party = data.parties.find(p => p.id === inv.party_id);
    const typeLabels = { sale: 'فاکتور فروش', purchase: 'فاکتور خرید', pre_sale: 'پیش‌فاکتور' };
    const typeColors = { sale: '#1E6F5C', purchase: '#E07A5F', pre_sale: '#3B82F6' };
    const color = typeColors[inv.type];

    const rows = (inv.items || []).map((it, idx) => {
      const item = it.item_id ? data.items.find(x => x.id === it.item_id) : null;
      const service = it.service_id ? data.services.find(x => x.id === it.service_id) : null;
      const name = item?.name || service?.name || it.description || '—';
      return `
        <tr>
          <td class="center">${Utils.toPersianDigits(idx + 1)}</td>
          <td>${name}</td>
          <td class="center">${Utils.formatNumber(it.quantity)}</td>
          <td class="num">${Utils.formatNumber(it.unit_price)}</td>
          <td class="num">${Utils.formatNumber(it.line_total)}</td>
        </tr>
      `;
    }).join('');

    const currentBal = party ? DB.partyBalance(data, party.id) : 0;
    const balLabel = currentBal > 0 ? 'بدهکار' : currentBal < 0 ? 'بستانکار' : 'تسویه';
    const balColor = currentBal > 0 ? '#10B981' : currentBal < 0 ? '#EF4444' : '#6B7280';

    const safeParty = (party?.name || 'بدون-نام').replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, '-');
    const typeSlug = { sale: 'فروش', purchase: 'خرید', pre_sale: 'پیش‌فاکتور' }[inv.type];
    const fileName = `فاکتور-${typeSlug}-${safeParty}-${inv.invoice_number}`;

    const html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="fa">
      <head>
        <meta charset="UTF-8">
        <title>${fileName}</title>
        <link href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css" rel="stylesheet">
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Vazirmatn', Tahoma, sans-serif; padding: 24px; color: #1F2937; font-size: 13px; direction: rtl; background: #fff; }

          .header {
            background: linear-gradient(135deg, ${color}, ${color}dd);
            color: #fff; border-radius: 16px; padding: 22px 26px; margin-bottom: 18px;
            display: flex; justify-content: space-between; align-items: center;
            box-shadow: 0 4px 12px ${color}40;
          }
          .header .brand { font-size: 20px; font-weight: 800; letter-spacing: .3px; }
          .header .sub { font-size: 12px; opacity: .9; margin-top: 6px; }
          .header .right { text-align: left; font-size: 11px; opacity: .95; line-height: 1.9; }
          .header .badge { background: rgba(255,255,255,.2); padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: 700; display: inline-block; margin-top: 6px; }

          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
          .info-card {
            background: #F8FAF9; border-radius: 12px; padding: 12px 14px;
            border-right: 4px solid ${color};
          }
          .info-card .label { font-size: 11px; color: #6B7280; margin-bottom: 4px; }
          .info-card .value { font-size: 14px; font-weight: 700; color: #1F2937; }
          .info-card.wide { grid-column: span 2; }

          table { width: 100%; border-collapse: collapse; border-radius: 12px; overflow: hidden; margin-top: 12px; box-shadow: 0 1px 4px rgba(0,0,0,.05); }
          th { background: ${color}; color: #fff; padding: 12px 10px; font-size: 12px; font-weight: 700; text-align: right; }
          td { padding: 11px 10px; font-size: 12.5px; border-bottom: 1px solid #EEF2F0; }
          tbody tr:nth-child(even) { background: #FAFCFB; }
          tbody tr:last-child td { border-bottom: none; }
          .num { text-align: left; font-variant-numeric: tabular-nums; }
          .center { text-align: center; }

          .totals { margin-top: 14px; border-radius: 12px; overflow: hidden; border: 2px solid ${color}; }
          .totals .row { display: flex; justify-content: space-between; padding: 12px 16px; font-size: 14px; }
          .totals .row:first-child { background: ${color}10; border-bottom: 1px solid ${color}30; }
          .totals .row:last-child { background: ${color}15; font-weight: 800; font-size: 16px; color: ${color}; }
          .totals .row .lbl { color: #374151; }
          .totals .row:last-child .lbl { color: ${color}; }

          .note-box { background: #FEF3C7; border-right: 4px solid #F59E0B; border-radius: 10px; padding: 12px 14px; margin-top: 14px; font-size: 12px; }

          .footer { margin-top: 40px; text-align: center; font-size: 11px; color: #6B7280; border-top: 2px solid #F0F4F2; padding-top: 14px; }
          .footer .thanks { font-size: 13px; color: ${color}; font-weight: 700; margin-bottom: 6px; }

          @media print { body { padding: 0; } .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">${data.settings.business_name || 'حسابداری نیکان'}</div>
            <div class="sub">${data.settings.business_address || '—'}</div>
            <div class="sub">${data.settings.business_phone ? Utils.toPersianDigits(data.settings.business_phone) : ''}</div>
          </div>
          <div class="right">
            <div class="badge">${typeLabels[inv.type]}</div>
          </div>
        </div>

        <div class="info-grid">
          <div class="info-card">
            <div class="label">شماره فاکتور</div>
            <div class="value">${Utils.toPersianDigits(inv.invoice_number)}</div>
          </div>
          <div class="info-card">
            <div class="label">تاریخ صدور</div>
            <div class="value">${Utils.displayDate(inv.date)}</div>
          </div>
          <div class="info-card wide">
            <div class="label">طرف حساب</div>
            <div class="value">${party?.name || '—'}${party?.phone ? ` · ${Utils.toPersianDigits(party.phone)}` : ''}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th class="center" style="width:40px">#</th>
              <th>شرح کالا / خدمات</th>
              <th class="center">تعداد</th>
              <th class="num">قیمت واحد</th>
              <th class="num">جمع ردیف</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>

        <div class="totals">
          <div class="row">
            <span class="lbl">جمع کل فاکتور</span>
            <span>${Utils.formatNumber(inv.total)} تومان</span>
          </div>
          <div class="row">
            <span class="lbl">جمع مانده کل ${balLabel}</span>
            <span style="color:${balColor}">${Utils.formatNumber(Math.abs(currentBal))} تومان</span>
          </div>
        </div>

        ${inv.note ? `<div class="note-box"><strong>یادداشت:</strong> ${inv.note}</div>` : ''}

        <div class="footer">
          <div class="thanks">با تشکر از معاملهٔ شما</div>
          <div>${data.settings.business_name || ''} — این فاکتور به صورت خودکار تولید شده است</div>
        </div>
      </body>
      </html>
    `;

    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => {
      try { w.document.title = fileName; } catch(e) {}
      w.print();
    }, 600);
  },

  share(id) {
    const data = DB.load();
    const inv = data.invoices.find(x => x.id === id);
    const party = data.parties.find(p => p.id === inv.party_id);
    const typeLabels = { sale: 'فاکتور فروش', purchase: 'فاکتور خرید', pre_sale: 'پیش‌فاکتور' };
    const text = `${typeLabels[inv.type]} شماره ${Utils.toPersianDigits(inv.invoice_number)}
طرف حساب: ${party?.name || '—'}
تاریخ: ${Utils.displayDate(inv.date)}
مبلغ: ${Utils.formatNumber(inv.total)} تومان`;

    if (navigator.share) {
      navigator.share({ title: typeLabels[inv.type], text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text).then(() => {
        Utils.toast('متن کپی شد', 'success');
      });
    }
  },

  quickAdd(kind) {
    const labels = { party: 'طرف حساب', item: 'کالا', service: 'خدمت' };
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.style.zIndex = '90';
    modal.innerHTML = `
      <div class="modal" onclick="event.stopPropagation()">
        <div class="modal-header">
          <h2>${labels[kind]} جدید</h2>
          <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">×</button>
        </div>
        <div class="form-group">
          <label>نام *</label>
          <input id="qa-name" placeholder="نام">
        </div>
        ${kind === 'party' ? `
          <div class="form-group"><label>تلفن</label><input id="qa-phone" placeholder="۰۹۱۲..." inputmode="tel"></div>
          <div class="form-group"><label>آدرس</label><input id="qa-address" placeholder="آدرس..."></div>
          <div class="form-group">
            <label>نوع</label>
            <select id="qa-type">
              <option value="both">هر دو</option>
              <option value="customer">مشتری</option>
              <option value="supplier">تأمین‌کننده</option>
            </select>
          </div>
        ` : ''}
        <button class="btn btn-block" style="margin-top:12px" onclick="Invoices.saveQuickAdd('${kind}')">ذخیره</button>
      </div>
    `;
    modal.onclick = () => modal.remove();
    document.getElementById('modal-root').appendChild(modal);
    setTimeout(() => document.getElementById('qa-name')?.focus(), 100);
  },

  saveQuickAdd(kind) {
    const name = document.getElementById('qa-name').value.trim();
    if (!name) { Utils.toast('نام الزامی است', 'error'); return; }

    const data = DB.load();
    const newId = Utils.uid();

    if (kind === 'party') {
      data.parties.push({
        id: newId, name,
        phone: document.getElementById('qa-phone').value.trim(),
        address: document.getElementById('qa-address').value.trim(),
        type: document.getElementById('qa-type').value,
        opening_balance: 0, is_active: true,
        created_at: new Date().toISOString()
      });
      DB.save(data);
      this._form.partyId = newId;
      const input = document.getElementById('inv-party-search');
      if (input) input.value = name;
      this._updatePartyInfo();
      this._updatePartyBalance();
      this._updateBalanceTotal();
    }

    const overlays = document.querySelectorAll('.modal-overlay');
    const top = overlays[overlays.length - 1];
    if (top && top.id !== 'invoice-modal' && top.id !== 'preview-modal') top.remove();
    Utils.toast('ثبت شد', 'success');
  }
};