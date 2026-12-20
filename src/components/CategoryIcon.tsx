import {
  Apple,
  Armchair,
  ArrowLeftRight,
  Award,
  Baby,
  Backpack,
  BadgeDollarSign,
  Banknote,
  Bath,
  Bed,
  Bell,
  Bike,
  Book,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Calculator,
  Calendar,
  Camera,
  Car,
  ChefHat,
  Clapperboard,
  Cloud,
  Coffee,
  Coins,
  Compass,
  Cookie,
  CreditCard,
  Crown,
  CupSoda,
  Droplets,
  Dumbbell,
  Film,
  Flame,
  Flower2,
  Fuel,
  Gamepad2,
  Gem,
  Gift,
  Glasses,
  Globe,
  GraduationCap,
  Hammer,
  HandHeart,
  Headphones,
  Heart,
  HeartPulse,
  Home,
  IceCreamCone,
  Key,
  Lamp,
  Landmark,
  Laptop,
  Leaf,
  Lightbulb,
  Mail,
  MapPin,
  Megaphone,
  Mic,
  Monitor,
  Moon,
  MoreHorizontal,
  Music,
  Package,
  Paintbrush,
  Palette,
  PawPrint,
  Percent,
  Phone,
  PiggyBank,
  Pill,
  Pizza,
  Plane,
  Plug,
  Printer,
  Receipt,
  Rocket,
  RotateCcw,
  Sandwich,
  Scale,
  Scissors,
  Send,
  Shield,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Smartphone,
  Sofa,
  Soup,
  Sparkles,
  Star,
  Stethoscope,
  Store,
  Sun,
  Syringe,
  Tag,
  Target,
  Thermometer,
  Ticket,
  Train,
  TreePine,
  TrendingUp,
  Trophy,
  Truck,
  Tv,
  Umbrella,
  Users,
  Utensils,
  Wallet,
  Watch,
  Wifi,
  Wine,
  Wrench,
  Zap,
} from 'lucide-react';
import { BuiltinIconKey, IconKey, WalletType } from '../types/finance';
import {
  getBadgeIconText,
  isBadgeIconKey,
  isCustomLogoDataUrl,
} from '../utils/customLogo';

interface CategoryIconProps {
  icon: IconKey;
  className?: string;
}

export type IconLibraryGroup = 'icon' | 'wallet-logo' | 'brand-logo';

export interface IconLibraryEntry {
  key: BuiltinIconKey;
  label: string;
  group: IconLibraryGroup;
  keywords: string[];
}

