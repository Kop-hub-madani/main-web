-- ============================================================================
-- TRUCK TRACKING — skema khusus pelacakan truk pengiriman antar koperasi
-- PostgreSQL (mengikuti konvensi main-api: *_ref, dibuat_pada, diperbarui_pada)
--
-- Model data:
--   truk ──< pengiriman ──< posisi_truk_log      (jejak GPS per pengiriman)
--                       └─< riwayat_status_pengiriman
--   koperasi direferensikan lewat koperasi_ref (teks, mis. "KOP-F8A0C206EB72")
--   tanpa FK keras karena tabel koperasi ada di skema/servis lain.
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- Enum status
-- ---------------------------------------------------------------------------
CREATE TYPE status_truk AS ENUM ('tersedia', 'dalam_perjalanan', 'perawatan', 'nonaktif');

CREATE TYPE status_pengiriman AS ENUM (
  'menunggu',    -- dibuat, belum berangkat
  'berangkat',   -- truk mulai jalan
  'di_jalan',    -- update posisi berjalan
  'tiba',        -- sampai koperasi tujuan
  'diterima',    -- dikonfirmasi admin koperasi tujuan
  'dibatalkan'
);

-- Trigger util: isi diperbarui_pada otomatis saat UPDATE.
CREATE OR REPLACE FUNCTION set_diperbarui_pada() RETURNS trigger AS $$
BEGIN
  NEW.diperbarui_pada := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------------
-- 1) truk — armada milik / dipakai koperasi
-- ---------------------------------------------------------------------------
CREATE TABLE truk (
  truk_ref         text PRIMARY KEY DEFAULT ('TRK-' || upper(substr(md5(random()::text), 1, 12))),
  koperasi_ref     text NOT NULL,                 -- koperasi pemilik/pengelola truk
  plat_nomor       text NOT NULL UNIQUE,
  jenis_kendaraan  text,                          -- pickup, engkel, CDD, dst.
  kapasitas_kg     numeric(10,2),
  nama_sopir       text,
  telepon_sopir    text,
  status           status_truk NOT NULL DEFAULT 'tersedia',
  dibuat_pada      timestamptz NOT NULL DEFAULT now(),
  diperbarui_pada  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_truk_koperasi ON truk (koperasi_ref);
CREATE INDEX idx_truk_status   ON truk (status);

CREATE TRIGGER trg_truk_updated
  BEFORE UPDATE ON truk
  FOR EACH ROW EXECUTE FUNCTION set_diperbarui_pada();

-- ---------------------------------------------------------------------------
-- 2) pengiriman — satu perjalanan truk dari koperasi asal ke koperasi tujuan
--    (padanan tabel `shipments` di web app)
-- ---------------------------------------------------------------------------
CREATE TABLE pengiriman (
  pengiriman_ref     text PRIMARY KEY DEFAULT ('KRM-' || upper(substr(md5(random()::text), 1, 12))),
  truk_ref           text REFERENCES truk (truk_ref) ON DELETE SET NULL,
  dari_koperasi_ref  text NOT NULL,
  ke_koperasi_ref    text NOT NULL,
  barang             text NOT NULL,               -- mis. "Beras"
  jumlah             numeric(12,2),
  satuan             text,                        -- kg, karung, dus
  status             status_pengiriman NOT NULL DEFAULT 'menunggu',
  berangkat_pada     timestamptz,
  estimasi_tiba      timestamptz,
  tiba_pada          timestamptz,
  jarak_km           numeric(8,2),
  -- Rute hasil OSRM: {"coords": [[lat,lng], ...], "distanceKm": 12.3}
  rute               jsonb,
  catatan            text,
  dibuat_pada        timestamptz NOT NULL DEFAULT now(),
  diperbarui_pada    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_koperasi_beda CHECK (dari_koperasi_ref <> ke_koperasi_ref)
);

CREATE INDEX idx_pengiriman_truk   ON pengiriman (truk_ref);
CREATE INDEX idx_pengiriman_dari   ON pengiriman (dari_koperasi_ref);
CREATE INDEX idx_pengiriman_ke     ON pengiriman (ke_koperasi_ref);
CREATE INDEX idx_pengiriman_status ON pengiriman (status) WHERE status NOT IN ('diterima', 'dibatalkan');

