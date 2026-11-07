## Ek A: Başlangıç Dengeleme Değerleri \[KARAR: tüm değerler yer tutucudur, dengelemede değişir\]

Bu ekteki tüm sayılar **ilk oynanabilir sürüm için yer tutucudur.** Hepsi ScriptableObject veya CSV verisinde tutulur, koda yazılmaz. Dengeleme, bu tablolar üzerinden ve 7.7'deki **global hasar çarpanı K** ile yapılır.

### A.1 Birim Temel Değerleri (1. seviye)

Hız km/oyun saati, menzil ve görüş km, üretim süresi oyun saati cinsindendir. Hareket menzili yalnızca uçak ve İHA içindir (helikopterin yoktur). Üretim süresi Kışla/Zırhlı Fabrikası/Hava Üssü/Tersane 1. seviyesindeki süredir.

| Birim | Sınıf | Üretildiği bina | Can | Hız | Saldırı menzili | Görüş menzili | Hareket menzili | Para | Malzeme | İnsan Gücü | Süre | Araştırma kademesi |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Temel Piyade | Piyade | Kışla | 30 | 12 | 10 | 20 | – | 100 | 40 | 2 | 6 | Ucuz |
| Mekanize Piyade | Piyade | Kışla | 45 | 20 | 12 | 20 | – | 220 | 120 | 3 | 10 | Orta |
| Hava Hücum Piyadesi | Piyade | Kışla | 35 | 40 | 10 | 20 | – | 260 | 100 | 3 | 12 | Orta |
| Özel Kuvvetler | Piyade | Kışla | 35 | 14 | 12 | 50 | – | 400 | 150 | 2 | 16 | Pahalı |
| Zırhlı Keşif Aracı | Zırhlı | Zırhlı Fab. | 30 | 35 | 8 | 60 | – | 250 | 150 | 1 | 10 | Ucuz |
| Hafif Tank | Zırhlı | Zırhlı Fab. | 50 | 30 | 12 | 20 | – | 400 | 300 | 2 | 14 | Orta |
| Ana Muharebe Tankı | Zırhlı | Zırhlı Fab. | 90 | 25 | 15 | 25 | – | 900 | 700 | 3 | 24 | Pahalı |
| Tank Avcısı | Zırhlı | Zırhlı Fab. | 60 | 25 | 15 | 25 | – | 600 | 450 | 2 | 20 | Orta |
| Obüs | Uzun menzilli | Zırhlı Fab. | 30 | 15 | 60 | 15 | – | 700 | 500 | 2 | 20 | Orta |
| Çoklu Roketatar | Uzun menzilli | Zırhlı Fab. | 35 | 18 | 100 | 15 | – | 900 | 600 | 2 | 24 | Pahalı |
| Hava Savunma Sistemi | Uzun menzilli | Zırhlı Fab. | 40 | 18 | 150 | 160 | – | 1000 | 600 | 2 | 28 | Pahalı |
| Balistik / Hipersonik Füze Rampası | Uzun menzilli | Zırhlı Fab. | 35 | 15 | 800 | 10 | – | 2200 | 1200 | 3 | 48 | Çok pahalı |
| Keşif Helikopteri | Helikopter | Hava Üssü | 25 | 160 | 10 | 80 | Sınırsız | 600 | 300 | 1 | 16 | Orta |
| Saldırı Helikopteri | Helikopter | Hava Üssü | 50 | 150 | 40 | 40 | Sınırsız | 1400 | 800 | 2 | 30 | Pahalı |
| Av Uçağı | Uçak | Hava Üssü | 45 | 900 | 80 | 100 | 1500 | 1800 | 900 | 2 | 36 | Çok pahalı |
| Yer Destek Uçağı | Uçak | Hava Üssü | 45 | 700 | 30 | 60 | 1200 | 1500 | 800 | 2 | 32 | Pahalı |
| Stratejik Bombardıman Uçağı | Uçak | Hava Üssü | 60 | 600 | 20 | 40 | 2500 | 3000 | 1500 | 3 | 48 | Çok pahalı |
| Silahlı İHA | Uçak (İHA) | Hava Üssü | 20 | 250 | 25 | 60 | 4000 | 500 | 200 | 1 | 14 | Orta |
| Silahsız İHA | Uçak (İHA) | Hava Üssü | 15 | 250 | – | 120 | 5000 | 300 | 100 | 1 | 10 | Ucuz |
| Fırkateyn | Donanma | Liman / Tersane | 80 | 40 | 60 | 80 | – | 1500 | 1200 | 3 | 36 | Pahalı |
| Muhrip | Donanma | Liman / Tersane | 120 | 38 | 100 | 100 | – | 2600 | 1800 | 4 | 48 | Çok pahalı |
| Denizaltı | Donanma | Liman / Tersane | 70 | 30 | 60 | 40 | – | 2400 | 1600 | 3 | 48 | Çok pahalı |
| Nakliye Gemisi (otomatik, ücretsiz) | Donanma | Sistem | 60 | 30 | – | 40 | – | 0 | 0 | 0 | – | – |

