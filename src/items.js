export const MODULES = [
  {
    key: 'natural',
    name: 'Tes Gambaran Alami yang Dimiliki',
    category: 'natural',
    shortDesc: '52 butir · Paket gabungan Gaya Perilaku (DISC 28) & Pusat Kesadaran (LOC 24) dalam 2 sesi.',
    accent: '#0891B2',
    icon: '⌘',
    ready: true,
    estimatedMinutes: 12
  },
  {
    key: 'iq',
    name: 'Tes Kemampuan Intelektual',
    category: 'ability',
    shortDesc: '32 soal · 3 subtes ber-timer: Verbal, Numerik, Logika & Spasial.',
    accent: '#0284C7',
    icon: '✧',
    ready: true,
    estimatedMinutes: 45
  },
  {
    key: 'eq',
    name: 'Tes Kemampuan Emosional',
    category: 'ability',
    shortDesc: '20 pernyataan · 5 pilar kecerdasan emosional model Daniel Goleman.',
    accent: '#E11D48',
    icon: '♡',
    ready: true,
    estimatedMinutes: 8
  },
  {
    key: 'sq',
    name: 'Tes Kemampuan Spiritual',
    category: 'ability',
    shortDesc: 'Memetakan kedalaman nilai spiritual, ketenangan batin, dan kepekaan makna hidup.',
    accent: '#059669',
    icon: '✦',
    ready: false,
    estimatedMinutes: 10
  },
  {
    key: 'purpose',
    name: 'Tes Pencarian Tujuan Hidup',
    category: 'ability',
    shortDesc: 'Jelajahi nilai inti, makna kontribusi, dan arah kehidupan jangka panjang.',
    accent: '#D97706',
    icon: '✳',
    ready: false,
    estimatedMinutes: 12,
    blueprint: [
      'Eksplorasi nilai hidup paling mendasar (Core Values)',
      'Kejelasan makna dalam pekerjaan, keluarga, dan komunitas',
      'Keselarasan antara keputusan harian dan prinsip hidup'
    ]
  }
];