export const ICON_LIBRARY: IconLibraryEntry[] = [
  // Kategori & Aktivitas Harian
  { key: 'utensils', label: 'Makan & Resto', group: 'icon', keywords: ['makan', 'resto', 'warung', 'sarapan', 'kuliner', 'dapur'] },
  { key: 'coffee', label: 'Kopi & Kafe', group: 'icon', keywords: ['kopi', 'cafe', 'kafe', 'nongkrong', 'espresso'] },
  { key: 'pizza', label: 'Cepat Saji', group: 'icon', keywords: ['pizza', 'burger', 'cemilan', 'jajan', 'delivery'] },
  { key: 'cup-soda', label: 'Minuman & Boba', group: 'icon', keywords: ['boba', 'minum', 'teh', 'jus', 'soda'] },
  { key: 'ice-cream', label: 'Es Krim & Dessert', group: 'icon', keywords: ['es krim', 'dessert', 'kue', 'roti', 'bakery'] },
  { key: 'cookie', label: 'Cemilan & Kue', group: 'icon', keywords: ['kue', 'snack', 'biskuit', 'cemilan', 'roti'] },
  { key: 'sandwich', label: 'Sarapan & Roti', group: 'icon', keywords: ['roti', 'sandwich', 'sarapan', 'toast'] },
  { key: 'soup', label: 'Mie & Bakso', group: 'icon', keywords: ['mie', 'bakso', 'soto', 'sup', 'ramen', 'bubur'] },
  { key: 'chef-hat', label: 'Masak & Katering', group: 'icon', keywords: ['masak', 'katering', 'dapur', 'chef', 'bumbu'] },
  { key: 'wine', label: 'Minuman & Bar', group: 'icon', keywords: ['wine', 'bar', 'lounge', 'cocktail'] },
  { key: 'apple', label: 'Buah & Diet', group: 'icon', keywords: ['buah', 'sayur', 'segar', 'diet', 'organik'] },
  { key: 'shopping-cart', label: 'Belanja Harian', group: 'icon', keywords: ['grosir', 'pasar', 'supermarket', 'sayur', 'sembako', 'harian'] },
  { key: 'shopping-basket', label: 'Keranjang Pasar', group: 'icon', keywords: ['pasar', 'sayur', 'keranjang', 'grocery'] },
  { key: 'shopping-bag', label: 'Belanja & Mal', group: 'icon', keywords: ['belanja', 'mal', 'retail', 'sepatu'] },
  { key: 'shirt', label: 'Pakaian & Fashion', group: 'icon', keywords: ['baju', 'kaos', 'celana', 'fashion', 'laundry', 'pakaian'] },
  { key: 'watch', label: 'Aksesoris & Jam', group: 'icon', keywords: ['jam', 'tangan', 'aksesoris', 'fashion'] },
  { key: 'glasses', label: 'Kacamata & Optik', group: 'icon', keywords: ['kacamata', 'optik', 'lensa'] },
  { key: 'backpack', label: 'Tas & Sekolah', group: 'icon', keywords: ['tas', 'ransel', 'backpack', 'travel'] },
  { key: 'package', label: 'Paket & Ongkir', group: 'icon', keywords: ['paket', 'kurir', 'ongkir', 'ekspedisi'] },
  { key: 'truck', label: 'Logistik & Kargo', group: 'icon', keywords: ['truk', 'kargo', 'pengiriman', 'pindahan'] },
  { key: 'car', label: 'Mobil & Taksi', group: 'icon', keywords: ['mobil', 'taxi', 'taksi', 'transport', 'tol'] },
  { key: 'bike', label: 'Motor & Sepeda', group: 'icon', keywords: ['motor', 'ojol', 'sepeda', 'gowes'] },
  { key: 'bus', label: 'Bus & Angkutan', group: 'icon', keywords: ['bus', 'transjakarta', 'angkot', 'travel'] },
  { key: 'train', label: 'Kereta & KRL', group: 'icon', keywords: ['kereta', 'krl', 'mrt', 'lrt', 'whoosh'] },
  { key: 'fuel', label: 'BBM & Parkir', group: 'icon', keywords: ['bensin', 'bbm', 'pertalite', 'pertamax', 'solar', 'parkir', 'spbu'] },
  { key: 'plane', label: 'Liburan & Pesawat', group: 'icon', keywords: ['travel', 'libur', 'wisata', 'pesawat', 'hotel', 'mudik'] },
  { key: 'compass', label: 'Wisata & Peta', group: 'icon', keywords: ['wisata', 'tur', 'jalan-jalan', 'eksplor'] },
  { key: 'map-pin', label: 'Lokasi & Perjalanan', group: 'icon', keywords: ['lokasi', 'alamat', 'perjalanan', 'dinas'] },
  { key: 'zap', label: 'Listrik & Token', group: 'icon', keywords: ['listrik', 'token', 'utilitas', 'daya'] },
  { key: 'droplets', label: 'Air & Galon', group: 'icon', keywords: ['air', 'galon', 'aqua', 'minum', 'pdam'] },
  { key: 'flame', label: 'Gas & LPG', group: 'icon', keywords: ['gas', 'lpg', 'elpiji', 'kompor'] },
  { key: 'lightbulb', label: 'Energi & Lampu', group: 'icon', keywords: ['lampu', 'energi', 'ide'] },
  { key: 'plug', label: 'Charger & Listrik', group: 'icon', keywords: ['plug', 'colokan', 'listrik', 'daya'] },
  { key: 'wifi', label: 'Internet & WiFi', group: 'icon', keywords: ['wifi', 'internet', 'kuota', 'paket data', 'router'] },
  { key: 'phone', label: 'Pulsa & Telepon', group: 'icon', keywords: ['pulsa', 'telepon', 'seluler', 'kartu', 'hp'] },
  { key: 'smartphone', label: 'Dompet Digital', group: 'icon', keywords: ['hp', 'digital', 'ewallet', 'aplikasi', 'gadget'] },
  { key: 'monitor', label: 'Komputer & PC', group: 'icon', keywords: ['pc', 'komputer', 'monitor', 'elektronik'] },
  { key: 'laptop', label: 'Laptop & Freelance', group: 'icon', keywords: ['freelance', 'proyek', 'project', 'remote', 'desain', 'koding'] },
  { key: 'printer', label: 'Print & Fotokopi', group: 'icon', keywords: ['print', 'fotokopi', 'tinta', 'kertas', 'atk'] },
  { key: 'tv', label: 'TV & Streaming', group: 'icon', keywords: ['tv', 'kabel', 'televisi', 'hiburan'] },
  { key: 'film', label: 'Bioskop & Film', group: 'icon', keywords: ['film', 'bioskop', 'nonton', 'hiburan'] },
  { key: 'clapperboard', label: 'Produksi & Video', group: 'icon', keywords: ['video', 'editing', 'produksi', 'film'] },
  { key: 'headphones', label: 'Audio & Podcast', group: 'icon', keywords: ['headphone', 'earphone', 'musik', 'audio', 'podcast'] },
  { key: 'mic', label: 'Karaoke & Rekaman', group: 'icon', keywords: ['mic', 'rekam', 'karaoke', 'suara'] },
  { key: 'ticket', label: 'Tiket & Acara', group: 'icon', keywords: ['tiket', 'konser', 'event', 'wahana', 'masuk'] },
  { key: 'gamepad-2', label: 'Game & Top Up', group: 'icon', keywords: ['game', 'steam', 'topup', 'voucher', 'playstation'] },
  { key: 'music', label: 'Musik & Lagu', group: 'icon', keywords: ['musik', 'lagu', 'audio', 'gitar'] },
  { key: 'camera', label: 'Foto & Konten', group: 'icon', keywords: ['kamera', 'foto', 'video', 'konten'] },
  { key: 'trophy', label: 'Hadiah & Lomba', group: 'icon', keywords: ['juara', 'lomba', 'piala', 'prestasi'] },
  { key: 'heart-pulse', label: 'Kesehatan', group: 'icon', keywords: ['sehat', 'kesehatan', 'vitamin', 'cekup'] },
  { key: 'stethoscope', label: 'Dokter & Klinik', group: 'icon', keywords: ['dokter', 'klinik', 'rumah sakit', 'puskesmas', 'medis'] },
  { key: 'pill', label: 'Obat & Apotek', group: 'icon', keywords: ['obat', 'apotek', 'kimia farma', 'suplemen'] },
  { key: 'syringe', label: 'Vaksin & Lab', group: 'icon', keywords: ['vaksin', 'suntik', 'lab', 'darah'] },
  { key: 'thermometer', label: 'Cek Kesehatan', group: 'icon', keywords: ['demam', 'suhu', 'sakit'] },
  { key: 'dumbbell', label: 'Olahraga & Gym', group: 'icon', keywords: ['gym', 'olahraga', 'fitness', 'futsal', 'lari', 'renang'] },
  { key: 'scissors', label: 'Barber & Salon', group: 'icon', keywords: ['salon', 'barber', 'potong rambut', 'cukur'] },
  { key: 'sparkles', label: 'Skincare & Perawatan', group: 'icon', keywords: ['skincare', 'kosmetik', 'perawatan', 'parfum'] },
  { key: 'wrench', label: 'Servis & Bengkel', group: 'icon', keywords: ['servis', 'bengkel', 'perbaikan', 'tukang', 'oli'] },
  { key: 'hammer', label: 'Renovasi & Tukang', group: 'icon', keywords: ['renovasi', 'bangunan', 'tukang', 'alat', 'material'] },
  { key: 'paintbrush', label: 'Cat & Dekorasi', group: 'icon', keywords: ['cat', 'dekorasi', 'desain', 'dinding'] },
  { key: 'palette', label: 'Seni & Desain', group: 'icon', keywords: ['seni', 'gambar', 'desain', 'kreatif', 'lukis'] },
  { key: 'home', label: 'Rumah & Sewa', group: 'icon', keywords: ['sewa', 'kos', 'kontrak', 'rumah', 'hunian', 'properti'] },
  { key: 'building-2', label: 'Apartemen & Kantor', group: 'icon', keywords: ['apartemen', 'gedung', 'kantor', 'ruko', 'aset'] },
  { key: 'sofa', label: 'Furnitur & Ruang', group: 'icon', keywords: ['sofa', 'perabot', 'furnitur', 'ikea'] },
  { key: 'armchair', label: 'Kursi & Interior', group: 'icon', keywords: ['kursi', 'meja', 'interior', 'dekor'] },
  { key: 'bed', label: 'Hotel & Kamar', group: 'icon', keywords: ['hotel', 'penginapan', 'kasur', 'kamar'] },
  { key: 'bath', label: 'Perlengkapan Mandi', group: 'icon', keywords: ['sabun', 'shampoo', 'mandi', 'toiletries'] },
  { key: 'lamp', label: 'Penerangan', group: 'icon', keywords: ['lampu', 'dekorasi', 'meja'] },
  { key: 'key', label: 'Kunci & Properti', group: 'icon', keywords: ['kunci', 'dp', 'properti', 'sewa'] },
  { key: 'umbrella', label: 'Asuransi', group: 'icon', keywords: ['asuransi', 'proteksi', 'payung', 'darurat'] },
  { key: 'shield-check', label: 'Proteksi & Jaminan', group: 'icon', keywords: ['garansi', 'keamanan', 'jaminan', 'proteksi'] },
  { key: 'graduation-cap', label: 'Sekolah & Kuliah', group: 'icon', keywords: ['sekolah', 'kuliah', 'kursus', 'les', 'pendidikan', 'spp'] },
  { key: 'book-open', label: 'Buku & Kursus', group: 'icon', keywords: ['buku', 'novel', 'atk', 'bacaan', 'seminar'] },
  { key: 'book', label: 'Catatan & Jurnal', group: 'icon', keywords: ['jurnal', 'catatan', 'kitab', 'agenda'] },
  { key: 'baby', label: 'Anak & Keluarga', group: 'icon', keywords: ['anak', 'bayi', 'susu', 'popok', 'keluarga', 'ortu'] },
  { key: 'users', label: 'Keluarga & Arisan', group: 'icon', keywords: ['keluarga', 'teman', 'arisan', 'patungan', 'tim'] },
  { key: 'paw-print', label: 'Hewan Peliharaan', group: 'icon', keywords: ['kucing', 'anjing', 'pet', 'hewan', 'peliharaan'] },
  { key: 'flower-2', label: 'Taman & Bunga', group: 'icon', keywords: ['bunga', 'tanaman', 'taman', 'kado'] },
  { key: 'leaf', label: 'Alam & Ramah Lingkungan', group: 'icon', keywords: ['daun', 'alam', 'herbal', 'hijau'] },
  { key: 'tree-pine', label: 'Camping & Outdoor', group: 'icon', keywords: ['camping', 'gunung', 'hutan', 'outdoor'] },
  { key: 'sun', label: 'Musim & Siang', group: 'icon', keywords: ['libur', 'pantai', 'matahari', 'siang'] },
  { key: 'moon', label: 'Malam & Istirahat', group: 'icon', keywords: ['malam', 'tidur', 'istirahat'] },
  { key: 'cloud', label: 'Cloud & Langganan', group: 'icon', keywords: ['cloud', 'storage', 'server', 'hosting', 'saas'] },
  { key: 'heart', label: 'Pasangan & Nikah', group: 'icon', keywords: ['pasangan', 'nikah', 'wedding', 'cinta'] },
  { key: 'hand-heart', label: 'Sedekah & Donasi', group: 'icon', keywords: ['zakat', 'sedekah', 'infaq', 'donasi', 'sosial', 'amal'] },
  { key: 'briefcase', label: 'Gaji & Kantor', group: 'icon', keywords: ['gaji', 'upah', 'honor', 'salary', 'kerja'] },
  { key: 'store', label: 'Usaha & Toko', group: 'icon', keywords: ['toko', 'usaha', 'jualan', 'dagang', 'bisnis', 'omzet'] },
  { key: 'trending-up', label: 'Investasi & Saham', group: 'icon', keywords: ['investasi', 'saham', 'reksadana', 'dividen', 'kripto'] },
  { key: 'badge-dollar-sign', label: 'Komisi & Pemasukan', group: 'icon', keywords: ['komisi', 'dollar', 'profit', 'margin', 'omzet'] },
  { key: 'gem', label: 'Emas & Mewah', group: 'icon', keywords: ['emas', 'logam mulia', 'perhiasan', 'antam'] },
  { key: 'crown', label: 'VIP & Premium', group: 'icon', keywords: ['vip', 'premium', 'membership', 'langganan'] },
  { key: 'award', label: 'Bonus & THR', group: 'icon', keywords: ['bonus', 'thr', 'insentif', 'komisi'] },
  { key: 'gift', label: 'Hadiah & Cashback', group: 'icon', keywords: ['hadiah', 'kado', 'cashback', 'angpao', 'giveaway'] },
  { key: 'rocket', label: 'Target & Startup', group: 'icon', keywords: ['startup', 'boost', 'launch', 'modal', 'proyek'] },
  { key: 'target', label: 'Sasaran & Tujuan', group: 'icon', keywords: ['target', 'goal', 'tujuan', 'impian'] },
  { key: 'receipt', label: 'Tagihan & Pajak', group: 'icon', keywords: ['pajak', 'tagihan', 'iuran', 'administrasi', 'admin', 'struk'] },
  { key: 'calculator', label: 'Akuntansi & Hitung', group: 'icon', keywords: ['hitung', 'akuntansi', 'pajak', 'modal'] },
  { key: 'scale', label: 'Hukum & Notaris', group: 'icon', keywords: ['hukum', 'notaris', 'legal', 'denda'] },
  { key: 'credit-card', label: 'Cicilan & Kartu', group: 'icon', keywords: ['cicil', 'kredit', 'kpr', 'paylater', 'angsuran', 'kartu'] },
  { key: 'banknote', label: 'Uang Tunai', group: 'icon', keywords: ['tunai', 'cash', 'uang kertas', 'kas'] },
  { key: 'coins', label: 'Koin & Receh', group: 'icon', keywords: ['koin', 'receh', 'bunga', 'uang'] },
  { key: 'percent', label: 'Diskon & Pajak', group: 'icon', keywords: ['diskon', 'promo', 'bunga', 'pajak', 'ppn'] },
  { key: 'calendar', label: 'Rutin & Jadwal', group: 'icon', keywords: ['bulanan', 'rutin', 'langganan', 'jadwal'] },
  { key: 'bell', label: 'Pengingat', group: 'icon', keywords: ['pengingat', 'notif', 'jatuh tempo'] },
  { key: 'mail', label: 'Surat & Invoice', group: 'icon', keywords: ['email', 'surat', 'invoice', 'tagihan'] },
  { key: 'megaphone', label: 'Iklan & Promosi', group: 'icon', keywords: ['iklan', 'ads', 'promo', 'marketing'] },
  { key: 'send', label: 'Transfer & Kirim', group: 'icon', keywords: ['kirim', 'transfer', 'remitansi'] },
  { key: 'shield', label: 'Dana Keamanan', group: 'icon', keywords: ['aman', 'jaminan', 'proteksi'] },
  { key: 'star', label: 'Prioritas', group: 'icon', keywords: ['impian', 'favorit', 'bintang', 'utama'] },
  { key: 'globe', label: 'Online & Valas', group: 'icon', keywords: ['online', 'website', 'domain', 'valas', 'kurs'] },
  { key: 'rotate-ccw', label: 'Refund / Kembali', group: 'icon', keywords: ['refund', 'kembali', 'pengembalian', 'retur'] },
  { key: 'wallet', label: 'Dompet', group: 'icon', keywords: ['dompet', 'saku'] },
  { key: 'landmark', label: 'Rekening Bank', group: 'icon', keywords: ['bank', 'rekening', 'atm', 'tabungan'] },
  { key: 'piggy-bank', label: 'Tabungan', group: 'icon', keywords: ['tabung', 'celengan', 'dana darurat', 'simpanan'] },
  { key: 'tag', label: 'Label Khusus', group: 'icon', keywords: ['label', 'tag', 'khusus'] },
  { key: 'more-horizontal', label: 'Lainnya', group: 'icon', keywords: ['lain', 'lainnya', 'umum'] },

  // Logo Bank & E-Wallet Indonesia / Global (31 logos)
  { key: 'logo-bca', label: 'BCA', group: 'wallet-logo', keywords: ['bca', 'blu', 'mybca', 'bank central asia'] },
  { key: 'logo-mandiri', label: 'Mandiri', group: 'wallet-logo', keywords: ['mandiri', 'livin', 'bank mandiri'] },
  { key: 'logo-bri', label: 'BRI', group: 'wallet-logo', keywords: ['bri', 'brimo', 'bank rakyat indonesia'] },
  { key: 'logo-bni', label: 'BNI', group: 'wallet-logo', keywords: ['bni', 'wondr', 'bank negara indonesia'] },
  { key: 'logo-bsi', label: 'BSI', group: 'wallet-logo', keywords: ['bsi', 'syariah', 'bank syariah indonesia'] },
  { key: 'logo-cimb', label: 'CIMB Niaga', group: 'wallet-logo', keywords: ['cimb', 'niaga', 'octo'] },
  { key: 'logo-permata', label: 'PermataBank', group: 'wallet-logo', keywords: ['permata', 'permatabank'] },
  { key: 'logo-danamon', label: 'Danamon', group: 'wallet-logo', keywords: ['danamon', 'd-bank'] },
  { key: 'logo-btn', label: 'BTN', group: 'wallet-logo', keywords: ['btn', 'kpr', 'bale'] },
  { key: 'logo-ocbc', label: 'OCBC', group: 'wallet-logo', keywords: ['ocbc', 'nisp', 'nyala'] },
  { key: 'logo-seabank', label: 'SeaBank', group: 'wallet-logo', keywords: ['seabank', 'sea bank'] },
  { key: 'logo-jago', label: 'Bank Jago', group: 'wallet-logo', keywords: ['jago', 'bank jago'] },
  { key: 'logo-jenius', label: 'Jenius', group: 'wallet-logo', keywords: ['jenius', 'btpn', 'smbc'] },
  { key: 'logo-neobank', label: 'Neobank (BNC)', group: 'wallet-logo', keywords: ['neo', 'neobank', 'bnc', 'neo commerce'] },
  { key: 'logo-superbank', label: 'Superbank', group: 'wallet-logo', keywords: ['superbank', 'super bank'] },
  { key: 'logo-krom', label: 'Krom Bank', group: 'wallet-logo', keywords: ['krom', 'kredivo bank'] },
  { key: 'logo-linebank', label: 'LINE Bank', group: 'wallet-logo', keywords: ['line bank', 'hana bank'] },
  { key: 'logo-allo', label: 'Allo Bank', group: 'wallet-logo', keywords: ['allo', 'allobank'] },
  { key: 'logo-gopay', label: 'GoPay', group: 'wallet-logo', keywords: ['gopay', 'go-pay'] },
  { key: 'logo-ovo', label: 'OVO', group: 'wallet-logo', keywords: ['ovo'] },
  { key: 'logo-dana', label: 'DANA', group: 'wallet-logo', keywords: ['dana'] },
  { key: 'logo-shopeepay', label: 'ShopeePay', group: 'wallet-logo', keywords: ['shopeepay', 'spay'] },
  { key: 'logo-linkaja', label: 'LinkAja', group: 'wallet-logo', keywords: ['linkaja', 'link aja'] },
  { key: 'logo-isaku', label: 'i.saku', group: 'wallet-logo', keywords: ['isaku', 'i.saku', 'indomaret'] },
  { key: 'logo-astrapay', label: 'AstraPay', group: 'wallet-logo', keywords: ['astrapay', 'astra pay'] },
  { key: 'logo-sakuku', label: 'Sakuku', group: 'wallet-logo', keywords: ['sakuku', 'bca sakuku'] },
  { key: 'logo-qris', label: 'QRIS', group: 'wallet-logo', keywords: ['qris', 'qr', 'scan bayar'] },
  { key: 'logo-rupiah', label: 'Rupiah (Rp)', group: 'wallet-logo', keywords: ['rupiah', 'rp', 'idr', 'tunai', 'cash'] },
  { key: 'logo-paypal', label: 'PayPal', group: 'wallet-logo', keywords: ['paypal', 'dollar', 'usd'] },
  { key: 'logo-visa', label: 'Visa', group: 'wallet-logo', keywords: ['visa', 'kartu kredit', 'debit'] },
  { key: 'logo-mastercard', label: 'Mastercard', group: 'wallet-logo', keywords: ['mastercard', 'kartu kredit', 'debit'] },

  // Logo Layanan, Toko, Operator & Investasi (39 logos)
  { key: 'logo-tokopedia', label: 'Tokopedia', group: 'brand-logo', keywords: ['tokopedia', 'tokped'] },
  { key: 'logo-shopee', label: 'Shopee', group: 'brand-logo', keywords: ['shopee', 'oren'] },
  { key: 'logo-lazada', label: 'Lazada', group: 'brand-logo', keywords: ['lazada', 'laz'] },
  { key: 'logo-blibli', label: 'Blibli', group: 'brand-logo', keywords: ['blibli'] },
  { key: 'logo-tiktok', label: 'TikTok Shop', group: 'brand-logo', keywords: ['tiktok', 'tiktok shop'] },
  { key: 'logo-bukalapak', label: 'Bukalapak', group: 'brand-logo', keywords: ['bukalapak'] },
  { key: 'logo-gojek', label: 'Gojek', group: 'brand-logo', keywords: ['gojek', 'gofood', 'goride', 'gocar'] },
  { key: 'logo-grab', label: 'Grab', group: 'brand-logo', keywords: ['grab', 'grabfood', 'grabcar', 'grabbike'] },
  { key: 'logo-pln', label: 'PLN / Listrik', group: 'brand-logo', keywords: ['pln', 'token listrik', 'tagihan listrik'] },
  { key: 'logo-pdam', label: 'PDAM / Air', group: 'brand-logo', keywords: ['pdam', 'air bersih', 'pam'] },
  { key: 'logo-bpjs', label: 'BPJS', group: 'brand-logo', keywords: ['bpjs', 'kesehatan', 'ketenagakerjaan'] },
  { key: 'logo-telkomsel', label: 'Telkomsel', group: 'brand-logo', keywords: ['telkomsel', 'tsel', 'simpati', 'halo', 'by.u'] },
  { key: 'logo-xl', label: 'XL / Axis', group: 'brand-logo', keywords: ['xl', 'axis', 'xl axiata'] },
  { key: 'logo-indosat', label: 'Indosat / IM3', group: 'brand-logo', keywords: ['indosat', 'im3', 'ooredoo'] },
  { key: 'logo-tri', label: 'Tri (3)', group: 'brand-logo', keywords: ['tri', 'three', '3'] },
  { key: 'logo-smartfren', label: 'Smartfren', group: 'brand-logo', keywords: ['smartfren'] },
  { key: 'logo-indihome', label: 'IndiHome', group: 'brand-logo', keywords: ['indihome', 'wifi telkom'] },
  { key: 'logo-biznet', label: 'Biznet', group: 'brand-logo', keywords: ['biznet', 'wifi'] },
  { key: 'logo-netflix', label: 'Netflix', group: 'brand-logo', keywords: ['netflix', 'streaming'] },
  { key: 'logo-spotify', label: 'Spotify', group: 'brand-logo', keywords: ['spotify', 'musik'] },
  { key: 'logo-youtube', label: 'YouTube', group: 'brand-logo', keywords: ['youtube', 'yt', 'premium'] },
  { key: 'logo-apple', label: 'Apple / iCloud', group: 'brand-logo', keywords: ['apple', 'icloud', 'app store'] },
  { key: 'logo-google', label: 'Google / One', group: 'brand-logo', keywords: ['google', 'play store', 'drive', 'google one'] },
  { key: 'logo-indomaret', label: 'Indomaret', group: 'brand-logo', keywords: ['indomaret', 'minimarket', 'retail'] },
  { key: 'logo-alfamart', label: 'Alfamart', group: 'brand-logo', keywords: ['alfamart', 'alfamidi', 'alfa'] },
  { key: 'logo-superindo', label: 'Super Indo', group: 'brand-logo', keywords: ['superindo', 'super indo', 'supermarket'] },
  { key: 'logo-pertamina', label: 'Pertamina', group: 'brand-logo', keywords: ['pertamina', 'spbu', 'pertamax', 'pertalite'] },
  { key: 'logo-shell', label: 'Shell', group: 'brand-logo', keywords: ['shell', 'v-power', 'bensin'] },
  { key: 'logo-kai', label: 'KAI / Kereta', group: 'brand-logo', keywords: ['kai', 'kereta api', 'krl', 'commuter'] },
  { key: 'logo-traveloka', label: 'Traveloka', group: 'brand-logo', keywords: ['traveloka', 'hotel', 'tiket pesawat'] },
  { key: 'logo-tiketcom', label: 'tiket.com', group: 'brand-logo', keywords: ['tiket.com', 'tiketcom'] },
  { key: 'logo-starbucks', label: 'Starbucks / Kafe', group: 'brand-logo', keywords: ['starbucks', 'sbux', 'kopi'] },
  { key: 'logo-mcd', label: 'McDonald’s', group: 'brand-logo', keywords: ['mcd', 'mcdonald', 'mekdi'] },
  { key: 'logo-kfc', label: 'KFC', group: 'brand-logo', keywords: ['kfc', 'ayam'] },
  { key: 'logo-jne', label: 'JNE', group: 'brand-logo', keywords: ['jne', 'kurir', 'ekspedisi'] },
  { key: 'logo-jnt', label: 'J&T Express', group: 'brand-logo', keywords: ['jnt', 'j&t', 'express'] },
  { key: 'logo-bibit', label: 'Bibit', group: 'brand-logo', keywords: ['bibit', 'reksadana', 'sbn'] },
  { key: 'logo-ajaib', label: 'Ajaib', group: 'brand-logo', keywords: ['ajaib', 'saham', 'kripto'] },
  { key: 'logo-pegadaian', label: 'Pegadaian', group: 'brand-logo', keywords: ['pegadaian', 'emas', 'gadai'] },
];