**Notlar:** Hava Hücum Piyadesi hızı 40'tır (hızlı kara piyadesi, bkz. 7.8). Balistik / Hipersonik Füze Rampası'nın saldırı menzili 3. seviyede (hipersonik) **1500 km**'dir. Seviye 2 ve 3 için maliyet ve süre A.4'teki çarpanla artar.

### A.2 Saldırı Değerleri (hedef sınıfına karşı)

Sütun, **hedefin sınıfıdır**. "–" saldırı yapamaz demektir (A = 0). Referans: Temel Piyade'nin piyadeye 3, zırhlıya 2,3 değeri referans ekrandan alınmıştır.

| Birim | Piyade | Zırhlı | Uzun menzilli | Helikopter | Uçak | Gemi | Denizaltı |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Temel Piyade | 3,0 | 2,3 | 3,0 | – | – | – | – |
| Mekanize Piyade | 3,5 | 3,0 | 3,5 | 1,0 | – | 1,0 | – |
| Hava Hücum Piyadesi | 3,2 | 2,5 | 3,2 | 1,5 | – | – | – |
| Özel Kuvvetler | 5,0 | 3,0 | 5,0 | 1,0 | – | – | – |
| Zırhlı Keşif Aracı | 1,5 | 1,0 | 1,5 | – | – | – | – |
| Hafif Tank | 4,0 | 2,5 | 4,0 | 1,0 | – | 1,0 | – |
| Ana Muharebe Tankı | 5,5 | 6,0 | 5,5 | 1,5 | – | 2,0 | – |
| Tank Avcısı | 2,0 | 7,5 | 2,0 | 1,5 | – | 1,5 | – |
| Obüs | 5,0 | 4,0 | 5,0 | – | – | – | – |
| Çoklu Roketatar | 6,5 | 5,0 | 6,5 | – | – | – | – |
| Hava Savunma Sistemi | – | – | – | 6,0 | 7,0 | – | – |
| Balistik / Hipersonik Füze Rampası | 9,0 | 8,0 | 9,0 | – | – | – | – |
| Keşif Helikopteri | 1,0 | 0,5 | 1,0 | 1,0 | – | – | – |
| Saldırı Helikopteri | 4,5 | 6,5 | 4,5 | 3,0 | – | 3,0 | 2,0 |
| Av Uçağı | 1,5 | 1,5 | 1,5 | 6,0 | 8,0 | 2,0 | – |
| Yer Destek Uçağı | 5,5 | 6,0 | 5,5 | 2,0 | – | 2,0 | 1,5 |
| Stratejik Bombardıman Uçağı | 8,0 | 7,0 | 8,0 | – | – | – | – |
| Silahlı İHA | 2,5 | 3,0 | 2,5 | – | 1,5 | 1,5 | – |
| Silahsız İHA | – | – | – | – | – | – | – |
| Fırkateyn | 2,5 | 2,0 | 2,5 | 3,0 | 4,0 | 5,0 | 4,0 |
| Muhrip | 4,0 | 3,0 | 4,0 | 4,5 | 5,5 | 7,0 | 5,0 |
| Denizaltı | – | – | – | – | – | 7,5 | 7,0 |

