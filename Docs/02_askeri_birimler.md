## 7. Askeri Birimler

### 7.1 Birim Sınıfları [YAPILDI]

1. Piyade
2. Zırhlı araçlar
3. Uzun menzilli birimler (obüs, hava savunma, füze rampası vb.)
4. Helikopter
5. Uçak
6. Donanma

Her sınıf **tek tip değil**, birden çok alt birim türü içerir. Örnek: Piyade sınıfında normal piyade, mekanize piyade, hava hücum piyadesi (çok hızlı piyade).

### 7.2 Birim İstatistikleri [YAPILDI]

Her birimin şu değerleri olacak: **hız, can, saldırı menzili, görüş menzili, saldırı gücü, savunma gücü.** **Uçak ve İHA'ların** ayrıca **hareket menzili** vardır (helikopterin yoktur, bkz. 7.6). Hız ve menzil değerleri gerçek mesafe cinsindendir (kilometre, bkz. Bölüm 13 Ölçek). Tek tek değerler Ek A'dadır.

**Hedef seyahat süreleri:** Hız değerleri gerçek hızlardan çok oynanışa göre seçilir. Örnek hedef, Türkiye boyunca (yaklaşık 1500 km) x1 hızda şu süreleri vermektir:

| Birim türü | Hız (km/oyun saati) | Türkiye boyu (yaklaşık) |
| --- | --- | --- |
| Piyade | 12 | 5 gün (~2 dakika gerçek süre) |
| Zırhlı araç | 25 | 2,5 gün |
| Helikopter | 150 | 10 saat |
| Uçak | 600-900 | 2-3 saat |
| İHA | 250 | 6 saat |
| Gemi | 30-40 | 2 gün |

### 7.3 Hasar Tablosu [YAPILDI]

Saldırı ve savunma gücü **hedef birim türüne göre** değişir (referans: Temel Piyade | Motorlu Piyade ekranı). Örnek: Piyade piyadeye yüksek hasar verir, zırhlıya düşük hasar verir. Her birimin her hedef sınıfa karşı ayrı saldırı ve savunma değeri vardır (**hedef sınıfları:** piyade, zırhlı, uzun menzilli, helikopter, uçak (İHA dahil), gemi, denizaltı). Füze bir hedef sınıfı değildir, çünkü füzeler saldırı aracıdır. Bina hasar görmediği için bina sınıfı da yoktur. Yerdeki hava araçları piyade sınıfı gibi hasar alır (bkz. 7.6)..

### 7.4 Menzil Sistemi [YAPILDI]

- **Saldırı menzili:** Birimin hedefe saldırabildiği mesafe.
- **Görüş menzili:** Sadece keşif içindir (sisle kaplı alanı açar).
- **Doğrudan ateş eden** birlikler (piyade, tank vb.) yalnızca **tespit ettikleri** (görüş alanındaki) düşmanlara saldırabilir. Tespit edilemeyen veya göremedikleri bir hedefe saldıramazlar.
- **Alan hasarı veren saldırılar** (karadan karaya füze ve bombalama) belirli bir **bölgeyi** hedefler. Bu saldırılar için hedefin görülmesi gerekmez, yalnızca saldırı menzili gerekir. Bölgedeki düşman birlikleri görünmese bile hasar alır.
- Piyade gibi birimlerde görüş menzili > saldırı menzili olabilir.
- Uzun menzilli füze birimlerinde görüş menzili < saldırı menzili olabilir. Bu birimler görmedikleri bir bölgeye bile füze atabilir.

**Sis (fog of war)**

- Düşman birlikleri yalnızca **kendi veya müttefik görüş alanındayken** görünür.
- **Eyalet sahipliği ve şehirler her zaman görünür.**
- Müttefikler görüşü paylaşır.

**Sis uygulaması**

- **Görüş kaynağı** her birliğin görüş menziliyle kendi konumudur. Hava Üssünde yerde bekleyen uçak ve İHA görüş vermez, helikopter ve görevdeki uçak ve İHA verir. Müttefikler görüşü paylaşır.
- Kendisi ve müttefikleri dışındaki **tüm yabancı birlikler** (savaşta olunmayanlar dahil) görüş dışındayken haritada gizlenir, seçilemez ve rota çizgisi görünmez. Seçili birlik görüşten çıkarsa seçim kalkar.
- **Doğrudan ateş eden** birlik hedefi kendi veya müttefik görüşüyle tespit etmeden saldıramaz ve bu yüzden çatışmada sayılmaz. **Alan hasarı verenler** (obüs, roketatar, füze rampası, bombalama) için tespit şartı yoktur. Havadaki İHA'yı yalnızca havadaki uçak ve İHA'lar tespit eder (7.6).
- **Sis katmanı:** harita üstünde yarı saydam koyu katman çizilir (görüşteki alan açık, keşfedilmiş alan hafif koyu, hiç görülmemiş alan daha koyu). Katman eyalet renklerinin ve şehir etiketlerinin üstünü kapatmaz, bu yüzden eyalet sahipliği ve şehirler hep görünür kalır. Keşfedilmiş alan yeni oyunda sıfırlanır.
- **Yapay zeka** karar modüllerinde sisi yok sayar (10), ama çatışma kuralı (tespit şartı) yapay zeka için de geçerlidir.

