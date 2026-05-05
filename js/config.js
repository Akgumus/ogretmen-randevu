const APP_CONFIG = {
  schoolName: "Okul Adı",

  // Yönetici şifresi — değiştirmek için bu satırı düzenleyin
  adminPassword: "okul2026",

  // Randevu süresi (dakika)
  slotMinutes: 30,

  // Okul saatleri — sabah ve öğleden sonra oturumları
  sessions: [
    { start: "08:30", end: "12:35" },
    { start: "13:20", end: "15:00" }
  ],

  // Kaç iş günü ileriye kadar randevu alınabilir (Pzt-Cuma sayar)
  bookingDaysAhead: 5,

  // Varsayılan öğretmenler — yönetici panelinden düzenlenebilir,
  // düzenlendiğinde localStorage["ogretmenler"] altına yazılır.
  defaultTeachers: [
    { id: 1,  name: "Öğretmen 1",  branch: "Branş" },
    { id: 2,  name: "Öğretmen 2",  branch: "Branş" },
    { id: 3,  name: "Öğretmen 3",  branch: "Branş" },
    { id: 4,  name: "Öğretmen 4",  branch: "Branş" },
    { id: 5,  name: "Öğretmen 5",  branch: "Branş" },
    { id: 6,  name: "Öğretmen 6",  branch: "Branş" },
    { id: 7,  name: "Öğretmen 7",  branch: "Branş" },
    { id: 8,  name: "Öğretmen 8",  branch: "Branş" },
    { id: 9,  name: "Öğretmen 9",  branch: "Branş" },
    { id: 10, name: "Öğretmen 10", branch: "Branş" },
    { id: 11, name: "Öğretmen 11", branch: "Branş" },
    { id: 12, name: "Öğretmen 12", branch: "Branş" },
    { id: 13, name: "Öğretmen 13", branch: "Branş" },
    { id: 14, name: "Öğretmen 14", branch: "Branş" },
    { id: 15, name: "Öğretmen 15", branch: "Branş" },
    { id: 16, name: "Öğretmen 16", branch: "Branş" },
    { id: 17, name: "Öğretmen 17", branch: "Branş" },
    { id: 18, name: "Öğretmen 18", branch: "Branş" },
    { id: 19, name: "Öğretmen 19", branch: "Branş" },
    { id: 20, name: "Öğretmen 20", branch: "Branş" }
  ]
};