### A.3 Savunma Değerleri (saldıran sınıfa karşı)

Sütun, **saldıranın sınıfıdır**. Referans: Temel Piyade'nin piyadeye karşı 5,1, zırhlıya karşı 3,9 değeri referans ekrandan alınmıştır. Yerdeki hava araçları bu tabloda piyade sınıfı gibi hasar alır.

| Birim | Piyade | Zırhlı | Uzun menzilli | Helikopter | Uçak | Gemi | Denizaltı |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Temel Piyade | 5,1 | 3,9 | 4,0 | 0,8 | 0,4 | 3,0 | – |
| Mekanize Piyade | 6,0 | 5,5 | 5,0 | 1,5 | 0,8 | 4,0 | – |
| Hava Hücum Piyadesi | 5,0 | 3,8 | 4,0 | 0,8 | 0,4 | 3,0 | – |
| Özel Kuvvetler | 6,5 | 4,5 | 4,5 | 1,0 | 0,5 | 3,0 | – |
| Zırhlı Keşif Aracı | 3,0 | 3,0 | 3,0 | 1,0 | 0,8 | 2,0 | – |
| Hafif Tank | 4,5 | 5,0 | 5,0 | 2,0 | 1,0 | 4,0 | – |
| Ana Muharebe Tankı | 7,0 | 9,0 | 8,0 | 3,0 | 1,5 | 6,0 | – |
| Tank Avcısı | 4,5 | 6,0 | 5,0 | 2,0 | 1,0 | 4,0 | – |
| Obüs | 2,5 | 2,5 | 3,0 | 1,0 | 0,5 | 2,0 | – |
| Çoklu Roketatar | 2,5 | 2,5 | 3,0 | 1,0 | 0,5 | 2,0 | – |
| Hava Savunma Sistemi | 3,0 | 3,0 | 3,5 | 1,5 | 1,5 | 2,0 | – |
| Balistik / Hipersonik Füze Rampası | 2,0 | 2,0 | 2,5 | 1,0 | 0,5 | 2,0 | – |
| Keşif Helikopteri | 1,5 | 1,0 | 1,0 | 1,5 | 1,5 | 1,0 | 0,5 |
| Saldırı Helikopteri | 2,5 | 2,0 | 1,5 | 3,0 | 2,5 | 2,0 | 0,5 |
| Av Uçağı | 1,0 | 1,0 | 1,0 | 3,0 | 5,0 | 2,0 | – |
| Yer Destek Uçağı | 1,0 | 1,0 | 1,0 | 2,5 | 4,0 | 2,0 | – |
| Stratejik Bombardıman Uçağı | 1,0 | 1,0 | 1,0 | 2,0 | 3,5 | 2,0 | – |
| Silahlı İHA | 0,5 | 0,5 | 0,5 | 1,5 | 2,5 | 1,0 | – |
| Silahsız İHA | 0,5 | 0,5 | 0,5 | 1,5 | 2,5 | 1,0 | – |
| Fırkateyn | 2,0 | 2,0 | 2,5 | 3,0 | 3,5 | 5,0 | 4,0 |
| Muhrip | 3,0 | 3,0 | 3,5 | 4,5 | 5,0 | 7,0 | 5,0 |
| Denizaltı | 1,0 | 1,0 | 1,0 | 1,0 | 1,0 | 4,0 | 5,0 |
| Nakliye Gemisi (otomatik) | 1,0 | 1,0 | 1,0 | 1,5 | 2,0 | 2,0 | 2,0 |

### A.4 Seviye Çarpanları

| Seviye | Can, saldırı, savunma | Birim maliyeti (Para, Malzeme) \[ÖNERİ\] |
| --- | --- | --- |
| 1 | ×1 | ×1 |
| 2 | ×1,25 | ×1,25 |
| 3 | ×1,5 | ×1,5 |

Hız, menzil ve görüş menzili seviyeyle değişmez. Doğu ve Batı'daki karşılık gelen birimler aynı değerleri kullanır.

