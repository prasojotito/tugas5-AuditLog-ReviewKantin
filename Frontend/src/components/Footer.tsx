export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <span aria-hidden="true">🍲</span>
          <strong>Review Kantin Kampus</strong>
          <span className="muted">· Direktori &amp; Ulasan Kuliner Mahasiswa</span>
        </div>
        <span className="muted">
          © {new Date().getFullYear()} Tugas RSI · React 19 &amp; Express Audit Log
        </span>
      </div>
    </footer>
  );
}
