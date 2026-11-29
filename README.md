# 2FA Atölyesi (CEIT207)

6-8. sınıf öğrencilerine iki adımlı doğrulamayı (2FA) öğreten ders materyali. Saf HTML/CSS/JS; kurulum ve internet gerekmez.

## Açmak
`index.html` dosyasına çift tıklamak yeterli. (İstersen yerel sunucu: `python -m http.server 8765` → http://localhost:8765)

## Bölümler
| Sayfa | İçerik |
|---|---|
| `sifre.html` | Şifre gücü, tahmini kırılma süresi, ipuçları |
| `simulasyon.html#kapali` | 2FA kapalı: şifre sızar, hacker girer ve öğrencinin adına paylaşım yapar |
| `simulasyon.html#acik` | 2FA'yı adım adım açma (SMS bildirimi), hacker'ın kod ekranında takılması, sahte "destek" mesajı ile kod isteme |
| `simulasyon.html#yanyana` | Öğretmen/projeksiyon için tek tuşla iki hesaba aynı saldırı |
| `senaryolar.html` | 4. ders: 9 senaryo, anında açıklama, rozet. İlerleme sadece o tarayıcıda (`localStorage`) tutulur |

Demo hesap: `ogrenci` / `kedi123`. SınıfNet, Deniz ve hacker kurmacadır; hiçbir veri dışarı gönderilmez.

## Dosyalar
- `js/server.js`: kurmaca SınıfNet sunucusu (oturumlar, SMS kodları, gönderiler)
- `js/phone.js`: demo telefon (ana ekran, SınıfNet, Mesajlar, sabit bildirimler)
- `js/simulation.js`: görev rehberi, hacker paneli, sekmeler
- Senaryo metinleri `js/scenarios.js` içindeki `SCENARIOS` dizisinde; görev metinleri `js/simulation.js` içindeki `stepsOff` / `stepsOn` fonksiyonlarında.
