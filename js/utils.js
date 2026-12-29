// ─── نرمال‌سازی ───
const Utils = {
  normalize(s) {
    if (!s) return '';
    return s
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/ة/g, 'ه')
      .replace(/[أإآ]/g, 'ا')
      .replace(/\u200c/g, ' ')
      .toLowerCase()
      .trim();
  },

  // ─── اعداد ───
  toPersianDigits(n) {
    const fa = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
    return String(n).replace(/\d/g, d => fa[d]);
  },

  formatNumber(n) {
    if (n === null || n === undefined) return '۰';
    const num = Math.round(Number(n));
    const sign = num < 0 ? '−' : '';
    const abs = Math.abs(num).toString();
    const sep = abs.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
    return sign + this.toPersianDigits(sep);
  },

  parseNumber(s) {
    if (!s) return 0;
    const cleaned = String(s)
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[٬,]/g, '')
      .replace(/\s/g, '');
    const n = Number(cleaned);
    return isNaN(n) ? 0 : n;
  },

  // ─── تاریخ شمسی ───
  today() {
    const now = new Date();
    const fmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric', month: '2-digit', day: '2-digit'
    });
    const parts = fmt.formatToParts(now);
    const y = parts.find(p => p.type === 'year').value;
    const m = parts.find(p => p.type === 'month').value;
    const d = parts.find(p => p.type === 'day').value;
    return `${y}-${m}-${d}`;
  },

  displayDate(dateStr) {
    if (!dateStr) return '—';
    return this.toPersianDigits(dateStr.replace(/-/g, '/'));
  },

  // ─── تجزیهٔ تاریخ شمسی ───
  parseJalali(str) {
    if (!str) return null;
    const parts = str.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return { year: parts[0], month: parts[1], day: parts[2] };
  },

  // ─── تعداد روز بین دو تاریخ شمسی ───
  // مثبت یعنی `to` بعد از `from` است
  daysBetween(from, to) {
    if (!from || !to) return 0;
    const a = this.parseJalali(from);
    const b = this.parseJalali(to);
    if (!a || !b) return 0;
    // تبدیل ساده: هر سال ۳۶۵، هر ماه ۳۰، هر روز ۱
    const toDays = (j) => j.year * 365 + j.month * 30 + j.day;
    return toDays(b) - toDays(a);
  },

  // ─── آی‌دی ───
  uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  },

  // ─── Toast ───
  toast(msg, type = 'info') {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }
};