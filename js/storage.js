const Storage = (() => {
  const KEY_BOOKINGS = "randevular";
  const KEY_TEACHERS = "ogretmenler";

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getBookings() {
    return read(KEY_BOOKINGS, []);
  }

  function saveBooking(b) {
    const all = getBookings();
    all.push(b);
    write(KEY_BOOKINGS, all);
  }

  function deleteBooking(id) {
    const all = getBookings().filter(b => b.id !== id);
    write(KEY_BOOKINGS, all);
  }

  function clearBookings() {
    write(KEY_BOOKINGS, []);
  }

  function getTeachers() {
    const stored = read(KEY_TEACHERS, null);
    if (stored && Array.isArray(stored) && stored.length > 0) return stored;
    return APP_CONFIG.defaultTeachers.slice();
  }

  function saveTeachers(list) {
    write(KEY_TEACHERS, list);
  }

  function exportAllJSON() {
    return JSON.stringify(
      { bookings: getBookings(), teachers: getTeachers(), exportedAt: new Date().toISOString() },
      null,
      2
    );
  }

  return {
    getBookings,
    saveBooking,
    deleteBooking,
    clearBookings,
    getTeachers,
    saveTeachers,
    exportAllJSON
  };
})();