export const BUILTIN_ICON_KEYS = new Set<string>(ICON_LIBRARY.map((item) => item.key));

export function getIconLabel(icon: IconKey): string {
  if (isCustomLogoDataUrl(icon)) return 'Logo Kustom (Gambar)';
  if (isBadgeIconKey(icon)) return `Monogram "${getBadgeIconText(icon)}"`;
  return ICON_LIBRARY.find((item) => item.key === icon)?.label || 'Ikon';
}

function renderMonogramRect(text: string, className: string, fontSize = 7.4, rounded = 4) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx={rounded} stroke="currentColor" strokeWidth="2.1" />
      <text
        x="12"
        y="14.6"
        textAnchor="middle"
        fill="currentColor"
        fontSize={fontSize}
        fontWeight="900"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        letterSpacing="-0.3"
      >
        {text}
      </text>
    </svg>
  );
}

function renderMonogramCircle(text: string, className: string, fontSize = 7.6) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="2.1" />
      <text
        x="12"
        y="14.7"
        textAnchor="middle"
        fill="currentColor"
        fontSize={fontSize}
        fontWeight="900"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        letterSpacing="-0.25"
      >
        {text}
      </text>
    </svg>
  );
}

function renderBrandMark(icon: string, className: string) {
  switch (icon) {
    // Bank & E-Wallet
    case 'logo-bca':
      return renderMonogramRect('BCA', className, 7.4);
    case 'logo-mandiri':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M3 15.5c4-4 7-4 10-1.5 2.3 1.9 4.5 1.8 8-.5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M4 11c3.5-3.2 6.5-3.2 9.2-1 2 1.6 4.2 1.6 6.8-.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <text x="12" y="21" textAnchor="middle" fill="currentColor" fontSize="5.2" fontWeight="900" fontFamily="ui-sans-serif, system-ui, sans-serif">MDR</text>
        </svg>
      );
    case 'logo-bri':
      return renderMonogramRect('BRI', className, 7.6);
    case 'logo-bni':
      return renderMonogramRect('BNI', className, 7.6);
    case 'logo-bsi':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M16.5 6.5l1.2 1.8 2-.5-1.2 1.7 1.2 1.7-2-.5-1.2 1.8-.3-2.1-1.9-.6 1.9-.7.3-2.6z" fill="currentColor" />
          <text x="11" y="15" textAnchor="middle" fill="currentColor" fontSize="7" fontWeight="900" fontFamily="ui-sans-serif, system-ui, sans-serif">BSI</text>
        </svg>
      );
    case 'logo-cimb':
      return renderMonogramRect('CIMB', className, 6);
    case 'logo-permata':
      return renderMonogramCircle('PRM', className, 6.2);
    case 'logo-danamon':
      return renderMonogramCircle('DNM', className, 6);
    case 'logo-btn':
      return renderMonogramRect('BTN', className, 7.5);
    case 'logo-ocbc':
      return renderMonogramRect('OCBC', className, 5.8);
    case 'logo-seabank':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M15.2 8.8c-.7-.8-1.9-1.2-3.2-1.2-1.9 0-3.2.9-3.2 2.2 0 1.4 1.3 1.9 3.3 2.3 2 .4 3.2.9 3.2 2.4 0 1.4-1.4 2.3-3.5 2.3-1.5 0-2.8-.5-3.6-1.4" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'logo-jago':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="2.1" />
          <path d="M14.5 7.5v6.8a3.2 3.2 0 0 1-6.2 1.1" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'logo-jenius':
      return renderMonogramCircle('JNS', className, 6.2);
    case 'logo-neobank':
      return renderMonogramRect('NEO', className, 7.2, 6);
    case 'logo-superbank':
      return renderMonogramCircle('SUP', className, 6.2);
    case 'logo-krom':
      return renderMonogramRect('KRM', className, 6.8);
    case 'logo-linebank':
      return renderMonogramRect('LINE', className, 6.1, 6);
    case 'logo-allo':
      return renderMonogramCircle('allo', className, 6.8);
    case 'logo-gopay':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="2.5" y="5" width="19" height="14" rx="4" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" />
        </svg>
      );
    case 'logo-ovo':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2.6" />
          <circle cx="12" cy="12" r="3.4" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      );
    case 'logo-dana':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="3" y="6" width="18" height="12" rx="6" stroke="currentColor" strokeWidth="2.1" />
          <path d="M6.5 12c1.8-1.5 3.6-1.5 5.5 0 1.9 1.5 3.7 1.5 5.5 0" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'logo-shopeepay':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M5 9h14l-1.2 10.5a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 9Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M8.5 9V7.5a3.5 3.5 0 0 1 7 0V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M14 12.6c-.5-.5-1.2-.8-2-.8-1.2 0-2 .6-2 1.4 0 .9.8 1.2 2 1.4 1.2.3 2 .6 2 1.5 0 .9-.9 1.5-2.1 1.5-.9 0-1.7-.3-2.2-.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'logo-linkaja':
      return renderMonogramRect('Link', className, 6.4, 5);
    case 'logo-isaku':
      return renderMonogramCircle('i.s', className, 8);
    case 'logo-astrapay':
      return renderMonogramCircle('AP', className, 8.2);
    case 'logo-sakuku':
      return renderMonogramRect('SKK', className, 6.8, 5);
    case 'logo-qris':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="2" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="2" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="2" />
          <rect x="5.8" y="5.8" width="2.4" height="2.4" fill="currentColor" />
          <rect x="15.8" y="5.8" width="2.4" height="2.4" fill="currentColor" />
          <rect x="5.8" y="15.8" width="2.4" height="2.4" fill="currentColor" />
          <path d="M14 14h2.5v2.5H14zm4 0h2.5v2.5H18zm-4 4h2.5v2.5H14zm4 0h2.5v2.5H18z" fill="currentColor" />
        </svg>
      );
    case 'logo-rupiah':
      return renderMonogramCircle('Rp', className, 9.2);
    case 'logo-paypal':
      return renderMonogramRect('PP', className, 8.8, 5);
    case 'logo-visa':
      return renderMonogramRect('VISA', className, 6.3, 3);
    case 'logo-mastercard':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="9.2" cy="12" r="5.8" stroke="currentColor" strokeWidth="2" />
          <circle cx="14.8" cy="12" r="5.8" stroke="currentColor" strokeWidth="2" />
        </svg>
      );

    // Layanan, Toko, Operator & Investasi
    case 'logo-tokopedia':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M6 8.5h12v10a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 18.5v-10Z" stroke="currentColor" strokeWidth="2" />
          <path d="M9 8.5V6.5a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="2" />
          <circle cx="9.6" cy="13.5" r="1.7" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="14.4" cy="13.5" r="1.7" stroke="currentColor" strokeWidth="1.7" />
          <path d="M10.8 17l1.2 1.2 1.2-1.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'logo-shopee':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M5 8.5h14l-1.1 11a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 8.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M14.3 12.2c-.5-.5-1.3-.8-2.2-.8-1.3 0-2.1.6-2.1 1.5s.8 1.3 2.2 1.6c1.4.3 2.2.7 2.2 1.6 0 1-1 1.7-2.4 1.7-1 0-1.9-.3-2.5-.9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'logo-lazada':
      return renderMonogramRect('LAZ', className, 7.2, 5);
    case 'logo-blibli':
      return renderMonogramCircle('BLI', className, 6.8);
    case 'logo-tiktok':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M14 4v10.2a3.6 3.6 0 1 1-3-3.5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 5.5c1 2.2 2.9 3.6 5.2 3.8" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );
    case 'logo-bukalapak':
      return renderMonogramRect('BL', className, 8.6, 5);
    case 'logo-gojek':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M12 4a8 8 0 1 0 7.7 10.2" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.8" fill="currentColor" />
        </svg>
      );
    case 'logo-grab':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M17.8 8.2A7.5 7.5 0 1 0 19.2 14h-6.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19.2 14v3.2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'logo-pln':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="3" y="3.5" width="18" height="17" rx="3.5" stroke="currentColor" strokeWidth="2" />
          <path d="M13 6.5L8.2 13h3.6l-.8 4.5L15.8 11h-3.6l.8-4.5Z" fill="currentColor" />
        </svg>
      );
    case 'logo-pdam':
      return renderMonogramCircle('PAM', className, 6.2);
    case 'logo-bpjs':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M12 3l7.5 3.2v5.6c0 4.5-3.2 7.8-7.5 9.2-4.3-1.4-7.5-4.7-7.5-9.2V6.2L12 3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M12 8.5v7M8.5 12h7" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );
    case 'logo-telkomsel':
      return renderMonogramRect('TSEL', className, 5.8, 5);
    case 'logo-xl':
      return renderMonogramCircle('XL', className, 8.6);
    case 'logo-indosat':
      return renderMonogramRect('IM3', className, 7.2, 5);
    case 'logo-tri':
      return renderMonogramCircle('3', className, 11);
    case 'logo-smartfren':
      return renderMonogramRect('SF', className, 8.6, 5);
    case 'logo-indihome':
      return renderMonogramRect('IH', className, 8.6, 5);
    case 'logo-biznet':
      return renderMonogramRect('BZN', className, 6.8, 5);
    case 'logo-netflix':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" stroke="currentColor" strokeWidth="2" />
          <path d="M8.5 17.5V6.5l7 11V6.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'logo-spotify':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.1" />
          <path d="M7.5 9.6c3.2-1 6.7-.8 9.4.7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M8.3 12.6c2.6-.8 5.4-.6 7.7.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M9.1 15.4c2-.5 4.2-.4 6 .5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'logo-youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="2.5" y="5" width="19" height="14" rx="4" stroke="currentColor" strokeWidth="2" />
          <path d="M10.2 9.2l5.2 2.8-5.2 2.8V9.2Z" fill="currentColor" />
        </svg>
      );
    case 'logo-apple':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M14.8 4.2c-.8.9-2 1.5-3.1 1.4-.1-1.1.4-2.2 1.2-3 .8-.9 2.1-1.5 3-1.6.1 1.1-.3 2.3-1.1 3.2Z" fill="currentColor" />
          <path d="M16.2 12.6c0-2 1.6-3 1.7-3.1-.9-1.3-2.3-1.5-2.8-1.5-1.2-.1-2.3.7-2.9.7-.6 0-1.5-.7-2.5-.7-1.3 0-2.5.8-3.1 1.9-1.3 2.3-.3 5.8.9 7.6.6.9 1.4 1.9 2.3 1.9.9 0 1.3-.6 2.4-.6 1.1 0 1.4.6 2.4.6 1 0 1.6-.9 2.2-1.8.7-1 .9-2 1-2.1-.1 0-1.6-.6-1.6-2.9Z" stroke="currentColor" strokeWidth="1.7" />
        </svg>
      );
    case 'logo-google':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M19.8 12.2c0-.6-.1-1.2-.2-1.7H12v3.3h4.4a3.8 3.8 0 0 1-1.6 2.5v2h2.6c1.5-1.4 2.4-3.5 2.4-6.1Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 20c2.2 0 4-.7 5.4-1.9l-2.6-2c-.7.5-1.7.8-2.8.8-2.2 0-4-1.5-4.7-3.4H4.6v2.1A8 8 0 0 0 12 20Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M7.3 13.5a4.8 4.8 0 0 1 0-3V8.4H4.6a8 8 0 0 0 0 7.2l2.7-2.1Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 7.1c1.2 0 2.3.4 3.1 1.2l2.3-2.3A8 8 0 0 0 4.6 8.4l2.7 2.1C8 8.6 9.8 7.1 12 7.1Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'logo-indomaret':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M4 10h16v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-9Z" stroke="currentColor" strokeWidth="2" />
          <path d="M3 10l1.6-4.8A1.5 1.5 0 0 1 6 4.2h12a1.5 1.5 0 0 1 1.4 1L21 10H3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M9 20.5v-5.2a1.2 1.2 0 0 1 1.2-1.2h3.6a1.2 1.2 0 0 1 1.2 1.2v5.2" stroke="currentColor" strokeWidth="1.9" />
        </svg>
      );
    case 'logo-alfamart':
      return renderMonogramRect('ALFA', className, 5.9, 3);
    case 'logo-superindo':
      return renderMonogramCircle('S·I', className, 7.6);
    case 'logo-pertamina':
      return renderMonogramRect('PTM', className, 6.8, 4);
    case 'logo-shell':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M12 4C7.2 4 4 7.6 4 12.2c0 2.7 1.2 4.9 3.2 6.2L9 20h6l1.8-1.6c2-1.3 3.2-3.5 3.2-6.2C20 7.6 16.8 4 12 4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M12 4v15M8.5 5.4L10.5 19M15.5 5.4L13.5 19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'logo-kai':
      return renderMonogramRect('KAI', className, 7.6, 5);
    case 'logo-traveloka':
      return renderMonogramCircle('TVL', className, 6.4);
    case 'logo-tiketcom':
      return renderMonogramRect('tkt', className, 7.8, 5);
    case 'logo-starbucks':
      return renderMonogramCircle('SBUX', className, 5.4);
    case 'logo-mcd':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path d="M4.5 19V10.2C4.5 6.8 6.4 5 8.4 5s3.6 2 3.6 6c0-4 1.7-6 3.6-6s3.9 1.8 3.9 5.2V19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'logo-kfc':
      return renderMonogramRect('KFC', className, 7.5, 4);
    case 'logo-jne':
      return renderMonogramRect('JNE', className, 7.5, 4);
    case 'logo-jnt':
      return renderMonogramRect('J&T', className, 7.4, 4);
    case 'logo-bibit':
      return renderMonogramCircle('BBT', className, 6.4);
    case 'logo-ajaib':
      return renderMonogramCircle('AJB', className, 6.4);
    case 'logo-pegadaian':
      return renderMonogramRect('PGD', className, 6.8, 4);
    default:
      return null;
  }
}

