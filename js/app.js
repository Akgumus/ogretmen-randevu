(() => {
  // ---------- DOM yardımcıları ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") node.className = v;
      else if (k === "dataset") Object.assign(node.dataset, v);
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) node.setAttribute(k, v);
    }
    for (const c of [].concat(children)) {
      if (c == null || c === false) continue;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return node;
  }

  function setText(sel, text) {
    const n = $(sel);
    if (n) n.textContent = text;
  }

  // ---------- Router ----------
  const SECTIONS = ["anasayfa", "randevu", "sorgula", "yonetici"];

  function showSection(name) {
    if (!SECTIONS.includes(name)) name = "anasayfa";
    SECTIONS.forEach(s => {
      const node = document.getElementById("section-" + s);
      if (node) node.hidden = s !== name;
    });
    $$(".nav__link").forEach(a => {
      a.classList.toggle("nav__link--active", a.dataset.target === name);
    });
    if (name === "randevu") {
      if (wizard.step === 5) resetWizard();
      renderWizard();
    }
    if (name === "sorgula") renderLookup();
    if (name === "yonetici") renderAdmin();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function currentRoute() {
    return (location.hash || "#anasayfa").slice(1);
  }

  window.addEventListener("hashchange", () => showSection(currentRoute()));

  // ---------- Anasayfa ----------
  function renderHome() {
    setText("#school-name", APP_CONFIG.schoolName);
    const morning = APP_CONFIG.sessions[0];
    const afternoon = APP_CONFIG.sessions[1];
    setText("#school-hours", `${morning.start}–${morning.end}  ·  ${afternoon.start}–${afternoon.end}`);
    setText("#slot-duration", `${APP_CONFIG.slotMinutes} dakika`);
  }

  // ---------- Randevu sihirbazı ----------
  const wizard = { step: 1, teacherId: null, date: null, slot: null };

  function resetWizard() {
    wizard.step = 1;
    wizard.teacherId = null;
    wizard.date = null;
    wizard.slot = null;
  }

  function goStep(n) {
    wizard.step = n;
    renderWizard();
  }

  function renderWizard() {
    const root = $("#wizard");
    if (!root) return;
    root.innerHTML = "";
    root.appendChild(renderStepper());
    if (wizard.step === 1) root.appendChild(renderStep1());
    else if (wizard.step === 2) root.appendChild(renderStep2());
    else if (wizard.step === 3) root.appendChild(renderStep3());
    else if (wizard.step === 4) root.appendChild(renderStep4());
    else if (wizard.step === 5) root.appendChild(renderStep5Success(wizard._lastBooking));
  }

  function renderStepper() {
    const labels = ["1. Öğretmen", "2. Gün", "3. Saat", "4. Bilgiler"];
    const wrap = el("ol", { class: "stepper" });
    labels.forEach((label, i) => {
      const stepNum = i + 1;
      const cls =
        wizard.step > stepNum ? "stepper__item stepper__item--done" :
        wizard.step === stepNum ? "stepper__item stepper__item--active" :
        "stepper__item";
      wrap.appendChild(el("li", { class: cls }, label));
    });
    return wrap;
  }

  // Adım 1: Öğretmen seç
  function renderStep1() {
    const teachers = Storage.getTeachers();
    const grid = el("div", { class: "card-grid" });
    teachers.forEach(t => {
      const selected = wizard.teacherId === t.id;
      const card = el("button", {
        class: "teacher-card" + (selected ? " teacher-card--selected" : ""),
        type: "button",
        "aria-pressed": selected ? "true" : "false",
        onclick: () => { wizard.teacherId = t.id; goStep(2); }
      }, [
        el("div", { class: "teacher-card__name" }, t.name),
        el("div", { class: "teacher-card__branch" }, t.branch)
      ]);
      grid.appendChild(card);
    });

    return el("section", { class: "wizard-step" }, [
      el("h2", {}, "Öğretmen Seçin"),
      el("p", { class: "muted" }, "Görüşmek istediğiniz öğretmeni seçin."),
      grid
    ]);
  }

  // Adım 2: Gün seç
  function renderStep2() {
    const days = Slots.getNextWeekdays(APP_CONFIG.bookingDaysAhead);
    const teacher = Admin.teacherById(wizard.teacherId);
    const list = el("div", { class: "day-list" });

    days.forEach(d => {
      const selected = wizard.date === d;
      list.appendChild(el("button", {
        class: "day-btn" + (selected ? " day-btn--selected" : ""),
        type: "button",
        onclick: () => { wizard.date = d; goStep(3); }
      }, Slots.formatDateTR(d)));
    });

    return el("section", { class: "wizard-step" }, [
      el("h2", {}, "Gün Seçin"),
      el("p", { class: "muted" }, `Seçilen öğretmen: ${teacher ? teacher.name : "—"}`),
      list,
      navButtons({ back: () => goStep(1) })
    ]);
  }

  // Adım 3: Saat seç
  function renderStep3() {
    const bookings = Storage.getBookings();
    const status = Slots.getSlotStatus(wizard.teacherId, wizard.date, bookings);
    const teacher = Admin.teacherById(wizard.teacherId);

    const grid = el("div", { class: "slot-grid" });
    status.forEach(({ slot, taken, past }) => {
      const disabled = taken || past;
      const selected = wizard.slot === slot;
      let cls = "slot-btn";
      if (taken) cls += " slot-btn--taken";
      else if (past) cls += " slot-btn--past";
      else if (selected) cls += " slot-btn--selected";
      grid.appendChild(el("button", {
        class: cls,
        type: "button",
        disabled: disabled ? "disabled" : null,
        onclick: () => { if (!disabled) { wizard.slot = slot; goStep(4); } }
      }, [
        el("span", { class: "slot-btn__time" }, slot),
        el("span", { class: "slot-btn__status" },
          taken ? "Dolu" : past ? "Geçti" : "Boş")
      ]));
    });

    return el("section", { class: "wizard-step" }, [
      el("h2", {}, "Saat Seçin"),
      el("p", { class: "muted" }, `${teacher ? teacher.name : ""} — ${Slots.formatDateTR(wizard.date)}`),
      grid,
      el("div", { class: "legend" }, [
        legendItem("legend__dot--free", "Boş"),
        legendItem("legend__dot--taken", "Dolu"),
        legendItem("legend__dot--past", "Geçti")
      ]),
      navButtons({ back: () => goStep(2) })
    ]);
  }

  function legendItem(dotCls, label) {
    return el("span", { class: "legend__item" }, [
      el("span", { class: "legend__dot " + dotCls }),
      label
    ]);
  }

  // Adım 4: Form
  function renderStep4() {
    const teacher = Admin.teacherById(wizard.teacherId);
    const summary = el("div", { class: "summary" }, [
      el("div", {}, [el("strong", {}, "Öğretmen: "), teacher ? teacher.name : "—"]),
      el("div", {}, [el("strong", {}, "Tarih: "), Slots.formatDateTR(wizard.date)]),
      el("div", {}, [el("strong", {}, "Saat: "), wizard.slot])
    ]);

    const errBox = el("div", { class: "error-box", role: "alert", hidden: "hidden" });

    const form = el("form", {
      class: "form",
      onsubmit: (ev) => {
        ev.preventDefault();
        const result = Booking.createBooking({
          teacherId: wizard.teacherId,
          date: wizard.date,
          slot: wizard.slot,
          parentName: $("#f-parent").value,
          studentName: $("#f-student").value,
          studentClass: $("#f-class").value,
          phone: $("#f-phone").value,
          note: $("#f-note").value
        });
        if (!result.ok) {
          errBox.textContent = result.error;
          errBox.hidden = false;
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        wizard._lastBooking = result.booking;
        goStep(5);
      }
    }, [
      formField("f-parent",  "Veli Adı Soyadı",     { required: true, autocomplete: "name" }),
      formField("f-student", "Öğrenci Adı Soyadı",  { required: true }),
      formField("f-class",   "Öğrencinin Sınıfı",   { required: true, placeholder: "Örn. 5-A" }),
      formField("f-phone",   "Telefon Numarası",     { required: true, inputmode: "numeric", placeholder: "5XX XXX XX XX", autocomplete: "tel" }),
      formField("f-note",    "Görüşme Konusu (opsiyonel)", { multiline: true, placeholder: "Kısa açıklama" }),
      el("div", { class: "form__actions" }, [
        el("button", { type: "button", class: "btn btn--ghost", onclick: () => goStep(3) }, "Geri"),
        el("button", { type: "submit", class: "btn btn--primary" }, "Randevuyu Onayla")
      ])
    ]);

    return el("section", { class: "wizard-step" }, [
      el("h2", {}, "Bilgilerinizi Girin"),
      summary,
      errBox,
      form
    ]);
  }

  function formField(id, label, opts = {}) {
    const input = opts.multiline
      ? el("textarea", { id, name: id, rows: "3", placeholder: opts.placeholder || "" })
      : el("input", {
          id, name: id, type: "text",
          required: opts.required ? "required" : null,
          placeholder: opts.placeholder || "",
          inputmode: opts.inputmode || null,
          autocomplete: opts.autocomplete || null
        });
    return el("div", { class: "form__row" }, [
      el("label", { for: id }, label + (opts.required ? " *" : "")),
      input
    ]);
  }

  // Adım 5: Başarı ekranı
  function renderStep5Success(b) {
    const teacher = Admin.teacherById(b.teacherId);
    return el("section", { class: "wizard-step success" }, [
      el("div", { class: "success__icon" }, "✓"),
      el("h2", {}, "Randevunuz Oluşturuldu"),
      el("div", { class: "summary" }, [
        el("div", {}, [el("strong", {}, "Öğretmen: "), teacher ? teacher.name : "—"]),
        el("div", {}, [el("strong", {}, "Tarih: "), Slots.formatDateTR(b.date)]),
        el("div", {}, [el("strong", {}, "Saat: "), b.slot]),
        el("div", {}, [el("strong", {}, "Veli: "), b.parentName]),
        el("div", {}, [el("strong", {}, "Öğrenci: "), `${b.studentName} (${b.studentClass})`])
      ]),
      el("p", { class: "muted" }, "Randevunuzu daha sonra telefon numaranızla \"Randevumu Sorgula\" bölümünden görüntüleyebilir veya iptal edebilirsiniz."),
      el("div", { class: "form__actions" }, [
        el("button", { type: "button", class: "btn btn--primary", onclick: () => { resetWizard(); renderWizard(); } }, "Yeni Randevu Al"),
        el("a", { class: "btn btn--ghost", href: "#sorgula" }, "Randevumu Görüntüle")
      ])
    ]);
  }

  function navButtons({ back }) {
    return el("div", { class: "form__actions" }, [
      back ? el("button", { type: "button", class: "btn btn--ghost", onclick: back }, "Geri") : null
    ].filter(Boolean));
  }

  // ---------- Sorgula ----------
  function renderLookup() {
    const root = $("#lookup");
    if (!root) return;
    root.innerHTML = "";

    const errBox = el("div", { class: "error-box", role: "alert", hidden: "hidden" });
    const results = el("div", { class: "lookup-results" });

    const form = el("form", {
      class: "form form--inline",
      onsubmit: (ev) => {
        ev.preventDefault();
        const phone = $("#lookup-phone").value;
        const r = Booking.lookupByPhone(phone);
        if (!r.ok) { errBox.textContent = r.error; errBox.hidden = false; results.innerHTML = ""; return; }
        errBox.hidden = true;
        renderLookupList(results, r.bookings);
      }
    }, [
      el("div", { class: "form__row" }, [
        el("label", { for: "lookup-phone" }, "Telefon Numaranız"),
        el("input", { id: "lookup-phone", type: "text", inputmode: "numeric", placeholder: "5XX XXX XX XX", required: "required" })
      ]),
      el("button", { type: "submit", class: "btn btn--primary" }, "Sorgula")
    ]);

    root.appendChild(el("p", { class: "muted" }, "Telefon numaranızla aldığınız randevuları görüntüleyebilir, iptal edebilirsiniz."));
    root.appendChild(form);
    root.appendChild(errBox);
    root.appendChild(results);
  }

  function renderLookupList(container, bookings) {
    container.innerHTML = "";
    if (bookings.length === 0) {
      container.appendChild(el("p", { class: "muted" }, "Bu numarayla kayıtlı randevu bulunamadı."));
      return;
    }
    bookings.forEach(b => {
      const teacher = Admin.teacherById(b.teacherId);
      container.appendChild(el("article", { class: "booking-card" }, [
        el("header", { class: "booking-card__header" }, [
          el("h3", {}, teacher ? teacher.name : "—"),
          el("span", { class: "booking-card__when" }, `${Slots.formatDateTR(b.date)} · ${b.slot}`)
        ]),
        el("div", { class: "booking-card__body" }, [
          el("div", {}, [el("strong", {}, "Öğrenci: "), `${b.studentName} (${b.studentClass})`]),
          el("div", {}, [el("strong", {}, "Veli: "), b.parentName]),
          b.note ? el("div", {}, [el("strong", {}, "Not: "), b.note]) : null
        ].filter(Boolean)),
        el("div", { class: "booking-card__actions" }, [
          el("button", {
            class: "btn btn--danger",
            type: "button",
            onclick: () => {
              if (confirm("Bu randevuyu iptal etmek istediğinizden emin misiniz?")) {
                Booking.cancel(b.id);
                renderLookup();
                // Yeniden sorgula:
                const phoneEl = $("#lookup-phone");
                if (phoneEl) phoneEl.value = b.phone;
              }
            }
          }, "İptal Et")
        ])
      ]));
    });
  }

  // ---------- Yönetici ----------
  function renderAdmin() {
    const root = $("#admin");
    if (!root) return;
    root.innerHTML = "";
    if (!Admin.isLoggedIn()) { renderAdminLogin(root); return; }
    renderAdminPanel(root);
  }

  function renderAdminLogin(root) {
    const errBox = el("div", { class: "error-box", role: "alert", hidden: "hidden" });
    const form = el("form", {
      class: "form",
      onsubmit: (ev) => {
        ev.preventDefault();
        const ok = Admin.login($("#admin-pass").value);
        if (!ok) { errBox.textContent = "Şifre hatalı."; errBox.hidden = false; return; }
        renderAdmin();
      }
    }, [
      el("div", { class: "form__row" }, [
        el("label", { for: "admin-pass" }, "Yönetici Şifresi"),
        el("input", { id: "admin-pass", type: "password", required: "required", autocomplete: "current-password" })
      ]),
      el("button", { type: "submit", class: "btn btn--primary" }, "Giriş Yap")
    ]);
    root.appendChild(el("h2", {}, "Yönetici Girişi"));
    root.appendChild(errBox);
    root.appendChild(form);
  }

  function renderAdminPanel(root) {
    root.appendChild(el("div", { class: "admin-header" }, [
      el("h2", {}, "Yönetici Paneli"),
      el("button", { class: "btn btn--ghost", onclick: () => { Admin.logout(); renderAdmin(); } }, "Çıkış")
    ]));

    // Sekmeler
    const tabs = el("div", { class: "tabs" });
    const tabBookings = el("button", { class: "tab tab--active", type: "button" }, "Randevular");
    const tabTeachers = el("button", { class: "tab", type: "button" }, "Öğretmenler");
    tabs.appendChild(tabBookings);
    tabs.appendChild(tabTeachers);
    root.appendChild(tabs);

    const panel = el("div", { class: "tab-panel" });
    root.appendChild(panel);

    function showBookings() {
      tabBookings.classList.add("tab--active");
      tabTeachers.classList.remove("tab--active");
      renderAdminBookings(panel);
    }
    function showTeachers() {
      tabTeachers.classList.add("tab--active");
      tabBookings.classList.remove("tab--active");
      renderAdminTeachers(panel);
    }
    tabBookings.addEventListener("click", showBookings);
    tabTeachers.addEventListener("click", showTeachers);
    showBookings();
  }

  function renderAdminBookings(panel) {
    panel.innerHTML = "";

    const filterTeacher = el("select", { id: "filter-teacher" }, [
      el("option", { value: "" }, "Tüm Öğretmenler"),
      ...Storage.getTeachers().map(t => el("option", { value: String(t.id) }, t.name))
    ]);
    const filterDate = el("input", { id: "filter-date", type: "date" });
    const refreshBtn = el("button", { type: "button", class: "btn btn--ghost" }, "Filtrele");
    const exportBtn = el("button", { type: "button", class: "btn btn--ghost" }, "JSON İndir");
    const clearBtn = el("button", { type: "button", class: "btn btn--danger" }, "Tüm Randevuları Sil");

    const tableWrap = el("div", { class: "table-wrap" });

    function refresh() {
      const list = Admin.getFilteredBookings({
        teacherId: filterTeacher.value || null,
        date: filterDate.value || null
      });
      renderBookingsTable(tableWrap, list, refresh);
    }

    refreshBtn.addEventListener("click", refresh);
    filterTeacher.addEventListener("change", refresh);
    filterDate.addEventListener("change", refresh);
    exportBtn.addEventListener("click", () => Admin.downloadJSON());
    clearBtn.addEventListener("click", () => {
      if (confirm("TÜM randevular kalıcı olarak silinecek. Devam edilsin mi?")) {
        Storage.clearBookings();
        refresh();
      }
    });

    panel.appendChild(el("div", { class: "filters" }, [
      el("label", {}, [el("span", {}, "Öğretmen"), filterTeacher]),
      el("label", {}, [el("span", {}, "Tarih"), filterDate]),
      refreshBtn,
      el("div", { class: "filters__spacer" }),
      exportBtn,
      clearBtn
    ]));
    panel.appendChild(tableWrap);
    refresh();
  }

  function renderBookingsTable(wrap, list, onChange) {
    wrap.innerHTML = "";
    if (list.length === 0) {
      wrap.appendChild(el("p", { class: "muted" }, "Bu filtre için randevu yok."));
      return;
    }
    const table = el("table", { class: "data-table" });
    table.appendChild(el("thead", {}, el("tr", {}, [
      "Tarih", "Saat", "Öğretmen", "Veli", "Öğrenci", "Sınıf", "Telefon", "Not", ""
    ].map(h => el("th", {}, h)))));
    const tbody = el("tbody");
    list.forEach(b => {
      const t = Admin.teacherById(b.teacherId);
      tbody.appendChild(el("tr", {}, [
        el("td", {}, Slots.formatDateTR(b.date)),
        el("td", {}, b.slot),
        el("td", {}, t ? t.name : "—"),
        el("td", {}, b.parentName),
        el("td", {}, b.studentName),
        el("td", {}, b.studentClass),
        el("td", {}, b.phone),
        el("td", { class: "note-cell" }, b.note || "—"),
        el("td", {}, el("button", {
          class: "btn btn--danger btn--sm",
          type: "button",
          onclick: () => {
            if (confirm("Bu randevu silinsin mi?")) {
              Storage.deleteBooking(b.id);
              onChange();
            }
          }
        }, "Sil"))
      ]));
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    wrap.appendChild(el("p", { class: "muted" }, `Toplam ${list.length} randevu`));
  }

  function renderAdminTeachers(panel) {
    panel.innerHTML = "";
    const teachers = Storage.getTeachers().slice();

    const list = el("div", { class: "teacher-edit-list" });
    teachers.forEach((t, idx) => {
      list.appendChild(el("div", { class: "teacher-edit-row" }, [
        el("span", { class: "teacher-edit-row__id" }, "#" + t.id),
        el("input", {
          type: "text", value: t.name, "aria-label": "Ad",
          oninput: (ev) => { teachers[idx].name = ev.target.value; }
        }),
        el("input", {
          type: "text", value: t.branch, "aria-label": "Branş",
          oninput: (ev) => { teachers[idx].branch = ev.target.value; }
        })
      ]));
    });

    const saveBtn = el("button", {
      class: "btn btn--primary",
      type: "button",
      onclick: () => {
        Storage.saveTeachers(teachers);
        alert("Öğretmen listesi kaydedildi.");
      }
    }, "Kaydet");

    const resetBtn = el("button", {
      class: "btn btn--ghost",
      type: "button",
      onclick: () => {
        if (confirm("Öğretmen listesi varsayılana sıfırlansın mı?")) {
          localStorage.removeItem("ogretmenler");
          renderAdminTeachers(panel);
        }
      }
    }, "Varsayılana Sıfırla");

    panel.appendChild(el("p", { class: "muted" }, "Ad ve branş bilgilerini düzenleyip 'Kaydet'e basın. Değişiklikler tarayıcıda saklanır."));
    panel.appendChild(list);
    panel.appendChild(el("div", { class: "form__actions" }, [saveBtn, resetBtn]));
  }

  // ---------- Init ----------
  function init() {
    renderHome();
    showSection(currentRoute());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