export const DISC_QUESTIONS = [
  { id: 'A1', dim: 'DISC_D', reverse: false, text: 'Ketika arah tim belum jelas, saya biasanya langsung mengusulkan langkah awal yang bisa dijalankan.' },
  { id: 'A2', dim: 'DISC_I', reverse: false, text: 'Saya merasa cukup ringan untuk membuka obrolan dengan orang yang baru pertama kali saya temui.' },
  { id: 'A3', dim: 'DISC_S', reverse: false, text: 'Saat orang lain bercerita, saya memilih mendengarkan sampai selesai sebelum memberikan respons.' },
  { id: 'A4', dim: 'DISC_C', reverse: false, text: 'Sebelum membuat keputusan yang berdampak besar, saya meninjau kembali data atau fakta pendukungnya.' },
  { id: 'A5', dim: 'DISC_D', reverse: false, text: 'Saya tetap menyampaikan pandangan secara lugas walaupun berbeda dari suara mayoritas di tim.' },
  { id: 'A6', dim: 'DISC_I', reverse: false, text: 'Saat memaparkan ide baru, rasa semangat saya biasanya terlihat jelas dari nada dan ekspresi saya.' },
  { id: 'A7', dim: 'DISC_S', reverse: false, text: 'Saya bekerja paling efektif ketika alur dan tempo kegiatan harian berjalan stabil.' },
  { id: 'A8', dim: 'DISC_C', reverse: false, text: 'Sebelum menyerahkan tugas, saya terbiasa mengecek ulang detail kecil agar tidak ada kekeliruan.' },
  { id: 'A9', dim: 'DISC_D', reverse: false, text: 'Saya tetap berani mengambil keputusan meski seluruh informasi yang dibutuhkan belum tersedia sempurna.' },
  { id: 'A10', dim: 'DISC_I', reverse: false, text: 'Saya suka membangkitkan semangat orang sekitar agar ikut antusias menjalankan suatu rencana.' },
  { id: 'A11', dim: 'DISC_S', reverse: false, text: 'Ketika rekan membutuhkan waktu lebih lama untuk memahami sesuatu, saya tetap sabar mendampinginya.' },
  { id: 'A12', dim: 'DISC_C', reverse: false, text: 'Saat menghadapi beberapa opsi, saya menimbangnya menggunakan tolok ukur yang jelas dan objektif.' },
  { id: 'A13', dim: 'DISC_D', reverse: false, text: 'Saya terbiasa memasang target pribadi yang menantang agar mendorong kemajuan lebih tinggi.' },
  { id: 'A14', dim: 'DISC_I', reverse: false, text: 'Di dalam forum diskusi, saya aktif menyambungkan pembicaraan dengan peserta lain.' },
  { id: 'A15', dim: 'DISC_S', reverse: false, text: 'Saya tetap menjalankan tugas rutin secara konsisten walaupun polanya berulang dari waktu ke waktu.' },
  { id: 'A16', dim: 'DISC_C', reverse: false, text: 'Bila arahan atau standar kerja terasa ambigu, saya segera meminta kejelasan sebelum mulai bekerja.' },
  { id: 'A17', dim: 'DISC_D', reverse: false, text: 'Begitu muncul hambatan di lapangan, saya langsung mencari dan mencoba solusi praktis.' },
  { id: 'A18', dim: 'DISC_I', reverse: false, text: 'Saya sering memakai kisah atau ilustrasi menarik supaya orang lain lebih mudah tertarik pada gagasan saya.' },
  { id: 'A19', dim: 'DISC_S', reverse: false, text: 'Saat terjadi silang pendapat, saya berupaya meredam ketegangan agar diskusi tetap kondusif.' },
  { id: 'A20', dim: 'DISC_C', reverse: false, text: 'Saya menyusun pekerjaan secara runtut dan terdokumentasi sehingga mudah dilacak kembali.' },
  { id: 'A21', dim: 'DISC_D', reverse: false, text: 'Saya tidak canggung mengambil peran untuk mengatur dan membagi tugas kepada anggota kelompok.' },
  { id: 'A22', dim: 'DISC_I', reverse: false, text: 'Saya lebih berenergi dalam aktivitas yang melibatkan banyak komunikasi dan kerja bersama orang lain.' },
  { id: 'A23', dim: 'DISC_S', reverse: false, text: 'Saya lebih mudah beradaptasi pada perubahan bila diberi jeda waktu untuk menyiapkan diri.' },
  { id: 'A24', dim: 'DISC_C', reverse: false, text: 'Saya menerima atau menolak usulan terutama berdasarkan bukti dan argumen yang dapat diuji.' },
  { id: 'A25', dim: 'DISC_D', reverse: true, text: 'Saat kelompok mendesak adanya keputusan akhir, saya justru cenderung menghindar dari tanggung jawab memilih.' },
  { id: 'A26', dim: 'DISC_I', reverse: true, text: 'Dalam acara sosial, saya biasanya berdiam diri menunggu orang lain menyapa terlebih dahulu.' },
  { id: 'A27', dim: 'DISC_S', reverse: true, text: 'Saya cepat merasa jengah atau tidak sabar saat mendengarkan penjelasan orang lain yang terlalu panjang.' },
  { id: 'A28', dim: 'DISC_C', reverse: true, text: 'Saya kerap langsung mengumpulkan hasil kerja tanpa meluangkan waktu untuk memeriksa ulang ketepatannya.' }
];

