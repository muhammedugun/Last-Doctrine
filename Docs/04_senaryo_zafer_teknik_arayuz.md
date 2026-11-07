## 11. Başlangıç Senaryosu (2024 Dünyası)

### 11.1 Diplomatik Durum \[KARAR\]

Oyun, 2024 dünyasının gerçek ilişkilerini yansıtmaz. **Tüm ülke çiftleri barış ve ilişki puanı 0 ile başlar:** başlangıçta savaş, ittifak, ticaret anlaşması veya askeri geçiş hakkı yoktur. Savaşlar, ittifaklar ve ilişkiler oyun içinde oyuncunun ve yapay zekanın kararlarıyla oluşur.

### 11.2 Askeri Güç ve Denge \[KARAR\]

- Başlangıç askeri güçleri **2024'e benzer** olacak.
- **ABD, Rusya, Çin gibi süper güçlerin gücü gerçeğe göre önemli ölçüde azaltılacak.**
- Amaç: Oyuncu zayıf bir ülkeyi seçse bile oyun aşırı zor, güçlü bir ülkeyi seçse bile aşırı kolay olmasın.

**Başlangıç ordu ölçeği \[KARAR\]:** Her ülkeye bir **başlangıç ordu ölçeği** çarpanı uygulanır. Denge, tek tek birim sayıları elle değiştirilmeden tek bir sayıyla ayarlanır. Örnek değerler (dengeleme sırasında değişecek): ABD ×0.3, Türkiye ×0.8, küçük ülkeler ×1.0.

### 11.3 Ülke Başlangıç Verisi \[KARAR\]

Ülke verileri büyük ölçüde **otomatik** üretilir, yalnızca büyük ülkeler elle düzeltilir:

- **Nüfus, gelir katsayısı ve teknoloji kademesi:** Natural Earth ülke dosyasındaki nüfus (`POP_EST`), GDP (`GDP_MD`) ve gelir grubu (`INCOME_GRP`) alanlarından otomatik hesaplanır. Teknoloji kademesi **1 ile 3** arasındadır ve başlangıçta hangi birimlerin ve seviyelerin açık olduğunu belirler (eşleme: Ek A.8).
- **Ordu:** Ordu = **ordu ölçeği çarpanı** (11.2) × ülkenin **askeri güç sınıfı**. En büyük **15 ülke** (ABD, Rusya, Çin, Türkiye, İsrail, İran, Kuzey Kore, Güney Kore, Hindistan, Pakistan, Ukrayna, Fransa, Birleşik Krallık, Almanya, Suudi Arabistan) askeri güç sınıfları ve ordu içerikleri **elle** düzeltilir. Diğer ülkeler GDP'ye göre otomatik sınıflandırılır.
- **Standart ordu şablonu:** Ordu, yaklaşık şu dağılımla birimlere paylaştırılır: piyade %50, zırhlı %20, uzun menzilli %10, helikopter %5, uçak ve İHA %10, donanma %5 (yalnızca kıyısı olan ülkelerde). Şablondan sapan ülkeler elle düzeltilir.
- **Doktrin:** Ek B'ye göre atanır.

## 12. Zafer Koşulu \[KARAR\]