### 7.5 Birlik
[YAPILDI]
**Terim ayrımı:** **Birim**, bir birim türüdür (ör. Ana Muharebe Tankı, bkz. 7.8 listesi). **Birlik** ise haritada oyuncunun seçip yönettiği tek varlıktır.
- Oyuncunun yönettiği **temel yönetim birimi birliktir.** Oyuncu her komutu (hareket, görev, nakliye) bir birliğe verir.
- Bir birlik **tek bir birim türünden** oluşur ve **ortak bir can havuzu** taşır. Tek tek tank, piyade eri gibi tekil birimler simüle edilmez.
- Gerekçe: Yüzlerce tekil birimi yönetme yükünü oyuncudan, hesaplama yükünü de yapay zekadan ve simülasyondan kaldırmak (bkz. Bölüm 1 tasarım ilkesi).
- Birliğin istatistikleri (hız, can, menzil, saldırı ve savunma, bkz. 7.2) o birim türünün ve seviyesinin değerleridir. Can, birlik başına tek değerdir.
- Üretim: Bir üretim emri bir birlik oluşturur **\[ÖNERİ\]**.

**Birleştirme ve bölme**

- **Otomatik birleşme:** **Aynı türden** ve **aynı seviyedeki** birlikler haritada **aynı konuma** getirilirse otomatik olarak tek birlik olur. Tür veya seviye farklıysa birleşmez. **Üretim binasından yeni çıkan birlik de** o eyalette duran aynı tür ve seviyedeki birlikle otomatik birleşir.
- Birleşen birliğin **canı ve saldırı gücü toplanır** (mevcut can mevcut cana, azami can azami cana eklenir). Örnek: Canı 30 ve saldırısı 2 olan iki 1. seviye birlik birleşince canı 60, saldırısı 4 olan tek birlik olur.
- **Bileşen sayısı \[KARAR\]:** Her birlik, kaç tek birlikten oluştuğunu gösteren bir **bileşen sayısı** taşır (üretilen birlik 1, iki birlik birleşince 2, vb.). Sayı birleşmede toplanır, bölmede paylaştırılır ve birlik hasar aldıkça kademeli düşer (bkz. 7.7). Saldırı gücü ve alan hasarı bu sayıyla hesaplanır. **Rozet \[KARAR\]:** Haritada bileşen sayısı 2 ve üstü olan birliklerin ikonunun köşesinde bu sayı **rozet** olarak gösterilir, böylece birleşmiş birlikler haritaya bakınca fark edilir. 1 bileşenli birlikte rozet yoktur, hasarla bileşen sayısı düşünce rozet de güncellenir.
- **Tarafsızlık ilkesi \[KARAR\]:** Birleşmenin saldırı veya savunma açısından **ekstra bir avantajı ya da dezavantajı yoktur.** Ayrı ayrı aynı düşmana saldıran iki birlik toplamda ne kadar hasar veriyorsa, birleşmiş hali de aynı hasarı verir. Aynı şekilde aynı saldırıdan toplamda aynı hasarı alır. Birleşme ve bölme yalnızca **oyuncuya yönetim kolaylığı** sağlar. Ayrıntılar 7.7'de.
- **Bölme \[KARAR\]:** Oyuncu birleşmiş birliğe tıklayıp **Böl** seçeneğini seçer ve bir **slider** üzerinden bir sayı belirler. Birlik, seçilen sayıda ve kalan sayıda bileşenle **iki birliğe** ayrılır. Slider değeri ayrılan yeni birliğin bileşen sayısıdır, asıl birlik kalan bileşenlerle devam eder. Böl yalnızca **durağan** birlikte kullanılabilir **\[ÖNERİ\]** (hareket halindeki birlik bölünürse iki parça aynı anda varıp hemen yeniden birleşirdi). Slider aralığı 1 ile (bileşen sayısı − 1) arasındadır, tek bileşenli birlik bölünemez. Örnek: 5 bileşenli birlikte slider 3 seçilirse birlik 3 + 2 olarak bölünür.
- **Bölmede can paylaşımı \[KARAR\]:** Can, bileşen sayısıyla **orantılı** paylaştırılır. Önce bileşen başına can bulunur (toplam can / toplam bileşen sayısı), sonra yeni birliğin canı bununla kendi bileşen sayısı çarpılarak hesaplanır.

```latex
\text{Yeni birlik canı} = \frac{\text{Toplam can}}{\text{Toplam bileşen sayısı}} \times \text{Yeni birliğin bileşen sayısı}
```

  Örnek: Toplam can 100, bileşen sayısı 5 ise bileşen başına can 20'dir. 3 bileşenli birlik 20 × 3 = **60** canlı, 2 bileşenli birlik 20 × 2 = **40** canlı olur.
