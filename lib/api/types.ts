export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

/** Jawaban AI atas pertanyaan tentang satu koperasi (endpoint /tanya). */
export interface TanyaKoperasiResponse {
  koperasi_ref: string;
  nama_koperasi: string | null;
  pertanyaan: string;
  jawaban: string;
  confidence: number | null;
  sumber_data: string[];
  model: string | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  anggota_ref: string;
  koperasi_ref: string;
  nama: string | null;
  status_keanggotaan: string | null;
}

export interface UserProfile {
  pengguna_ref: string;
  anggota_ref: string;
  koperasi_ref: string;
  nik: string;
  nama: string | null;
  kode_wilayah: string | null;
  jenis_kelamin: string | null;
  status_keanggotaan: string | null;
  status_akun: string | null;
  pekerjaan: string | null;
}

export interface PendingSetoranItem {
  barang_masuk_ref: string;
  koperasi_ref: string;
  produk_sample_id: string;
  nama_produk: string | null;
  jumlah_masuk: number;
  status: string;
  tanggal_masuk: string | null;
  anggota_ref: string | null;
  anggota_nama: string | null;
  koperasi_nama: string | null;
  ai_verification_status: string | null;
  komoditas: string | null;
  jumlah_klaim: number | null;
  satuan: string | null;
  visual_count: number | null;
  transcript: string | null;
  gemini_notes: string | null;
  keterangan: Record<string, unknown> | null;
}

export interface ApproveSetoranResponse {
  barang_masuk_ref: string;
  db_status: string;
  inventaris_stok: number;
  message: string;
}

export interface RejectSetoranResponse {
  barang_masuk_ref: string;
  db_status: string;
  message: string;
}

export interface ProfilKoperasi {
  koperasi_ref: string;
  nama_koperasi: string | null;
  status_registrasi: string | null;
  bentuk_koperasi: string | null;
  kategori_usaha: string | null;
  nik_koperasi: string | null;
  alamat_lengkap: string | null;
  kode_pos: string | null;
  koordinat_dibulatkan: string | null;
  modal_awal: number | null;
  sumber_persetujuan: string | null;
  tentang_koperasi: string | null;
  pola_pengelolaan: string | null;
  metode_pengisian: string | null;
  dibuat_pada: string | null;
  diperbarui_pada: string | null;
}

export interface KoperasiWilayah {
  koperasi_ref: string;
  kode_wilayah: string | null;
  provinsi: string | null;
  kab_kota: string | null;
  kecamatan: string | null;
  desa_kelurahan: string | null;
  dibuat_pada: string | null;
  diperbarui_pada: string | null;
}

export interface ProdukSupplyDemand {
  produk_sample_id: string | null;
  nama_produk: string | null;
  unit: string | null;
  stok: number;
  total_masuk: number;
  total_keluar: number;
  surplus: number;
  status: "surplus" | "defisit" | "seimbang";
  is_komoditas_desa: boolean;
  nilai_potensi_desa: number | null;
}

export interface ReferensiKomoditasDesa {
  komoditas_ref: string;
  kode_wilayah: string | null;
  nama_komoditas: string | null;
  luas_area: string | null;
  volume: string | null;
  jumlah_sdm_terlibat: number | null;
  nilai_potensi_desa: number | null;
  dibuat_pada: string | null;
  diperbarui_pada: string | null;
}

export interface SupplyDemandSummary {
  wilayah: KoperasiWilayah[];
  total_produk: number;
  top_surplus: ProdukSupplyDemand[];
  top_demand: ProdukSupplyDemand[];
  komoditas_desa: ReferensiKomoditasDesa[];
}

export interface ProfilKoperasiPublic extends ProfilKoperasi {
  supply_demand: SupplyDemandSummary | null;
}

export interface SupplyDemandKoperasi extends SupplyDemandSummary {
  koperasi: ProfilKoperasi;
}

export interface InventarisProduk {
  inventaris_ref: string;
  produk_sample_id: string | null;
  koperasi_ref: string;
  nama_produk: string | null;
  stok: number | null;
  dibuat_pada: string | null;
  diperbarui_pada: string | null;
  kode_barcode: string | null;
  source: "shared" | "team" | null;
}

export interface BarangMasukProduk {
  barang_masuk_ref: string;
  produk_sample_id: string | null;
  koperasi_ref: string;
  kode_barcode: string | null;
  nama_produk: string | null;
  nama_tampilan: string | null;
  jumlah_masuk: number | null;
  jumlah_tersedia: number | null;
  harga_beli: number | null;
  harga_jual: number | null;
  total_biaya: number | null;
  keterangan: string | null;
  status: string | null;
  tanggal_masuk: string | null;
  dibuat_pada: string | null;
  diperbarui_pada: string | null;
  source: "shared" | "team" | null;
}

export interface AdminSession {
  access_token: string;
  koperasi_ref: string;
  anggota_ref: string;
  nama: string | null;
  status_keanggotaan: string | null;
}

export type DataSource = "shared" | "team" | "both";
