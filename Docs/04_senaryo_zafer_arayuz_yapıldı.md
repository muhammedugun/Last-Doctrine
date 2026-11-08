## 11. Başlangıç Senaryosu (2024 Dünyası) [YAPILDI]

### 11.1 Diplomatik Durum [YAPILDI]

Oyun, 2024 dünyasının gerçek ilişkilerini yansıtmaz. Tüm ülke çiftleri barış ve ilişki puanı 0 ile başlar: başlangıçta savaş, ittifak, ticaret anlaşması veya askeri geçiş hakkı yoktur. Savaşlar, ittifaklar ve ilişkiler oyun içinde oyuncunun ve yapay zekanın kararlarıyla oluşur.

### 11.2 Askeri Güç ve Denge [YAPILDI]

- Başlangıç askeri güçleri 2024'e benzer olacak.
- ABD, Rusya, Çin gibi süper güçlerin gücü gerçeğe göre önemli ölçüde azaltılacak.
- Amaç: Oyuncu zayıf bir ülkeyi seçse bile oyun aşırı zor, güçlü bir ülkeyi seçse bile aşırı kolay olmasın.

Başlangıç ordu ölçeği: Her ülkeye bir başlangıç ordu ölçeği çarpanı uygulanır. Denge, tek tek birim sayıları elle değiştirilmeden tek bir sayıyla ayarlanır. Örnek değerler (dengeleme sırasında değişecek): ABD ×0.3, Türkiye ×0.8, küçük ülkeler ×1.0.

### 11.3 Ülke Başlangıç Verisi [YAPILDI]

Ülke verileri büyük ölçüde otomatik üretilir, yalnızca büyük ülkeler elle düzeltilir:

- Ordu: Ordu = ordu ölçeği çarpanı (11.2) × ülkenin askeri güç sınıfı. En büyük 15 ülke (ABD, Rusya, Çin, Türkiye, İsrail, İran, Kuzey Kore, Güney Kore, Hindistan, Pakistan, Ukrayna, Fransa, Birleşik Krallık, Almanya, Suudi Arabistan) Diğer ülkeler GDP'ye göre otomatik sınıflandırılır.
- Standart ordu şablonu: Ordu, yaklaşık şu dağılımla birimlere paylaştırılır: piyade %50, zırhlı %20, uzun menzilli %10, helikopter %5, uçak ve İHA %10, donanma %5 (yalnızca kıyısı olan ülkelerde).

## 12. Zafer Koşulu [YAPILDI]

Oyuncu belirli bir zafer puanına ulaştığında oyunu kazanır. Eyalet puanları sabit olduğu için hedef için gereken eyalet sayısı kolayca hesaplanır. Hedef puan: Hedef = min(oyuncunun başlangıç puanı × 4, dünyadaki toplam zafer puanının %35'i). Dünya toplamı harita üretilirken hesaplanır. Böylece küçük ülkeler görece makul, büyük ülkeler yine dünyanın üçte biri kadar bir fetih hedefine sahip olur.

## 13. Arayüz Kapsamı [YAPILDI]

Referans oyunun ekranlarından şu ekranlar yapılacaktır:

1. Üst çubuk: Kaynaklar (Para, Malzeme, Araştırma Puanı, İnsan Gücü) ve saatlik üretimleri, tarih ve saat, oyun hızı ve duraklatma.
2. Harita: Yakınlaştırma, eyalet seçimi, birlik seçimi ve emir verme. Kenarda ülkenin eyaletlerini ve üretim durumunu gösteren şehir listesi.
3. Eyalet paneli (alt menü): Eyalet adı ve türü, binalar, üretim.
4. Bina ve üretim menüsü: Sekmeler (binalar, piyade, zırhlı vb.), maliyet ve süre, üretim kuyruğu.
5. Birlik paneli ve istatistik ekranı: Birlik değerleri ve hasar tablosu (referans: Temel Piyade | Motorlu Piyade ekranı), birleştirme ve Böl (slider). Haritada, bileşen sayısı 2 ve üstü olan birliklerin ikonunda bileşen sayısı rozeti görünür.
6. Araştırma ekranı: Birim sınıfı sekmeleri, kilit açma ve seviye kalemleri, aktif araştırmalar ve yuvalar.
7. Diplomasi ekranı: Ülke listesi, ilişki ve güvenilirlik, teklif gönderme. Ayrıca askeri geçiş uyarısı penceresi (Onayla / İptal et).
8. Ülke seçim ekranı: Ülke, ülke tanımı ve doktrin bilgisi, rastgele ülke seçeneği.
9. Oyun menüsü: Kaydet, yükle ve ayarlar.
Olmayacaklar: Güvenlik Konseyi ve üyelik, altın ve mağaza, premium üretim kuyruğu, ödül ve bonus sistemleri, çok oyunculu özellikler.

