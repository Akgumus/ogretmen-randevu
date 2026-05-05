const Booking = (() => {
  // 10 haneli normalize: sadece rakam, baştaki 0 atılır, son 10 hane alınır.
  function normalizePhone(raw) {
    const digits = (raw || "").replace(/\D/g, "");
    let s = digits;
    if (s.startsWith("0")) s = s.slice(1);
    if (s.startsWith("90") && s.length > 10) s = s.slice(2);
    if (s.length > 10) s = s.slice(-10);
    return s;
  }

  function isValidPhone(phone) {
    return /^\d{10}$/.test(phone);
  }

  // Aynı telefon aynı öğretmenden 1 randevu kuralı
  function canBook(phone, teacherId, bookings) {
    return !bookings.some(b => b.phone === phone && b.teacherId === teacherId);
  }

  function isSlotTaken(teacherId, date, slot, bookings) {
    return bookings.some(b => b.teacherId === teacherId && b.date === date && b.slot === slot);
  }

  // {teacherId, date, slot, parentName, studentName, studentClass, phone, note}
  // Hata varsa {ok:false, error}, başarılıysa {ok:true, booking}
  function createBooking(input) {
    const phone = normalizePhone(input.phone);
    if (!isValidPhone(phone)) return { ok: false, error: "Telefon numarası 10 haneli olmalıdır (örn. 5XX XXX XX XX)." };
    if (!input.parentName || input.parentName.trim().length < 2) return { ok: false, error: "Veli adı soyadı girilmelidir." };
    if (!input.studentName || input.studentName.trim().length < 2) return { ok: false, error: "Öğrenci adı soyadı girilmelidir." };
    if (!input.studentClass || input.studentClass.trim().length < 1) return { ok: false, error: "Öğrencinin sınıfı girilmelidir." };

    const bookings = Storage.getBookings();

    if (isSlotTaken(input.teacherId, input.date, input.slot, bookings)) {
      return { ok: false, error: "Bu slot başka bir veli tarafından alınmış. Lütfen başka bir saat seçin." };
    }

    if (!canBook(phone, input.teacherId, bookings)) {
      return { ok: false, error: "Bu telefon numarası bu öğretmenden zaten randevu almış. Aynı öğretmenden bir kez randevu alabilirsiniz." };
    }

    const booking = {
      id: "b_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
      teacherId: input.teacherId,
      date: input.date,
      slot: input.slot,
      parentName: input.parentName.trim(),
      studentName: input.studentName.trim(),
      studentClass: input.studentClass.trim(),
      phone: phone,
      note: (input.note || "").trim(),
      createdAt: new Date().toISOString()
    };
    Storage.saveBooking(booking);
    return { ok: true, booking };
  }

  function lookupByPhone(phoneRaw) {
    const phone = normalizePhone(phoneRaw);
    if (!isValidPhone(phone)) return { ok: false, error: "Geçerli bir 10 haneli telefon numarası girin." };
    const matches = Storage.getBookings()
      .filter(b => b.phone === phone)
      .sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
    return { ok: true, bookings: matches };
  }

  function cancel(id) {
    Storage.deleteBooking(id);
  }

  return {
    normalizePhone,
    isValidPhone,
    canBook,
    isSlotTaken,
    createBooking,
    lookupByPhone,
    cancel
  };
})();
