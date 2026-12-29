const Parties = {
  render(data) {
    const list = data.parties.filter(p => !p.deleted_at);
    if (list.length === 0) {
      return `
        <div class="empty-state">
          <div class="icon">👥</div>
          <p>هنوز طرف حسابی ثبت نشده</p>
          <button class="btn" style="margin-top:12px" onclick="Parties.openForm()">+ افزودن طرف حساب</button>
        </div>
      `;
    }
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="font-size:16px">طرف حساب‌ها (${Utils.toPersianDigits(list.length)})</h2>
        <button class="btn" onclick="Parties.openForm()">+ افزودن</button>
      </div>
      ${list.map(p => {
        const bal = DB.partyBalance(data, p.id);
        const balClass = bal > 0 ? 'success' : bal < 0 ? 'error' : '';
        const balLabel = bal > 0 ? 'بدهکار' : bal < 0 ? 'بستانکار' : 'تسویه';
        return `
          <div class="card" style="cursor:pointer" onclick="Parties.openForm('${p.id}')">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div>
                <div style="font-weight:600">${p.name}</div>
                <div style="font-size:12px;color:var(--text-secondary)">
                  ${p.phone ? Utils.toPersianDigits(p.phone) : 'بدون تلفن'} · ${Parties.typeLabel(p.type)}
                </div>
              </div>
              <div style="text-align:left">
                <div class="value ${balClass}" style="font-weight:700">${Utils.formatNumber(Math.abs(bal))}</div>
                <div style="font-size:11px;color:var(--text-secondary)">${balLabel}</div>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    `;
  },

  typeLabel(t) {
    return { customer: 'مشتری', supplier: 'تأمین‌کننده', both: 'هر دو' }[t] || 'هر دو';
  },

  openForm(id = null) {
    const data = DB.load();
    const p = id ? data.parties.find(x => x.id === id) : null;
    const isEdit = !!p;

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal" onclick="event.stopPropagation()">
        <div class="modal-header">
          <h2>${isEdit ? 'ویرایش طرف حساب' : 'طرف حساب جدید'}</h2>
          <button class="modal-close" onclick="Parties.closeModal()">×</button>
        </div>
        <div class="form-group">
          <label>نام *</label>
          <input id="p-name" value="${p?.name || ''}" placeholder="نام طرف حساب">
        </div>
        <div class="form-group">
          <label>تلفن</label>
          <input id="p-phone" value="${p?.phone || ''}" placeholder="۰۹۱۲..." inputmode="tel">
        </div>
        <div class="form-group">
          <label>نوع</label>
          <select id="p-type">
            <option value="both" ${p?.type === 'both' ? 'selected' : ''}>هر دو</option>
            <option value="customer" ${p?.type === 'customer' ? 'selected' : ''}>مشتری</option>
            <option value="supplier" ${p?.type === 'supplier' ? 'selected' : ''}>تأمین‌کننده</option>
          </select>
        </div>
        <div class="form-group">
          <label>موجودی اولیه (تومان) — مثبت: بدهکار، منفی: بستانکار</label>
          <input id="p-opening" value="${p?.opening_balance ? Utils.formatNumber(p.opening_balance) : ''}" placeholder="۰" inputmode="numeric">
        </div>
        <div class="form-group">
          <label>یادداشت</label>
          <textarea id="p-note" rows="2">${p?.note || ''}</textarea>
        </div>
        <div style="display:flex;gap:8px;margin-top:16px">
          <button class="btn btn-block" onclick="Parties.save('${p?.id || ''}')">ذخیره</button>
          ${isEdit ? `<button class="btn btn-danger" onclick="Parties.delete('${p.id}')">حذف</button>` : ''}
        </div>
      </div>
    `;
    modal.onclick = () => Parties.closeModal();
    document.getElementById('modal-root').appendChild(modal);
    setTimeout(() => document.getElementById('p-name')?.focus(), 100);
  },

  closeModal() {
    document.getElementById('modal-root').innerHTML = '';
  },

  save(id) {
    const name = document.getElementById('p-name').value.trim();
    if (!name) { Utils.toast('نام الزامی است', 'error'); return; }

    const data = DB.load();
    const phone = document.getElementById('p-phone').value.trim();
    const type = document.getElementById('p-type').value;
    const opening = Utils.parseNumber(document.getElementById('p-opening').value);
    const note = document.getElementById('p-note').value.trim();

    if (id) {
      const p = data.parties.find(x => x.id === id);
      Object.assign(p, { name, phone, type, opening_balance: opening, note });
    } else {
      data.parties.push({
        id: Utils.uid(), name, phone, type,
        opening_balance: opening, note,
        is_active: true, created_at: new Date().toISOString()
      });
    }
    DB.save(data);
    Parties.closeModal();
    Utils.toast(id ? 'ویرایش شد' : 'ثبت شد', 'success');
    App.reload();
  },

  delete(id) {
    if (!confirm('حذف شود؟')) return;
    const data = DB.load();
    const p = data.parties.find(x => x.id === id);
    // بررسی وابستگی
    const hasDeps = data.invoices.some(i => i.party_id === id && !i.deleted_at)
      || data.receipts.some(r => r.party_id === id && !r.deleted_at)
      || data.payments.some(p => p.party_id === id && !p.deleted_at)
      || data.cheques.some(c => c.party_id === id && !c.deleted_at);
    if (hasDeps) {
      Utils.toast('این طرف حساب سابقه دارد — فقط غیرفعال شد', 'error');
      p.is_active = false;
    } else {
      p.deleted_at = new Date().toISOString();
    }
    DB.save(data);
    Parties.closeModal();
    Utils.toast('حذف شد', 'success');
    App.reload();
  }
};