- Kesirli can çıkarsa ilk parça aşağı yuvarlanır, kalan ikinci parçaya verilir (toplam can korunur) **\[ÖNERİ\]**. Slider, yeni birliklerin canlarını önizleme olarak gösterir **\[ÖNERİ\]**.
- **Bölme sonrası yeniden birleşme \[KARAR\]:** Bölünen iki birlik aynı konumda kaldığı için hemen yeniden birleşirdi. Bunu önlemek için birleşme kontrolü yalnızca bir birlik **o konuma vardığında** yapılır: ya hareketle varır ya da **üretim binasından çıkar** (yeni üretilen birlik de varmış sayılır). Zaten aynı konumda duran birlikler kendiliğinden birleşmez.
- Birleşme yalnızca **oyuncunun kendi** birlikleri arasında olur ve yalnızca **durağan** birlikler için geçerlidir (yoldan geçerken birleşme olmaz).
- Kural **kara, hava ve deniz** birlikleri için aynı işler (ör. aynı Hava Üssündeki aynı türden uçaklar birleşir).

### 7.6 Hareket \[KARAR\]

**Genel:**

- **Sabit hız.** Birimler her arazide sabit hızda ilerler.
- Kara birlikleri denizi aşmak için **nakliye gemisini** kullanır. Bu işlem tamamen **otomatiktir** (kurallar "Nakliye" başlığında). Nakliye uçağı oyunda yoktur.
- **Savaşta olunmayan ülkenin toprağı \[KARAR\]:** Oyuncu kara veya hava birliğini, savaşta olmadığı (ve askeri geçiş hakkı olmayan) bir ülkenin topraklarına sürmeye kalkarsa oyun uyarı verir (bkz. 9.1). **Deniz birlikleri bu kuraldan muaftır**, serbest hareket eder ve savaşa neden olmaz.

**Kara birlikleri:**

- Kara birlikleri **yalnızca eyaletler arasındaki rota çizgileri üzerinde** hareket eder. Kara birliği yönetilirken yalnızca rota çizgisi üzerine tıklanabilir, çizgi dışına tıklama geçersizdir.
- Hedef, rota çizgisi üzerinde **herhangi bir nokta** olabilir. Eyalete (şehre) varmak zorunda değildir. Böylece oyuncu eyalete girmeden önce birliğini eyaletin biraz uzağında durdurup keşif yapabilir, pusu kurabilir veya konumlanabilir.
- Sonuç: Kara birlikleri bir eyaletin içinde de, iki eyalet arasındaki çizgi üzerinde de durabilir.
- Teknik not **\[ÖNERİ\]**: Rota çizgileri bir graf olarak tutulur (düğüm = eyalet, kenar = rota çizgisi). Kara birliğinin konumu "hangi kenar, kenar üzerinde ne kadar ilerledi" olarak saklanır. Yol bulma, graf üzerinde en kısa yoldur.

**Donanma \[KARAR\]:**

- Denizde de **rota çizgileri** vardır (referans oyundaki gibi). Gemiler yalnızca **deniz rota çizgileri üzerinde** ilerler. Oyuncu gemi yönetirken yalnızca deniz rota çizgisine tıklayabilir.
- Hedef, kara birlikleri gibi rota çizgisi üzerinde **herhangi bir nokta** olabilir.
- Kara birlikleri yalnızca kara rota çizgilerini, gemiler yalnızca deniz rota çizgilerini kullanır. Deniz rota ağı kıyı eyaletlerine bağlanır, gemi bina olmasa da kıyı eyaletinin deniz düğümüne gidebilir. Yükleme ve boşaltma kuralları için bkz. Nakliye.
- Gemiler, uçaklardan farklı olarak bir limana **bağlı değildir**: görev sonrası dönmek zorunda değildir, denizde herhangi bir rota noktasında kalabilir.

**Hava araçları:** Hava araçları rota çizgisine bağlı değildir, **haritanın herhangi bir noktasına** gönderilebilir. Üç tür hava aracının kuralları farklıdır:

| Özellik | Uçak | Helikopter | İHA |
| --- | --- | --- | --- |
| Hava Üssüne bağlı mı? | Evet, Hava Üssünden kalkar | Hayır, kalkmak zorunda da değil | Evet, Hava Üssünden kalkar |
| Hareket menzili | Sınırlı | **Sınırsız** | Sınırlı, uçaktan **daha yüksek** |
| Hız | Yüksek | (değerler dengelemede) | Uçaktan **yavaş** |
| Üsse dönüş | Görev (saldırı veya keşif) sonrası **otomatik** döner | Dönmek zorunda değil | Saldırıda **otomatik** döner, keşifte dönmek zorunda değil |
| Konumlanma | Yalnızca üste, görevde havada | Haritanın her yerinde, **deniz üstünde bile** | Keşifte hedef bölgede günlerce kalabilir |
| Keşif süresi | **12 oyun saati**, sonra döner | Sınırsız (olduğu yerde kalır) | **Süresiz** (üst sınır yok) |
| Tespit edilebilir mi? | Evet | Evet | **Havadayken:** yalnızca havadaki uçaklar tespit eder. **Yerdeyken:** herkes |