// Bagian B — 24 pernyataan Tes Pusat Kesadaran (Levenson I/P/C) dengan redaksi universal yang disempurnakan
export const LOC_QUESTIONS = [
  'Saya dapat merencanakan masa depan saya sendiri.',
  'Keberhasilan yang saya dapatkan berasal dari kemampuan saya.',
  'Arah hidup saya ditentukan oleh keputusan saya sendiri.',
  'Masa depan saya banyak ditentukan oleh orang tua atau figur berpengaruh di hidup saya.',
  'Ketika ada masalah, saya selalu mencari perlindungan dari orang-orang di sekitar saya.',
  'Sebagian besar hidup saya ditentukan oleh keberuntungan.',
  'Agar rencana berjalan, saya menyesuaikannya dengan keinginan orang-orang di sekitar saya.',
  'Saat saya mendapatkan apa yang saya inginkan, itu karena kerja keras saya.',
  'Hidup saya sering dikontrol oleh orang-orang lain di sekitar saya.',
  'Kegagalan yang saya alami tidak semata-mata disebabkan oleh nasib buruk.',
  'Lingkaran pertemanan saya sangat bergantung pada penerimaan dan persetujuan orang lain.',
  'Karena keberuntungan, apa yang saya inginkan bisa tercapai.',
  'Jumlah dan kualitas relasi pertemanan saya bergantung pada sikap saya sendiri.',
  'Ketika mengalami musibah atau masalah, saya cenderung menyalahkan tindakan orang lain.',
  'Siapa yang menjadi teman atau sahabat dekat saya sudah ditentukan oleh takdir.',
  'Kegagalan yang saya alami terjadi karena saya sedang tidak beruntung.',
  'Saat membuat rencana, saya hampir selalu yakin rencana tersebut dapat berjalan.',
  'Saya merasa apa yang terjadi dalam hidup saya sebagian besar ditentukan oleh orang lain.',
  'Kesempatan saya menjadi pemimpin sangat bergantung pada faktor keberuntungan.',
  'Saya terus mencari informasi dan jalan keluar mengenai masalah yang sedang saya hadapi.',
  'Kejadian dalam hidup saya sering terjadi secara kebetulan di luar perkiraan saya.',
  'Saya bisa mendapatkan apa yang saya inginkan jika saya mampu menyenangkan hati orang lain.',
  'Keberhasilan saya dalam belajar atau berkarya sebagian besar tergantung pada kemampuan saya.',
  'Sering kali saya merasa tidak dapat menghindari kesialan.'
];

export const IQ_SECTIONS = [
  { name: 'Penalaran Verbal & Kata', start: 0, end: 12, minutes: 10 },
  { name: 'Penalaran Numerik & Deret Angka', start: 12, end: 24, minutes: 15 },
  { name: 'Logika Silogisme & Penalaran Spasial', start: 24, end: 32, minutes: 20 }
];

