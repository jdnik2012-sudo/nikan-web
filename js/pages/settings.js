const Settings = {
  render(data) {
    const s = data.settings || {};

    return `
      <div style="margin-bottom:16px">
        <h2 style="font-size:17px;font-weight:700">⚙️ تنظیمات</h2>
        <p style="font-size:12px;color:var(--text-secondary);margin-top:4px">اطلاعات کسب‌وکار، پشتیبان‌گیری و مدیریت داده‌ها</p>
      </div>

      <!-- بخش ۱: اطلاعات کسب‌وکار -->
      <div style="font-size:14px;font-weight:700;color:var(--primary);margin-bottom:10px;padding-right:8px;border-right:3px solid var(--primary)">اطلاعات کسب‌وکار</div>

      <div class="card" style="padding:14px">
        <div class="form-group">
          <label>نام کسب‌وکار</label>
          <input id="set-name" value="${s.business_name || ''}" placeholder="مثلاً فروشگاه نیکان">
        </div>
        <div class="form-group">
          <label>آدرس</label>
          <input id="set-address" value="${s.business_address || ''}" placeholder="آدرس کامل">
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label>تلفن</label>
          <input id="set-phone" value="${s.business_phone || ''}" placeholder="۰۲۱-..." inputmode="tel">
        </div>
        <button class="btn btn-block" style="margin-top:12px" onclick="Settings.saveBusiness()">💾 ذخیرهٔ اطلاعات کسب‌وکار</button>
      </div>

      <!-- بخش ۲: پشتیبان‌گیری -->
      <div style="font-size:14px;font-weight:700;color:var(--primary);margin:20px 0 10px;padding-right:8px;border-right:3px solid var(--primary)">پشتیبان‌گیری</div>

      <div class="card" style="padding:14px">
        <div style="font-size:12px;color:var(--text-secondary);margin-bottom:12px;line-height:1.8">
          از همهٔ داده‌های برنامه (طرف حساب‌ها، کالاها، فاکتورها، امور مالی) یک فایل پشتیبان JSON بگیر.
        </div>
        <button class="btn btn-block" style="background:var(--success);margin-bottom:8px" onclick="Settings.backup()">📥 دانلود پشتیبان</button>
        <button class="btn btn-block btn-secondary" onclick="Settings.restore()">📤 بازیابی از فایل پشتیبان</button>
      </div>

      <!-- بخش ۳: پاک کردن داده‌ها -->
      <div style="font-size:14px;font-weight:700;color:var(--error);margin:20px 0 10px;padding-right:8px;border-right:3px solid var(--error)">منطقهٔ خطر</div>

      <div class="card" style="padding:14px;border:1px solid var(--error);background:#FEF2F2">
        <div style="font-size:12px;color:var(--text-secondary);margin-bottom:12px;line-height:1.8">
          ⚠️ پاک کردن همهٔ داده‌ها <strong>قابل بازگشت نیست</strong>. قبل از این کار پشتیبان بگیر.
        </div>
        <button class="btn btn-danger btn-block" onclick="Settings.clearAll()">🗑️ پاک کردن همهٔ داده‌ها</button>
      </div>

      <!-- بخش ۴: دربارهٔ برنامه -->
      <div style="font-size:14px;font-weight:700;color:var(--primary);margin:20px 0 10px;padding-right:8px;border-right:3px solid var(--primary)">دربارهٔ برنامه</div>

      <div class="card" style="padding:14px">
        <div style="font-size:13px;line-height:2">
          <div style="display:flex;justify-content:space-between"><span>نام:</span><strong>حسابداری نیکان</strong></div>
          <div style="display:flex;justify-content:space-between"><span>نسخه:</span><strong>1.0.0</strong></div>
          <div style="display:flex;justify-content:space-between"><span>ذخیره‌سازی:</span><strong>localStorage</strong></div>
        </div>
      </div>

      <div style="height:20px"></div>
    `;
  },

  saveBusiness() {
    const data = DB.load();
    data.settings = data.settings || {};
    data.settings.business_name = document.getElementById('set-name').value.trim();
    data.settings.business_address = document.getElementById('set-address').value.trim();
    data.settings.business_phone = document.getElementById('set-phone').value.trim();
    DB.save(data);
    Utils.toast('اطلاعات ذخیره شد', 'success');
  },

  backup() {
    const data = DB.load();
    const backup = {
      _meta: {
        app: 'nikan_accounting',
        version: '1.0.0',
        created_at: new Date().toISOString(),
        exported_at: Utils.today()
      },
      data: data
    };
    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const fileName = `nikan-backup-${Utils.today()}.json`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    Utils.toast(`پشتیبان دانلود شد: ${fileName}`, 'success');
  },

  restore() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const text = ev.target.result;
          const backup = JSON.parse(text);

          if (!backup.data || !backup._meta || backup._meta.app !== 'nikan_accounting') {
            Utils.toast('فایل پشتیبان نامعتبر است', 'error');
            return;
          }

          const countParties = (backup.data.parties || []).length;
          const countItems = (backup.data.items || []).length;
          const countInvoices = (backup.data.invoices || []).length;

          const msg = `بازیابی پشتیبان:\n\n` +
            `تاریخ پشتیبان: ${backup._meta.exported_at || '—'}\n` +
            `تعداد طرف حساب‌ها: ${Utils.toPersianDigits(countParties)}\n` +
            `تعداد کالاها: ${Utils.toPersianDigits(countItems)}\n` +
            `تعداد فاکتورها: ${Utils.toPersianDigits(countInvoices)}\n\n` +
            `⚠️ همهٔ داده‌های فعلی جایگزین می‌شوند. ادامه؟`;

          if (!confirm(msg)) return;

          DB.save(backup.data);
          Utils.toast('پشتیبان بازیابی شد — بارگذاری مجدد...', 'success');
          setTimeout(() => {
            App.data = DB.load();
            App.reload();
          }, 800);
        } catch (err) {
          console.error(err);
          Utils.toast('خطا در خواندن فایل — JSON نامعتبر', 'error');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  },

  clearAll() {
    const data = DB.load();
    const counts = {
      parties: (data.parties || []).length,
      items: (data.items || []).length,
      invoices: (data.invoices || []).length,
      receipts: (data.receipts || []).length,
      payments: (data.payments || []).length,
      cheques: (data.cheques || []).length,
      expenses: (data.expenses || []).length,
      other_incomes: (data.other_incomes || []).length,
      discounts: (data.discounts || []).length,
      transfers: (data.transfers || []).length
    };
    const totalRecords = Object.values(counts).reduce((s, n) => s + n, 0);

    if (!confirm(`⚠️ همهٔ داده‌ها پاک می‌شوند!\n\n` +
      `طرف حساب‌ها: ${Utils.toPersianDigits(counts.parties)}\n` +
      `کالاها: ${Utils.toPersianDigits(counts.items)}\n` +
      `فاکتورها: ${Utils.toPersianDigits(counts.invoices)}\n` +
      `دریافت‌ها: ${Utils.toPersianDigits(counts.receipts)}\n` +
      `پرداخت‌ها: ${Utils.toPersianDigits(counts.payments)}\n` +
      `چک‌ها: ${Utils.toPersianDigits(counts.cheques)}\n` +
      `هزینه‌ها: ${Utils.toPersianDigits(counts.expenses)}\n` +
      `...\n\n` +
      `جمعاً ${Utils.toPersianDigits(totalRecords)} رکورد.\n\n` +
      `این عمل قابل بازگشت نیست. ادامه؟`)) return;

    if (!confirm('مطمئنی؟ همه‌چیز از بین می‌رود!')) return;

    localStorage.removeItem(DB.KEY);
    Utils.toast('همهٔ داده‌ها پاک شد', 'success');
    setTimeout(() => {
      App.data = DB.load();
      App.reload();
    }, 800);
  }
};