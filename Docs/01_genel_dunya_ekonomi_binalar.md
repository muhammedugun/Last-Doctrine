# Game Design Document: Last Doctrine

## 1\. Oyuna Genel Bakış

 Tür:  Gerçek zamanlı, duraklatılabilir, tek oyunculu grand strategy.

 Tema:  Günümüz dünyası, başlangıç yılı 2024.

 Referans oyun:  Conflict of Nations: World War 3 (conflictnations.com). Harita yapısı, eyalet sistemi, bina/birlik üretimi, araştırma ağacı ve birim istatistik ekranı bu oyundan esinlenecek. Oyun birebir kopya olmayacak.

 Referans oyundan farklılaşma noktaları: 

  Çok daha gelişmiş diplomasi sistemi
  Çok daha gelişmiş yapay zeka
  Güvenilirlik (itibar) sistemi
  Tamamen offline, tek oyunculu deneyim

 Tasarım ilkesi:  Oyun mümkün olduğunca sade tutulacak. Geliştirme süresini uzatan karmaşık sistemlerden (ör. arazi yavaşlatması) kaçınılacak. Yeni bir sistem eklenmeden önce "bu gerçekten gerekli mi?" sorusu sorulacak.

## 2. Oyun Akışı

1. Oyuncu yeni oyun başlatır ve dünyadan bir ülke seçer.
2. Oyun, 2024 dünyasının basitleştirilmiş bir simülasyonuyla başlar.
3. Oyuncu eyaletlerde bina kurar, birlik üretir, araştırma yapar, diplomasi yürütür ve savaşır.
4. Oyuncu belirli bir zafer puanına ulaştığında oyunu kazanır.

## 3. Zaman Sistemi [YAPILDI]

  Gerçek zamanlı akış:  x1 hızda gerçek 1 saniye = oyunda 1 saat.  (Yani oyunda 1 gün = gerçek 24 saniye, 1 yıl yaklaşık 2,4 gerçek saat.)
  Zamanı durdurma ve hızlandırma (x1, x2, x4 vb.) olacak.
  Takvim: saat, gün, ay, yıl.
  Başlangıç tarihi 2024 yılı.

## 4. Dünya ve Harita

### 4.1 Dünya [YAPILDI]

Tüm dünya haritada mevcut olacak. Oyuncu istediği ülkeyi seçebilecek.

### 4.2 Eyalet Sistemi [YAPILDI]

Her ülke eyaletlere bölünür. İki tür eyalet vardır:

Ana Eyalet
|Haritada isim etiketi|Var (ör. İstanbul, Ankara, İzmir, Diyarbakır)|
|Zafer puanı (sabit)|5|
|Bina slotu|5 slot, tüm binalar|
|Ele geçirme süresi|24 oyun saati

Yan Eyalet
|Haritada isim etiketi|Yok, tıklayınca alttaki menüde ismi görünür (ör. Sivas)|
|Zafer puanı (sabit)|1|
|Bina slotu|2 slot, kısıtlı bina listesi|
|Ele geçirme süresi|12 oyun saati|

  Tüm eyaletler  hiç bina olmadan  başlar.

### 4.3 Zafer Puanı [YAPILDI]

Eyalet zafer puanları  sabittir  ve oyun boyunca değişmez:  ana eyalet 5, yan eyalet 1  zafer puanıdır. Bina sayısı ve bina seviyesi zafer puanını etkilemez.

Ülkenin toplam zafer puanı, sahip olduğu eyaletlerin zafer puanlarının toplamıdır. Bir eyalet el değiştirirse puanı da el değiştirir.

### 4.4 Eyalet Fethi ve Ülkenin Yok Olması

  Oyuncu  tek bir ülkeyi  yönetir. [YAPILDI]
  Oyuncunun fethettiği eyalet,  oyuncunun ülkesinin bir parçası  olur. [YAPILDI]
  Bir ülkenin  tüm eyaletleri ele geçirilirse o ülke tamamen yok olur.  [YAPILDI]
  Oyuncu tüm eyaletlerini kaybederse oyunu kaybeder. [YAPILDI]

 Fethedilen eyaletteki binalar:  Bir eyalet fethedilince içindeki  tamamlanmış binalar seviyeleriyle birlikte olduğu gibi kalır  ve fetheden ülkenin kontrolüne geçer. Bina yıkılmaz, hasar görmez, seviyesi düşmez. (Henüz tamamlanmamış inşaatlar ve üretimler bunun dışındadır, bkz. 4.6.)

  Bina, yeni sahibinin sistemine göre çalışır: üretim kaynakları yeni sahibe akar, birim üreten binalar (Kışla vb.) yeni sahibin  araştırdığı birimleri ve doktrinini  üretir.
  Fetih sonrası eyalet, geçici bir  verim cezasına  tabi olur (bkz. 4.5).
  Bina sayısı yalnızca eyaletin slot sayısıyla sınırlıdır (ana eyalet 5, yan eyalet 2), ülke genelinde bina sınırı yoktur. Bu yüzden fetih, eyalet başına "aynı binadan 1 tane" kuralını bozmaz.
  Fethedilen  ana eyalet , fetheden ülkenin ana eyalet sayısına eklenir (ticaret anlaşması sınırı ve araştırma yuvası eşikleri için geçerlidir, bkz. Bölüm 5 ve 8).

 Eyalette sayılma :  Bir kara birliğinin bir eyalette sayılması için tam olarak  eyalet merkezinde  bulunması gerekir. Rota çizgisi üzerinde eyalet sınırı içinde ama merkezin dışında duran birlik o eyalette sayılmaz: ne ele geçirme sayacını başlatır ne de ele geçirmeyi engeller. Aşağıdaki kurallarda "eyalette" ve "eyaletin içinde" bu anlama gelir.