export function CategoryIcon({ icon, className = 'w-4 h-4' }: CategoryIconProps) {
  if (isCustomLogoDataUrl(icon)) {
    return (
      <img
        src={icon}
        alt="Logo kustom"
        className={`${className} rounded-[4px] object-contain bg-white/95 shrink-0`}
        draggable={false}
      />
    );
  }

  if (isBadgeIconKey(icon)) {
    const text = getBadgeIconText(icon);
    const fontSize = text.length <= 2 ? 10 : text.length === 3 ? 8.2 : text.length === 4 ? 6.6 : 5.4;
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <text
          x="12"
          y="15.4"
          textAnchor="middle"
          fill="currentColor"
          fontSize={fontSize}
          fontWeight="900"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          letterSpacing="-0.3"
        >
          {text}
        </text>
      </svg>
    );
  }

  if (icon.startsWith('logo-')) {
    return renderBrandMark(icon, className) || <Tag className={className} />;
  }

  switch (icon) {
    case 'utensils': return <Utensils className={className} />;
    case 'coffee': return <Coffee className={className} />;
    case 'pizza': return <Pizza className={className} />;
    case 'cup-soda': return <CupSoda className={className} />;
    case 'ice-cream': return <IceCreamCone className={className} />;
    case 'cookie': return <Cookie className={className} />;
    case 'sandwich': return <Sandwich className={className} />;
    case 'soup': return <Soup className={className} />;
    case 'chef-hat': return <ChefHat className={className} />;
    case 'wine': return <Wine className={className} />;
    case 'apple': return <Apple className={className} />;
    case 'car': return <Car className={className} />;
    case 'bike': return <Bike className={className} />;
    case 'bus': return <Bus className={className} />;
    case 'train': return <Train className={className} />;
    case 'fuel': return <Fuel className={className} />;
    case 'truck': return <Truck className={className} />;
    case 'plane': return <Plane className={className} />;
    case 'compass': return <Compass className={className} />;
    case 'map-pin': return <MapPin className={className} />;
    case 'shopping-bag': return <ShoppingBag className={className} />;
    case 'shopping-cart': return <ShoppingCart className={className} />;
    case 'shopping-basket': return <ShoppingBasket className={className} />;
    case 'shirt': return <Shirt className={className} />;
    case 'watch': return <Watch className={className} />;
    case 'glasses': return <Glasses className={className} />;
    case 'backpack': return <Backpack className={className} />;
    case 'package': return <Package className={className} />;
    case 'zap': return <Zap className={className} />;
    case 'wifi': return <Wifi className={className} />;
    case 'phone': return <Phone className={className} />;
    case 'plug': return <Plug className={className} />;
    case 'droplets': return <Droplets className={className} />;
    case 'flame': return <Flame className={className} />;
    case 'lightbulb': return <Lightbulb className={className} />;
    case 'tv': return <Tv className={className} />;
    case 'monitor': return <Monitor className={className} />;
    case 'printer': return <Printer className={className} />;
    case 'headphones': return <Headphones className={className} />;
    case 'mic': return <Mic className={className} />;
    case 'film': return <Film className={className} />;
    case 'clapperboard': return <Clapperboard className={className} />;
    case 'gamepad-2': return <Gamepad2 className={className} />;
    case 'music': return <Music className={className} />;
    case 'camera': return <Camera className={className} />;
    case 'ticket': return <Ticket className={className} />;
    case 'trophy': return <Trophy className={className} />;
    case 'heart-pulse': return <HeartPulse className={className} />;
    case 'stethoscope': return <Stethoscope className={className} />;
    case 'pill': return <Pill className={className} />;
    case 'syringe': return <Syringe className={className} />;
    case 'thermometer': return <Thermometer className={className} />;
    case 'graduation-cap': return <GraduationCap className={className} />;
    case 'book-open': return <BookOpen className={className} />;
    case 'book': return <Book className={className} />;
    case 'home': return <Home className={className} />;
    case 'building-2': return <Building2 className={className} />;
    case 'sofa': return <Sofa className={className} />;
    case 'armchair': return <Armchair className={className} />;
    case 'bed': return <Bed className={className} />;
    case 'bath': return <Bath className={className} />;
    case 'lamp': return <Lamp className={className} />;
    case 'key': return <Key className={className} />;
    case 'umbrella': return <Umbrella className={className} />;
    case 'shield-check': return <ShieldCheck className={className} />;
    case 'dumbbell': return <Dumbbell className={className} />;
    case 'scissors': return <Scissors className={className} />;
    case 'wrench': return <Wrench className={className} />;
    case 'hammer': return <Hammer className={className} />;
    case 'paintbrush': return <Paintbrush className={className} />;
    case 'palette': return <Palette className={className} />;
    case 'baby': return <Baby className={className} />;
    case 'users': return <Users className={className} />;
    case 'paw-print': return <PawPrint className={className} />;
    case 'flower-2': return <Flower2 className={className} />;
    case 'leaf': return <Leaf className={className} />;
    case 'tree-pine': return <TreePine className={className} />;
    case 'sun': return <Sun className={className} />;
    case 'moon': return <Moon className={className} />;
    case 'cloud': return <Cloud className={className} />;
    case 'heart': return <Heart className={className} />;
    case 'star': return <Star className={className} />;
    case 'crown': return <Crown className={className} />;
    case 'shield': return <Shield className={className} />;
    case 'gem': return <Gem className={className} />;
    case 'globe': return <Globe className={className} />;
    case 'sparkles': return <Sparkles className={className} />;
    case 'rocket': return <Rocket className={className} />;
    case 'target': return <Target className={className} />;
    case 'credit-card': return <CreditCard className={className} />;
    case 'receipt': return <Receipt className={className} />;
    case 'calculator': return <Calculator className={className} />;
    case 'scale': return <Scale className={className} />;
    case 'hand-heart': return <HandHeart className={className} />;
    case 'briefcase': return <Briefcase className={className} />;
    case 'store': return <Store className={className} />;
    case 'laptop': return <Laptop className={className} />;
    case 'trending-up': return <TrendingUp className={className} />;
    case 'badge-dollar-sign': return <BadgeDollarSign className={className} />;
    case 'award': return <Award className={className} />;
    case 'gift': return <Gift className={className} />;
    case 'coins': return <Coins className={className} />;
    case 'banknote': return <Banknote className={className} />;
    case 'percent': return <Percent className={className} />;
    case 'calendar': return <Calendar className={className} />;
    case 'bell': return <Bell className={className} />;
    case 'mail': return <Mail className={className} />;
    case 'megaphone': return <Megaphone className={className} />;
    case 'send': return <Send className={className} />;
    case 'rotate-ccw': return <RotateCcw className={className} />;
    case 'wallet': return <Wallet className={className} />;
    case 'landmark': return <Landmark className={className} />;
    case 'smartphone': return <Smartphone className={className} />;
    case 'piggy-bank': return <PiggyBank className={className} />;
    case 'tag': return <Tag className={className} />;
    case 'arrow-left-right': return <ArrowLeftRight className={className} />;
    case 'more-horizontal':
    default:
      return <MoreHorizontal className={className} />;
  }
}