**Havada ve yerde \[KARAR\]:**

- **Uçak ve İHA** görevdeyken **havada**, Hava Üssünde beklerken **yerdedir.** Helikopter haritada her zaman havada sayılır **\[ÖNERİ\]**.
- **Yerdeki hava araçları** savunmasızdır: bulundukları eyalette düşman birliklerinin menziline girdiklerinde (düşman piyadesi dahil), karadan karaya füze veya bombalama alan hasarı altında hasar alabilirler. Bu, İHA için kesin kural, uçaklar için de aynı şekilde işler **\[ÖNERİ\]**.
- **Yerdeki hava araçları \[KARAR\]:** Hasar tablosunda **piyade sınıfı** değerlerini kullanır (ayrı bir sütun yoktur).

**Uçak \[KARAR\]:**

- Bir eyaletteki Hava Üssünden kalkış yapar, görevini icra ettikten sonra **otomatik olarak üsse geri döner.**
- **Menzil:** Uçağın tek bir hareket menzili vardır. Oyuncu uçağı, **bu menzilin içindeki herhangi bir noktaya** gönderebilir. Gidiş-dönüş mesafesi gibi ek bir hesap yoktur.
- **Görev türü hedefe göre otomatik belirlenir:**

| Hedef | Görev | Sonuç |
| --- | --- | --- |
| Boş arazi (hiçbir eyaletin üzerine tıklanmadı) | **Keşif** | Uçak oraya gider, **belirli bir süre** keşif yapar, süre dolunca üsse döner |
| Düşman eyalet | **Saldırı** | Oradaki düşmanlara saldırır, sonra üsse döner |
| İçinde düşman bulunan kendi eyaletimiz | **Saldırı** | Oradaki düşmanlara saldırır, sonra üsse döner |
| Düşman bulunmayan kendi eyaletimiz | **Keşif** | Boş arazideki gibi işler. **Hem uçak hem İHA için geçerlidir** |

- Oyuncu **sürekli görev** seçeneğini açabilir: uçak görevi yapar, üsse döner ve tekrar otomatik olarak aynı hedefe çıkar. Oyuncu iptal edene kadar bu döngü sürer.
- **Hava Üssü kaybı \[KARAR\]:** Hava Üssünün bulunduğu eyalet fethedilirse o üsse bağlı uçak ve İHA'lar, hareket menzilleri içindeki **en yakın dost (kendi veya müttefik) Hava Üssüne** otomatik yönelir ve orayı yeni üs edinir. Menzil içinde dost üs yoksa **yok olurlar.** Hava Üssünün **kapasite sınırı yoktur.**
- **Bombalama \[KARAR\]:** Bombalama yapabilen uçaklar yalnızca **Stratejik Bombardıman Uçağı** (büyük çap) ve **Yer Destek Uçağı** (küçük çap)'dır. **Av Uçağı ve Silahlı İHA bombalama yapmaz**, tek hedefe vurur. Bombalama **alan hasarı** verir: bombalanan alan içindeki **yerdeki tüm düşman birliklerine** (kara birlikleri ve yerdeki hava araçları) aynı anda hasar verilir, tek hedef seçilmez. Her birliğe verilen hasar, kendi savunma değerine göre hesaplanır. Havadaki hava araçları bu hasardan etkilenmez. Alan yarıçapları 7.7'dedir.
- **Dost ateşi yoktur \[KARAR\]:** Bombalanan alanda kendi veya müttefik birlikler varsa onlar hasar almaz, yalnızca düşman birlikler hasar görür.
- Uçak keşif süresi **12 oyun saati**dir. Süre dolunca uçak otomatik olarak üsse döner (veride tek bir yapılandırma sabiti).

**Helikopter \[KARAR\]:**

- Hareket menzili kısıtı **yoktur.** Hava Üssüne dönmek zorunda değildir, Hava Üssünden kalkmak zorunda da değildir (üretildikten sonra haritada serbesttir).
- Haritanın herhangi bir yerinde, deniz üstünde bile durabilir (referans oyundaki gibi).
- Yakıt, dayanıklılık gibi ek sistem yoktur (sade kalması için) **\[ÖNERİ\]**.

**İHA \[KARAR\]:**