\ \ Ele geçirme kuralı

1. Ele geçirme yalnızca  savaş halindeki  ülkenin eyaletine yapılabilir.
2. Eyalet merkezinde  düşman kara birliği kalmamış  olmalıdır. Hava ve deniz birimleri ne eyalet ele geçirebilir ne de ele geçirmeyi engelleyebilir.
3. Saldıran ülkenin en az bir  kara birliği  eyaletin  merkezinde  bulunursa  ele geçirme sayacı  işlemeye başlar.
4. Sayaç dolunca eyalet el değiştirir.
5. Sayaç sırasında düşman kara birliği eyaletin merkezine gelirse ya da saldıran birlik eyalet merkezinden ayrılırsa sayaç  sıfırlanır  (duraklatma yok, sade kalır).
6. Eyalette kaç kara birliğinin bulunduğu süreyi  kısaltmaz , tek birlik yeterlidir.

 Ele geçirme süresi \[ ., değerler dengeleme sırasında ayarlanabilir]:  Süre  eyalet türüne göre  belirlenir ve sabittir:

|Eyalet türü|Süre (oyun saati)|x1 hızda gerçek süre|
|-|-|-|
|Ana eyalet|24 saat|24 saniye|
|Yan eyalet|12 saat|12 saniye|

Süreler veride iki ayrı sabit değer olarak tutulur (ana eyalet süresi, yan eyalet süresi), böylece dengeleme sırasında kolayca değiştirilebilir. Süre, saldıran birlik sayısından bağımsızdır.

### 4.5 Fetih Sonrası Verim Cezası 

Bir eyalet el değiştirdiğinde (fethedildiğinde) eyalet  geçici bir verim cezasına  tabi olur. Amaç, fethedilen eyaletin hemen tam verimle çalışarak kartopu etkisi yaratmasını önlemektir.

  Fetih anında  verim cezası %50'dir : eyaletin üretimi %50 azalır (verim %50).
  Her geçen oyun günü ceza  10 puan azalır . Böylece ceza  5 günde tamamen ortadan kalkar. 

|Fetihten sonra|Verim cezası|Verim|
|-|-|-|
|Fetih anı|%50|%50|
|1 gün sonra|%40|%60|
|2 gün sonra|%30|%70|
|3 gün sonra|%20|%80|
|4 gün sonra|%10|%90|
|5 gün sonra|%0|%100|

```latex
\\text{Verim cezası} = \\max(0,\\ 50\\% - 10\\% \\times \\text{geçen tam gün sayısı})
```

 Ayrıntılar : 

  Ceza, eyaletin  üretiminin tamamına  uygulanır: kaynak üreten binalar (Malzeme, Para, Araştırma Puanı), eyaletin vergi geliri ve nüfus kaynaklı İnsan Gücü katkısı. Birim üreten binaların üretim hızı da bu cezadan etkilenir.
  Ceza günlük basamaklarla düşer (her tam günde bir kez 10 puan), sürekli değil. Bu, tabloyla birebir uyumludur ve uygulaması sadedir.
  Ceza, eyaletin  her el değiştirmesinde  yeniden başlar (eyalet geri alınsa bile). Böylece eyaletin sürekli el değiştirmesi ödüllendirilmez.
  Eyalet ikinci kez el değiştirirse önceki ceza sıfırlanır, yeni fetih için %50'den başlanır.
  Ceza yalnızca  fethedilen eyalete  uygulanır, ülkenin geri kalanını etkilemez.
  Ceza süresi (5 gün), başlangıç değeri (%50) ve günlük azalma (10 puan) veride tek bir yapıda tutulur, dengeleme sırasında ayarlanır.

