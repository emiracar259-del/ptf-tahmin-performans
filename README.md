# PTF tahmin karnesi

Türkiye gün öncesi piyasasının saatlik fiyatını (PTF, Piyasa Takas Fiyatı) piyasa açıklamadan yaklaşık 20 saat önce tahmin eden modelimin herkese açık, her gün güncellenen karnesi.

**Site: https://emiracar259-del.github.io/ptf-tahmin-performans/** · [English version](https://emiracar259-del.github.io/ptf-tahmin-performans/?lang=en)

[![PTF tahmin karnesi](assets/onizleme-v5.jpg)](https://emiracar259-del.github.io/ptf-tahmin-performans/)

> **In English:** Public track record of my hourly day-ahead electricity price forecasts for the Turkish market (EPİAŞ). Forecasts are made two days ahead, about 20 hours before the prices are published. Mean absolute error over a 12-month walk-forward test is 302 TL/MWh, 45% below a naive benchmark. A SHA-256 commitment of each new forecast is published before the auction and opened once prices are known. Results only; model code and features are not shared.

## Sonuçlar

12 aylık test, 1 Aralık 2025 – 30 Kasım 2026. Bu dönemde fiyatın ortalaması 2.208 TL/MWh.

| Aşama | Ortalama sapma (TL/MWh) | Naif yönteme göre |
|---|---:|---:|
| Naif yöntem: bilinen son günün fiyatını tekrarlar | 553,1 | |
| İlk model: geçmiş fiyat, takvim, tatiller | 393,3 | −%28,9 |
| Hava ve talep: kendi talep, rüzgâr ve güneş tahminlerimiz | 326,8 | −%40,9 |
| Tavan ve 0 TL saatlerine ayrı sınıflandırıcı | 321,6 | −%41,9 |
| İki modelin ortalaması | 306,8 | −%44,5 |
| **Bugünkü model: dört modelin ortalaması** | **302,3** | **−%45,3** |

Bugünkü model 17 Kasım 2026'dan beri canlı çalışıyor. Güncel canlı sonuçlar sitede.

## Sitede neler var?

- Tahmin ile gerçekleşen fiyat: gün, hafta, ay, yıl ya da seçtiğiniz iki tarih arası; saatlik fiyat ya da günlük, haftalık, aylık, yıllık ortalama
- Son bir yılın her saati tek resimde
- Modele karşı oyun: bir günün fiyat eğrisini siz çizin, modelle karşılaştırın
- Aynı tahminin bir bataryaya kazandıracağı net tutar
- Her akşam yayımlanan tahmin mührü

## Tahmin nasıl yapılıyor?

- Model her akşam 17.35'te çalışır ve iki gün sonrasının 24 saatini tahmin eder. 22 Aralık akşamı 24 Aralık tahmin edilir, piyasa o günün fiyatını 23 Aralık 14.00'te açıklar.
- Talep, rüzgâr ve güneş üretimi için ayrı tahminler üretilir. Fiyat modeli bunların üzerine kurulur.
- LightGBM, XGBoost ve sansürlü regresyon (AFT) kullanan dört fiyat modelinin ortalaması alınır. Tavan ve 0 TL saatlerine ayrı bir sınıflandırıcı karar verir.
- Test walk-forward kurgusuyla yapılır: model her gün yalnız o güne kadarki veriyle yeniden eğitilir. İyileşmeler Diebold-Mariano testiyle sınanır.

## Tahmin mührü

Tahminin sonradan değiştirilmediğini herkes kontrol edebilsin diye her akşam yeni tahminin SHA-256 özeti `data/muhur.json` dosyasına yazılır. Fiyat açıklanınca özetin alındığı metin de aynı satıra eklenir. Metin şu biçimdedir: `tarih|rastgele anahtar|24 saatlik tahmin`.

Site bu kontrolü tarayıcıda yapar. Kendiniz denemek isterseniz:

```bash
python3 -c "
import json, hashlib
for m in json.load(open('data/muhur.json'))['muhurler']:
    if m.get('metin'):
        print(m['gun'], hashlib.sha256(m['metin'].encode()).hexdigest() == m['ozet'])
"
```

Özetin ne zaman yayımlandığı dosyanın [commit geçmişinde](https://github.com/emiracar259-del/ptf-tahmin-performans/commits/main/data/muhur.json) görülür.

## Batarya hesabı

1 MW / 2 MWh batarya, günde en çok bir al-sat ile testin 12 ayında gerçekleşen fiyatlarla çalıştırıldı. Karar tahminle verilir, para gerçekleşen fiyatla hesaplanır.

| Karar neye göre? | Yıllık net (bin TL) |
|---|---:|
| Bir önceki günün fiyatı | 70 |
| **Modelin tahmini** | **232** |
| Fiyatı önceden bilmek (üst sınır) | 332 |

Net tutardan elektrik alışı, TEİAŞ 2026 iletim bedelleri, piyasa işlem ücreti (varsayım), hücre yıpranması ve bekleme tüketimi düşülmüştür. Bataryanın yatırım bedeli, faiz, vergi ve personel dahil değildir. Bütün sayılar ve kaynaklar sitede, hesap `assets/batarya.js` dosyasında.

## Veri

| Dosya | İçerik |
|---|---|
| `data/ptf.json` | 1 Aralık 2025'ten bugüne saatlik gerçekleşen PTF ve tahminler. `bas` ilk gün, `gun` gün sayısı, `seri` altında her model için gün × 24 değer |
| `data/muhur.json` | Tahmin mühürleri |

`kaynak` alanında her gün için bir harf vardır: `t` test, `c` canlı, `g` sonradan hesaplandı. Canlı karneye yalnız `c` günleri girer.

Kaynaklar: [EPİAŞ Şeffaflık Platformu](https://seffaflik.epias.com.tr/), RİTM, [Open-Meteo](https://open-meteo.com/).

## Kullanım

Bu depo yalnız sonuçları içerir. Model kodu, değişkenler ve eğitim verisi paylaşılmaz. Tahmin sonuçlarını kaynak göstererek kullanabilirsiniz. Gerçekleşen fiyatların kaynağı EPİAŞ'tır. Sitedeki Archivo yazı tipi SIL Open Font License ile dağıtılır.

İçerik yatırım ya da ticaret tavsiyesi değildir.

Emirhan Acar · [LinkedIn](https://www.linkedin.com/in/emirhan-acar-87893a246)