const KEYWORD_ICON_RULES: Array<{ keywords: string[]; icon: BuiltinIconKey }> = [
  { keywords: ['bca', 'mybca', 'blu'], icon: 'logo-bca' },
  { keywords: ['mandiri', 'livin'], icon: 'logo-mandiri' },
  { keywords: ['brimo', 'bri'], icon: 'logo-bri' },
  { keywords: ['bni', 'wondr'], icon: 'logo-bni' },
  { keywords: ['bsi', 'syariah indonesia'], icon: 'logo-bsi' },
  { keywords: ['cimb', 'niaga', 'octo'], icon: 'logo-cimb' },
  { keywords: ['permata'], icon: 'logo-permata' },
  { keywords: ['danamon'], icon: 'logo-danamon' },
  { keywords: ['btn'], icon: 'logo-btn' },
  { keywords: ['ocbc', 'nyala'], icon: 'logo-ocbc' },
  { keywords: ['seabank'], icon: 'logo-seabank' },
  { keywords: ['jago'], icon: 'logo-jago' },
  { keywords: ['jenius', 'btpn'], icon: 'logo-jenius' },
  { keywords: ['neobank', 'bnc'], icon: 'logo-neobank' },
  { keywords: ['superbank'], icon: 'logo-superbank' },
  { keywords: ['krom'], icon: 'logo-krom' },
  { keywords: ['line bank'], icon: 'logo-linebank' },
  { keywords: ['allo'], icon: 'logo-allo' },
  { keywords: ['gopay'], icon: 'logo-gopay' },
  { keywords: ['ovo'], icon: 'logo-ovo' },
  { keywords: ['dana'], icon: 'logo-dana' },
  { keywords: ['shopeepay', 'spay'], icon: 'logo-shopeepay' },
  { keywords: ['linkaja'], icon: 'logo-linkaja' },
  { keywords: ['isaku', 'i.saku'], icon: 'logo-isaku' },
  { keywords: ['astrapay'], icon: 'logo-astrapay' },
  { keywords: ['sakuku'], icon: 'logo-sakuku' },
  { keywords: ['qris'], icon: 'logo-qris' },
  { keywords: ['paypal'], icon: 'logo-paypal' },
  { keywords: ['visa'], icon: 'logo-visa' },
  { keywords: ['mastercard'], icon: 'logo-mastercard' },
  { keywords: ['tokopedia', 'tokped'], icon: 'logo-tokopedia' },
  { keywords: ['shopee'], icon: 'logo-shopee' },
  { keywords: ['lazada'], icon: 'logo-lazada' },
  { keywords: ['blibli'], icon: 'logo-blibli' },
  { keywords: ['tiktok'], icon: 'logo-tiktok' },
  { keywords: ['bukalapak'], icon: 'logo-bukalapak' },
  { keywords: ['gojek', 'gofood', 'goride'], icon: 'logo-gojek' },
  { keywords: ['grab', 'grabfood', 'grabbike'], icon: 'logo-grab' },
  { keywords: ['pln'], icon: 'logo-pln' },
  { keywords: ['pdam'], icon: 'logo-pdam' },
  { keywords: ['bpjs'], icon: 'logo-bpjs' },
  { keywords: ['telkomsel', 'by.u', 'simpati'], icon: 'logo-telkomsel' },
  { keywords: ['xl', 'axis'], icon: 'logo-xl' },
  { keywords: ['indosat', 'im3'], icon: 'logo-indosat' },
  { keywords: ['smartfren'], icon: 'logo-smartfren' },
  { keywords: ['indihome'], icon: 'logo-indihome' },
  { keywords: ['biznet'], icon: 'logo-biznet' },
  { keywords: ['netflix'], icon: 'logo-netflix' },
  { keywords: ['spotify'], icon: 'logo-spotify' },
  { keywords: ['youtube'], icon: 'logo-youtube' },
  { keywords: ['apple', 'icloud'], icon: 'logo-apple' },
  { keywords: ['google'], icon: 'logo-google' },
  { keywords: ['indomaret'], icon: 'logo-indomaret' },
  { keywords: ['alfamart', 'alfamidi'], icon: 'logo-alfamart' },
  { keywords: ['superindo', 'super indo'], icon: 'logo-superindo' },
  { keywords: ['pertamina', 'pertamax', 'pertalite'], icon: 'logo-pertamina' },
  { keywords: ['shell'], icon: 'logo-shell' },
  { keywords: ['kai'], icon: 'logo-kai' },
  { keywords: ['traveloka'], icon: 'logo-traveloka' },
  { keywords: ['tiket.com', 'tiketcom'], icon: 'logo-tiketcom' },
  { keywords: ['starbucks', 'sbux'], icon: 'logo-starbucks' },
  { keywords: ['mcd', 'mcdonald', 'mekdi'], icon: 'logo-mcd' },
  { keywords: ['kfc'], icon: 'logo-kfc' },
  { keywords: ['jne'], icon: 'logo-jne' },
  { keywords: ['jnt', 'j&t'], icon: 'logo-jnt' },
  { keywords: ['bibit'], icon: 'logo-bibit' },
  { keywords: ['ajaib'], icon: 'logo-ajaib' },
  { keywords: ['pegadaian'], icon: 'logo-pegadaian' },
  { keywords: ['kopi', 'cafe', 'kafe'], icon: 'coffee' },
  { keywords: ['boba', 'minum', 'teh', 'jus'], icon: 'cup-soda' },
  { keywords: ['mie', 'bakso', 'soto', 'ramen', 'bubur'], icon: 'soup' },
  { keywords: ['pizza', 'burger', 'snack', 'jajan'], icon: 'pizza' },
  { keywords: ['es krim', 'ice cream', 'dessert', 'roti', 'kue'], icon: 'ice-cream' },
  { keywords: ['makan', 'resto', 'warung', 'sarapan', 'siang', 'malam', 'kuliner', 'dapur'], icon: 'utensils' },
  { keywords: ['bensin', 'bbm', 'solar', 'parkir', 'tol'], icon: 'fuel' },
  { keywords: ['kereta', 'krl', 'mrt', 'lrt'], icon: 'train' },
  { keywords: ['bus', 'transjakarta', 'angkot'], icon: 'bus' },
  { keywords: ['motor', 'sepeda', 'ojol'], icon: 'bike' },
  { keywords: ['transport', 'taxi', 'mobil'], icon: 'car' },
  { keywords: ['servis', 'bengkel', 'oli', 'tukang'], icon: 'wrench' },
  { keywords: ['baju', 'pakaian', 'kaos', 'celana', 'fashion', 'laundry'], icon: 'shirt' },
  { keywords: ['paket', 'ongkir', 'kurir'], icon: 'package' },
  { keywords: ['grosir', 'pasar', 'supermarket', 'minimarket', 'sayur', 'sembako', 'harian'], icon: 'shopping-cart' },
  { keywords: ['belanja', 'sepatu', 'mall'], icon: 'shopping-bag' },
  { keywords: ['listrik', 'token', 'utilitas'], icon: 'zap' },
  { keywords: ['air', 'galon'], icon: 'droplets' },
  { keywords: ['gas', 'lpg', 'elpiji'], icon: 'flame' },
  { keywords: ['wifi', 'internet', 'kuota', 'paket data'], icon: 'wifi' },
  { keywords: ['pulsa', 'seluler', 'telepon'], icon: 'phone' },
  { keywords: ['pajak', 'tagihan', 'iuran', 'administrasi', 'admin'], icon: 'receipt' },
  { keywords: ['cicil', 'kredit', 'kpr', 'paylater', 'angsuran', 'kartu'], icon: 'credit-card' },
  { keywords: ['sewa', 'kos', 'kontrak', 'rumah', 'hunian', 'properti'], icon: 'home' },
  { keywords: ['apartemen', 'gedung', 'kantor', 'ruko', 'aset'], icon: 'building-2' },
  { keywords: ['travel', 'libur', 'wisata', 'pesawat', 'hotel', 'mudik'], icon: 'plane' },
  { keywords: ['tiket', 'konser', 'event'], icon: 'ticket' },
  { keywords: ['asuransi', 'proteksi'], icon: 'umbrella' },
  { keywords: ['gym', 'olahraga', 'fitness', 'futsal', 'lari', 'renang'], icon: 'dumbbell' },
  { keywords: ['salon', 'barber', 'potong rambut', 'cukur'], icon: 'scissors' },
  { keywords: ['anak', 'bayi', 'susu', 'popok', 'keluarga', 'ortu', 'orang tua'], icon: 'baby' },
  { keywords: ['kucing', 'anjing', 'pet', 'hewan', 'peliharaan'], icon: 'paw-print' },
  { keywords: ['skincare', 'kosmetik', 'perawatan', 'parfum'], icon: 'sparkles' },
  { keywords: ['game', 'steam', 'topup', 'voucher', 'playstation'], icon: 'gamepad-2' },
  { keywords: ['musik', 'lagu'], icon: 'music' },
  { keywords: ['tv', 'streaming'], icon: 'tv' },
  { keywords: ['film', 'bioskop', 'nonton', 'hiburan'], icon: 'film' },
  { keywords: ['kamera', 'foto', 'video'], icon: 'camera' },
  { keywords: ['obat', 'apotek', 'vitamin'], icon: 'pill' },
  { keywords: ['dokter', 'klinik', 'rumah sakit', 'puskesmas'], icon: 'stethoscope' },
  { keywords: ['sehat', 'kesehatan'], icon: 'heart-pulse' },
  { keywords: ['buku', 'novel', 'majalah', 'bacaan'], icon: 'book-open' },
  { keywords: ['sekolah', 'kuliah', 'kursus', 'les', 'pendidikan', 'spp', 'seminar'], icon: 'graduation-cap' },
  { keywords: ['zakat', 'sedekah', 'infaq', 'donasi', 'sosial', 'amal'], icon: 'hand-heart' },
  { keywords: ['nikah', 'wedding', 'pasangan'], icon: 'heart' },
  { keywords: ['gaji', 'upah', 'honor', 'salary'], icon: 'briefcase' },
  { keywords: ['toko', 'usaha', 'jualan', 'dagang', 'bisnis', 'omzet', 'penjualan'], icon: 'store' },
  { keywords: ['freelance', 'proyek', 'project', 'remote', 'desain', 'koding'], icon: 'laptop' },
  { keywords: ['emas', 'logam mulia', 'antam', 'perhiasan'], icon: 'gem' },
  { keywords: ['investasi', 'saham', 'reksadana', 'dividen', 'kripto', 'bunga'], icon: 'trending-up' },
  { keywords: ['bonus', 'thr', 'insentif', 'komisi', 'prestasi'], icon: 'award' },
  { keywords: ['hadiah', 'kado', 'cashback', 'angpao', 'giveaway'], icon: 'gift' },
  { keywords: ['refund', 'kembali', 'pengembalian', 'retur'], icon: 'rotate-ccw' },
  { keywords: ['tabung', 'celengan', 'dana darurat'], icon: 'piggy-bank' },
  { keywords: ['tunai', 'cash'], icon: 'banknote' },
  { keywords: ['rupiah', 'idr'], icon: 'logo-rupiah' },
  { keywords: ['koin', 'uang', 'receh', 'kas'], icon: 'coins' },
];