- Hava Üssünden kalkar ve hareket menzili sınırlıdır (uçaktaki gibi tek bir menzil, menzil içinde her yere gönderilebilir). Uçaklara göre **yavaştır** ama **daha yüksek hareket menzilleri vardır.**
- Görev türü uçaktaki gibi hedefe göre belirlenir (boş arazi: keşif, düşman: saldırı). **Saldırı yapan İHA'lar uçak gibi görev sonrası otomatik olarak üsse döner.** Yalnızca **keşif görevinde** süresiz kalabilir.
- **Keşif görevinde** hemen üsse dönmek zorunda değildir. Oyun saatiyle **günlerce** hedef bölgede kalıp keşif yapabilir. Havada kalış süresine **üst sınır yoktur \[KARAR\]**.
- Keşif noktasında, görüş menzili yarıçaplı **bir çember alanı içindeki tüm birlikleri** görür.
- **Havadayken tespit edilemez ve vurulamaz \[KARAR\]:** Havadaki İHA, **kara birlikleri tarafından tespit edilemez ve vurulamaz.** Bu, **saldırı İHA'ları için de geçerlidir**: Silahlı İHA saldırı yaptığı sırada bile görünmez.
- **İstisna, havadaki uçak \[KARAR\]:** İHA'nın bulunduğu bölgede **havalanmış bir uçak** varsa o uçak İHA'yı görebilir ve vurabilir. Uçağın İHA'ya verebileceği hasar, hasar tablosuna göre belirlenir (ör. Av Uçağı etkilidir).
- **Yerdeyken savunmasızdır \[KARAR\]:** Hava Üssünde yerdeki İHA **herhangi bir şekilde vurulabilir**: o eyalete gelen bir piyade bile onu vurabilir. Karadan karaya füze veya bombalama alan hasarı da yerdeki İHA'ya hasar verir.
- İHA'nın korunmasının tek yolu, onu yerde bırakmamak veya üssü savunmaktır. Bu, dengeyi doğal olarak sağlar.
- **Havadaki İHA'yı yalnızca uçaklar tespit edip vurabilir \[KARAR\].** Bu tanıma **İHA'lar da dahildir: İHA'lar birbirini görebilir.** (Bir İHA'nın başka bir İHA'ya hasar verip veremeyeceği hasar tablosuna bağlıdır, ör. Silahsız İHA görür ama saldırmaz.) **Hava Savunma Sistemi, helikopterler ve gemiler** havadaki İHA'yı tespit edemez ve vuramaz.
- **Hava Savunma Sistemi \[KARAR\]:** **Uçakları, helikopterleri ve balistik (normal) füzeleri** tespit edip vurabilir. **Havadaki İHA'yı, uçaklardan atılan bombaları, hipersonik füzeleri, Çoklu Roketatar ve Obüs saldırılarını** önleyemez veya vuramaz. Füze önleme kuralı 7.7'dedir.

### Nakliye \[KARAR\]

Nakliye gemisi kara birliklerinin denizi aşmasını sağlar. **Nakliye uçağı oyunda yoktur.** Sistem tamamen **otomatiktir**: oyuncu yükleme ve boşaltmayı elle yapmaz.

