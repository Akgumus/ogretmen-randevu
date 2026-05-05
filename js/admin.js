const Admin = (() => {
  const SESSION_KEY = "admin_logged_in";

  function isLoggedIn() {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  }

  function login(password) {
    if (password === APP_CONFIG.adminPassword) {
      sessionStorage.setItem(SESSION_KEY, "1");
      return true;
    }
    return false;
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  function teacherById(id) {
    return Storage.getTeachers().find(t => t.id === id);
  }

  function getFilteredBookings({ teacherId, date }) {
    let list = Storage.getBookings();
    if (teacherId) list = list.filter(b => b.teacherId === Number(teacherId));
    if (date) list = list.filter(b => b.date === date);
    list.sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
    return list;
  }

  function downloadJSON() {
    const blob = new Blob([Storage.exportAllJSON()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "randevular-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return {
    isLoggedIn,
    login,
    logout,
    teacherById,
    getFilteredBookings,
    downloadJSON
  };
})();