### 4.6 Fetihte Devam Eden Üretim ve İnşaatın İptali 

Bir eyalet fethedildiği anda o eyalette  devam eden her şey iptal olur :

 Birim üretimi  devam eden birimler iptal olur.
 Bina inşaatı  (yeni bina ve seviye yükseltme dahil) iptal olur.
  Bu iptallerde harcanan  kaynaklar hiç kimseye iade edilmez : ne eski sahibe ne de fetheden ülkeye. Kaynaklar kaybolur.

 Notlar : 

  Bu kural bir ülkenin yalnızca fethedilen eyaletteki işleri için geçerlidir. Başka eyaletlerdeki üretim ve inşaat etkilenmez.
  Araştırmalar eyalete bağlı olmadığı için bu kuraldan etkilenmez.
  Eyaletin üretim kuyruğu da (varsa) tamamen temizlenir.
  Kural, savunan oyuncu için bir risk, saldıran için de "ele geçirdiğim eyaletten bedava birim çıkmaz" garantisidir. Oyuncuya, ele geçirme sayacı dolmak üzereyken kritik üretimleri başka eyalette başlatma gibi stratejik  .lar verdirir.

## 5\. Kaynaklar ve Ekonomi [YAPILDI]

Oyunda  4 kaynak  vardır. Tek bir evrensel para birimi kullanılır.

|Kaynak|Ne için kullanılır|
|-|-|
|Para|Her şeyde: ticarette bir şeyler satın almak, askeri birim üretimi, araştırma, bina kurmak ve bina seviyesini yükseltmek|
|Malzeme|Bina kurmak, bina yükseltmek, askeri birim üretmek|
|Araştırma Puanı|Yalnızca araştırma yapmak|
|İnsan Gücü|Yalnızca askeri birim üretmek|

Maliyet özeti:  Bina = Para + Malzeme. Askeri birim = Para + Malzeme + İnsan Gücü. Araştırma = Para + Araştırma Puanı.

İsim:  Bu kaynağın adı  Malzeme.

Kaynak üretimi :

|Kaynak|Nereden gelir|
|-|-|
|Para|Vergi geliri, ticaret anlaşmaları ve para üreten bazı binalar|
|Malzeme|Sanayi binaları| 
|Araştırma Puanı|Araştırma binaları| 
|İnsan Gücü|Eyaletlerin nüfusu|

 İnsan Gücü:  Harcanan bir  stoktur  (askeri birim üretiminde tüketilir) ve  tüm eyaletlerin toplam nüfusuna  göre zamanla yenilenir. -  Stok sınırı  = ülkenin toplam nüfusu (milyon) × 10.  Yenilenme:  her oyun saatinde stok sınırının  %0,1 'i kadar (yaklaşık 42 günde dolar).

Savaş kayıpları nüfusu azaltmaz.  Fethedilen eyaletin nüfusu fetheden ülkenin toplam nüfusuna geçer ve stok sınırına eklenir.
Birlik bakım maliyeti yoktur:  günlük bakım olmayacak. Ordu büyüklüğü yalnızca üretim maliyetiyle ve İnsan Gücü stokuyla sınırlanır.

Ekonomi formülleri [, değerler yer tutucu, bkz. Ek A]: 

Vergi geliri (Para)  = eyaletin nüfusu (milyon) × ülkenin gelir katsayısı × 2, her oyun saatinde. Gelir katsayısı ülkenin gelir grubundan gelir (bkz. 11.3 ve Ek A).
 Bina üretimi  seviyeyle  doğrusal  artar: 2. seviye 2 katı, 3. seviye 3 katı. Bina kurma ve yükseltme maliyetleri de Ek A'daki tabloya göredir.

Ticaret : 

Oyuncu başka bir ülkeyle  ticaret anlaşması  yapabilir.
Anlaşması olan iki ülke de  haftalık otomatik olarak belirli miktarda Para  kazanır.
Savaş halindeki ülkeler arasında ticaret olmaz. 

Haftalık kazanç formülü :  Anlaşmadaki her ülke haftada kendi kazancını alır.

```latex
\\text{Kazanç}\_A = \\text{Taban} + (E\_A + E\_B) \\times k\_A \\times (1 + \\text{İlişki bonusu})
```

```latex
k\_A = k\_0 \\times \\left(0.5 + \\frac{E\_A}{E\_A + E\_B}\\right)
```