### A.5 Araştırma Maliyetleri

Birimin araştırma kademesi A.1'de verilmiştir. Süre oyun saati cinsindendir.

| Kademe | Kilit açma (Para / Araştırma Puanı / Süre) | 2. seviye | 3. seviye |
| --- | --- | --- | --- |
| Ucuz | 200 / 100 / 24 | 300 / 150 / 36 | 450 / 225 / 48 |
| Orta | 500 / 250 / 48 | 750 / 375 / 72 | 1100 / 550 / 96 |
| Pahalı | 1200 / 600 / 96 | 1800 / 900 / 144 | 2600 / 1300 / 192 |
| Çok pahalı | 3000 / 1500 / 168 | 4500 / 2250 / 240 | 6500 / 3250 / 336 |

### A.6 Bina Değerleri

Kurma ve yükseltme maliyeti Para / Malzeme, süre oyun saatidir. Seviye 1 = kurma, seviye 2 ve 3 = yükseltme.

| Bina | Seviye 1 | Seviye 2 | Seviye 3 | Etki (S1 / S2 / S3) |
| --- | --- | --- | --- | --- |
| Sanayi Tesisi | 500 / 300, 12 sa | 800 / 500, 18 sa | 1200 / 800, 24 sa | Malzeme +20 / +40 / +60 saatte |
| Finans Merkezi | 600 / 400, 12 sa | 900 / 600, 18 sa | 1400 / 900, 24 sa | Para +30 / +60 / +90 saatte (vergiye ek) |
| Araştırma Merkezi | 800 / 500, 18 sa | 1200 / 800, 24 sa | 1800 / 1200, 36 sa | Araştırma Puanı +5 / +10 / +15 saatte |
| Kışla | 400 / 300, 8 sa | 600 / 450, 12 sa | 900 / 700, 16 sa | Üretim hızı ×1 / ×1,5 / ×2 |
| Zırhlı Fabrikası | 900 / 700, 18 sa | 1400 / 1100, 24 sa | 2000 / 1600, 32 sa | Üretim hızı ×1 / ×1,5 / ×2 |
| Hava Üssü | 1200 / 900, 24 sa | 1800 / 1400, 32 sa | 2600 / 2000, 48 sa | Üretim hızı ×1 / ×1,5 / ×2 |
| Liman / Tersane | 1000 / 800, 18 sa | 1500 / 1200, 24 sa | 2200 / 1800, 36 sa | Üretim hızı ×1 / ×1,5 / ×2 |

### A.7 Ekonomi ve Diplomasi Sabitleri

| Sabit | Değer |
| --- | --- |
| Vergi geliri (saatlik) | Eyalet nüfusu (milyon) × gelir katsayısı × 2 |
| Gelir katsayısı (gelir grubuna göre) | Yüksek gelir 2,0, üst-orta 1,2, alt-orta 0,6, düşük 0,3 |
| Eyalet nüfusu \[ÖNERİ\] | Ülke nüfusu eyaletlere şehir nüfuslarına oranla dağıtılır, veri yoksa ana eyalet ağırlığı 3, yan eyalet ağırlığı 1 |
| İnsan Gücü stok sınırı | Toplam nüfus (milyon) × 10 |
| İnsan Gücü yenilenme | Saatte stok sınırının %0,1'i |
| Başlangıç stokları \[ÖNERİ\] | Para = 100 × saatlik vergi, Malzeme 10.000, Araştırma Puanı 500, İnsan Gücü = stok sınırının %50'si |
| Ticaret: Taban, k\_0 | 500, 0,01 |
| Ticaret: tek anlaşma tavanı | Kendi haftalık vergi gelirinin %10'u |
| Ticaret: ilişki bonusu | max(0, ilişki) / 100 (0 ile 0,5) |
| Ticaret anlaşma sınırı | Taban 3, maksimum 7, eşikler 4 / 7 / 11 / 16 ana eyalet |
| Araştırma yuvası | Taban 2, maksimum 5, eşikler 3 / 6 / 10 ana eyalet |
| Ele geçirme süresi | Ana eyalet 24 sa, yan eyalet 12 sa |
| Hasar çarpanı K | 1,0 |
| Keşif süresi (uçak) | 12 oyun saati |

