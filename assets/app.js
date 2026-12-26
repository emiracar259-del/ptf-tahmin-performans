/* PTF tahmin karnesi: yalnız açıklanmış günlerin sonuçlarını gösterir. */
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  var AYLAR = { tr: ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"], en: ["January","February","March","April","May","June","July","August","September","October","November","December"] };
  var GUNLER = { tr: ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"], en: ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"] };
  var D, S, N, NT, C0, SAPTA = { a: 0, b: 0, mod: "gun" }, naif = false, DIL = "tr", MUHUR;

  function T(tr, en) { return DIL === "en" ? en : tr; }
  function f(x, b) { return x == null || isNaN(x) ? "—" : x.toLocaleString(T("tr-TR", "en-GB"), { maximumFractionDigits: b || 0, minimumFractionDigits: b || 0 }); }
  function yz(x) { return T("%" + f(x), f(x) + "%"); }
  function ss2(h) { return T(h.replace(":", "."), h.replace(".", ":")); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function gunT(g) { return new Date(Date.parse(D.bas + "T00:00:00Z") + g * 864e5); }
  function iso(g) { return gunT(g).toISOString().slice(0, 10); }
  function idx(s) { return Math.round((Date.parse(s + "T00:00:00Z") - Date.parse(D.bas + "T00:00:00Z")) / 864e5); }
  function ad(t, yil) { return t.getUTCDate() + " " + AYLAR[DIL][t.getUTCMonth()] + (yil ? " " + t.getUTCFullYear() : ""); }
  function adGun(g, yil) { var t = gunT(g), h = GUNLER[DIL][t.getUTCDay()]; return T(ad(t, yil) + " " + h, h + ", " + ad(t, yil)); }
  function dil(k, g) { return S[k].slice(g * 24, g * 24 + 24); }
  function dolu(a) { return a.length === 24 && a.every(function (v) { return v != null; }); }
  function modelGun(g) { var y = dil("yayin", g); return dolu(y) ? y : dil("ort", g); }
  function sapma(a, b) { var s = 0, n = 0; for (var i = 0; i < a.length; i++) if (a[i] != null && b[i] != null) { s += Math.abs(a[i] - b[i]); n++; } return n ? s / n : null; }
  function donem(k, g0, g1) { return sapma(S[k].slice(g0 * 24, g1 * 24), S.gercek.slice(g0 * 24, g1 * 24)); }
  function tavan(g) { var s = gunT(g).toISOString().slice(0, 10), v = 0; D.tavan.forEach(function (t) { if (s >= t[0]) v = t[1]; }); return v; }
  function ort(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }

  /* ---- saatlik çizgi grafiği ---- */
  function olcek(svg, tv, n) { n = n || 24;
    var w = svg.clientWidth || 800, h = svg.clientHeight || 320, L = 46, R = 14, T = 26, B = 28;
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    return { w: w, h: h, L: L, R: R, T: T, B: B, x: function (i) { return L + (w - L - R) * (n > 1 ? i / (n - 1) : .5); }, y: function (v) { return h - B - (h - B - T) * v / tv; } };
  }
  function zemin(o, tv, bos) {
    var s = "", adim = tv > 4000 ? 1500 : 1000;
    for (var v = 0; v <= tv; v += adim) if (tv - v > 250 || v === tv) s += '<line class="eks" x1="' + o.L + '" x2="' + (o.w - o.R) + '" y1="' + o.y(v) + '" y2="' + o.y(v) + '"/><text x="' + (o.L - 8) + '" y="' + (o.y(v) + 4) + '" text-anchor="end">' + f(v) + "</text>";
    if (bos) return s;
    s += '<line class="tav" x1="' + o.L + '" x2="' + (o.w - o.R) + '" y1="' + o.y(tv) + '" y2="' + o.y(tv) + '"/><text x="' + (o.w - o.R) + '" y="' + (o.y(tv) - 8) + '" text-anchor="end">' + T("Azami fiyat ", "Price cap ") + f(tv) + " TL/MWh</text>";
    for (var i = 0; i < 24; i += o.w < 560 ? 6 : 3) s += '<text x="' + o.x(i) + '" y="' + (o.h - 6) + '" text-anchor="middle">' + String(i).padStart(2, "0") + T(".00", ":00") + "</text>";
    return s;
  }
  function yol(a, o) { var s = "", k = false; a.forEach(function (v, i) { if (v == null) { k = false; return; } s += (k ? "L" : "M") + o.x(i).toFixed(1) + " " + o.y(v).toFixed(1); k = true; }); return s; }
  function iz(a, o, c) { return '<path' + (c.indexOf("cizil") > 0 ? ' pathLength="1"' : "") + ' class="iz ' + c + '" d="' + yol(a, o) + '"/>'; }
  function etiket(a, b, o) {
    /* iki çizginin en çok ayrıldığı saatte adlarını yaz */
    var k = 3, e = -1; for (var i = 3; i < 20; i++) { var d = Math.abs(a[i] - b[i]); if (d > e) { e = d; k = i; } }
    var ust = a[k] >= b[k];
    function t(v, yu, c, s) { var y = Math.min(o.h - o.B - 6, Math.max(o.T + 14, o.y(v) + (yu ? -12 : 24))); return '<text class="et" style="fill:var(' + c + ')" text-anchor="middle" x="' + o.x(k) + '" y="' + y + '">' + s + "</text>"; }
    return t(a[k], ust, "--ink", T("Gerçekleşen", "Actual")) + t(b[k], !ust, "--model", T("Tahmin", "Forecast"));
  }

  /* ---- üst grafik: bir günden bütün döneme ---- */
  function seri(k, a, b) { var o = []; for (var g = a; g <= b; g++) o = o.concat(k === "m" ? modelGun(g) : dil(k, g)); return o; }
  function gunluk(x) { var o = []; for (var i = 0; i < x.length; i += 24) { var y = x.slice(i, i + 24).filter(function (v) { return v != null; }); o.push(y.length ? ort(y) : null); } return o; }
  /* çözünürlük: s saatlik, g günlük, h haftalık, a aylık, y yıllık ortalama; EN: seçilebileceği en kısa aralık (gün) */
  var EN = { s: 1, g: 2, h: 14, a: 45, y: 300 }, coz = null;
  function cozum(ns) { if (coz && EN[coz] > ns) coz = null; return coz || (ns <= 10 ? "s" : "g"); }
  function ortalama(x, i, j) { var t = 0, n = 0; for (; i < j; i++) if (x[i] != null) { t += x[i]; n++; } return n ? t / n : null; }
  function kovalar(c, a, b) {
    var o = [], son = null;
    if (c === "s") { for (var i = 0; i < (b - a + 1) * 24; i++) o.push({ h0: i, h1: i + 1, a: a + Math.floor(i / 24), b: a + Math.floor(i / 24) }); return o; }
    for (var g = a; g <= b; g++) {
      var t = gunT(g), k = c === "g" ? g : c === "h" ? Math.floor((g - (t.getUTCDay() + 6) % 7) + .5) : c === "a" ? t.getUTCFullYear() * 12 + t.getUTCMonth() : t.getUTCFullYear();
      if (son && son.k === k) { son.b = g; son.h1 = (g - a + 1) * 24; } else o.push(son = { k: k, a: g, b: g, h0: (g - a) * 24, h1: (g - a + 1) * 24 });
    }
    return o;
  }
  function eksenX(o, a, b) {
    var s = "", ns = b - a + 1, ic = o.w - o.L - o.R, son = -99, gun = ic / ns;
    function yaz(x, m) { if (x - son < (m.length > 5 ? 48 : son < o.L + 20 ? 66 : 48) || x > o.w - 18) return; son = x; s += '<text x="' + x + '" y="' + (o.h - 6) + '" text-anchor="' + (x < o.L + 14 ? "start" : "middle") + '">' + m + "</text>"; }
    if (ns === 1) { for (var i = 0; i < 24; i += o.w < 560 ? 6 : 3) yaz(o.X(i), ss2(String(i).padStart(2, "0") + ":00")); return s; }
    for (var g = a; g <= b; g++) {
      var t = gunT(g), x = o.X((g - a) * 24), kis = AYLAR[DIL][t.getUTCMonth()].slice(0, 3);
      if (ns <= 10) { if (g > a) s += '<line class="eks" x1="' + x + '" x2="' + x + '" y1="' + o.T + '" y2="' + (o.h - o.B) + '"/>'; if (gun > 44 || (g - a) % 2 === 0) s += '<text x="' + (x + gun / 2) + '" y="' + (o.h - 6) + '" text-anchor="middle">' + t.getUTCDate() + " " + kis + (gun > 92 ? " " + GUNLER[DIL][t.getUTCDay()].slice(0, 3) : "") + "</text>"; }
      else if (ns > 70) { if (t.getUTCDate() === 1) { if (g > a) s += '<line class="eks" x1="' + x + '" x2="' + x + '" y1="' + o.T + '" y2="' + (o.h - o.B) + '"/>'; yaz(x, kis + (t.getUTCMonth() === 0 || g < a + 31 ? " " + t.getUTCFullYear() : "")); } }
      else if ((g - a) % Math.max(1, Math.ceil(ns / (ic / 62))) === 0) yaz(x + gun / 2, t.getUTCDate() + " " + kis);
    }
    return s;
  }
  /* azami fiyat basamak basamak: her değişim kendi tarihinde görünür */
  function tavanCiz(o, a, b) {
    var p = [], s = ""; for (var g = a; g <= b; g++) { var v = tavan(g); if (p.length && p[p.length - 1].v === v) p[p.length - 1].b = g; else p.push({ v: v, a: g, b: g }); }
    var d = p.map(function (q, i) { return (i ? "V" : "M" + o.X(0).toFixed(1) + " ") + o.y(q.v).toFixed(1) + "H" + (q.b === b ? o.w - o.R : o.X((q.b - a + 1) * 24)).toFixed(1); }).join("");
    p.forEach(function (q, i) {
      var x0 = i ? o.X((q.a - a) * 24) : o.X(0), x1 = q.b === b ? o.w - o.R : o.X((q.b - a + 1) * 24), t = (i ? ad(gunT(q.a), true) + ": " : T("Azami fiyat ", "Price cap ")) + f(q.v) + (p.length === 1 ? " TL/MWh" : " TL"), sag = i === p.length - 1;
      if (sag || x1 - x0 > 120) s += '<text x="' + (sag ? x1 : x0 + 2) + '" y="' + (o.y(q.v) - 8) + '" text-anchor="' + (sag ? "end" : "start") + '">' + t + "</text>";
    });
    return '<path class="tav" d="' + d + '"/>' + s;
  }
  function anaCiz(anim) {
    var a = SAPTA.a, b = SAPTA.b, ns = b - a + 1, c = cozum(ns), H = ns * 24, y = seri("gercek", a, b), m = seri("m", a, b), nv = seri("d1", a, b), svg = $("ana-grafik"), tv = 0, basamak = c === "h" || c === "a" || c === "y";
    for (var g = a; g <= b; g++) tv = Math.max(tv, tavan(g));
    var o = olcek(svg, tv), W = o.w - o.L - o.R, an = anim && ns === 1, K = kovalar(c, a, b);
    o.X = function (h) { return o.L + W * Math.min(1, c === "s" ? h / (H - 1) : h / H); };
    K.forEach(function (k) { k.x = c === "s" ? o.X(k.h0) : o.X((k.h0 + k.h1) / 2); k.g = ortalama(y, k.h0, k.h1); k.m = ortalama(m, k.h0, k.h1); k.n = ortalama(nv, k.h0, k.h1); });
    function cz(q, s) {
      var d = "", acik = false; K.forEach(function (k) { if (k[q] == null) { acik = false; return; } var Y = o.y(k[q]).toFixed(1);
        d += basamak ? (acik ? "V" : "M" + o.X(k.h0).toFixed(1) + " ") + Y + "H" + o.X(k.h1).toFixed(1) : (acik ? "L" : "M") + k.x.toFixed(1) + " " + Y; acik = true; });
      return '<path' + (s.indexOf("cizil") > 0 ? ' pathLength="1"' : "") + ' class="iz ' + s + '" d="' + d + '"/>';
    }
    var dolgu = "", say = "";
    if (c === "s" && ns <= 10) { var ustu = K.filter(function (k) { return k.g != null && k.m != null; }); dolgu = '<path class="alan" d="M' + ustu.map(function (k) { return k.x.toFixed(1) + " " + o.y(k.g).toFixed(1); }).join("L") + "L" + ustu.slice().reverse().map(function (k) { return k.x.toFixed(1) + " " + o.y(k.m).toFixed(1); }).join("L") + 'Z"/>'; }
    if (basamak && W / K.length > 52) K.forEach(function (k) { if (k.g != null && o.X(k.h1) - o.X(k.h0) > 40) say += '<text class="et" text-anchor="middle" x="' + k.x + '" y="' + (o.y(Math.max(k.g, k.m || 0)) - 9) + '" style="fill:var(--ink)">' + f(k.g) + "</text>"; });
    svg.setAttribute("aria-label", T("Tahmin ve gerçekleşen fiyat", "Forecast and actual price") + ", " + aralikAd());
    svg.setAttribute("class", "grafik" + (K.length > 1500 ? " cok ince" : ns > 1 ? " cok" : ""));
    svg.innerHTML = zemin(o, tv, true) + eksenX(o, a, b) + tavanCiz(o, a, b) + dolgu + (naif ? cz("n", "nf") : "") + cz("m", "m" + (an ? " cizil" : "")) + cz("g", "g" + (an ? " cizil son" : "")) + say + '<g id="imlec"></g>';
    $("ara-ad").textContent = aralikAd();
    $("o-p").innerHTML = T("Ortalama fiyat: ", "Average price: ") + "<b>" + f(ortalama(y, 0, H)) + " TL</b>";
    $("o-m").innerHTML = T("Saatlik MAE (ortalama sapma): ", "Hourly MAE (average error): ") + "<b>" + f(sapma(m, y)) + " TL</b>";
    $("o-n").innerHTML = T("Naif yöntem MAE: ", "Naive method MAE: ") + "<b>" + f(sapma(nv, y)) + " TL</b>";
    $("o-d").textContent = donemAd(a, b);
    $("cizim-not").textContent = { s: ns > 1 ? T("Bir güne tıklayınca o gün açılır.", "Click a day to open it.") : "", g: T("Her nokta bir günün ortalaması. Tıklayınca o gün açılır.", "Each point is a daily average. Click to open that day."), h: T("Her basamak bir haftanın ortalaması. Tıklayınca o hafta açılır.", "Each step is a weekly average. Click to open that week."), a: T("Her basamak bir ayın ortalaması. Tıklayınca o ay açılır.", "Each step is a monthly average. Click to open that month."), y: T("Her basamak bir yılın, eldeki günlerinin ortalaması.", "Each step is a yearly average over the days available.") }[c];
    $("onceki").disabled = a <= 0; $("sonraki").disabled = b >= N - 1;
    $("t0").value = iso(a); $("t1").value = iso(b);
    document.querySelectorAll("#cozunurluk button").forEach(function (q) { q.setAttribute("aria-pressed", String(q.dataset.c === c)); });
    document.querySelectorAll("#aralik button").forEach(function (q) { q.setAttribute("aria-pressed", String(q.dataset.r === SAPTA.mod)); });
    document.querySelectorAll("#serit button").forEach(function (q) { q.setAttribute("aria-pressed", String(+q.dataset.g >= a && +q.dataset.g <= b)); });
    function yer(e) { var r = svg.getBoundingClientRect(), x = e.clientX - r.left, h = (x - o.L) / W * (c === "s" ? H - 1 : H); if (c === "s") return K[Math.max(0, Math.min(H - 1, Math.round(h)))]; for (var i = 0; i < K.length; i++) if (h < K[i].h1) return K[i]; return K[K.length - 1]; }
    function kovaAd(k) {
      if (c === "s") return (ns > 1 ? ad(gunT(k.a)) + " " : T("Saat ", "")) + ss2(String(k.h0 % 24).padStart(2, "0") + ":00");
      if (c === "g") return adGun(k.a);
      if (c === "a" ) return AYLAR[DIL][gunT(k.a).getUTCMonth()] + " " + gunT(k.a).getUTCFullYear();
      return ad(gunT(k.a)) + " – " + ad(gunT(k.b));
    }
    svg.onpointermove = function (e) {
      var k = yer(e), sag = k.x > o.w * .6, st = [[T("Gerçekleşen ", "Actual "), k.g, "#fff"], [T("Tahmin ", "Forecast "), k.m, "#a9cdf7"]], h = 30 + 22 * (naif ? 3 : 2); if (naif) st.push([T("Naif ", "Naive "), k.n, "#f8c48d"]);
      $("imlec").innerHTML = (basamak ? '<rect class="kovasec" x="' + o.X(k.h0) + '" width="' + (o.X(k.h1) - o.X(k.h0)) + '" y="' + o.T + '" height="' + (o.h - o.B - o.T) + '"/>' : '<line x1="' + k.x + '" x2="' + k.x + '" y1="' + o.T + '" y2="' + (o.h - o.B) + '" stroke="currentColor"/>') +
        '<g transform="translate(' + (k.x + (sag ? -206 : 10)) + "," + (o.h - o.B - h - 8) + ')"><rect width="196" height="' + h + '" fill="#474d56" rx="6"/><text x="12" y="21" style="fill:#fff;font-weight:700">' + kovaAd(k) + "</text>" + st.map(function (x, q) { return '<text x="12" y="' + (43 + 22 * q) + '" style="fill:' + x[2] + '">' + x[0] + f(x[1]) + " TL</text>"; }).join("") + "</g>";
    };
    svg.onpointerleave = function () { $("imlec").innerHTML = ""; };
    svg.onclick = ns > 1 && c !== "y" ? function (e) { var k = yer(e); coz = null; if (c === "h") donemSec("hafta", k.b); else if (c === "a") donemSec("ay", k.b); else sec_(k.a); } : null; svg.style.cursor = svg.onclick ? "pointer" : "";
    fircaCiz();
  }
  function cozSec(c) {
    var ns = SAPTA.b - SAPTA.a + 1; coz = c;
    if (EN[c] > ns) { if (c === "g") return donemSec("ay", SAPTA.b); if (c === "y") return ayarla(0, N - 1, ""); return donemSec("yil", Math.max(SAPTA.b, Math.min(N - 1, 364))); }
    anaCiz();
  }
  function aralikAd() {
    var a = SAPTA.a, b = SAPTA.b, x = gunT(a), y = gunT(b); if (a === b) return adGun(a, true);
    if (SAPTA.mod === "ay" && x.getUTCDate() === 1 && x.getUTCMonth() === y.getUTCMonth() && (b === N - 1 || gunT(b + 1).getUTCDate() === 1)) return AYLAR[DIL][y.getUTCMonth()] + " " + y.getUTCFullYear();
    return (x.getUTCFullYear() === y.getUTCFullYear() ? (x.getUTCMonth() === y.getUTCMonth() ? x.getUTCDate() : ad(x)) : ad(x, true)) + " – " + ad(y, true);
  }
  function donemAd(a, b) {
    var k = D.kaynak.slice(a, b + 1), g = k.split("g").length - 1, test = T("Test dönemi (", "Test period (") + ad(gunT(0), true) + " – " + ad(gunT(NT - 1), true) + ")", can = T("Canlı dönem (", "Live period (since ") + ad(gunT(C0), true) + T("'dan beri)", ")");
    if (a === b) {
      var u = D.uretim[iso(a)];
      if (k === "c") return can + ". " + T("Tahmin: ", "Forecast made: ") + ad(new Date(u.slice(0, 10) + "T00:00:00Z")) + ", " + ss2(u.slice(11)) + ". " + T("Piyasanın açıklaması: ", "Market announcement: ") + ad(gunT(a - 1)) + ", " + ss2("14:00") + ".";
      if (k === "g") return T("Bu tahmin zamanında üretilemedi, sonradan hesaplandı. Canlı karneye sayılmıyor.", "This forecast was not made in time and was computed later. It does not count in the live record.");
      return test + ".";
    }
    return (a >= C0 ? can : b < NT ? test : T("Test ve canlı dönem birlikte", "Test and live periods together")) + "." + (g && b >= NT ? " " + T(g + " gün sonradan hesaplandı.", g + (g > 1 ? " days were" : " day was") + " computed later.") : "");
  }
  function ayarla(a, b, mod, anim) {
    a = Math.round(a); b = Math.round(b); var n = b - a; if (a < 0) { a = 0; if (!mod) b = n; } if (b > N - 1) { b = N - 1; if (!mod) a = Math.max(0, b - n); } if (b < a) b = a;
    SAPTA = { a: a, b: b, mod: mod || (a === b ? "gun" : "ozel") }; anaCiz(anim); haliIsaret();
  }
  function donemSec(mod, g) {
    var t = gunT(g), h = (t.getUTCDay() + 6) % 7;
    if (mod === "gun") return ayarla(g, g, mod);
    if (mod === "hafta") return ayarla(g - h, g - h + 6, mod);
    if (mod === "yil") { g = Math.max(g, Math.min(N - 1, 364)); return ayarla(g - 364, g, mod); }
    var i = g - t.getUTCDate() + 1, s = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); ayarla(i, i + s - 1, mod);
  }
  /* g gününden k ay sonrası (ayın son gününü aşmaz) */
  function ayEk(g, k) { var t = gunT(g), y = t.getUTCFullYear(), m = t.getUTCMonth() + k, e = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return Math.round((Date.UTC(y, m, Math.min(t.getUTCDate(), e)) - Date.parse(D.bas + "T00:00:00Z")) / 864e5); }
  /* tarih kutuları: pencere boyu "Aralık" düğmesine göre; Özel'de iki tarih bağımsız */
  function bastan(a) { var m = SAPTA.mod; if (m === "ozel") return ayarla(a, Math.max(a, SAPTA.b), m); ayarla(a, m === "hafta" ? a + 6 : m === "ay" ? ayEk(a, 1) - 1 : m === "yil" ? a + 364 : a, m); }
  function sondan(b) { var m = SAPTA.mod; if (m === "ozel") return ayarla(Math.min(SAPTA.a, b), b, m); ayarla(m === "hafta" ? b - 6 : m === "ay" ? ayEk(b + 1, -1) : m === "yil" ? b - 364 : b, b, m); }
  function adim(y) {
    var s = SAPTA, n = s.b - s.a + 1;
    if (s.mod === "gun") sec_(s.b + y);
    else if (s.mod === "hafta") { y < 0 ? sondan(s.a - 1) : bastan(s.b + 1); }
    else if (s.mod === "ay") y < 0 ? (gunT(s.a).getUTCDate() === 1 ? donemSec("ay", s.a - 1) : sondan(s.a - 1)) : bastan(s.b + 1);
    else { var d = s.mod === "yil" ? 365 : n, u = s.mod === "yil" ? 365 : n, a = Math.max(0, Math.min(N - u, s.a + y * d)); ayarla(a, a + u - 1, s.mod); }
  }
  function sec_(g, kaydir) { g = Math.max(0, Math.min(N - 1, g)); ayarla(g, g, "gun"); if (kaydir) $("grafik").scrollIntoView({ block: "start" }); }

  /* sürüklenebilir küçük harita */
  var FO;
  function fircaCiz() {
    var v = $("firca"), w = v.clientWidth || 800, h = 64, G = FO || (FO = gunluk(S.gercek)), mx = Math.max.apply(null, G), x = function (g) { return g / N * w; }, s = "M0 " + h;
    G.forEach(function (q, g) { var y = h - 14 - (q || 0) / mx * (h - 20); s += "L" + x(g).toFixed(1) + " " + y.toFixed(1) + "L" + x(g + 1).toFixed(1) + " " + y.toFixed(1); });
    var ay = ""; G.forEach(function (q, g) { var t = gunT(g); if (t.getUTCDate() === 1 && (w > 700 || t.getUTCMonth() % 2 === 1)) ay += '<text x="' + (x(g) + 4) + '" y="' + (h - 3) + '">' + AYLAR[DIL][t.getUTCMonth()].slice(0, 3) + "</text>"; });
    var p = x(SAPTA.a), q = Math.max(p + 5, x(SAPTA.b + 1));
    v.setAttribute("viewBox", "0 0 " + w + " " + h); v.setAttribute("aria-label", T("Bütün dönem; seçili aralık işaretli", "Whole period with the selected range marked"));
    v.innerHTML = '<path class="fa" d="' + s + "L" + w + " " + h + 'Z"/>' + ay + '<rect class="fp" x="' + p + '" y="1" width="' + (q - p) + '" height="' + (h - 2) + '"/><rect class="fk" x="' + (p - 4) + '" y="18" width="7" height="28" rx="3"/><rect class="fk" x="' + (q - 3) + '" y="18" width="7" height="28" rx="3"/>';
  }
  function fircaKur() {
    var v = $("firca"), t = null;
    function g_(e) { var r = v.getBoundingClientRect(); return (e.clientX - r.left) / r.width * N; }
    v.onpointerdown = function (e) {
      var g = g_(e), r = v.getBoundingClientRect().width / N, da = Math.abs(g - SAPTA.a) * r, db = Math.abs(g - SAPTA.b - 1) * r, n = SAPTA.b - SAPTA.a;
      try { v.setPointerCapture(e.pointerId); } catch (x) {}
      if (Math.min(da, db) < 14) t = { k: n === 0 ? "?" : da < db ? "a" : "b", g: g };
      else { if (g < SAPTA.a || g > SAPTA.b + 1) kay(g - n / 2, n); t = { k: "p", g: g, a: SAPTA.a, n: n }; }
    };
    function kay(a, n) { a = Math.max(0, Math.min(N - 1 - n, Math.round(a))); if (a === SAPTA.a && n === SAPTA.b - SAPTA.a) return; SAPTA = { a: a, b: a + n, mod: n === 0 ? "gun" : n === 364 && SAPTA.mod === "yil" ? "yil" : "ozel" }; anaCiz(); haliIsaret(); }
    v.onpointermove = function (e) {
      if (!t) return; var g = g_(e); if (t.k === "?") { if (Math.abs(g - t.g) < .6) return; t.k = g < t.g ? "a" : "b"; }
      if (t.k === "p") kay(t.a + g - t.g, t.n); else if (t.k === "a") ayarla(Math.max(0, Math.min(SAPTA.b, g)), SAPTA.b); else ayarla(SAPTA.a, Math.min(N - 1, Math.max(SAPTA.a, g - 1)));
    };
    v.onpointerup = v.onpointercancel = function () { t = null; };
  }

  function serit() {
    var a = [], mx = 0;
    for (var g = C0; g < N; g++) { var y = dil("gercek", g), m = sapma(modelGun(g), y), n = sapma(dil("d1", g), y); mx = Math.max(mx, m, n); a.push({ g: g, m: m, n: n, k: D.kaynak[g] }); }
    $("serit").innerHTML = a.map(function (x) {
      return '<button type="button" class="' + x.k + '" data-g="' + x.g + '" title="' + adGun(x.g) + ": " + T("tahmin ", "forecast ") + f(x.m) + ", " + T("naif ", "naive ") + f(x.n) + ' TL" aria-label="' + adGun(x.g) + ", MAE " + f(x.m) + ' TL"><i class="n" style="height:' + 100 * x.n / mx + '%"></i><i style="height:' + 100 * x.m / mx + '%"></i></button>';
    }).join("");
    $("serit").onclick = function (e) { var b = e.target.closest("button"); if (b) sec_(+b.dataset.g, true); };
    var c = a.filter(function (x) { return x.k === "c"; }), kotu = c.reduce(function (p, x) { return x.m > p.m ? x : p; }), iyi = c.reduce(function (p, x) { return x.m < p.m ? x : p; });
    $("serit-ozet").textContent = T("Mavi tahmin, arkadaki gri sütun naif yöntem. Çizgililer sonradan hesaplandı. En iyi gün ", "Blue is the forecast, the grey column behind it the naive method. Striped days were computed later. Best day ") + ad(gunT(iyi.g)) + " (" + f(iyi.m) + T(" TL), en kötü gün ", " TL), worst day ") + ad(gunT(kotu.g)) + " (" + f(kotu.m) + " TL).";
    return { c: c, g: a.length - c.length, m: ort(c.map(function (x) { return x.m; })), n: ort(c.map(function (x) { return x.n; })), k: c.filter(function (x) { return x.m < x.n; }).length };
  }

  function bulgu(r) {
    var m = donem("ort", 0, NT), n = donem("d1", 0, NT), p = ort(S.gercek.slice(0, NT * 24));
    $("b-mae").textContent = f(m) + " TL";
    $("b-mae-y").textContent = T("12 aylık testte saatlik MAE, yani ortalama sapma. Aynı dönemde fiyatın ortalaması " + f(p) + " TL/MWh.", "Hourly MAE, the average error, over the 12-month test. The price averaged " + f(p) + " TL/MWh in the same period.");
    $("b-naif").textContent = yz(100 * (1 - m / n));
    $("b-naif-y").textContent = T("Naif yönteme göre daha az hata. Bilinen son günün fiyatını tekrarlayan naif yöntemin MAE'si " + f(n) + " TL.", "less error than the naive method, which repeats the last known day and has an MAE of " + f(n) + " TL.");
    $("b-canli").textContent = r.k + " / " + r.c.length;
    $("b-canli-y").textContent = T("canlı günde naif yöntemi geçti. " + ad(gunT(C0)) + "'dan beri canlı MAE " + f(r.m) + " TL, naif " + f(r.n) + " TL.", "live days ahead of the naive method. Since " + ad(gunT(C0)) + " the live MAE is " + f(r.m) + " TL, naive " + f(r.n) + " TL.") + (r.n > n ? T(" Fiyat bu dönemde 12 aylık teste göre daha oynak.", " Prices have been more volatile than in the test year.") : "");
    $("kural").textContent = T("Yalnız ertesi günün teklifleri kapanmadan (12.30) üretilmiş tahminler sayılır. ", "Only forecasts made before the bidding deadline (12:30 the day before) count. ") + (r.g ? T("Kesinti yüzünden zamanında üretilemeyen " + r.g + " gün sonradan hesaplandı, karneye girmiyor.", r.g + " days missed because of outages were computed later and are left out.") : "");
  }

  /* ---- oyun ---- */
  var O = { g: 0, a: [], acik: false, son: null, oyun: 0, galip: 0 };
  function oyunYeni(g) {
    if (g == null) do { g = 1 + Math.floor(Math.random() * (N - 1)); } while (g === O.g || !dolu(modelGun(g)));
    O.g = g; O.a = Array(24).fill(null); O.acik = false; O.son = null; $("sonuc").innerHTML = "";
    var t = gunT(g), hs = [0, 6].indexOf(t.getUTCDay()) >= 0;
    $("ipucu").innerHTML = "<b>" + adGun(g, true) + "</b>" + (hs ? T("Hafta sonu, talep düşer. ", "Weekend, demand falls. ") : t.getUTCDay() === 1 ? T("Pazartesi, sanayi geri döner. ", "Monday, industry comes back. ") : T("Hafta içi. ", "Weekday. ")) + T("Önceki günün ortalaması ", "The previous day averaged ") + f(ort(dil("gercek", g - 1))) + " TL.";
    oyunCiz();
  }
  function tamam() { return O.a.filter(function (v) { return v != null; }).length >= 12; }
  function doldur() {
    var a = O.a.slice(), k = []; a.forEach(function (v, i) { if (v != null) k.push(i); });
    return a.map(function (v, i) { if (v != null) return v; var s = k.filter(function (j) { return j < i; }).pop(), e = k.find(function (j) { return j > i; }); if (s == null) return a[e]; if (e == null) return a[s]; return a[s] + (a[e] - a[s]) * (i - s) / (e - s); });
  }
  function oyunCiz() {
    var svg = $("oyun-grafik"), tv = tavan(O.g), o = olcek(svg, tv), bos = O.a.every(function (v) { return v == null; }), on = dil("gercek", O.g - 1).map(function (v) { return Math.min(v, tv); });
    O.o = o; O.tv = tv;
    svg.innerHTML = zemin(o, tv) + iz(on, o, "n") + (O.acik ? iz(modelGun(O.g), o, "m cizil") + iz(dil("gercek", O.g), o, "g cizil son") + etiket(dil("gercek", O.g), modelGun(O.g), o) : "") + (bos ? "" : iz(O.acik ? doldur() : O.a, o, "s")) +
      (bos && !O.acik ? '<text class="et" style="fill:var(--siz)" text-anchor="middle" x="' + o.w / 2 + '" y="' + (o.T + 34) + '">' + T("Buraya çizin", "Draw here") + "</text>" : "");
    $("goster").disabled = O.acik || !tamam(); $("temizle").disabled = O.acik || bos; $("kopya").disabled = O.acik;
  }
  function kalem(e) {
    var r = $("oyun-grafik").getBoundingClientRect(), o = O.o, i = Math.max(0, Math.min(23, Math.round((e.clientX - r.left - o.L) / (o.w - o.L - o.R) * 23)));
    var v = Math.max(0, Math.min(O.tv, (o.h - o.B - (e.clientY - r.top)) / (o.h - o.B - o.T) * O.tv));
    if (O.son && O.son.i !== i) for (var a = Math.min(i, O.son.i) + 1; a < Math.max(i, O.son.i); a++) O.a[a] = O.son.v + (v - O.son.v) * (a - O.son.i) / (i - O.son.i);
    O.a[i] = v; O.son = { i: i, v: v }; oyunCiz();
  }
  function goster() {
    O.acik = true; var y = dil("gercek", O.g), s = [[T("Siz", "You"), sapma(doldur(), y), "--siz"], ["Model", sapma(modelGun(O.g), y), "--model"], [T("Önceki gün", "Previous day"), sapma(dil("gercek", O.g - 1), y), "--soluk"]];
    var mx = Math.max(s[0][1], s[1][1], s[2][1], 1), yen = s[0][1] < s[1][1]; O.oyun++; O.yen = yen; if (yen) O.galip++;
    oyunCiz();
    $("sonuc").innerHTML = "<h3>" + (yen ? T("Modeli yendiniz.", "You beat the model.") : s[0][1] < s[2][1] ? T("Naif yöntemi geçtiniz, model daha yakındı.", "You beat the naive method, but the model was closer.") : T("Bu gün modelin.", "The model takes this one.")) + "</h3><div class='skor'>" + s.map(function (x) {
      return "<div><span>" + x[0] + "</span><i style='width:" + 100 * x[1] / mx + "%;background:var(" + x[2] + ")'></i><b>" + f(x[1]) + " TL</b></div>"; }).join("") + "</div><p class='genis'>" + T(O.oyun + " oyunda " + O.galip + " kez modeli geçtiniz. Sayılar MAE, küçük olan daha iyi. Model de bu tahmini o günün fiyatını görmeden yaptı.", "You beat the model in " + O.galip + " of " + O.oyun + (O.oyun > 1 ? " games" : " game") + ". Figures are MAE, lower is better. The model also made its forecast without seeing that day's price.") + "</p>";
  }

  /* ---- yıl halısı ---- */
  var mod = "gercek", ham;
  function kar(a, b, t) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }); }
  function renk(t) { return t < .55 ? kar([233, 242, 254], [134, 182, 240], t / .55) : kar([134, 182, 240], [46, 98, 178], (t - .55) / .45); }
  function haliCiz() {
    var c = $("hali"), W = N, x; c.width = W; c.height = 24; x = c.getContext("2d"); ham = x.createImageData(W, 24);
    for (var g = 0; g < N; g++) { var y = dil("gercek", g), m = modelGun(g), tv = tavan(g); for (var h = 0; h < 24; h++) {
      var v = mod === "gercek" ? y[h] : m[h], r = [128, 128, 128];
      if (v != null) r = mod === "fark" ? kar([240, 240, 238], [219, 92, 150], Math.min(1, Math.abs(m[h] - y[h]) / 2000)) : v <= 1 ? [255, 214, 84] : v >= tv - 1 ? [240, 124, 104] : renk(v / tv);
      var p = 4 * (h * W + g); ham.data[p] = r[0]; ham.data[p + 1] = r[1]; ham.data[p + 2] = r[2]; ham.data[p + 3] = 255; } }
    haliIsaret();
    var g1 = "linear-gradient(90deg,#e9f2fe,#86b6f0 55%,#2e62b2)";
    $("hali-acik").innerHTML = mod === "fark" ? "<span>" + T("Tam isabet", "Spot on") + " <i class='uz' style='background:linear-gradient(90deg,#f0f0ee,#db5c96)'></i> " + T("2.000 TL ve üstü sapma", "off by 2,000 TL or more") + "</span>" :
      "<span><i style='background:#ffd654'></i>" + T("0 TL, elektrik bedava", "0 TL, free electricity") + "</span><span>" + T("Ucuz", "Cheap") + " <i class='uz' style='background:" + g1 + "'></i> " + T("pahalı", "expensive") + "</span><span><i style='background:#f07c68'></i>" + T("Azami fiyata dayandı", "Hit the price cap") + "</span>";
  }
  function haliIsaret() { if (!ham) return; var x = $("hali").getContext("2d"); x.putImageData(ham, 0, 0); x.fillStyle = "#3f454d"; x.fillRect(SAPTA.a, 0, SAPTA.b - SAPTA.a + 1, 1); x.fillRect(SAPTA.a, 23, SAPTA.b - SAPTA.a + 1, 1); }
  function halifon() {
    var s = "", sf = 0, tv = 0; for (var g = 0; g < N; g++) { var t = gunT(g); if (t.getUTCDate() === 1) s += '<span style="left:' + 100 * g / N + '%">' + AYLAR[DIL][t.getUTCMonth()].slice(0, 3) + (g === 0 || t.getUTCMonth() === 0 ? " " + t.getUTCFullYear() : "") + "</span>"; }
    $("hali-ay").innerHTML = s;
    for (var i = (N - 365) * 24; i < N * 24; i++) { if (S.gercek[i] <= 1) sf++; if (S.gercek[i] >= tavan(Math.floor(i / 24)) - 1) tv++; }
    $("yil-bas").textContent = T("Son bir yılda " + f(sf) + " saat bedava, " + f(tv) + " saat azami fiyattan", "In the past year: " + f(sf) + " free hours, " + f(tv) + " at the price cap");
  }

  /* ---- gelişim ---- */
  function gelisim() {
    var a = [["d1", T("Naif yöntem", "Naive method"), T("Bilinen son günün fiyatını tekrarlar.", "Repeats the last known day.")], ["m1", T("İlk model", "First model"), T("Yalnız geçmiş fiyat, takvim ve tatiller.", "Past prices, calendar and holidays only.")], ["m3", T("Hava ve talep eklendi", "Weather and demand added"), T("Kendi talep, rüzgâr ve güneş tahminlerimiz.", "Our own demand, wind and solar forecasts.")],
      ["ana", T("Tavan ve 0 TL ayrı ele alındı", "Cap and 0 TL handled apart"), T("Uç saatlere ayrı bir sınıflandırıcı karar verir.", "A separate classifier decides the extreme hours.")], ["iki", T("İki modelin ortalaması", "Average of two models"), T("Arz tarafına farklı bakan iki yapı birleşti.", "Two designs that see supply differently.")], ["ort", T("Bugünkü model", "Today's model"), T("Uzun ve kısa hafızalı dört model birlikte.", "Four models with long and short memory.")]];
    a.forEach(function (x) { x.m = donem(x[0], 0, NT); });
    $("merdiven").innerHTML = a.map(function (x) { return "<li><div><h3>" + x[1] + "</h3><p>" + x[2] + "</p></div><div class='c'><i style='width:" + 82 * x.m / a[0].m + "%'></i><b>" + f(x.m) + "</b></div></li>"; }).join("");
    $("gel-bas").textContent = T("MAE adım adım " + f(a[0].m) + " TL'den " + f(a[5].m) + " TL'ye indi", "MAE fell step by step from " + f(a[0].m) + " to " + f(a[5].m) + " TL");
    function yak(k) { var n = 0, y = 0; for (var i = 0; i < NT * 24; i++) { var t = tavan(Math.floor(i / 24)) - 1; if (S.gercek[i] >= t) { n++; if (S[k][i] >= t) y++; } } return [y, n]; }
    var e = yak("m3"), s = yak("ort");
    $("tavan-not").textContent = T("En pahalı saatlerde fark daha belirgin. Fiyat bu 12 ayda " + f(s[1]) + " saat azami fiyata dayandı. Sınıflandırıcıdan önceki model bunların " + f(e[0]) + " tanesini önceden gördü, bugünkü model " + f(s[0]) + " tanesini.", "The gap is widest in the most expensive hours. The price hit the cap in " + f(s[1]) + " hours over these 12 months. The model before the classifier saw " + f(e[0]) + " of them coming, today's model " + f(s[0]) + ".");
  }

  /* ---- batarya (motor: batarya.js) ---- */
  var bV, bK = {}, bs = 2, bc = 1;
  function batHesap(k, c) {
    if (!bV) { bV = { g: [], m: [], n: [] }; for (var g = 0; g < NT; g++) { bV.g.push(dil("gercek", g)); bV.m.push(dil("ort", g)); bV.n.push(dil("gercek", Math.max(0, gunT(g).getUTCDay() === 0 ? g - 7 : g - 1))); } }
    var gun = bV.g.map(function (x, i) { return i; });
    return [bV.n, bV.m, bV.g].map(function (p) { return Batarya.hesap({ gercek: bV.g, tahmin: p }, k, gun, c); });
  }
  function batarya() {
    var mw = +$("mw").value, t = bK[bs + "-" + bc] || (bK[bs + "-" + bc] = batHesap(bs, bc)), q = t[1], B = Batarya.sabitler; $("mw-y").textContent = mw + " MW";
    document.querySelectorAll("#boy button").forEach(function (b) { b.innerHTML = T(b.dataset.s + " saatlik", b.dataset.s + "-hour") + " <small>" + f(b.dataset.s * mw) + " MWh</small>"; });
    var Eu = bs * .8, n1 = 0, n2 = 0, n3 = 0; q.gunluk.forEach(function (x) { var e = x.bos / Eu; if (e > .01) n1++; if (e > 1.02) n2++; if (e > 2.02) n3++; });
    $("bat-boy").textContent = T("Boy, bataryanın tam güçte kaç saat elektrik verebildiğidir; işlem sayısı değildir. " + bs + " saatlik batarya " + f(mw) + " MW güçle " + f(bs * mw) + " MWh saklar, bir saatte en çok " + f(mw) + " MWh verir. Boyu uzun batarya bir al-satta daha çok elektrik taşıdığı için daha çok kazanır, ama satın alması da daha pahalıdır.", "Size is how many hours the battery can deliver at full power, not the number of trades. A " + bs + "-hour battery with " + f(mw) + " MW stores " + f(bs * mw) + " MWh and delivers at most " + f(mw) + " MWh in one hour. A longer battery moves more electricity per trade and so earns more, but it also costs more to buy.");
    function tl(x) { x *= mw; var a = Math.abs(x); return a >= 1e6 ? f(x / 1e6, a < 1e7 ? 2 : 1) + T(" milyon TL", " million TL") : T(f(x / 1e3) + " bin TL", f(Math.round(x / 1e3) * 1e3) + " TL"); }
    function yak(x) { return T("Fiyatı önceden bilse elde edeceği işletme kârının ", "It captures ") + yz(100 * x.isl / t[2].isl) + T(" kadarını yakalar.", " of the operating profit possible with perfect knowledge."); }
    $("bat").innerHTML = "<div><h3>" + T("Dünün fiyatına bakarak", "Looking at yesterday's price") + "</h3><strong>" + tl(t[0].net) + "</strong><p>" + yak(t[0]) + "</p></div><div class='m'><h3>" + T("Modelin tahminiyle", "With the model's forecast") + "</h3><strong>" + tl(t[1].net) + "</strong><p>" + yak(t[1]) + "</p></div><div><h3>" + T("Geleceği bilseydi", "Knowing the future") + "</h3><strong>" + tl(t[2].net) + "</strong><p>" + T("Ulaşılabilecek üst sınır.", "The upper limit.") + "</p></div>";
    $("bat-ozet").textContent = T(NT + " günde " + n1 + " gün işlem yapıldı. " + (bc === 1 ? "" : n2 + " gün ikinci bir al-sat daha yapıldı, " + (bc > 2 ? (n3 ? n3 + " gün üçüncüsü de. " : "üçüncüsü hiçbir gün maliyetini karşılamadı. ") : "diğer günler tek al-sat yetti. ")), "It traded on " + n1 + " of " + NT + " days. " + (bc === 1 ? "" : "A second trade was made on " + n2 + " days" + (bc > 2 ? (n3 ? ", a third on " + n3 + ". " : ", a third was never worth its cost. ") : ". "))) + T("Tahminin katkısı yılda " + tl(t[1].net - t[0].net) + ". ", "The forecast adds " + tl(t[1].net - t[0].net) + " a year. ") + (q.net < 0 ? T("Bu boyutta fiyat farkından kazanç, güç başına ödenen sabit şebeke bedelini karşılamıyor.", "At this size, earnings from price differences do not cover the fixed grid fee charged per MW.") : T("Bataryanın yatırım bedeli bu hesapta yok.", "The cost of buying the battery is not included.")) + (mw > 20 ? T(" Büyük bataryanın fiyatı kendisi de etkileyeceği hesaba katılmadı.", " A large battery would also move the price itself, which is not modelled.") : "");
    var k = [[T("Satış geliri", "Sales revenue"), q.satis, ""], [T("Elektrik alışı", "Electricity purchases"), -q.alis, "gid"], [T("Şebeke ve piyasa ücreti, MWh başına", "Grid and market fees per MWh"), -q.bedel, "gid"], [T("Sabit şebeke bedeli, MW başına", "Fixed grid fee per MW"), -q.sabit, "gid"], [T("Hücre yıpranması", "Cell wear"), -q.yip, "gid"], [T("Bekleme ve soğutma tüketimi", "Standby consumption"), -q.bek, "gid"]], y = 0, en = q.satis, alt = Math.min(0, q.net), top = en - alt;
    function sol(v) { return 100 * (v - alt) / top; }
    $("dokum").innerHTML = k.map(function (x) { var a = y; y += x[1]; return "<div><span>" + x[0] + "</span><span class='ray'><i class='" + x[2] + "' style='left:" + sol(Math.min(a, y)) + "%;width:" + 100 * Math.abs(x[1]) / top + "%'></i></span><b>" + tl(x[1]) + "</b></div>"; }).join("") + "<div class='son'><span>" + T("Net", "Net") + "</span><span class='ray'><i class='net' style='left:" + sol(Math.min(0, q.net)) + "%;width:" + Math.max(.4, 100 * Math.abs(q.net) / top) + "%'></i></span><b>" + tl(q.net) + "</b></div>";
    $("bat-kaynak").innerHTML = "<ul>" + [
      T("Fiyat: EPİAŞ saatlik PTF, " + ad(gunT(0), true) + " – " + ad(gunT(NT - 1), true) + ". Karar tahminle verilir, para gerçekleşen fiyatla hesaplanır.", "Price: hourly EPİAŞ market clearing price, " + ad(gunT(0), true) + " – " + ad(gunT(NT - 1), true) + ". Decisions use the forecast, money is counted at actual prices."),
      T("Şebeke: TEİAŞ 2026 iletim tarifesi (EPDK 14204 sayılı karar). Çekişte " + f(B.cekis, 1) + ", verişte " + f(B.veris, 2) + " TL/MWh; ayrıca iki yön için yılda yaklaşık " + f(B.sabit) + " TL/MW. Sabit kısım bölgeye göre değişir.", "Grid: TEİAŞ 2026 transmission tariff (EPDK decision 14204). " + f(B.cekis, 1) + " TL/MWh when charging, " + f(B.veris, 2) + " when discharging, plus roughly " + f(B.sabit) + " TL/MW a year for both directions. The fixed part varies by region."),
      T("Piyasa işlem ücreti: MWh başına " + f(B.piyasa) + " TL varsayım. EPİAŞ'ın 2026 gelir tavanından çıkan birkaç liralık düzeyin üstünde tutuldu.", "Market fee: an assumed " + f(B.piyasa) + " TL per MWh, set slightly above the level implied by EPİAŞ's 2026 revenue cap."),
      T("Yıpranma: hücre yenileme bedeli " + f(B.hucre) + " $/kWh (BloombergNEF, Aralık 2026), " + f(B.omur) + " çevrim ömür (EVE MB31 veri sayfası), kur " + f(B.kur, 2) + " TL.", "Wear: cell replacement at $" + f(B.hucre) + "/kWh (BloombergNEF, December 2026), a life of " + f(B.omur) + " cycles (EVE MB31 data sheet), " + f(B.kur, 2) + " TL per dollar."),
      T("Teknik: LFP batarya, yüzde 10–90 doluluk, günde en çok seçtiğiniz kadar al-sat, hücre verimi 2 saatlikte yaklaşık yüzde 94, dönüştürücü ve soğutma kayıpları ayrıca. Beklenen kâr maliyeti karşılamıyorsa o gün çalışmaz.", "Technical: LFP battery, 10–90% state of charge, at most the number of trades you choose per day, about 94% cell efficiency for 2 hours, converter and cooling losses on top. It stays idle on days when the expected profit does not cover the costs."),
      T("Dahil olmayanlar: yatırım bedeli, faiz, vergi, personel, dengesizlik bedeli ve yan hizmet geliri.", "Not included: investment, interest, tax, staff, imbalance costs and ancillary service revenue."),
      T("Dünün fiyatına bakan yöntem, pazar günleri geçen pazara bakar.", "The yesterday method looks at the previous Sunday on Sundays.")
    ].map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
  }

  /* ---- mühür ---- */
  var eskiAcik = false;
  function muhur(M) {
    var a = (M.muhurler || []).slice().sort(function (x, y) { return x.gun < y.gun ? 1 : -1; }), son = a[0], eski = a.slice(1), H = "https://github.com/emiracar259-del/ptf-tahmin-performans/commits/main/data/muhur.json";
    function zaman(m) { return ad(new Date(m.zaman.slice(0, 10) + "T00:00:00Z")) + " " + ss2(m.zaman.slice(11)); }
    function kontrol(m, yaz) {
      if (!window.crypto || !crypto.subtle) return yaz(null);
      crypto.subtle.digest("SHA-256", new TextEncoder().encode(m.metin)).then(function (b) {
        var o = [].map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, "0"); }).join(""), v = m.metin.split("|")[2].split(",").map(Number);
        yaz(o === m.ozet && sapma(v, modelGun(idx(m.gun))) === 0);
      });
    }
    if (!son) { $("muhurler").innerHTML = "<article><h3>" + T("Mühürler şu anda yüklenemedi", "Seals could not be loaded right now") + "</h3></article>"; return; }
    var link = " <a href='" + H + "'>" + T("GitHub zaman damgası", "GitHub timestamp") + "</a>", gon = T("Gönderildi: ", "Sent: ") + esc(zaman(son));
    $("muhurler").innerHTML = "<article" + (son.metin ? " class='ac'" : "") + "><h3>" + esc(adGun(idx(son.gun), true)) + (son.metin ? T(": mühür açıldı", ": seal opened") : T(": tahmin mühürlü", ": forecast sealed")) + "</h3><code>" + esc(son.ozet) + "</code><p>" + gon +
      (son.metin ? ". <span id='son-k'></span>" : T(". Açılacağı an: ", ". Opens: ") + ad(gunT(idx(son.gun) - 1)) + T(" 14.00, fiyatla birlikte.", " 14:00, together with the price.")) + link + "</p></article>" +
      (eski.length ? "<button type='button' id='eski-ac' aria-controls='eski'></button><ul class='eski' id='eski'></ul>" : "");
    if (son.metin) kontrol(son, function (ok) { $("son-k").textContent = ok === null ? "" : ok ? T("Tarayıcınız özeti yeniden hesapladı: birebir aynı. Tahmin o andan beri değişmemiş.", "Your browser recomputed the hash and it is identical. The forecast has not changed since.") : T("Özet ile yayımlanan tahmin uyuşmuyor.", "The hash does not match the published forecast."); });
    if (!eski.length) return;
    function ciz() {
      var u = $("eski"), b = $("eski-ac"); u.hidden = !eskiAcik; b.setAttribute("aria-expanded", String(eskiAcik));
      b.textContent = eskiAcik ? T("Önceki mühürleri gizle", "Hide earlier seals") : T("Önceki mühürleri göster (" + eski.length + ")", "Show earlier seals (" + eski.length + ")");
      if (!eskiAcik || u.firstChild) return;
      eski.forEach(function (m) {
        var l = document.createElement("li"); l.innerHTML = "<span class='d'>" + esc(adGun(idx(m.gun), true)) + "</span><span>" + T("Gönderildi: ", "Sent: ") + esc(zaman(m)) + "</span><span class='k'></span><code>" + esc(m.ozet) + "</code>"; u.appendChild(l);
        var k = l.querySelector(".k"); if (!m.metin) { k.textContent = T("Henüz açılmadı", "Not opened yet"); return; }
        kontrol(m, function (ok) { k.textContent = ok === null ? T("Mühür açıldı", "Seal opened") : ok ? T("✓ Açıldı, birebir aynı", "✓ Opened, identical") : T("✗ Uyuşmuyor", "✗ Does not match"); });
      });
    }
    $("eski-ac").onclick = function () { eskiAcik = !eskiAcik; ciz(); }; ciz();
  }

  /* ---- dil ---- */
  function dilKur(d) {
    DIL = d === "en" ? "en" : "tr"; document.documentElement.lang = DIL; document.title = T("PTF tahmin karnesi", "Türkiye power price forecast record");
    document.querySelectorAll("[data-e]").forEach(function (x) { if (x._tr == null) x._tr = x.textContent; x.textContent = T(x._tr, x.dataset.e); });
    document.querySelectorAll("[data-e-aria]").forEach(function (x) { if (x._ta == null) x._ta = x.getAttribute("aria-label"); x.setAttribute("aria-label", T(x._ta, x.dataset.eAria)); });
    $("dil").textContent = T("EN", "TR"); $("dil").lang = T("en", "tr"); $("dil").setAttribute("aria-label", T("Switch to English", "Türkçeye geç"));
    $("onceki").setAttribute("aria-label", T("Önceki", "Previous")); $("sonraki").setAttribute("aria-label", T("Sonraki", "Next"));
  }
  function naifYaz() { $("naif-ac").lastElementChild.textContent = naif ? T("Naif yöntemi gizle", "Hide naive method") : T("Naif yöntemi göster", "Show naive method"); }
  function hepsi(anim) { naifYaz(); bulgu(serit()); anaCiz(anim); halifon(); haliCiz(); gelisim(); batarya(); muhur(MUHUR); }

  function basla(d, M) {
    D = d; S = d.seri; N = d.gun; NT = idx(d.test_son) + 1; C0 = idx(d.canli_bas); MUHUR = M; SAPTA = { a: N - 1, b: N - 1, mod: "gun" };
    $("t0").min = $("t1").min = iso(0); $("t0").max = $("t1").max = iso(N - 1);
    hepsi(true); oyunYeni(N - 4); fircaKur();
    $("onceki").onclick = function () { adim(-1); }; $("sonraki").onclick = function () { adim(1); };
    document.querySelectorAll("#aralik button").forEach(function (b) { b.onclick = function () { var r = b.dataset.r; if (r === "ozel") return ayarla(SAPTA.a, SAPTA.b, r); if (coz && EN[coz] > { gun: 1, hafta: 7, ay: 28, yil: 365 }[r]) coz = null; donemSec(r, SAPTA.b); }; });
    document.querySelectorAll("#cozunurluk button").forEach(function (b) { b.onclick = function () { cozSec(b.dataset.c); }; });
    function sinir(v) { return Math.max(0, Math.min(N - 1, idx(v))); }
    $("t0").onchange = function () { if (this.value) bastan(sinir(this.value)); }; $("t1").onchange = function () { if (this.value) sondan(sinir(this.value)); };
    $("naif-ac").onclick = function () { naif = !naif; this.setAttribute("aria-pressed", String(naif)); naifYaz(); anaCiz(); };
    $("dil").onclick = function () { var y = T("en", "tr"); dilKur(y); try { localStorage.setItem("ptf-dil", y); } catch (e) {} try { history.replaceState(null, "", (y === "en" ? "?lang=en" : location.pathname) + location.hash); } catch (e) {} hepsi(); var g = O.g, a = O.a, ac = O.acik; oyunYeni(g); O.a = a; if (ac) { O.oyun--; if (O.yen) O.galip--; goster(); } else oyunCiz(); };
    var sv = $("oyun-grafik"), bas = false;
    sv.onpointerdown = function (e) { if (O.acik) return; bas = true; O.son = null; try { sv.setPointerCapture(e.pointerId); } catch (x) {} kalem(e); };
    sv.onpointermove = function (e) { if (bas && !O.acik) kalem(e); };
    sv.onpointerup = sv.onpointercancel = function () { bas = false; };
    $("goster").onclick = goster; $("yeni").onclick = function () { oyunYeni(); };
    $("temizle").onclick = function () { O.a.fill(null); O.son = null; oyunCiz(); };
    $("kopya").onclick = function () { O.a = dil("gercek", O.g - 1).map(function (v) { return Math.min(v, O.tv); }); oyunCiz(); };
    $("hali").onclick = function (e) { var q = e.currentTarget.getBoundingClientRect(); sec_(Math.floor((e.clientX - q.left) / q.width * N), true); };
    function grup(s, fn) { document.querySelectorAll(s).forEach(function (b) { b.onclick = function () { document.querySelectorAll(s).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); fn(b.dataset); }; }); }
    grup("#yil .secim button", function (x) { mod = x.m; haliCiz(); });
    grup("#boy button", function (x) { bs = +x.s; batarya(); }); grup("#alsat button", function (x) { bc = +x.n; batarya(); });
    $("mw").oninput = batarya;
    var z, en = innerWidth; addEventListener("resize", function () { if (innerWidth === en) return; en = innerWidth; clearTimeout(z); z = setTimeout(function () { anaCiz(); oyunCiz(); }, 120); });
    var sk = document.querySelector("#yil .kay"); sk.scrollLeft = sk.scrollWidth; var s2 = $("serit").parentNode; s2.scrollLeft = s2.scrollWidth;
  }
  function al(u) { return fetch(u + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw Error(u); return r.json(); }); }
  var ilk = /[?&]lang=(en|tr)/.exec(location.search); try { ilk = ilk ? ilk[1] : localStorage.getItem("ptf-dil"); } catch (e) { ilk = ilk && ilk[1]; } dilKur(ilk);
  Promise.all([al("data/ptf.json"), al("data/muhur.json").catch(function () { return { muhurler: [] }; })]).then(function (x) { basla(x[0], x[1]); })
    .catch(function (e) { $("ara-ad").textContent = T("Veri yüklenemedi", "Data could not be loaded"); $("o-d").textContent = T("Sayfayı yenileyin. ", "Please refresh the page. ") + e; });
  /* menüde bulunulan bölüm */
  var ml = [].slice.call(document.querySelectorAll("#menu a")), bek;
  function menu() { bek = 0; var son = null; ml.forEach(function (a) { if (document.querySelector(a.getAttribute("href")).getBoundingClientRect().top < innerHeight * .4) son = a; }); if (innerHeight + scrollY > document.documentElement.scrollHeight - 200) son = ml[ml.length - 1];
    ml.forEach(function (a) { if (a === son) { if (!a.hasAttribute("aria-current")) { a.setAttribute("aria-current", "true"); var k = a.parentNode; k.scrollLeft = a.offsetLeft - k.offsetLeft - k.clientWidth / 2 + a.offsetWidth / 2; } } else a.removeAttribute("aria-current"); }); }
  addEventListener("scroll", function () { if (!bek) bek = requestAnimationFrame(menu); }, { passive: true });
})();