Oyuncu **belirli bir zafer puanına** ulaştığında oyunu kazanır. Eyalet puanları sabit olduğu için hedef için gereken eyalet sayısı kolayca hesaplanır. **Hedef puan \[KARAR\]:** Hedef = min(oyuncunun **başlangıç puanı × 4**, **dünyadaki toplam zafer puanının %35'i**). Dünya toplamı harita üretilirken hesaplanır. Böylece küçük ülkeler görece makul, büyük ülkeler yine dünyanın üçte biri kadar bir fetih hedefine sahip olur.

## 13. Teknik Notlar

- Motor: Unity
- Tamamen offline, tek oyunculu
- Geliştirme Claude ile birlikte yapılacak, bu belge Claude'a bağlam olarak verilecek
- Karmaşıklık düşük tutulacak (bkz. Bölüm 1)

**Mevcut durum ve harita üretim hattı \[DURUM\]:** Harita altyapısı Unity'de çalışıyor ve üzerine oyun sistemleri kuruldu. Güncel ilerleme ve sıradaki işler için bkz. `PROJE_DURUMU.md`.

- **Kullanılan veri (Natural Earth):** `ne_10m_admin_0_countries` (ülke sınırları), `ne_10m_admin_1_states_provinces` (eyalet sınırları), `ne_10m_populated_places` (şehir yerleri ve isimleri).
- **Üretim betikleri (Python):** `makecountries.py` (ülkeler), `generatemaps.py` (eyaletler, ana/yan eyalet ayrımı ve rota ağı), `addseanodes.py` (deniz düğümleri ve deniz rota çizgileri), `maketerrain.py` (arazi görünümü).
- **Çalışan özellikler:** Harita özellikleri (ülke ve eyalet sınırları, eyalet isimleri, kara ve deniz rota çizgileri, ana ve yan eyaletler), ülke başlangıç verisi (nüfus, gelir grubu, teknoloji kademesi, doktrin), zaman, 4 kaynaklı ekonomi, binalar, birim üretimi, birlik hareketi, birleştirme ve bölme, araştırma, diplomasi, savaş ve eyalet fethi ile ilgili arayüz ekranları.
- **Not:** Harita üretim betiklerinin ayrıntılı çalışma biçimi ayrıca belgelenmelidir **\[AÇIK\]** (Açık Soru 4).

**Ölçek \[KARAR\]:** Simülasyon **gerçek coğrafi mesafeyle (kilometre)** çalışır. Menzil, hız ve mesafe hesapları kilometre ve oyun saati üzerinden yapılır (hız = km / oyun saati). Haritadaki Mercator görünümü **yalnızca görüntü içindir**, hesaplarda kullanılmaz. Böylece yüksek enlemlerdeki görsel büyütme (ör. Grönland, Rusya) oyun mekaniğini etkilemez.

**Veri odaklı mimari \[KARAR\]:** Dünya çapında yüzlerce eyalet ve onlarca yapay zeka ülkesi olduğu için baştan veri odaklı kurulacak.

- Birim, bina ve araştırma tanımları **ScriptableObject** olarak tutulacak.
- **Simülasyon katmanı** (oyun mantığı) görsel katmandan ayrı olacak.
- Yapay zeka kararlarının her karede değil, periyodik hesaplanması **\[ÖNERİ\]**.
- **Ortak eşik tablosu \[KARAR\]:** Ticaret anlaşması sınırı ve araştırma yuvası sınırı tek bir yapıyla kurulur: bir `ThresholdTable` ScriptableObject'i (taban sayı, maksimum sayı, her ek kademe için gereken ana eyalet sayısı). İki sistem de bu yapının ayrı birer örneğini kullanır (biri anlaşma sınırı, biri yuva sınırı, farklı değerlerle).
- **Kalıcı sınır \[KARAR\]:** Her ülkenin durumunda iki değer için (izin verilen **ticaret anlaşması sayısı** ve izin verilen **araştırma yuvası sayısı**) **ulaşılmış en yüksek değer** saklanır. Bu değerler güncel ana eyalet sayısından değil saklanan değerden okunur. (Buradaki "sınır", ülke sınırı değil, anlaşma ve yuva sayısı üst sınırıdır.) Ana eyalet sayısı arttıkça saklanan değer yükselebilir, düşünce asla azalmaz.
- **Fetih verileri \[KARAR\]:** Ele geçirme süreleri (ana eyalet 24 saat, yan eyalet 12 saat) ve verim cezası parametreleri (başlangıç %50, günlük azalma 10 puan, toplam 5 gün) kodda sabit yazılmaz, tek bir yapılandırma ScriptableObject'inde tutulur. Her eyalet durumunda "son fetih zamanı" saklanır, verim cezası buradan hesaplanır. Eyalet el değiştirince o eyaletin tüm devam eden üretim ve inşaat kayıtları kaynak iadesi yapılmadan silinir.

**Savaş ve hareket altyapısı \[ÖNERİ\]:**

- Savaş hesabı **saatlik oyun tiki** üzerinden çalışır ve oyun hızından bağımsızdır (x4'te saniyede 4 tik). Rastgelelik kullanılmazsa sonuç deterministik olur, bu hem test hem yapay zeka için kolaylık sağlar.
- Birlik, tek bir `Unit` (tür ve seviye), `HP`, `Position` yapısıyla temsil edilir. Kara birliği için `Position` = (rota kenarı, ilerleme oranı), hava aracı için harita koordinatıdır.
- Hava araçları için `HomeBase` (bağlı Hava Üssü, helikopterde boş), `MissionType` (saldırı, keşif; hedefe göre otomatik atanır) ve `RepeatMission` (sürekli görev) alanları tutulur. Keşif süresi tek bir yapılandırma sabitidir.
- Birleştirme: Birlikler aynı `UnitType`, aynı seviye ve aynı konumdaysa (ve durağansa) simülasyon katmanı tarafından otomatik birleştirilir. Bölme, oyuncu komutuyla çalışır.
- Birlik verisinde `ComponentCount` (bileşen sayısı) tutulur. Saldırı = tek birlik saldırısı × `ComponentCount`, alan hasarı = tek birlik alan hasarı × `ComponentCount`, savunma değeri sabittir. Hasar alınca `ComponentCount = min(ComponentCount, ceil(HP / BaseHP))`, sayı yalnızca azalır. Birleşmede `ComponentCount` ve `HP` toplanır. Bölmede `HP = (HP / ComponentCount) × yeniSayı`, `ComponentCount` iki parçaya paylaştırılır (ilk parça aşağı yuvarlanır, kalan ikinciye verilir). Birleşme kontrolü yalnızca bir birliğin konuma varışında (hareketle varış veya üretimden çıkış) tetiklenir **\[KARAR\]**.
- Bombalama, tek hedef yerine belirli bir alan içindeki tüm kara birliklerine hasar uygular (alan çapı veride tutulur).
- Hava araçlarının `IsAirborne` durumu vardır (görevdeyse havada, üste parkta yerde). Birim türü verisinde `StealthWhileAirborne` alanı bulunur (İHA için `true`): havadayken yalnızca havadaki uçaklar tarafından tespit edilir ve hedef alınır. Yerdeyken normal kurallar geçerlidir.

**Kaydet / yükle \[KARAR\]:** Tüm simülasyon durumu tek bir JSON dosyası olarak kaydedilir. **Otomatik kayıt her oyun ayında** (oyun zamanına göre ayda bir kez, x1 hızda yaklaşık 12 gerçek dakika) yapılır, 3 slot dönüşümlü kullanılır. Manuel kayıt sınırsızdır.

**Geliştirme önceliği \[KARAR\]:** İlk sürümde her birim için tek bir model veya ikon kullanılır. Seviyeler ve doktrinler arasındaki fark isim ve istatistikle gösterilir. Seviyeye ve doktrine özel görseller sonraki bir iyileştirme olarak eklenir.

## 14. Açık Sorular

1. Her birimin Doğu ve Batı seviye isimleri (22 birim x 3 seviye x 2 doktrin = 132 isim)
2. Yapay zeka kişilik listesi ve ağırlıkları
3. Fetih sonrası kısa vadeli verim cezasının (4.5) yeterli olup olmadığı, uzun vadeli kartopu etkisinin (fethedilen binaların üretimi) başka bir mekanizmayla dengelenmesi gerekip gerekmediği (dengeleme sırasında test edilecek). Verim cezasının tam olarak hangi üretim kalemlerine uygulanacağının son hali (bkz. 4.5 ayrıntıları)
4. **Denizaltı:** "Gizli" olması tespit edilebilirliği nasıl etkiler (hangi birimler denizaltıyı görebilir ve vurabilir)?
5. **Ülke başlangıç içeriği:** En büyük 15 ülkenin elle düzeltilen ordu içerikleri (11.3)

## 15. Arayüz Kapsamı \[KARAR\]

Referans oyunun ekranlarından şu ekranlar yapılacaktır:

1. **Üst çubuk:** Kaynaklar (Para, Malzeme, Araştırma Puanı, İnsan Gücü) ve saatlik üretimleri, tarih ve saat, oyun hızı ve duraklatma.
2. **Harita:** Yakınlaştırma, eyalet seçimi, birlik seçimi ve emir verme. Kenarda ülkenin eyaletlerini ve üretim durumunu gösteren **şehir listesi**.
3. **Eyalet paneli** (alt menü): Eyalet adı ve türü, binalar, üretim.
4. **Bina ve üretim menüsü:** Sekmeler (binalar, piyade, zırhlı vb.), maliyet ve süre, üretim kuyruğu.
5. **Birlik paneli ve istatistik ekranı:** Birlik değerleri ve hasar tablosu (referans: Temel Piyade | Motorlu Piyade ekranı), birleştirme ve **Böl** (slider). Haritada, bileşen sayısı 2 ve üstü olan birliklerin ikonunda **bileşen sayısı rozeti** görünür.
6. **Araştırma ekranı:** Birim sınıfı sekmeleri, kilit açma ve seviye kalemleri, aktif araştırmalar ve yuvalar.
7. **Diplomasi ekranı:** Ülke listesi, ilişki ve güvenilirlik, teklif gönderme. Ayrıca **askeri geçiş uyarısı** penceresi (Onayla / İptal et).
8. **Ülke seçim ekranı:** Ülke, ülke tanımı ve doktrin bilgisi, rastgele ülke seçeneği.
9. **Oyun menüsü:** Kaydet, yükle ve ayarlar.

**Olmayacaklar:** Güvenlik Konseyi ve üyelik, altın ve mağaza, premium üretim kuyruğu, ödül ve bonus sistemleri, çok oyunculu özellikler.

