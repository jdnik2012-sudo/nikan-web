const Items = {
  render(data) {
    const items = data.items.filter(i => !i.deleted_at);
    const services = data.services.filter(s => !s.deleted_at);

    // بررسی موجودی منفی
    const negativeItems = items.filter(i => DB.itemStock(data, i.id) < 0);

    return `
      ${negativeItems.length > 0 ? `
        <div class="card" style="background:#FEF2F2;border:1px solid var(--error);margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div>
              <div style="font-weight:600;color:var(--error)">⚠️ ${Utils.toPersianDigits(negativeItems.length)} کالا با موجودی منفی</div>
              <div style="font-size:12px;color:var(--text-secondary)">برای مشاهده به گزارش «موجودی کالاها» بروید</div>
            </div>
            <button class="btn btn-secondary" style="padding:6px 10px;font-size:12px" onclick="Reports.open('item_stock')">مشاهده</button>
          </div>
        </div>
      ` : ''}

      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="font-size:16px">کالاها (${Utils.toPersianDigits(items.length)})</h2>
        <button class="btn" onclick="Items.openForm('item')">+ کالا</button>
      </div>

      ${items.length === 0
        ? `<div class="empty-state"><div class="icon">📦</div><p>هنوز کالایی ثبت نشده</p></div>`
        : items.map(i => {
            const stock = DB.itemStock(data, i.id);
            const stockColor = stock > 0 ? 'var(--success)' : stock < 0 ? 'var(--error)' : 'var(--text-secondary)';
            return `
              <div class="card" style="cursor:pointer;border-right:3px solid ${stockColor}" onclick="Items.openForm('item', '${i.id}')">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div>
                    <div style="font-weight:600">${i.name}</div>
                    <div style="font-size:12px;color:var(--text-secondary)">
                      ${i.category || 'بدون دسته'} · ${i.unit || '—'}
                    </div>
                  </div>
                  <div style="text-align:left">
                    <div style="font-weight:700;color:${stockColor}">${Utils.formatNumber(stock)}</div>
                    <div style="font-size:11px;color:var(--text-secondary)">موجودی</div>
                  </div>
                </div>
              </div>
            `;
          }).join('')
      }

      <div style="display:flex;justify-content:space-between;align-items:center;margin:20px 0 12px">
        <h2 style="font-size:16px">خدمات (${Utils.toPersianDigits(services.length)})</h2>
        <button class="btn" onclick="Items.openForm('service')">+ خدمت</button>
      </div>

      ${services.length === 0
        ? `<div class="empty-state"><div class="icon">🛠️</div><p>هنوز خدمتی ثبت نشده</p></div>`
        : services.map(s => `
          <div class="card" style="cursor:pointer" onclick="Items.openForm('service', '${s.id}')">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div>
                <div style="font-weight:600">${s.name}</div>
                <div style="font-size:12px;color:var(--text-secondary)">
                  ${s.default_price ? Utils.formatNumber(s.default_price) + ' تومان' : 'بدون قیمت پیش‌فرض'}
                </div>
              </div>
              <div style="font-size:12px;color:var(--text-secondary)">ویرایش</div>
            </div>
          </div>
        `).join('')
      }
    `;
  },

  openForm(kind, id = null) {
    const data = DB.load();
    const list = kind === 'item' ? data.items : data.services;
    const obj = id ? list.find(x => x.id === id) : null;
    const isEdit = !!obj;

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'items-modal';
    modal.innerHTML = `
      <div class="modal" onclick="event.stopPropagation()">
        <div class="modal-header">
          <h2>${isEdit ? 'ویرایش' : 'جدید'} ${kind === 'item' ? 'کالا' : 'خدمت'}</h2>
          <button class="modal-close" onclick="Items.closeModal()">×</button>
        </div>
        <div class="form-group">
          <label>نام *</label>
          <input id="f-name" value="${obj?.name || ''}" placeholder="نام">
        </div>
        ${kind === 'item' ? `
          <div class="form-group">
            <label>دسته‌بندی</label>
            <input id="f-category" value="${obj?.category || ''}" placeholder="مثلاً مواد غذایی">
          </div>
          <div class="form-group">
            <label>واحد</label>
            <input id="f-unit" value="${obj?.unit || ''}" placeholder="عدد، کیلوگرم، متر...">
          </div>
        ` : `
          <div class="form-group">
            <label>قیمت پیش‌فرض (تومان)</label>
            <input id="f-price" value="${obj?.default_price ? Utils.formatNumber(obj.default_price) : ''}" inputmode="numeric" placeholder="۰">
          </div>
        `}
        <div style="display:flex;gap:8px;margin-top:16px">
          <button class="btn btn-block" onclick="Items.save('${kind}', '${obj?.id || ''}')">ذخیره</button>
          ${isEdit ? `<button class="btn btn-danger" onclick="Items.delete('${kind}', '${obj.id}')">حذف</button>` : ''}
        </div>
      </div>
    `;
    modal.onclick = () => Items.closeModal();
    document.getElementById('modal-root').appendChild(modal);
    setTimeout(() => document.getElementById('f-name')?.focus(), 100);
  },

  closeModal() {
    document.getElementById('items-modal')?.remove();
  },

  save(kind, id) {
    const name = document.getElementById('f-name').value.trim();
    if (!name) { Utils.toast('نام الزامی است', 'error'); return; }

    const data = DB.load();
    const list = kind === 'item' ? data.items : data.services;

    if (kind === 'item') {
      const category = document.getElementById('f-category').value.trim();
      const unit = document.getElementById('f-unit').value.trim();
      if (id) {
        Object.assign(list.find(x => x.id === id), { name, category, unit });
      } else {
        list.push({ id: Utils.uid(), name, category, unit, is_active: true, created_at: new Date().toISOString() });
      }
    } else {
      const default_price = Utils.parseNumber(document.getElementById('f-price').value);
      if (id) {
        Object.assign(list.find(x => x.id === id), { name, default_price });
      } else {
        list.push({ id: Utils.uid(), name, default_price, is_active: true, created_at: new Date().toISOString() });
      }
    }

    DB.save(data);
    Items.closeModal();
    Utils.toast(id ? 'ویرایش شد' : 'ثبت شد', 'success');
    App.reload();
  },

  delete(kind, id) {
    if (!confirm('حذف شود؟')) return;
    const data = DB.load();
    const list = kind === 'item' ? data.items : data.services;
    const obj = list.find(x => x.id === id);

    const hasDeps = kind === 'item'
      ? data.invoices.some(inv => inv.items?.some(it => it.item_id === id))
      : data.invoices.some(inv => inv.items?.some(it => it.service_id === id));

    if (hasDeps) {
      obj.is_active = false;
      Utils.toast('سابقه دارد — غیرفعال شد', 'error');
    } else {
      obj.deleted_at = new Date().toISOString();
      Utils.toast('حذف شد', 'success');
    }

    DB.save(data);
    Items.closeModal();
    App.reload();
  }
};