Örnek ölçek: 85 milyon nüfuslu, üst-orta gelirli bir ülkenin saatlik vergi geliri yaklaşık 85 × 1,2 × 2 ≈ 204 Paradır.

### A.8 Başlangıç Teknolojisi \[ÖNERİ, yer tutucu\]

Ülkenin teknoloji kademesi (1-3, bkz. 11.3) ile birimin araştırma kademesi (A.1 son sütun) birlikte, birimin **başlangıçta açık seviyesini** verir. 0 = kilitli, 1-3 = o seviyeye kadar olan araştırmalar baştan tamamlanmış sayılır. Değerler araştırma veritabanında (ScriptableObject) tutulur, koda yazılmaz.

| Teknoloji kademesi | Ucuz | Orta | Pahalı | Çok pahalı |
| --- | --- | --- | --- | --- |
| 1 | 1 | 0 | 0 | 0 |
| 2 | 2 | 1 | 0 | 0 |
| 3 | 3 | 2 | 1 | 0 |

**Notlar:** Nakliye Gemisi araştırılmaz, tabloya girmez. Kademe Natural Earth GDP verisinden otomatik hesaplandığı için gerçek 2024 envanteriyle uyumsuz olabilir (ör. Türkiye kademe 2'dedir, Ana Muharebe Tankı kilitli başlar). En büyük 15 ülkenin başlangıç teknolojisi elle düzeltilecektir (bkz. 11.3).

## Ek B: Ülke-Doktrin Tablosu \[KARAR\]

**Doğu doktrinini** kullanan ülkeler aşağıdadır. **Burada listelenmeyen tüm ülkeler Batı doktrinini kullanır** (NATO, Avrupa Birliği, Japonya, Güney Kore, Avustralya, İsrail, Körfez ülkeleri ve diğerleri). **Bağımlı bölgeler** bağlı oldukları ülkenin doktrinini kullanır (ör. Hong Kong ve Makao Doğu, Grönland Batı).

| Bölge | Doğu doktrini kullanan ülkeler (ISO kodu) |
| --- | --- |
| Avrupa ve Kafkasya | Belarus (BLR), Rusya (RUS), Sırbistan (SRB), Ermenistan (ARM) |
| Asya ve Orta Doğu | Çin (CHN), Kuzey Kore (PRK), İran (IRN), Irak (IRQ), Suriye (SYR), Yemen (YEM), Afganistan (AFG), Hindistan (IND), Pakistan (PAK), Bangladeş (BGD), Sri Lanka (LKA), Nepal (NPL), Butan (BTN), Myanmar (MMR), Laos (LAO), Kamboçya (KHM), Vietnam (VNM), Moğolistan (MNG), Kazakistan (KAZ), Kırgızistan (KGZ), Tacikistan (TJK), Türkmenistan (TKM), Özbekistan (UZB), Filistin (PSX) |
| Afrika | Cezayir (DZA), Libya (LBY), Sudan (SDN), Güney Sudan (SSD), Eritre (ERI), Etiyopya (ETH), Angola (AGO), Zimbabve (ZWE), Zambiya (ZMB), Mozambik (MOZ), Namibya (NAM), Tanzanya (TZA), Uganda (UGA), Burundi (BDI), Mali (MLI), Burkina Faso (BFA), Nijer (NER), Çad (TCD), Orta Afrika Cumhuriyeti (CAF), Kongo Cumhuriyeti (COG), Ekvator Ginesi (GNQ), Gine (GIN), Moritanya (MRT), Madagaskar (MDG) |
| Amerika | Venezuela (VEN), Küba (CUB), Nikaragua (NIC), Bolivya (BOL) |

Doktrin, her ülkenin ülke verisinde (ScriptableObject) tek bir alan olarak tutulduğu için bu tablo koda dokunmadan değiştirilebilir (bkz. 7.10).
