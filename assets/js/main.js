(()=> {
  // Site config (can be overridden by window.PRIME_SITE before this script loads)
  const CONFIG = window.PRIME_SITE || {
    phone: "07350527545",
    whatsapp: "447350527545",  // use international format without '+'
    email: "contact@primelogistics.co.site",
    blockedDates: []           // e.g. ["2026-02-20"]
  };

  const PHONE = String(CONFIG.phone || "").replace(/\s+/g, "") || "07350527545";
  const WHATSAPP = String(CONFIG.whatsapp || "447350527545").replace(/^\+/, "");
  const EMAIL = String(CONFIG.email || "contact@primelogistics.co.site");

  const $ = (sel) => document.querySelector(sel);
  const money = (n) => "£" + (Math.round(Number(n) * 100) / 100).toFixed(2);

  // -------------------------
  // Mobile navigation
  // -------------------------
  const burger = document.querySelector("[data-burger]");
  const mobile = document.querySelector("[data-mobile]");
  if (burger && mobile) {
    burger.addEventListener("click", () => mobile.classList.toggle("open"));
    mobile.addEventListener("click", (e) => {
      const a = e.target.closest("a");
      if (a) mobile.classList.remove("open");
    });
  }

  // -------------------------
  // Floating actions
  // -------------------------
  const floatCall = document.getElementById("floatCall");
  const floatWA = document.getElementById("floatWA");
  if (floatCall) floatCall.href = `tel:${PHONE}`;
  if (floatWA) floatWA.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hi Prime, I'd like a quote please.")}`;

  // -------------------------
  // Smooth scroll (View Services etc.)
  // -------------------------
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-scroll]");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (!href.startsWith("#")) return;
    const el = document.querySelector(href);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    if (mobile && mobile.classList.contains("open")) mobile.classList.remove("open");
  });

  // =========================
  // HOME REMOVAL QUOTE SYSTEM
  // =========================
  const form = document.getElementById("calcForm");
  if (!form) return;

  // Rates
  const R = {
    minimumHours: 2,
    hourly: {
      self:  { noStairs: 45, withStairs: 48 },
      one:   { noStairs: 55, withStairs: 60 },
      two:   { noStairs: 80, withStairs: 90 },
      three: { noStairs: 110, withStairs: 110 }
    },
    depositPercent: 0.20
  };

  const blockedDates = Array.isArray(CONFIG.blockedDates) ? CONFIG.blockedDates : [];

  const crewKeyToRateKey = (v) => {
    if (v === "0") return "self";
    if (v === "1") return "one";
    if (v === "2") return "two";
    if (v === "3") return "three";
    return "one";
  };

  const mileageRate = (miles) => (miles <= 20 ? 1.50 : 1.80);

  // Optional steppers (hours + stairs)
  const setupStepper = (wrapperId, inputName) => {
    const wrap = document.getElementById(wrapperId);
    if (!wrap) return;
    const inp = form.elements[inputName];
    if (!inp) return;
    const minus = wrap.querySelector(".minus");
    const plus = wrap.querySelector(".plus");
    const min = parseFloat(inp.getAttribute("min") || "0");
    const max = parseFloat(inp.getAttribute("max") || "999");
    const step = parseFloat(inp.getAttribute("step") || "1");

    const set = (v) => {
      const n = Math.max(min, Math.min(max, v));
      inp.value = String(Math.round(n));
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    };

    minus && minus.addEventListener("click", () => set(parseFloat(inp.value || min) - step));
    plus  && plus.addEventListener("click", () => set(parseFloat(inp.value || min) + step));
  };

  setupStepper("hoursStepper", "hours");
  setupStepper("stairsPickStepper", "stairs_pick");
  setupStepper("stairsDropStepper", "stairs_drop");

  // Summary targets
  const out = {
    van: $("#sumVan"),
    crew: $("#sumCrew"),
    hours: $("#sumHours"),
    sp: $("#sumStairsP"),
    sd: $("#sumStairsD"),
    ass: $("#sumAssembly"),
    name: $("#sumName"),
    email: $("#sumEmail"),
    custPhone: $("#sumCustPhone"),
    info: $("#sumInfo"),
    rate: $("#sumHourly"),
    miles: $("#sumMiles"),
    total: $("#sumTotal"),
    dep: $("#sumDeposit")
  };

  const calc = () => {
    const hrs = Math.max(R.minimumHours, parseFloat(form.elements.hours?.value || R.minimumHours));
    const miles = Math.max(0, parseFloat(form.elements.miles?.value || 0));
    const sp = Math.max(0, parseInt(form.elements.stairs_pick?.value || 0, 10));
    const sd = Math.max(0, parseInt(form.elements.stairs_drop?.value || 0, 10));
    const hasStairs = sp > 0 || sd > 0;

    const rateKey = crewKeyToRateKey(String(form.elements.crew?.value || "1"));
    const baseHourly = hasStairs ? R.hourly[rateKey].withStairs : R.hourly[rateKey].noStairs;

    // Assembly/disassembly inputs may not exist on this page — keep safe defaults
    const assemblyYes = !!form.elements.assembly_yes?.checked;
    const assemblyType = assemblyYes ? (form.elements.assembly_type?.value || "small") : "none";
    const disassemblyYes = !!form.elements.disassembly_yes?.checked;

    const assemblyAdd = (assemblyType === "small") ? 20 : (assemblyType === "large") ? 30 : 0;
    const disassemblyAdd = disassemblyYes ? 10 : 0;

    const hourlyRate = baseHourly + assemblyAdd + disassemblyAdd;
    const hourlyCost = hourlyRate * hrs;

    const mRate = mileageRate(miles);
    const mileageCost = mRate * miles;

    const total = hourlyCost + mileageCost;

    const wantDeposit = !!document.getElementById("depositOpt")?.checked;
    const dep = wantDeposit ? total * R.depositPercent : 0;

    const dateVal = String(form.elements.date?.value || "");
    const blockedHint = document.getElementById("blockedHint");
    const isBlocked = !!(dateVal && blockedDates.includes(dateVal));
    if (blockedHint) blockedHint.style.display = isBlocked ? "block" : "none";

    // Write summary
    if (out.van) {
      const sel = form.elements.van_size;
      out.van.textContent = sel ? sel.options[sel.selectedIndex].text : "—";
    }
    if (out.crew) {
      const c = String(form.elements.crew?.value || "1");
      out.crew.textContent = c === "0" ? "Self loading" : `${c} movers`;
    }
    out.hours && (out.hours.textContent = `${hrs.toFixed(0)} hr`);
    out.sp && (out.sp.textContent = String(sp));
    out.sd && (out.sd.textContent = String(sd));

    if (out.ass) {
      const aLabel = (assemblyType === "none") ? "Assembly: No" : (assemblyType === "small" ? "Assembly: Small" : "Assembly: Large");
      const dLabel = disassemblyYes ? "Disassembly: Yes" : "Disassembly: No";
      out.ass.textContent = `${aLabel} • ${dLabel}`;
    }

    out.name && (out.name.textContent = form.elements.full_name?.value || "—");
    out.email && (out.email.textContent = form.elements.email?.value || "—");
    out.custPhone && (out.custPhone.textContent = form.elements.customer_phone?.value || "—");
    out.info && (out.info.textContent = form.elements.notes?.value || "—");

    out.rate && (out.rate.textContent = money(hourlyRate));
    // Do NOT show £/mile rate — only the mileage charge
    out.miles && (out.miles.textContent = money(mileageCost));
    out.total && (out.total.textContent = money(total));
    out.dep && (out.dep.textContent = dep ? money(dep) : "£0.00 (no deposit)");
  };

  // Live updates
  form.addEventListener("input", calc);
  const depOpt = document.getElementById("depositOpt");
  depOpt && depOpt.addEventListener("change", calc);

  // Auto mileage button (uses Nominatim; may fail if blocked by network)
  const autoBtn = document.getElementById("autoMiles");
  if (autoBtn) {
    autoBtn.addEventListener("click", async () => {
      const status = document.getElementById("milesStatus");
      try {
        status && (status.textContent = "Calculating…");
        const origin = String(form.elements.from_area?.value || "").trim();
        const dest = String(form.elements.to_area?.value || "").trim();
        if (!origin || !dest) { status && (status.textContent = "Add pickup + dropoff first."); return; }

        const geocode = async (q) => {
          const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
          const res = await fetch(url, { headers: { "Accept": "application/json" } });
          if (!res.ok) throw new Error("Geocode failed");
          const data = await res.json();
          if (!data || !data[0]) throw new Error("No results");
          return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
        };

        const A = await geocode(origin);
        const B = await geocode(dest);

        // Try OSRM road distance (meters)
        let miles = null;
        try {
          const osrm = `https://router.project-osrm.org/route/v1/driving/${A.lon},${A.lat};${B.lon},${B.lat}?overview=false`;
          const r = await fetch(osrm, { headers: { "Accept": "application/json" } });
          if (r.ok) {
            const j = await r.json();
            const meters = j?.routes?.[0]?.distance;
            if (typeof meters === "number") miles = (meters/1609.344);
          }
        } catch (_) {}

        // Fallback: haversine with uplift
        if (miles == null) {
          const Rearth = 6371;
          const toRad = (d) => d * Math.PI / 180;
          const dLat = toRad(B.lat - A.lat);
          const dLon = toRad(B.lon - A.lon);
          const aa = Math.sin(dLat/2)**2 + Math.cos(toRad(A.lat))*Math.cos(toRad(B.lat))*Math.sin(dLon/2)**2;
          const c = 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1-aa));
          const km = Rearth * c;
          miles = km * 0.621371 * 1.18; // uplift for typical driving routes
        }

        form.elements.miles.value = String(Math.round(miles * 10) / 10);
        status && (status.textContent = "Updated.");
        calc();
      } catch (e) {
        status && (status.textContent = "Couldn’t auto-calculate — enter miles manually (or use Open map).");
      }
    });

  }


  // Open map button (Google Maps directions) — always works
  const openMapBtn = document.getElementById("openMap");
  if (openMapBtn) {
    openMapBtn.addEventListener("click", () => {
      const fromEl = document.querySelector('[name="from_area"]');
      const toEl = document.querySelector('[name="to_area"]');
      const origin = String(fromEl?.value || "").trim();
      const dest = String(toEl?.value || "").trim();
      if (!origin || !dest) { alert("Add pickup + dropoff first."); return; }
      const url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}&travelmode=driving`;
      window.open(url, "_blank", "noopener");
    });
  }

  // Initial calculate
  calc();
})();


  // Smooth scroll for in-page anchors (e.g., Services on homepage)
  document.querySelectorAll('[data-scroll]').forEach(a=>{
    a.addEventListener('click', (e)=>{
      const href = a.getAttribute('href') || '';
      if(href.startsWith('#')){
        e.preventDefault();
        const el = document.querySelector(href);
        if(el) el.scrollIntoView({behavior:'smooth', block:'start'});
      }
    });
  });
