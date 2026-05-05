const Slots = (() => {
  const DAY_NAMES = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
  const MONTH_NAMES = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
  ];

  function toMinutes(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  }

  function fromMinutes(total) {
    const h = Math.floor(total / 60);
    const m = total % 60;
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  }

  // Tek bir gün için slot başlangıç saatlerini üretir.
  // APP_CONFIG.sessions ve slotMinutes'a dayanır.
  function generateSlots() {
    const result = [];
    const dur = APP_CONFIG.slotMinutes;
    for (const session of APP_CONFIG.sessions) {
      const start = toMinutes(session.start);
      const end = toMinutes(session.end);
      for (let t = start; t + dur <= end; t += dur) {
        result.push(fromMinutes(t));
      }
    }
    return result;
  }

  // dateISO (YYYY-MM-DD), teacherId, bookings → her slot için {slot, taken, past}
  function getSlotStatus(teacherId, dateISO, bookings) {
    const slots = generateSlots();
    const taken = new Set(
      bookings
        .filter(b => b.teacherId === teacherId && b.date === dateISO)
        .map(b => b.slot)
    );
    const now = new Date();
    const today = formatDateISO(now);
    return slots.map(slot => {
      let past = false;
      if (dateISO === today) {
        const [h, m] = slot.split(":").map(Number);
        const slotEnd = new Date(now);
        slotEnd.setHours(h, m + APP_CONFIG.slotMinutes, 0, 0);
        if (slotEnd <= now) past = true;
      }
      return { slot, taken: taken.has(slot), past };
    });
  }

  function formatDateISO(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatDateTR(dateISO) {
    const [y, m, d] = dateISO.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return `${DAY_NAMES[dt.getDay()]} ${d} ${MONTH_NAMES[m - 1]}`;
  }

  // Bugünden başlayarak ileriye doğru ilk N hafta içi gününü döndürür.
  // Bugün hafta içi ise ve günün son slotu hâlâ geçmemişse bugün de listeye girer.
  function getNextWeekdays(count) {
    const days = [];
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    while (days.length < count) {
      const dow = cursor.getDay(); // 0 Pazar, 6 Cumartesi
      if (dow !== 0 && dow !== 6) {
        const iso = formatDateISO(cursor);
        // Eğer bugünse, hâlâ alınabilir slot var mı kontrol et
        if (iso === formatDateISO(new Date())) {
          const status = getSlotStatus(-1, iso, []);
          const hasFuture = status.some(s => !s.past);
          if (hasFuture) days.push(iso);
        } else {
          days.push(iso);
        }
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return days;
  }

  return {
    generateSlots,
    getSlotStatus,
    getNextWeekdays,
    formatDateISO,
    formatDateTR
  };
})();
