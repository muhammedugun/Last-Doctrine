## 8. Araştırma Sistemi

**Temel kararlar \[KARAR\]:**

- Başlangıçta tüm birimler açık değildir. Oyuncu araştırma ile birimlerin kilidini açar.
- Mevcut birimleri geliştirmek (seviye artırmak) de araştırma ile yapılır.
- Ülkenin başlangıç teknolojisi gerçek 2024 envanterine göre belirlenir (ör. Türkiye zaten tank ve İHA'ya sahip başlar). Başlangıçta açık olan birimlerin ve seviyelerin araştırması baştan tamamlanmış sayılır. İlk sürümde açık seviyeler ülkenin teknoloji kademesinden otomatik okunur (Ek A.8), en büyük 15 ülke elle düzeltilir **\[ÖNERİ\]**.

**Araştırma ağacı \[KARAR\]:**

- Araştırma ağacı **dallanmaz ve sadedir**. Birimler arası bağımlılık (ön koşul) yoktur.
- Her birim için araştırmalar **ayrı ve sıralı** bir zincirdir:
  1. Birimin kilidini açmak (= 1. seviye)
  2. 2. seviyeye yükseltmek
  3. 3. seviyeye yükseltmek
- Her araştırma **ayrı bir araştırma kalemidir.** Seviyeler sırayla açılır, 3. seviye için önce 2. seviye bitmiş olmalıdır.
- 22 birim x 3 araştırma = en fazla **66 araştırma kalemi** vardır (başlangıçta açık olanlar bunun dışında kalır). Nakliye gemisi araştırılmaz.
- Her araştırma **süre** alır ve **Para + Araştırma Puanı** harcar. Maliyet, araştırmanın başında bir kerede ödenir.
- Aynı anda yapılabilecek araştırma sayısı **sınırlıdır** (araştırma yuvası). Yuva sistemi aşağıda tanımlıdır.
- Araştırma, doktrinden bağımsız çalışır: Doğu ve Batı'da aynı yapı ve aynı maliyetler geçerlidir, yalnızca birim isimleri ve görünümleri farklıdır.

**Arayüz \[ÖNERİ\]:** Referans oyundaki gibi her birim sınıfı için ayrı sekme. Her sekmede birim satırları, satırda ise kilit açma ve seviye araştırmaları soldan sağa dizilir. Ekranın yanında aktif araştırmalar ve boş yuvalar görünür.

**Veri yapısı \[KARAR\]:** Her araştırma bir ScriptableObject'tir. Alanları: hedef birim, hedef seviye, süre, Para maliyeti, Araştırma Puanı maliyeti. Ön koşul tek bir kuralla belirlenir ("aynı birimin bir önceki seviyesi"), bu yüzden ağaç verisi ayrıca tutulmaz.

**Araştırma yuvası sistemi \[KARAR\]:** Ticaret anlaşması sınırıyla aynı mantıkla çalışır.

- Her ülke **2 yuvayla** başlar.
- Ülkenin **ana eyalet sayısı** arttıkça yuva sayısı artar.
- Her ek yuva için gereken ana eyalet sayısı giderek büyür: bir sonraki yuvayı açmak öncekinden daha zordur.
- **Maksimum yuva sayısı 5'tir.**

| Yuva sırası | Gereken ana eyalet sayısı (örnek) |
| --- | --- |
| 1. - 2. (taban) | Şart yok |
| 3. | 3 |
| 4. | 6 |
| 5. (maksimum) | 10 |

Taban sayı (2), maksimum (5) ve eşik değerleri dengeleme sırasında ayarlanır.

**Kalıcılık \[KARAR\]:** Ulaşılan araştırma yuvası sayısı **kalıcıdır**. Oyuncu ana eyalet kaybedip eşiğin altına düşse bile açtığı yuvaları kaybetmez, devam eden araştırmalar kesintiye uğramaz. Aynı kural ticaret anlaşması sınırı için de geçerlidir (bkz. Bölüm 5).

**Ortak yapı \[KARAR\]:** Ticaret anlaşması sınırı ve araştırma yuvası sınırı aynı yapıdadır (taban sayı, maksimum sayı, artan eşikler, girdi olarak ana eyalet sayısı) ve **tek bir ortak eşik tablosu yapısıyla** kurulur (bkz. Bölüm 13).

**Araştırma iptali \[KARAR\]:** Oyuncu devam eden bir araştırmayı iptal edebilir. İptalde, o araştırma için **harcanan kaynakların (Para ve Araştırma Puanı) %60'ı iade edilir**, kalan %40 kaybolur. Yuva boşalır ve başka bir araştırma başlatılabilir. İade oranı araştırmanın ilerleme durumundan bağımsız sabit %60'tır **\[ÖNERİ\]**; kesirli değerler aşağı yuvarlanır **\[ÖNERİ\]**.

**Araştırma süreleri ve maliyetleri \[KARAR, değerler yer tutucu\]:** Birimin maliyet kademesine göre belirlenir, bkz. Ek A.

## 9. Diplomasi Sistemi (Ana Farklılaşma Noktası)

### 9.1 Diplomatik Eylemler \[KARAR\]

Diplomatik eylemler şunlardır:

- **Savaş ilanı:** Tek taraflı ve anında. İttifak olunan ülkeye savaş açmak güvenilirliği düşürür (bkz. 9.2).
- **Barış:** Savaşı bitirir. **Eyalet devri yoktur**, sınırlar olduğu gibi kalır (sade kalması için). Barış yapıldığında eski düşmanın topraklarına doğru yolda olan kara birlikleri o topraklara girmeden geri döner (aksi halde sınır geçişi savaşı hemen yeniden başlatırdı).
- **İttifak:** Karşılıklıdır. Müttefikler görüş alanını paylaşır, birbirinin Liman / Tersane ve Hava Üssünü kullanabilir ve birbirine askeri geçiş hakkı tanımış sayılır **\[ÖNERİ\]**.
- **Askeri geçiş hakkı:** Bir ülkenin toprağından kara ve hava birliği geçirme izni (kuralları aşağıda).
- **Yardım:** Para ve Malzeme hediyesi. Güvenilirlik kuralında (9.2) "yardım etmek" sayılır.
- **Ticaret anlaşması:** Bkz. Bölüm 5. İki ülke savaşa girince otomatik iptal olur.

**Savaşta olunmayan ülkenin topraklarına birlik sürmek \[KARAR\]:** Bu kural **kara ve hava birlikleri** için geçerlidir. **Deniz birlikleri için böyle bir durum yoktur**, serbesttir ve savaşa neden olmaz.

1. Oyuncu bir kara veya hava birliğine, savaşta olmadığı ve askeri geçiş hakkı bulunmayan bir ülkenin topraklarına giden bir emir verirse oyun bir **uyarı** gösterir.
2. Uyarıda iki buton vardır: **Onayla** ve **İptal et**.
3. **Onayla:** Emir geçerli kalır, birlikler o topraklara doğru yol almaya devam eder. Oyuncu farklı bir emir verip birlikleri **o topraklara girmeden önce** geri çekmezse ve birlikler girerse iki ülke arasında **otomatik olarak savaş başlar.**
4. **İptal et:** Emir otomatik olarak iptal olur, birlikler oraya gitmez.

Ayrıntılar **\[ÖNERİ\]:** "Girmek", birliğin konumunun o ülkenin sınırını geçmesidir. Uyarı, hedefin veya yolun (hava birlikleri için uçuş hattının) o ülkeden geçtiği her emirde verilir. Nakliye gemisiyle taşınan kara birlikleri için kural, karaya çıkarma anında geçerlidir. Yapay zeka da aynı kurala tabidir, savaş ilan etmeden yabancı topraklara birlik sürmez.

### 9.2 Güvenilirlik Sistemi \[KARAR\]

Her ülkenin bir **güvenilirlik** değeri vardır.

**Güvenilirliği düşüren durumlar:**

- İttifak olduğu ülkeye savaş açmak
- İttifak olduğu bir ülke başka bir ülkeyle savaştayken, belirli bir süre içinde ona maddi veya askeri yardım etmemek

**Sonuç:** Güvenilirliği düşük ülkeyle diğer ülkeler anlaşma yapmak istemez, diplomasi süreçleri zorlaşır.

**Değerler \[KARAR, yer tutucu\]:** Güvenilirlik **0 ile 1** arasındadır, başlangıç **0,8**'dir. İttifak olunan ülkeye savaş açmak **−0,3**, yardım etmemek **−0,1**. Her oyun ayında **+0,02** toparlanır (en fazla 1).

### 9.3 Diplomatik İkna \[KARAR\]

Diplomatik bir teklifin kabul edilme şansı ülkenin **diplomatik ikna kabiliyetine** bağlıdır.

```latex
\text{İkna} = 100 \times \text{Güvenilirlik} \times (0.5 + \text{Göreli askeri güç}) + \text{İlişki puanı} + \text{Ortak düşman bonusu} - \text{Teklifin ağırlığı}
```

**Formül terimleri:**

- **Göreli askeri güç:** Teklifi yapan ülkenin askeri gücü / (iki ülkenin askeri gücünün toplamı), yani 0 ile 1 arasında bir değer **\[KARAR\]**. Bir ülkenin askeri gücü, ordusundaki tüm birliklerin (bileşen sayısı × birimin Para maliyeti × seviye çarpanı) toplamıdır **\[ÖNERİ\]**.
- **İlişki puanı:** İki ülke arasındaki mevcut ilişki düzeyi (bkz. 9.4). Aralığı **−50 ile +50** arasındadır **\[KARAR\]**.
- **Ortak düşman bonusu:** İki ülke aynı ülkeyle savaştaysa veya aynı ülkeyi tehdit olarak görüyorsa **+20** eklenir **\[KARAR\]**.
- **Teklifin ağırlığı:** Teklifin ne kadar "ağır" olduğu. Teklif türüne göre değişir.

**Teklif ağırlıkları \[KARAR, yer tutucu\]:**

| Teklif | Ağırlık |
| --- | --- |
| Ticaret anlaşması | 20 |
| Barış | 35 |
| Askeri geçiş hakkı | 50 |
| İttifak | 70 |

**Kabul eşikleri \[KARAR\]:** İkna ≥ 0 ise teklif **kabul**, −25 ile 0 arasında ise **karşı teklif**, −25'in altındaysa **ret**.

**Karşı teklif \[KARAR\]:** Yapay zeka ülkesi bir teklife yalnızca "evet" veya "hayır" demez, **karşı teklif** de yapabilir (ör. ittifak yerine ticaret anlaşması önermek).

### 9.4 İlişki Puanı \[KARAR\]

İlişki puanı, **iki ülke arasındaki tek bir sayıdır** ve **−50 ile +50** arasında değer alır. Diplomatik ikna formülünde (9.3) kullanılır. Puan iki parçadan oluşur, toplam −50 ile +50 arasına sınırlanır:

**1. Kalıcı durumlar** (durum sürdüğü sürece anlık hesaplanır):

| Durum | Etki |
| --- | --- |
| Savaş halinde | İlişki **−50** (sabit) |
| İttifak | +20 |
| Ticaret anlaşması | +3 |
| Askeri geçiş hakkı (verilmişse) | +5 |

**2. Olaylar** (bir kerelik değişim, olay birikimine eklenir):

| Olay | Etki |
| --- | --- |
| Savaş ilanı (hedef ülkeye karşı) | −50 |
| Müttefikine savaş açan ülkeye karşı (müttefik olan ülkelerin ilişkisi) | −20 |
| Müttefikinin savaşında belirli süre içinde yardım etmemek | −10 |
| İttifak kurulması | +10 |
| Barış | İlişki en az **−20**'ye yükselir |
| Yardım (alıcının günlük vergi gelirine göre: 1 günlük / 3 günlük / 7 günlük) | +3 / +6 / +10 |

**Kurallar \[KARAR\]:**

- **Sönme:** Olay birikimi her oyun ayında **2 puan sıfıra doğru söner.** Savaş sürerken sönme işlemez.
- **Yardım sınırı:** Aynı ülkeye yapılan yardımların toplam etkisi ayda en fazla **+20**'dir (kötüye kullanımı önlemek için).
- **Savaş sonrası:** Barıştan sonra ilişki yaklaşık −20'den başlar ve zamanla sönerek normale döner (yaklaşık 10 oyun ayı).
- Sınır ihlali ayrı bir olay değildir: askeri geçiş hakkı olmadan başka ülkeye girmek zaten otomatik savaş başlatır (bkz. 9.1).
- İlişki puanı her ülke çifti için ayrı saklanır (seyrek veri yapısı).

## 10. Yapay Zeka

**\[KARAR\]** Yapay zeka referans oyundan daha gelişmiş olacak.

**Yapay zeka kişilikleri \[KARAR\]:** Her yapay zeka ülkesine bir **kişilik** atanır. Tüm ülkeler aynı karar sistemini kullanır, kişilik yalnızca karar ağırlıklarını değiştirir.

| Kişilik | Eğilim |
| --- | --- |
| Saldırgan | Savaş ilanına ve fethe yatkın |
| Savunmacı | Ordusunu korur, saldırıdan kaçınır, ittifaka açık |
| Tüccar | Ticaret ve ekonomiye öncelik verir |
| Fırsatçı | Zayıflayan ülkeleri hedef alır, ittifakları kolay bozar |

Tam kişilik listesi ve ağırlıkları **\[AÇIK\]**.

**Hedef seçimi \[KARAR\]:** Yapay zeka düşmanlarını ve tehditleri **puanlayarak** kendi hedeflerini seçer.

**Yapay zeka mimarisi \[KARAR\]:** **Fayda puanlı (utility)** karar sistemi, 4 modülden oluşur. Her modül kendi periyoduyla çalışır:

| Modül | Karar sıklığı | Ne karar verir |
| --- | --- | --- |
| Strateji | 24 oyun saatinde bir | Kiminle savaş, barış, ittifak, ticaret |
| Ekonomi | 12 oyun saatinde bir | Bina, birim üretimi ve araştırma önceliği |
| Operasyon | 6 oyun saatinde bir | Birliklere görev: saldır, savun, konuşlan |
| Taktik | Gerekmez | Savaş zaten otomatik, birlikler görev hedefine ilerler |

- **Eyalet hedef puanı** = (puan değeri + üretim değeri) × rakibin zayıflığı / (mesafe × savunma gücü). Sonuç, ülkenin kişilik ağırlıklarıyla çarpılır.
- Küçük, uzak veya barış halindeki ülkeler daha **seyrek** karar verir (performans için).
- Yapay zeka diplomaside de aynı **ikna formülünü** (9.3) kullanır ve kendi teklifini yapabilir.
- Yapay zeka da oyuncuyla aynı kurallara tabidir (askeri geçiş uyarısı, ele geçirme, kaynaklar), hile yapmaz.
- **Sis \[KARAR\]:** İlk sürümde (v1) yapay zeka sisi **yok sayar**, tüm birlikleri bilir. Sonradan "adil mod" (yalnızca kendi görüş alanını bilen yapay zeka) eklenebilir.