E:  Ülkenin ekonomisi, ölçüsü  haftalık vergi geliri  .
k\_A:  A ülkesinin katsayısı. A'nın iki ülkenin toplam ekonomisindeki payına göre değişir.
İlişki bonusu:  İki ülke arasındaki ilişki puanına göre artar. İlişki bonusu = max(0, ilişki puanı) / 100, yani 0 ile 0,5 arasındadır  \[ ., yer tutucu] .
Taban ve k\_0:  Taban = 500 Para, k\_0 = 0,01  \[ ., yer tutucu, dengelemede ayarlanır] . Tek anlaşmadan gelen haftalık kazanç, ülkenin kendi haftalık vergi gelirinin %10'unu aşamaz.

Denge :  Ekonomisi büyük ülke daha çok kazanır, ama orantılı değil. Örnek: ekonomisi 10 kat büyük ülke, küçük ülkenin yaklaşık 2,4 katı kazanır. Küçük ülkenin ekonomisine göre getirisi daha yüksektir, bu yüzden büyük ülkeler kontrolsüz zenginleşmez. Ayrıca tek anlaşmadan gelen kazanç, ülkenin kendi haftalık vergi gelirine bağlı bir tavanı aşamaz.

Anlaşma sınırı :  Bir ülkenin aynı anda sahip olabileceği ticaret anlaşması sayısı sabit bir taban sayıyla başlar, ülkenin  ana eyalet sayısı  arttıkça artar ve bir  maksimum sayıyı  geçemez. Her ek anlaşma için gereken ana eyalet sayısı giderek büyür: anlaşma sayısı arttıkça bir sonrakini açmak daha fazla ana eyalet gerektirir.

|Anlaşma sırası|Gereken ana eyalet sayısı (örnek)|
|-|-|
|1. - 3. (taban)|Şart yok|
|4.|4|
|5.|7|
|6.|11|
|7. (maksimum)|16|

Taban sayı (3), maksimum sayı (7) ve eşik değerleri yukarıdaki tablodaki gibidir, dengeleme sırasında ayarlanabilir.

Kalıcılık :  Ulaşılan anlaşma sınırı  kalıcıdır . Oyuncu bir kez belli bir sınıra ulaştıktan sonra ana eyalet kaybedip eşiğin altına düşse bile sınırı  kaybetmez , mevcut ticaret anlaşmaları devam eder. (Araştırma yuvasında da aynı kural geçerlidir, bkz. Bölüm 8.)

Ortak yapı :  Anlaşma sınırı ve araştırma yuvası sınırı  tek bir ortak eşik tablosu yapısı  kullanır (bkz. Bölüm 13).

Savaş ve ticaret anlaşması :  İki ülke savaşa girdiği anda aralarındaki ticaret anlaşması  otomatik olarak iptal edilir. 

## 6\. Binalar [YAPILDI]

 Bina sistemi: 

 Tüm eyaletler binasız başlar. 
 Binalar eyaletlerdeki  slotlara  kurulur:  ana eyalette 5 slot, yan eyalette 2 slot.
 Bir eyalette aynı binadan  yalnızca 1 tane  kurulabilir.
 Her binanın  3 seviyesi  vardır.
 Bina kurmak ve yükseltmek Para + Malzeme harcar.
 Üretim kuyruğu :  Her birim üreten bina aynı anda  1 birim  üretir ve  5 slotluk  bir üretim kuyruğu vardır. Bina seviyesi üretim hızını artırır (×1 / ×1,5 / ×2).
 Bina seviyesi  yalnızca binanın etkisini artırır: üretim yapan binalarda üretim miktarı, birim üreten binalarda üretim hızı. Seviye ve bina sayısının zafer puanına etkisi yoktur.
  Eyalet fethedilirse içindeki tamamlanmış binalar kalır, devam eden inşaatlar iptal olur ve kaynaklar iade edilmez (bkz. 4.4 ve 4.6). Fethedilen eyaletin üretimi geçici verim cezasına tabidir (bkz. 4.5).

|Bina|Ne yapar|Kurulabileceği eyalet|
|-|-|-|
|Sanayi Tesisi|Malzeme üretir|Ana ve yan eyalet|
|Finans Merkezi|Para üretir (vergi gelirine ek)|Ana ve yan eyalet|
|Araştırma Merkezi|Araştırma Puanı üretir|Yalnızca ana eyalet|
|Kışla|Piyade birimleri üretir|Ana ve yan eyalet|
|Zırhlı Fabrikası|Zırhlı araç ve uzun menzilli birimleri üretir|Yalnızca ana eyalet|
|Hava Üssü|Uçak, İHA ve helikopter üretir, uçak ve İHA'ların konuşlandığı üstür|Yalnızca ana eyalet|
|Liman / Tersane|Donanma birimlerini üretir, kara birliklerinin nakliye gemisine yüklendiği noktadır|Denize kıyısı olan tüm eyaletler (ana ve yan)|