export function suggestIconForCategoryName(name: string, type: 'income' | 'expense' = 'expense'): BuiltinIconKey {
  const lower = name.trim().toLowerCase();
  if (lower) {
    for (const rule of KEYWORD_ICON_RULES) {
      if (rule.keywords.some((kw) => lower.includes(kw))) {
        return rule.icon;
      }
    }
  }
  return type === 'income' ? 'briefcase' : 'shopping-bag';
}

export function suggestIconForWalletName(name: string, type: WalletType = 'bank'): BuiltinIconKey {
  const lower = name.trim().toLowerCase();
  if (lower) {
    const walletLogoRules: Array<{ keywords: string[]; icon: BuiltinIconKey }> = [
      { keywords: ['bca', 'mybca', 'blu'], icon: 'logo-bca' },
      { keywords: ['mandiri', 'livin'], icon: 'logo-mandiri' },
      { keywords: ['bri', 'brimo'], icon: 'logo-bri' },
      { keywords: ['bni', 'wondr'], icon: 'logo-bni' },
      { keywords: ['bsi', 'syariah'], icon: 'logo-bsi' },
      { keywords: ['cimb', 'niaga', 'octo'], icon: 'logo-cimb' },
      { keywords: ['permata'], icon: 'logo-permata' },
      { keywords: ['danamon'], icon: 'logo-danamon' },
      { keywords: ['btn'], icon: 'logo-btn' },
      { keywords: ['ocbc', 'nyala'], icon: 'logo-ocbc' },
      { keywords: ['seabank'], icon: 'logo-seabank' },
      { keywords: ['jago'], icon: 'logo-jago' },
      { keywords: ['jenius', 'btpn'], icon: 'logo-jenius' },
      { keywords: ['neobank', 'bnc'], icon: 'logo-neobank' },
      { keywords: ['superbank'], icon: 'logo-superbank' },
      { keywords: ['krom'], icon: 'logo-krom' },
      { keywords: ['line bank'], icon: 'logo-linebank' },
      { keywords: ['allo'], icon: 'logo-allo' },
      { keywords: ['gopay'], icon: 'logo-gopay' },
      { keywords: ['ovo'], icon: 'logo-ovo' },
      { keywords: ['dana'], icon: 'logo-dana' },
      { keywords: ['shopeepay', 'spay'], icon: 'logo-shopeepay' },
      { keywords: ['linkaja'], icon: 'logo-linkaja' },
      { keywords: ['isaku', 'i.saku'], icon: 'logo-isaku' },
      { keywords: ['astrapay'], icon: 'logo-astrapay' },
      { keywords: ['sakuku'], icon: 'logo-sakuku' },
      { keywords: ['qris'], icon: 'logo-qris' },
      { keywords: ['paypal'], icon: 'logo-paypal' },
      { keywords: ['visa'], icon: 'logo-visa' },
      { keywords: ['mastercard'], icon: 'logo-mastercard' },
      { keywords: ['bibit'], icon: 'logo-bibit' },
      { keywords: ['ajaib'], icon: 'logo-ajaib' },
      { keywords: ['pegadaian'], icon: 'logo-pegadaian' },
      { keywords: ['tunai', 'cash', 'dompet'], icon: 'banknote' },
      { keywords: ['tabung', 'darurat', 'simpan'], icon: 'piggy-bank' },
    ];
    for (const rule of walletLogoRules) {
      if (rule.keywords.some((kw) => lower.includes(kw))) {
        return rule.icon;
      }
    }
  }
  if (type === 'bank') return 'landmark';
  if (type === 'ewallet') return 'smartphone';
  if (type === 'savings') return 'piggy-bank';
  return 'wallet';
}