- **Ücretsiz \[KARAR\]:** Nakliye gemisi üretilmez, satın alınmaz, araştırılmaz ve kaynak harcamaz. Gerektiğinde sistem tarafından otomatik sağlanır, bu yüzden 7.8 üretim listesinde yer almaz. Savunması **düşük**, canı **orta** düzeydedir, silahsızdır (değerler Ek A'da).
- **Tetiklenme \[KARAR\]:** Oyuncu bir kara birliğine, denizi aşmayı gerektiren bir hedef verdiğinde (birliği denize doğru sürüklediğinde veya hedefe giderken rota denizden geçmesi gerekiyorsa):
  1. Birlik önce **Liman / Tersane binası kurulu bir eyaletin merkezine** gider. Bu eyalet oyuncunun **kendi eyaleti veya müttefik eyalet** olmak zorundadır.
  2. Orada **otomatik olarak** nakliye gemisine bindirilir.
  3. Gemi, deniz rota çizgilerinde hedefe doğru yola çıkar.
  4. Varış kıyı eyaletinde **otomatik olarak boşaltılır.** Birlik hedefe kara yoluyla devam eder.
- **Kapasite sınırı yoktur \[KARAR\]:** Bir gemi istediği sayıda birlik taşıyabilir. Yükleme ve boşaltma anlıktır, süre veya sıra yoktur.
- **Boşaltma yeri \[KARAR\]:** **Denize kıyısı olan herhangi bir eyalet**, düşman olsun olmasın (amfibi çıkarma dahil). Boşaltılan eyalette Liman / Tersane binası **gerekmez.** Yükleme için ise bina gerekir. Fethedilen Liman / Tersane, fetheden ülke için de yükleme noktasıdır (bkz. 4.4).
- **Savaş \[KARAR\]:** Gemi yolda veya varış kıyısında düşman gemisiyle karşılaşırsa **otomatik olarak savaşa girer.** Savaştayken boşaltma yapamaz. Savaştan sağ çıkarsa ve başka bir savaşa girmeden ulaşırsa boşaltma yapar. Gemi **yok olursa içindeki birlikler de kaybolur.**
- **Savaşta olunmayan ülkenin kıyısı \[KARAR\]:** Boşaltma, savaşta olunmayan ve askeri geçiş hakkı olmayan bir ülkenin kıyısına yapılacaksa 9.1'deki uyarı kuralı geçerlidir. Gemi hareketi (deniz) bu uyarıyı tetiklemez, yalnızca karaya çıkarma tetikler.
- **Liman seçimi \[ÖNERİ\]:** Hedefe toplam seyahat süresi en kısa olan (kendi veya müttefik) Liman / Tersane eyaleti otomatik seçilir. Uygun liman yoksa emir verilemez ve oyuncu uyarılır.
- **Denize sürükleme \[ÖNERİ\]:** Oyuncu birliği denizdeki bir noktaya sürüklerse hedef, o noktaya **en yakın kıyı eyaleti** sayılır.
- **Aynı gemi \[ÖNERİ\]:** Aynı limandan aynı hedefe aynı anda yola çıkan birlikler aynı gemiye biner. Gemi oyuncu tarafından doğrudan yönetilmez, ama içindeki birlikler gemi ikonuna tıklanınca görüntülenir.

### 7.7 Savaş Modeli \[KARAR\]

**Savaş otomatiktir.** Oyuncu savaşta tek tek ateş emri vermez. Oyuncunun kontrolü hareket, konumlanma, uçak/İHA görevleri ve üretimdir. Çatışma sonucunu birliklerin istatistikleri, sayısı ve konumu belirler.

- **Savaşın başlaması:** Savaş halindeki iki ülkenin birlikleri, birbirinin **saldırı menziline girince** çatışma başlar.
- **Hasar zamanlaması:** Çatışma süren taraflar **her oyun saatinde** birbirine hasar verir. Saat başına bir hasar turu (tik) vardır. x1 hızda bu 1 gerçek saniyedir. Oyun hızı artınca tik sayısı da artar (ör. x4'te saniyede 4 tik), böylece sonuç hızdan bağımsızdır.
- **Hasar hesabı \[KARAR\]:** Hasar, 7.3'teki **saldırı/savunma tablosundan** gelir. Tik başına hasar:

```latex
\text{Hasar} = K \times n \times \frac{A^2}{A + D}
```

  **n** saldıran birliğin bileşen sayısı, **A** saldıranın hedef sınıfına karşı saldırı değeri, **D** hedefin saldıran sınıfa karşı savunma değeridir. **K** tek bir global hasar çarpanıdır (başlangıç 1,0). Savunma hasarı azaltır ama hiçbir zaman sıfırlamaz. A = 0 ise hasar yoktur (hedefe saldırılamaz). Örnek: Temel Piyade (A = 3,0) bir Temel Piyadeye (D = 5,1) tik başına yaklaşık 1,11 hasar verir, 30 canlı birlik yaklaşık 27 oyun saatinde (x1'de 27 gerçek saniye) yok olur. Can ondalıklı tutulur, arayüzde yuvarlanarak gösterilir **\[ÖNERİ\]**.
- **Menzil:** Her birlik yalnızca **kendi saldırı menzilindeki** hedeflere hasar verir. Menzilleri farklıysa hasar tek taraflı olabilir (uzun menzilli birimin avantajı). Bu, 7.4 ile uyumludur.
- **Can ve yok olma:** Hasar birliğin ortak canından düşer. Can sıfıra inen birlik yok olur.
- **Çatışmada hareket \[KARAR\]:** **Kendi menzilinde düşman bulunan** kara ve deniz birlikleri durur ve ateş eder. Çatışma bitince (düşman yok olunca veya menzilden çıkınca) önceki hareket emrine devam eder. Oyuncu emir verip birliği geri çekebilir. Yalnızca menzil dışından vurulan birlik durmaz. Düşman kara birlikleri rota çizgisinde birbirinin içinden geçemez, karşılaşan iki düşman birlik de durur. **Hava araçları** çatışırken durmaz, göreve devam eder ama "savaşta" sayılır.
- **Hedef seçimi \[KARAR\]:** Menzilinde birden çok düşman varsa birlik, hasar tablosuna göre **kendisine en yüksek hasar verebileceği** hedefi seçer. Eşitlikte en yakın hedef seçilir **\[ÖNERİ\]**. Oyuncu hedef seçmez (otomatik savaş ilkesi). Uçak ve İHA görevlerinde oyuncu hedef bölgeyi veya hedefi önceden belirler.
- **İstisna, alan hasarı \[KARAR\]:** Alan hasarı veren birimler tek hedef seçmez. Hedeflenen bölgedeki **yerdeki tüm düşman birliklerine** (kara birlikleri ve yerdeki hava araçları) hasar verirler. Alan hasarı binalara etki etmez. Alan hasarı verenler ve yer tutucu yarıçapları:

| Birim | Alan yarıçapı |
| --- | --- |
| Obüs | 5 km |
| Yer Destek Uçağı (bombalama) | 8 km |
| Çoklu Roketatar | 12 km |
| Stratejik Bombardıman Uçağı (bombalama) | 20 km |
| Balistik / Hipersonik Füze Rampası | 25 km |

  Av Uçağı, Silahlı İHA, helikopterler ve gemiler alan hasarı vermez, tek hedefe vurur.
- **Dost ateşi yoktur \[KARAR\]:** Alan hasarı yalnızca saldıran ülkenin **düşmanlarına** (savaş halinde olduğu ülkelere) hasar verir. Aynı alandaki kendi ve müttefik birlikleri hasar almaz.
- **Saldırı ve savunma gücü \[KARAR\]:** Bir tek birliğin saldırı ve savunma değerleri **sabittir** ve can puanına bağlı değildir (hasar tablosundaki değerler, 7.3). Birleşmiş birliğin toplam saldırısı **bileşen sayısına** bağlıdır, bileşen sayısı ise can azaldıkça kademeli düşer (aşağıya bakın). (Önceki \"saldırı gücü cana orantılı\" taslağı iptal edildi.)
- **Birleşmiş birlikte saldırı \[KARAR\]:** Saldırı = **bileşen sayısı × tek birliğin saldırı değeri.** Savunma değeri bileşen sayısıyla çarpılmaz, sabit kalır. Birleşmiş birlik daha uzun dayanır çünkü can havuzu büyüktür.
- **Bileşen sayısının düşmesi \[KARAR\]:** Birlik hasar aldıkça bileşen sayısı **kademeli düşer**: her taban can kadar kayıpta bir bileşen eksilir. Bileşen sayısı yalnızca düşer, artmaz (onarım sistemi yoktur). Taban can, tek bir birliğin tam canıdır (bkz. 7.2). Böylece birleşmiş birlik, ayrı birlikler gibi öldükçe zayıflar ve birleşmenin tarafsızlığı kısmi hasarda da korunur. Hesap hasar alındığında yapılır.

```latex
\text{Bileşen sayısı} = \min\left(\text{Mevcut bileşen sayısı},\ \left\lceil \frac{\text{Mevcut can}}{\text{Taban can}} \right\rceil\right)
```

Örnekler (1. seviye birlik, tek birlik: can 30, saldırı 2):

| Durum | Bileşen sayısı | Can | Saldırı |
| --- | --- | --- | --- |
| Tek birlik, tam can | 1 | 30 | 2 |
| Tek birlik, yarı can | 1 | 15 | 2 (tek birlik, değişmez) |
| İki birlik birleşti (30 + 30) | 2 | 60 | 4 |
| Birleşmiş birlik 15 can kaybetti | 2 | 45 | 4 (⌈45/30⌉ = 2) |
| Birleşmiş birlik 30 can kaybetti | 1 | 30 | 2 (⌈30/30⌉ = 1) |
| Hasarlı iki birlik birleşti (20 + 30) | 2 | 50 | 4 (sayılar toplanır, sonraki hasarda ⌈50/30⌉ = 2 kontrol edilir) |

- **Alan hasarı ve birleşmiş birlikler \[KARAR\]:** Alan hasarı (bombalama, füze) bir birleşmiş birliğe uygulanırken, birleşmiş birliği oluşturan **her bir birlik için ayrı ayrı hasar hesaplanır** ve toplanır. Oyuncuya **toplam hasar tek sayı olarak** gösterilir. Böylece ayrı ayrı duran birlikler de birleşmiş birlik de aynı toplam hasarı alır. Hasar = tek birlik için alan hasarı × güncel bileşen sayısı. Örnek: Tek birlik için 10 hasar veren bir bombalama, iki bileşenli birliğe 20 hasar verir.
- **Füze türleri ve önleme \[KARAR\]:** Balistik / Hipersonik Füze Rampası'nın **1. ve 2. seviyesi balistik ("normal") füze**, **3. seviyesi hipersonik füze** atar (yeni birim yoktur). **Hava Savunma Sistemi yalnızca balistik füzeyi önler.** Çoklu Roketatar ve Obüs saldırıları, uçaklardan atılan bombalar ve hipersonik füzeler **önlenemez.** Önleme olasılıksız **hasar azaltmadır:** füzenin hedef noktası dost bir Hava Savunma Sistemi'nin saldırı menzilindeyse, menzilde olan her dost Hava Savunma Sistemi bileşeni füze hasarını **%25** azaltır, toplam azalma en fazla **%75**'tir (toplamsal). Dost = hedeflenen ülke ve müttefikleri.

### 7.8 Birim Listesi \[KARAR\]

**22 birimden** oluşan liste. Her birim, tabloda belirtilen binada üretilir. Birim üretimi Para + Malzeme + İnsan Gücü harcar.

| Sınıf (üretildiği bina) | Birim | Rol |
| --- | --- | --- |
| Piyade (Kışla) | Temel Piyade | Ucuz ve çok yönlü, eyalet ele geçirmenin ana birimi |
| Piyade (Kışla) | Mekanize Piyade | Zırhlı araçla hareket eden, daha dayanıklı piyade |
| Piyade (Kışla) | Hava Hücum Piyadesi | Çok hızlı hareket eden kara piyadesi (hız 40 km/saat, rota çizgilerinde ilerler). "Helikopterle taşınma" yalnızca adı ve görünümüdür, ayrı bir taşıma sistemi yoktur |
| Piyade (Kışla) | Özel Kuvvetler | Pahalı ve güçlü, geniş görüş menzili |
| Zırhlı (Zırhlı Fabrikası) | Zırhlı Keşif Aracı | Hızlı, geniş görüş menzili, zayıf saldırı |
| Zırhlı (Zırhlı Fabrikası) | Hafif Tank | Ucuz ve hızlı, piyadeye karşı etkili |
| Zırhlı (Zırhlı Fabrikası) | Ana Muharebe Tankı | Güçlü saldırı ve savunma, pahalı |
| Zırhlı (Zırhlı Fabrikası) | Tank Avcısı | Zırhlılara yüksek hasar, piyadeye karşı zayıf |
| Uzun menzilli (Zırhlı Fabrikası) | Obüs | Uzak kara hedeflerine ateş eder |
| Uzun menzilli (Zırhlı Fabrikası) | Çoklu Roketatar | Piyade ve zırhlı yığınlarına yüksek hasar |
| Uzun menzilli (Zırhlı Fabrikası) | Hava Savunma Sistemi | Uçak, helikopter ve balistik füzelere karşı (İHA'yı, uçak bombalarını ve hipersonik füzeleri vuramaz) |
| Uzun menzilli (Zırhlı Fabrikası) | Balistik / Hipersonik Füze Rampası | En uzun menzil, görüş menzili saldırı menzilinden kısa. 1.-2. seviye balistik, 3. seviye hipersonik füze |
| Helikopter (Hava Üssü) | Keşif Helikopteri | Hızlı, geniş görüş, zayıf saldırı |
| Helikopter (Hava Üssü) | Saldırı Helikopteri | Zırhlı ve piyadeye karşı güçlü |
| Uçak (Hava Üssü) | Av Uçağı | Hava üstünlüğü, uçak ve helikoptere karşı |
| Uçak (Hava Üssü) | Yer Destek Uçağı | Kara hedeflerine yakın hava desteği |
| Uçak (Hava Üssü) | Stratejik Bombardıman Uçağı | Uzun menzil, bina ve yığın hedeflere yüksek hasar |
| Uçak (Hava Üssü) | Silahlı İHA | Ucuz, hafif saldırı yapan insansız araç |
| Uçak (Hava Üssü) | Silahsız İHA | Ucuz keşif aracı, geniş görüş menzili, saldırı yapmaz |
| Donanma (Liman / Tersane) | Fırkateyn | Çok amaçlı savaş gemisi |
| Donanma (Liman / Tersane) | Muhrip | Güçlü savaş gemisi, füze taşır |
| Donanma (Liman / Tersane) | Denizaltı | Gizli, gemilere karşı etkili |

**Not \[KARAR\]:** **Nakliye Gemisi** bu listede yoktur: ücretsizdir, sistem tarafından otomatik sağlanır (bkz. Nakliye). Nakliye Uçağı oyunda yoktur.

### 7.9 Birim Seviyeleri \[KARAR\]

- Her birimin **3 seviyesi** vardır (bina seviyesi gibi). Seviyeler araştırmayla yükseltilir.
- Her seviyenin **kendine ait bir adı ve görünümü** vardır.
- Örnek, Batı doktrininde Ana Muharebe Tankı: 1. seviye M1A1 Abrams, 2. seviye M1A2 Abrams, 3. seviye M1A3 Abrams.

### 7.10 Doktrinler \[KARAR\]

- Oyunda iki doktrin vardır: **Doğu** ve **Batı**.
- Doktrin, birimlerin **adını ve görünümünü** belirler. Doğu ve Batı'daki karşılık gelen birimlerin güçleri ve istatistikleri yaklaşık aynıdır.
- Örnek, Doğu doktrininde Ana Muharebe Tankı: 1. seviye T-72B3, 2. seviye T-90M, 3. seviye T-14 Armata (örnek isimler).
- **Her ülkenin sabit bir doktrini vardır.** NATO ülkeleri Batı, Rusya, Çin, İran, Kuzey Kore ve yakın müttefikleri Doğu doktrinini kullanır. Tarafsız ülkelerin her birine de sabit bir doktrin atanır (örnek: Hindistan Doğu, Brezilya Batı).
- **Hiç kimse doktrin seçmez.** Oyuncu hangi ülkeyi seçerse seçsin (NATO, Doğu bloku veya tarafsız), o ülkenin sabit doktrini otomatik olarak uygulanır. Yapay zeka ülkeleri de kendi ülkelerinin doktrinini kullanır. Oyun başında doktrin seçme ekranı yoktur.
- Ülke seçim ekranında ülkenin doktrini **bilgi olarak** gösterilir (referans oyundaki ülke seçim ekranı gibi), oyuncu değiştiremez.
- **Ülke-doktrin tablosu \[KARAR\]:** Hangi ülkenin hangi doktrini kullandığı **Ek B**'de verilmiştir. Ek B'de listelenmeyen ülkeler Batı doktrinini kullanır.

