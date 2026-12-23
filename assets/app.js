/* PTF tahmin karnesi: yalnız açıklanmış günlerin sonuçlarını gösterir. */
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  var AY = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
  var GN = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
  var D, S, N, NT, sec, C0;

  function f(x, b) { return x == null || isNaN(x) ? "—" : x.toLocaleString("tr-TR", { maximumFractionDigits: b || 0, minimumFractionDigits: b || 0 }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function gunT(g) { return new Date(Date.parse(D.bas + "T00:00:00Z") + g * 864e5); }
  function idx(s) { return Math.round((Date.parse(s + "T00:00:00Z") - Date.parse(D.bas + "T00:00:00Z")) / 864e5); }
  function ad(t, yil) { return t.getUTCDate() + " " + AY[t.getUTCMonth()] + (yil ? " " + t.getUTCFullYear() : ""); }
  function adGun(g, yil) { var t = gunT(g); return ad(t, yil) + " " + GN[t.getUTCDay()]; }
  function dil(k, g) { return S[k].slice(g * 24, g * 24 + 24); }
  function dolu(a) { return a.length === 24 && a.every(function (v) { return v != null; }); }
  function modelGun(g) { var y = dil("yayin", g); return dolu(y) ? y : dil("ort", g); }
  function sapma(a, b) { var s = 0, n = 0; for (var i = 0; i < a.length; i++) if (a[i] != null && b[i] != null) { s += Math.abs(a[i] - b[i]); n++; } return n ? s / n : null; }
  function donem(k, g0, g1) { return sapma(S[k].slice(g0 * 24, g1 * 24), S.gercek.slice(g0 * 24, g1 * 24)); }
  function tavan(g) { var s = gunT(g).toISOString().slice(0, 10), v = 0; D.tavan.forEach(function (t) { if (s >= t[0]) v = t[1]; }); return v; }
  function ort(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }

  /* ---- saatlik çizgi grafiği ---- */
  function olcek(svg, tv) {
    var w = svg.clientWidth || 800, h = svg.clientHeight || 320, L = 46, R = 14, T = 26, B = 28;
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    return { w: w, h: h, L: L, R: R, T: T, B: B, x: function (i) { return L + (w - L - R) * i / 23; }, y: function (v) { return h - B - (h - B - T) * v / tv; } };
  }
  function zemin(o, tv) {
    var s = "", adim = tv > 4000 ? 1500 : 1000;
    for (var v = 0; v <= tv; v += adim) if (tv - v > 250 || v === tv) s += '<line class="eks" x1="' + o.L + '" x2="' + (o.w - o.R) + '" y1="' + o.y(v) + '" y2="' + o.y(v) + '"/><text x="' + (o.L - 8) + '" y="' + (o.y(v) + 4) + '" text-anchor="end">' + f(v) + "</text>";
    s += '<line class="tav" x1="' + o.L + '" x2="' + (o.w - o.R) + '" y1="' + o.y(tv) + '" y2="' + o.y(tv) + '"/><text x="' + (o.w - o.R) + '" y="' + (o.y(tv) - 8) + '" text-anchor="end">Azami fiyat ' + f(tv) + " TL/MWh</text>";
    for (var i = 0; i < 24; i += o.w < 560 ? 6 : 3) s += '<text x="' + o.x(i) + '" y="' + (o.h - 6) + '" text-anchor="middle">' + String(i).padStart(2, "0") + ".00</text>";
    return s;
  }
  function yol(a, o) { var s = "", k = false; a.forEach(function (v, i) { if (v == null) { k = false; return; } s += (k ? "L" : "M") + o.x(i).toFixed(1) + " " + o.y(v).toFixed(1); k = true; }); return s; }
  function iz(a, o, c) { return '<path' + (c.indexOf("cizil") > 0 ? ' pathLength="1"' : "") + ' class="iz ' + c + '" d="' + yol(a, o) + '"/>'; }
  function etiket(a, b, o) {
    /* iki çizginin en çok ayrıldığı saatte adlarını yaz */
    var k = 3, e = -1; for (var i = 3; i < 20; i++) { var d = Math.abs(a[i] - b[i]); if (d > e) { e = d; k = i; } }
    var ust = a[k] >= b[k];
    function t(v, yu, c, s) { var y = Math.min(o.h - o.B - 6, Math.max(o.T + 14, o.y(v) + (yu ? -12 : 24))); return '<text class="et" style="fill:var(' + c + ')" text-anchor="middle" x="' + o.x(k) + '" y="' + y + '">' + s + "</text>"; }
    return t(a[k], ust, "--ink", "Gerçekleşen") + t(b[k], !ust, "--model", "Tahmin");
  }

  /* ---- üst grafik ---- */
  function gunCiz(anim) {
    var g = sec, y = dil("gercek", g), m = modelGun(g), nv = dil("d1", g), tv = tavan(g), svg = $("gun-grafik"), o = olcek(svg, tv);
    svg.innerHTML = zemin(o, tv) + '<path class="alan" d="' + yol(y, o) + yol(m.slice().reverse(), { x: function (i) { return o.x(23 - i); }, y: o.y }).replace("M", "L") + 'Z"/>' +
      iz(m, o, "m" + (anim ? " cizil" : "")) + iz(y, o, "g" + (anim ? " cizil son" : "")) + etiket(y, m, o) + '<g id="imlec"></g>';
    $("gun-ad").textContent = adGun(g, true);
    var s = "Ortalama sapma " + f(sapma(m, y)) + " TL. Naif yöntem " + f(sapma(nv, y)) + " TL sapardı. ", u = D.uretim[gunT(g).toISOString().slice(0, 10)], k = D.kaynak[g];
    if (k === "c") s = "Tahmin: " + ad(new Date(u.slice(0, 10) + "T00:00:00Z")) + ", saat " + u.slice(11).replace(":", ".") + ". Piyasanın açıklaması: " + ad(gunT(g - 1)) + ", saat 14.00. " + s;
    else if (k === "g") s = "Bu tahmin zamanında üretilemedi, sonradan hesaplandı. Karneye sayılmıyor. " + s;
    else s = "Test dönemi. " + s;
    $("gun-ozet").textContent = s;
    $("onceki").disabled = g <= 0; $("sonraki").disabled = g >= N - 1;
    document.querySelectorAll("#serit button").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.g === g)); });
    svg.onpointermove = function (e) {
      var r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(23, Math.round((e.clientX - r.left - o.L) / (o.w - o.L - o.R) * 23))), sag = o.x(i) > o.w * .6;
      $("imlec").innerHTML = '<line x1="' + o.x(i) + '" x2="' + o.x(i) + '" y1="' + o.T + '" y2="' + (o.h - o.B) + '" stroke="#111"/>' +
        '<g transform="translate(' + (o.x(i) + (sag ? -190 : 10)) + "," + (o.h - o.B - 88) + ')"><rect width="180" height="80" fill="#111" rx="4"/><text x="12" y="22" style="fill:#fff;font-weight:700">Saat ' + String(i).padStart(2, "0") + '.00</text><text x="12" y="44" style="fill:#fff">Gerçekleşen ' + f(y[i]) + '</text><text x="12" y="66" style="fill:#ffd60a">Tahmin ' + f(m[i]) + "</text></g>";
    };
    svg.onpointerleave = function () { $("imlec").innerHTML = ""; };
  }
  function sec_(g, kaydir) { sec = Math.max(0, Math.min(N - 1, g)); gunCiz(false); haliIsaret(); if (kaydir) document.querySelector(".gun-bas").scrollIntoView({ block: "start" }); }

  function serit() {
    var a = [], mx = 0;
    for (var g = C0; g < N; g++) { var y = dil("gercek", g), m = sapma(modelGun(g), y), n = sapma(dil("d1", g), y); mx = Math.max(mx, m, n); a.push({ g: g, m: m, n: n, k: D.kaynak[g] }); }
    $("serit").innerHTML = a.map(function (x) {
      return '<button type="button" class="' + x.k + '" data-g="' + x.g + '" title="' + adGun(x.g) + ": tahmin " + f(x.m) + ", naif " + f(x.n) + ' TL" aria-label="' + adGun(x.g) + ", ortalama sapma " + f(x.m) + ' TL"><i class="n" style="height:' + 100 * x.n / mx + '%"></i><i style="height:' + 100 * x.m / mx + '%"></i></button>';
    }).join("");
    $("serit").onclick = function (e) { var b = e.target.closest("button"); if (b) sec_(+b.dataset.g); };
    var c = a.filter(function (x) { return x.k === "c"; }), kotu = c.reduce(function (p, x) { return x.m > p.m ? x : p; }), iyi = c.reduce(function (p, x) { return x.m < p.m ? x : p; });
    $("serit-ozet").textContent = "Mavi tahmin, arkadaki geniş sütun naif yöntem. Çizgililer sonradan hesaplandı. En iyi gün " + ad(gunT(iyi.g)) + " (" + f(iyi.m) + " TL), en kötü gün " + ad(gunT(kotu.g)) + " (" + f(kotu.m) + " TL).";
    return { c: c, g: a.length - c.length, m: ort(c.map(function (x) { return x.m; })), n: ort(c.map(function (x) { return x.n; })), k: c.filter(function (x) { return x.m < x.n; }).length };
  }

  function bulgu(r) {
    var m = donem("ort", 0, NT), n = donem("d1", 0, NT), p = ort(S.gercek.slice(0, NT * 24));
    $("b-mae").textContent = f(m) + " TL";
    $("b-mae-y").textContent = "12 aylık testte saat başına ortalama sapma. Aynı dönemde fiyatın ortalaması " + f(p) + " TL/MWh.";
    $("b-naif").textContent = "%" + f(100 * (1 - m / n));
    $("b-naif-y").textContent = "Naif yönteme göre daha az hata. Son bilinen günün fiyatını tekrarlamak " + f(n) + " TL sapıyor.";
    $("b-canli").textContent = r.k + " / " + r.c.length;
    $("b-canli-y").textContent = "canlı günde naif yöntemi geçti. " + ad(gunT(C0)) + "'dan beri canlı sapma " + f(r.m) + " TL, naif " + f(r.n) + " TL. Fiyat bu dönemde 12 aylık teste göre daha oynak.";
    $("kural").textContent = "Yalnız ertesi günün teklifleri kapanmadan (12.30) üretilmiş tahminler sayılır. " + (r.g ? "Kesinti yüzünden zamanında üretilemeyen " + r.g + " gün sonradan hesaplandı, karneye girmiyor." : "");
  }

  /* ---- oyun ---- */
  var O = { g: 0, a: [], acik: false, son: null, oyun: 0, galip: 0 };
  function oyunYeni(g) {
    if (g == null) do { g = 1 + Math.floor(Math.random() * (N - 1)); } while (g === O.g || !dolu(modelGun(g)));
    O.g = g; O.a = Array(24).fill(null); O.acik = false; O.son = null; $("sonuc").innerHTML = "";
    var t = gunT(g), hs = [0, 6].indexOf(t.getUTCDay()) >= 0;
    $("ipucu").innerHTML = "<b>" + adGun(g, true) + "</b>" + (hs ? "Hafta sonu, talep düşer. " : t.getUTCDay() === 1 ? "Pazartesi, sanayi geri döner. " : "Hafta içi. ") + "Önceki günün ortalaması " + f(ort(dil("gercek", g - 1))) + " TL.";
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
      (bos && !O.acik ? '<text class="et" style="fill:var(--siz)" text-anchor="middle" x="' + o.w / 2 + '" y="' + (o.T + 34) + '">Buraya çizin</text>' : "");
    $("goster").disabled = O.acik || !tamam(); $("temizle").disabled = O.acik || bos; $("kopya").disabled = O.acik;
  }
  function kalem(e) {
    var r = $("oyun-grafik").getBoundingClientRect(), o = O.o, i = Math.max(0, Math.min(23, Math.round((e.clientX - r.left - o.L) / (o.w - o.L - o.R) * 23)));
    var v = Math.max(0, Math.min(O.tv, (o.h - o.B - (e.clientY - r.top)) / (o.h - o.B - o.T) * O.tv));
    if (O.son && O.son.i !== i) for (var a = Math.min(i, O.son.i) + 1; a < Math.max(i, O.son.i); a++) O.a[a] = O.son.v + (v - O.son.v) * (a - O.son.i) / (i - O.son.i);
    O.a[i] = v; O.son = { i: i, v: v }; oyunCiz();
  }
  function goster() {
    O.acik = true; var y = dil("gercek", O.g), s = [["Siz", sapma(doldur(), y), "--siz"], ["Model", sapma(modelGun(O.g), y), "--model"], ["Önceki gün", sapma(dil("gercek", O.g - 1), y), "--soluk"]];
    var mx = Math.max(s[0][1], s[1][1], s[2][1], 1), yen = s[0][1] < s[1][1]; O.oyun++; if (yen) O.galip++;
    oyunCiz();
    $("sonuc").innerHTML = "<h3>" + (yen ? "Modeli yendiniz." : s[0][1] < s[2][1] ? "Naif yöntemi geçtiniz, model daha yakındı." : "Bu gün modelin.") + "</h3><div class='skor'>" + s.map(function (x) {
      return "<div><span>" + x[0] + "</span><i style='width:" + 100 * x[1] / mx + "%;background:var(" + x[2] + ")'></i><b>" + f(x[1]) + " TL</b></div>"; }).join("") + "</div><p class='genis'>" + O.oyun + " oyunda " + O.galip + " kez modeli geçtiniz. Model de bu tahmini, önceki günün fiyatını bilip ertesi günü görmeden yaptı.</p>";
  }

  /* ---- yıl halısı ---- */
  var mod = "gercek", ham;
  function kar(a, b, t) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }); }
  function renk(t) { return t < .55 ? kar([232, 238, 255], [66, 104, 240], t / .55) : kar([66, 104, 240], [8, 18, 74], (t - .55) / .45); }
  function haliCiz() {
    var c = $("hali"), W = N, x; c.width = W; c.height = 24; x = c.getContext("2d"); ham = x.createImageData(W, 24);
    for (var g = 0; g < N; g++) { var y = dil("gercek", g), m = modelGun(g), tv = tavan(g); for (var h = 0; h < 24; h++) {
      var v = mod === "gercek" ? y[h] : m[h], r = [128, 128, 128];
      if (v != null) r = mod === "fark" ? kar([240, 240, 238], [214, 0, 108], Math.min(1, Math.abs(m[h] - y[h]) / 2000)) : v <= 1 ? [255, 214, 10] : v >= tv - 1 ? [230, 30, 40] : renk(v / tv);
      var p = 4 * (h * W + g); ham.data[p] = r[0]; ham.data[p + 1] = r[1]; ham.data[p + 2] = r[2]; ham.data[p + 3] = 255; } }
    haliIsaret();
    var g1 = "linear-gradient(90deg,#e8eeff,#4268f0 55%,#08124a)";
    $("hali-acik").innerHTML = mod === "fark" ? "<span>Tam isabet <i class='uz' style='background:linear-gradient(90deg,#f0f0ee,#d6006c)'></i> 2.000 TL ve üstü sapma</span>" :
      "<span><i style='background:#ffd60a'></i>0 TL, elektrik bedava</span><span>Ucuz <i class='uz' style='background:" + g1 + "'></i> pahalı</span><span><i style='background:#e61e28'></i>Azami fiyata dayandı</span>";
  }
  function haliIsaret() { if (!ham) return; var x = $("hali").getContext("2d"); x.putImageData(ham, 0, 0); x.fillStyle = "#ffd60a"; x.fillRect(sec, 0, 1, 1); x.fillRect(sec, 23, 1, 1); }
  function halifon() {
    var s = "", sf = 0, tv = 0; for (var g = 0; g < N; g++) { var t = gunT(g); if (t.getUTCDate() === 1) s += '<span style="left:' + 100 * g / N + '%">' + AY[t.getUTCMonth()].slice(0, 3) + (g === 0 || t.getUTCMonth() === 0 ? " " + t.getUTCFullYear() : "") + "</span>"; }
    $("hali-ay").innerHTML = s;
    for (var i = (N - 365) * 24; i < N * 24; i++) { if (S.gercek[i] <= 1) sf++; if (S.gercek[i] >= tavan(Math.floor(i / 24)) - 1) tv++; }
    $("yil-bas").textContent = "Son bir yılda " + f(sf) + " saat bedava, " + f(tv) + " saat azami fiyattan";
  }

  /* ---- gelişim ---- */
  function gelisim() {
    var a = [["d1", "Naif yöntem", "Bilinen son günün fiyatını tekrarlar."], ["m1", "İlk model", "Yalnız geçmiş fiyat, takvim ve tatiller."], ["m3", "Hava ve talep eklendi", "Kendi talep, rüzgâr ve güneş tahminlerimiz."],
      ["ana", "Tavan ve 0 TL ayrı ele alındı", "Uç saatlere ayrı bir sınıflandırıcı karar verir."], ["iki", "İki modelin ortalaması", "Arz tarafına farklı bakan iki yapı birleşti."], ["ort", "Bugünkü model", "Uzun ve kısa hafızalı dört model birlikte."]];
    a.forEach(function (x) { x.m = donem(x[0], 0, NT); });
    $("merdiven").innerHTML = a.map(function (x) { return "<li><div><h3>" + x[1] + "</h3><p>" + x[2] + "</p></div><div class='c'><i style='width:" + 82 * x.m / a[0].m + "%'></i><b>" + f(x.m) + "</b></div></li>"; }).join("");
    $("gel-bas").textContent = "Ortalama sapma adım adım " + f(a[0].m) + " TL'den " + f(a[5].m) + " TL'ye indi";
    function yak(k) { var n = 0, y = 0; for (var i = 0; i < NT * 24; i++) { var t = tavan(Math.floor(i / 24)) - 1; if (S.gercek[i] >= t) { n++; if (S[k][i] >= t) y++; } } return [y, n]; }
    var e = yak("m3"), s = yak("ort");
    $("tavan-not").textContent = "En pahalı saatlerde fark daha belirgin. Fiyat bu 12 ayda " + f(s[1]) + " saat azami fiyata dayandı. Sınıflandırıcıdan önceki model bunların " + f(e[0]) + " tanesini önceden gördü, bugünkü model " + f(s[0]) + " tanesini.";
  }

  /* ---- batarya ---- */
  function plan(p, k, v) {
    var en = null; for (var s = k; s <= 24 - k; s++) {
      var a = p.map(function (x, i) { return [x, i]; }), al = a.slice(0, s).sort(function (x, y) { return x[0] - y[0]; }).slice(0, k), sa = a.slice(s).sort(function (x, y) { return y[0] - x[0]; }).slice(0, k);
      var t = v * sa.reduce(function (q, x) { return q + x[0]; }, 0) - al.reduce(function (q, x) { return q + x[0]; }, 0); if (!en || t > en.t) en = { t: t, al: al, sa: sa }; }
    return en.t > 0 ? en : null;
  }
  function batHesap(k) {
    var v = .85, T = [0, 0, 0], n = 0;
    for (var g = 7; g < NT; g++) { var y = dil("gercek", g), w = gunT(g).getUTCDay(), nv = dil("gercek", w >= 2 && w <= 5 ? g - 1 : g - 7); n++;
      [nv, dil("ort", g), y].forEach(function (p, j) { var q = plan(p, k, v); if (q) T[j] += v * q.sa.reduce(function (s, x) { return s + y[x[1]]; }, 0) - q.al.reduce(function (s, x) { return s + y[x[1]]; }, 0); }); }
    return T.map(function (x) { return x * 365 / n; });
  }
  var bK = {}, bs = 2;
  function batarya() {
    var mw = +$("mw").value, t = bK[bs] || (bK[bs] = batHesap(bs)); $("mw-y").textContent = mw + " MW";
    function tl(x) { return f(x * mw / 1e6, x * mw < 1e7 ? 2 : 1) + " milyon TL"; }
    $("bat").innerHTML = "<div><h3>Basit yöntemle</h3><strong>" + tl(t[0]) + "</strong><p>Yıllık. Üst sınırın %" + f(100 * t[0] / t[2]) + " kadarı.</p></div><div class='m'><h3>Modelin tahminiyle</h3><strong>" + tl(t[1]) + "</strong><p>Yıllık. Üst sınırın %" + f(100 * t[1] / t[2]) + " kadarı. Basit yöntemden " + f((t[1] - t[0]) * mw / 1e3) + " bin TL fazla.</p></div><div><h3>Geleceği bilseydi</h3><strong>" + tl(t[2]) + "</strong><p>Yıllık. Ulaşılabilecek üst sınır.</p></div>";
  }

  /* ---- mühür ---- */
  function muhur(M) {
    var a = (M.muhurler || []).slice().reverse(), kapali = a.filter(function (m) { return !m.metin; }), acik = a.filter(function (m) { return m.metin; }).slice(0, 3), H = "https://github.com/emiracar259-del/ptf-tahmin-performans/commits/main/data/muhur.json";
    function zaman(m) { return ad(new Date(m.zaman.slice(0, 10) + "T00:00:00Z")) + " " + m.zaman.slice(11).replace(":", "."); }
    var h = kapali.map(function (m) { return "<article><h3>" + esc(adGun(idx(m.gun), true)) + ": tahmin mühürlü</h3><code>" + esc(m.ozet) + "</code><p>" + "Gönderildi: " + esc(zaman(m)) + ". Açılacağı an: " + ad(gunT(idx(m.gun) - 1)) + " 14.00, fiyatla birlikte. <a href='" + H + "'>GitHub zaman damgası</a></p></article>"; }).join("");
    h += acik.map(function (m, i) { return "<article class='ac' id='ac" + i + "'><h3>" + esc(adGun(idx(m.gun), true)) + ": mühür açıldı</h3><code>" + esc(m.ozet) + "</code><p>" + "Gönderildi: " + esc(zaman(m)) + ". Kontrol ediliyor…</p></article>"; }).join("");
    if (!a.length) h = "<article><h3>İlk mühür yolda</h3><p>Mühürleme 23 Aralık 2026'da başladı. İlk özet bu akşamki tahminle burada görünecek.</p></article>";
    $("muhurler").innerHTML = h;
    acik.forEach(function (m, i) {
      if (!window.crypto || !crypto.subtle) return;
      crypto.subtle.digest("SHA-256", new TextEncoder().encode(m.metin)).then(function (b) {
        var o = [].map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, "0"); }).join(""), v = m.metin.split("|")[2].split(",").map(Number), ok = o === m.ozet, ayni = sapma(v, modelGun(idx(m.gun))) === 0;
        document.querySelector("#ac" + i + " p").textContent = "Gönderildi: " + zaman(m) + ". " + (ok && ayni ? "Tarayıcınız özeti yeniden hesapladı: birebir aynı. Tahmin o andan beri değişmemiş." : "Özet ile yayımlanan tahmin uyuşmuyor.");
      });
    });
  }

  function basla(d, M) {
    D = d; S = d.seri; N = d.gun; NT = idx(d.test_son) + 1; C0 = idx(d.canli_bas); sec = N - 1;
    var r = serit(); bulgu(r); gunCiz(true); halifon(); haliCiz(); gelisim(); batarya(); muhur(M);
    oyunYeni(N - 4);
    $("onceki").onclick = function () { sec_(sec - 1); }; $("sonraki").onclick = function () { sec_(sec + 1); };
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
    grup("#batarya .secim button", function (x) { bs = +x.s; batarya(); });
    $("mw").oninput = batarya;
    var z, en = innerWidth; addEventListener("resize", function () { if (innerWidth === en) return; en = innerWidth; clearTimeout(z); z = setTimeout(function () { gunCiz(false); oyunCiz(); }, 120); });
    var sk = document.querySelector("#yil .kay"); sk.scrollLeft = sk.scrollWidth; var s2 = $("serit").parentNode; s2.scrollLeft = s2.scrollWidth;
  }
  function al(u) { return fetch(u + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw Error(u); return r.json(); }); }
  Promise.all([al("data/ptf.json"), al("data/muhur.json").catch(function () { return { muhurler: [] }; })]).then(function (x) { basla(x[0], x[1]); })
    .catch(function (e) { $("gun-ad").textContent = "Veri yüklenemedi"; $("gun-ozet").textContent = "Sayfayı yenileyin. " + e; });
})();