export const IQ_ITEMS = [
  ['KAKI : SEPATU = TANGAN : [?]', 'Cincin', 'Sarung tangan', 'Jam tangan', 'Kuku'],
  ['KERTAS : PENULIS = KANVAS : [?]', 'Kuas', 'Gambar', 'Pelukis', 'Bingkai'],
  ['DOKTER : RUMAH SAKIT = HAKIM : [?]', 'Pengacara', 'Penjara', 'Hukum', 'Pengadilan'],
  ['SENAPAN : BERBURU = PERANGKAP : [?]', 'Umpan', 'Menangkap', 'Buruan', 'Jaring'],
  ['KOTA : PROVINSI = KECAMATAN : [?]', 'Desa', 'Kabupaten', 'Kelurahan', 'RT'],
  ['Pilih sinonim dari INOPINAT.', 'Terencana', 'Tak terduga', 'Terlambat', 'Berguna'],
  ['Pilih antonim dari KONSISTEN.', 'Koheren', 'Stabil', 'Plin-plan', 'Teguh'],
  ['Pilih sinonim dari PREMIS.', 'Kesimpulan', 'Asumsi dasar', 'Bukti nyata', 'Hasil akhir'],
  ['Pilih antonim dari SKEPTIS.', 'Yakin', 'Ragu', 'Kritis', 'Curiga'],
  ['Semua mamalia bernapas dengan paru-paru. Lumba-lumba adalah mamalia. Apa kesimpulannya?', 'Lumba-lumba bernapas dengan insang', 'Lumba-lumba bernapas dengan paru-paru', 'Sebagian lumba-lumba bernapas dengan paru-paru', 'Lumba-lumba bukan hewan air'],
  ['Jika semua A adalah B, dan sebagian B adalah C, apa kesimpulan logisnya?', 'Semua A adalah C', 'Sebagian A mungkin adalah C', 'Tidak ada A yang B', 'Semua C adalah A'],
  ['Manakah yang tidak tergolong dalam kelompoknya?', 'Segitiga', 'Persegi', 'Lingkaran', 'Kubus'],
  ['Tentukan angka selanjutnya. 3, 6, 11, 18, 27, [?]', '36', '38', '39', '40'],
  ['Tentukan angka selanjutnya. 2, 4, 8, 16, 32, [?]', '48', '64', '128', '96'],
  ['Tentukan angka selanjutnya. 100, 95, 85, 70, 50, [?]', '35', '30', '25', '20'],
  ['Tentukan angka selanjutnya dari deret Fibonacci. 1, 1, 2, 3, 5, 8, 13, [?]', '18', '21', '24', '26'],
  ['Tentukan angka selanjutnya dari deret kuadrat. 4, 9, 16, 25, 36, [?]', '42', '49', '54', '64'],
  ['Tentukan angka selanjutnya. 80, 40, 42, 21, 23, [?]', '11,5', '12', '25', '46'],
  ['Sebuah mesin memproduksi 120 unit barang dalam 3 jam. Berapa unit diproduksi dalam 5,5 jam?', '200 unit', '220 unit', '240 unit', '250 unit'],
  ['Jika harga 3 buku Rp45.000, berapa harga 7 buku yang sama?', 'Rp90.000', 'Rp105.000', 'Rp115.000', 'Rp120.000'],
  ['Tabungan Rp2.000.000 dengan bunga tunggal 6% per tahun. Berapa total tabungan setelah 1,5 tahun?', 'Rp2.120.000', 'Rp2.180.000', 'Rp2.200.000', 'Rp2.240.000'],
  ['Pekerjaan selesai oleh 6 orang dalam 12 hari. Jika harus selesai dalam 8 hari, berapa pekerja yang dibutuhkan?', '8 orang', '9 orang', '10 orang', '12 orang'],
  ['Berapakah 15% dari 240?', '32', '36', '40', '42'],
  ['Berapakah hasil √144 + 3³ − 15?', '22', '24', '26', '28'],
  ['Semua karyawan rajin mendapat bonus. Sebagian karyawan divisi A tidak mendapat bonus. Apa kesimpulannya?', 'Semua karyawan divisi A rajin', 'Sebagian karyawan divisi A tidak rajin', 'Semua karyawan divisi A mendapat bonus', 'Karyawan divisi A tidak ada yang rajin'],
  ['Jika hari hujan, jalanan basah. Jika jalanan basah, kendaraan pelan. Hari ini kendaraan melaju cepat. Apa kesimpulannya?', 'Hari ini hujan', 'Jalanan basah', 'Hari ini tidak hujan', 'Jalanan licin'],
  ['Tidak ada sarjana yang buta huruf. Sebagian seniman adalah sarjana. Apa kesimpulan yang sah?', 'Semua seniman tidak buta huruf', 'Sebagian seniman tidak buta huruf', 'Tidak ada seniman yang sarjana', 'Semua sarjana adalah seniman'],
  ['Jika X > Y dan Y > Z, serta Z = W, apa hubungan logis antara X dan W?', 'X < W', 'X = W', 'X > W', 'Y < W'],
  ['Jika objek acuan diputar 90° searah jarum jam, bentuk manakah hasilnya?', '└', '┐', '┘', '┌'],
  ['Tentukan bentuk keempat untuk melengkapi pola berikut.', 'Persegi kosong', 'Lingkaran kosong', 'Persegi terisi', 'Segitiga terisi'],
  ['Manakah yang menggambarkan hasil pencerminan kiri-kanan objek acuan?', 'Refleksi terbalik kiri-kanan', 'Rotasi 180 derajat', 'Objek identik sama', 'Refleksi diagonal'],
  ['Jaring-jaring manakah yang dapat dilipat menjadi kubus tertutup?', '4 persegi sejajar + 2 sayap berseberangan', '5 persegi sejajar + 1 sayap atas', '6 persegi sejajar berurutan', '3 persegi atas + 3 persegi bawah']
];