CREATE TRIGGER trg_pengiriman_updated
  BEFORE UPDATE ON pengiriman
  FOR EACH ROW EXECUTE FUNCTION set_diperbarui_pada();

-- ---------------------------------------------------------------------------
-- 3) posisi_truk_log — jejak GPS (append-only, tabel terpanas)
--    Satu baris tiap ping posisi dari HP sopir / perangkat GPS.
-- ---------------------------------------------------------------------------
CREATE TABLE posisi_truk_log (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  truk_ref        text NOT NULL REFERENCES truk (truk_ref) ON DELETE CASCADE,
  pengiriman_ref  text REFERENCES pengiriman (pengiriman_ref) ON DELETE SET NULL,
  lat             double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng             double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  akurasi_m       real,                           -- akurasi GPS (meter)
  kecepatan_kmj   real,                           -- km/jam
  arah_derajat    real CHECK (arah_derajat IS NULL OR (arah_derajat >= 0 AND arah_derajat < 360)),
  sumber          text NOT NULL DEFAULT 'gps_sopir',  -- gps_sopir | perangkat_gps | simulasi
  dicatat_pada    timestamptz NOT NULL DEFAULT now()
);

-- Query utama: "posisi terakhir truk X" & "jejak pengiriman Y urut waktu".
CREATE INDEX idx_posisi_truk_waktu       ON posisi_truk_log (truk_ref, dicatat_pada DESC);
CREATE INDEX idx_posisi_pengiriman_waktu ON posisi_truk_log (pengiriman_ref, dicatat_pada);

-- ---------------------------------------------------------------------------
-- 4) riwayat_status_pengiriman — audit perubahan status (siapa & kapan)
-- ---------------------------------------------------------------------------
CREATE TABLE riwayat_status_pengiriman (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pengiriman_ref  text NOT NULL REFERENCES pengiriman (pengiriman_ref) ON DELETE CASCADE,
  status_lama     status_pengiriman,
  status_baru     status_pengiriman NOT NULL,
  diubah_oleh     text,                           -- anggota_ref / "sistem"
  keterangan      text,
  dibuat_pada     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_riwayat_pengiriman ON riwayat_status_pengiriman (pengiriman_ref, dibuat_pada);

-- Otomatis catat riwayat tiap status pengiriman berubah.
CREATE OR REPLACE FUNCTION log_status_pengiriman() RETURNS trigger AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO riwayat_status_pengiriman (pengiriman_ref, status_lama, status_baru, diubah_oleh)
    VALUES (NEW.pengiriman_ref, OLD.status, NEW.status, 'sistem');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_pengiriman_status_log
  AFTER UPDATE OF status ON pengiriman
  FOR EACH ROW EXECUTE FUNCTION log_status_pengiriman();

-- ---------------------------------------------------------------------------
-- 5) View: posisi terkini tiap truk (untuk marker truk di peta)
-- ---------------------------------------------------------------------------
CREATE VIEW posisi_truk_terkini AS
SELECT DISTINCT ON (p.truk_ref)
  p.truk_ref,
  t.plat_nomor,
  t.nama_sopir,
  t.status          AS status_truk,
  p.pengiriman_ref,
  p.lat,
  p.lng,
  p.kecepatan_kmj,
  p.arah_derajat,
  p.dicatat_pada
FROM posisi_truk_log p
JOIN truk t ON t.truk_ref = p.truk_ref
ORDER BY p.truk_ref, p.dicatat_pada DESC;

COMMIT;

-- ---------------------------------------------------------------------------
-- Contoh pemakaian
-- ---------------------------------------------------------------------------
-- Ping posisi dari HP sopir (dipanggil tiap beberapa detik):
--   INSERT INTO posisi_truk_log (truk_ref, pengiriman_ref, lat, lng, akurasi_m, kecepatan_kmj, arah_derajat)
--   VALUES ('TRK-XXXX', 'KRM-YYYY', -6.2001, 106.8166, 8.5, 42.0, 135);
--
-- Jejak rute satu pengiriman (untuk polyline di peta):
--   SELECT lat, lng, dicatat_pada FROM posisi_truk_log
--   WHERE pengiriman_ref = 'KRM-YYYY' ORDER BY dicatat_pada;
--
-- Semua truk yang sedang jalan + posisi terakhirnya:
--   SELECT * FROM posisi_truk_terkini WHERE status_truk = 'dalam_perjalanan';
