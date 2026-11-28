USE review_kantin;
GO

/* ============================================================================
   1. Penyesuaian struktur tabel dbo.AUDIT_LOGS
      Memastikan kolom created_at memiliki DEFAULT SYSDATETIME() secara
      idempoten (aman dijalankan berulang kali).
   ============================================================================ */
IF NOT EXISTS (
    SELECT 1
    FROM sys.default_constraints dc
    INNER JOIN sys.columns c
        ON dc.parent_object_id = c.object_id
       AND dc.parent_column_id = c.column_id
    WHERE dc.parent_object_id = OBJECT_ID(N'dbo.AUDIT_LOGS')
      AND c.name = N'created_at'
)
BEGIN
    ALTER TABLE dbo.AUDIT_LOGS
        ADD CONSTRAINT DF_AUDIT_LOGS_created_at
        DEFAULT (SYSDATETIME()) FOR created_at;
    PRINT 'Default constraint DF_AUDIT_LOGS_created_at (SYSDATETIME()) ditambahkan.';
END
ELSE
BEGIN
    PRINT 'Kolom dbo.AUDIT_LOGS.created_at sudah memiliki default constraint.';
END
GO

/* ============================================================================
   2. Trigger Append-Only pada dbo.AUDIT_LOGS
      Menolak seluruh operasi UPDATE dan DELETE pada tabel audit log.
   ============================================================================ */
CREATE OR ALTER TRIGGER dbo.TR_AUDIT_LOGS_AppendOnly
ON dbo.AUDIT_LOGS
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    THROW 50010, 'AUDIT_LOGS bersifat append-only.', 1;
END;
GO

PRINT 'Trigger dbo.TR_AUDIT_LOGS_AppendOnly berhasil dibuat/diperbarui.';
GO

/* ============================================================================
   3. Pembatasan Permission User Database Aplikasi
      User aplikasi hanya diizinkan SELECT dan INSERT pada dbo.AUDIT_LOGS,
      serta secara eksplisit dilarang melakukan UPDATE dan DELETE.
      Sesuaikan nama user [praktikum_user] bila DB_USER pada .env berbeda.
   ============================================================================ */
IF DATABASE_PRINCIPAL_ID(N'praktikum_user') IS NOT NULL
BEGIN
    GRANT SELECT, INSERT ON dbo.AUDIT_LOGS TO [praktikum_user];
    DENY UPDATE, DELETE ON dbo.AUDIT_LOGS TO [praktikum_user];
    PRINT 'Permission append-only diterapkan untuk user [praktikum_user] pada dbo.AUDIT_LOGS.';
END
ELSE
BEGIN
    PRINT 'PERINGATAN: User database [praktikum_user] tidak ditemukan. Sesuaikan nama principal lalu jalankan GRANT/DENY.';
END
GO

/* ============================================================================
   Verifikasi Manual (jalankan terpisah untuk menguji proteksi append-only):
   ----------------------------------------------------------------------------
   -- Harus gagal dengan Msg 50010: AUDIT_LOGS bersifat append-only.
   UPDATE dbo.AUDIT_LOGS SET action = N'TAMPERED' WHERE id = 1;
   DELETE FROM dbo.AUDIT_LOGS WHERE id = 1;
   ============================================================================ */