export const EQ_PILLARS = [
  [
    'Kesadaran Diri',
    [
      'Saya langsung sadar ketika suasana hati saya berubah.',
      'Saya bisa melihat bagaimana perasaan saya memengaruhi keputusan yang saya ambil.',
      'Saya tahu dengan jelas apa yang menjadi kekuatan dan kelemahan saya dalam hal emosi.',
      'Saat marah atau sedih, saya mengerti apa yang membuat saya merasa begitu.'
    ]
  ],
  [
    'Pengelolaan Diri',
    [
      'Dalam situasi yang membuat stres, saya bisa tetap tenang dan berpikir jernih.',
      'Saat tertekan, saya bisa menahan diri agar tidak bertindak terburu-buru.',
      'Saya mudah menyesuaikan diri saat rencana atau keadaan tiba-tiba berubah.',
      'Saya bertanggung jawab atas apa yang saya lakukan dan cara saya menunjukkan perasaan kepada orang lain.'
    ]
  ],
  [
    'Motivasi',
    [
      'Meski banyak hambatan, saya tetap punya dorongan untuk mencapai tujuan saya.',
      'Saat gagal, saya selalu berusaha melihat sisi baiknya atau mencari jalan keluar.',
      'Saya menetapkan standar tinggi untuk hasil kerja saya dan ingin terus berkembang.',
      'Saya tetap berusaha dan tidak cepat menyerah ketika menghadapi tantangan yang sulit.'
    ]
  ],
  [
    'Empati',
    [
      'Saya bisa merasakan apa yang sedang dirasakan orang lain meski mereka tidak mengatakannya.',
      'Saat orang lain bercerita tentang masalahnya, saya menyimak dengan sungguh-sungguh.',
      'Saya bisa menghargai cara pandang orang lain meski berbeda dengan cara pandang saya.',
      'Saya peka ketika orang di sekitar saya membutuhkan perhatian atau dukungan emosional.'
    ]
  ],
  [
    'Keterampilan Sosial',
    [
      'Saya bisa membuat suasana kelompok lebih santai ketika terasa kaku atau tegang.',
      'Saat rekan-rekan berselisih, saya bisa membantu mereka mencari jalan tengah.',
      'Saya nyaman bekerja sama dan membangun relasi dengan orang-orang yang beragam.',
      'Saya bisa menyampaikan ide atau kritik dengan tetap menjaga perasaan orang lain.'
    ]
  ]
];

export const DASS_ITEMS = [
  ['S', 'Saya sulit beristirahat atau menenangkan diri.'],
  ['K', 'Mulut saya terasa kering.'],
  ['D', 'Rasanya saya sama sekali tidak bisa merasakan hal yang menyenangkan, seperti rasa senang atau gembira.'],
  ['K', 'Saya sulit bernapas, misalnya sampai terengah-engah, padahal saya tidak sedang beraktivitas fisik.'],
  ['D', 'Rasanya saya tidak punya semangat untuk mulai melakukan apa pun.'],
  ['S', 'Saya cenderung menanggapi suatu keadaan secara berlebihan.'],
  ['K', 'Saya merasa tubuh saya gemetar, misalnya di bagian tangan.'],
  ['S', 'Saya merasa rasa cemas menguras banyak tenaga saya.'],
  ['K', 'Saya khawatir akan panik dalam situasi tertentu dan akhirnya merasa malu karena reaksi saya sendiri.'],
  ['D', 'Saya merasa tidak ada yang bisa saya harapkan dari masa depan.'],
  ['S', 'Saya menyadari bahwa saya mulai merasa gelisah.'],
  ['S', 'Saya sulit merasa santai.'],
  ['D', 'Saya merasa sedih dan tertekan.'],
  ['S', 'Saya tidak tahan kalau ada hal yang menghalangi saya menyelesaikan pekerjaan yang sedang saya lakukan.'],
  ['K', 'Saya merasa hampir panik.'],
  ['D', 'Tidak ada hal yang bisa membuat saya merasa antusias.'],
  ['D', 'Saya merasa diri saya tidak berharga.'],
  ['S', 'Saya merasa mudah tersinggung.'],
  ['K', 'Saya berkeringat lebih banyak dari biasanya, misalnya di tangan, padahal saya tidak sedang beraktivitas fisik dan suhu di sekitar saya tidak panas.'],
  ['K', 'Saya merasa takut tanpa tahu alasannya.'],
  ['D', 'Saya merasa hidup ini tidak punya makna.']
];
