export default function Footer() {
  return (
    <footer className="bg-gray-800 text-white mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

          {/* Thương hiệu */}
          <div>
            <h3 className="text-xl font-bold text-blue-400 mb-3">
              BUSINESS HUB
            </h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Nền tảng kết nối người lao động phổ thông với nhà tuyển dụng uy tín.
            </p>
          </div>

          {/* Liên kết */}
          <div>
            <h4 className="font-semibold mb-3">Liên kết</h4>
            <ul className="space-y-2 text-gray-400 text-sm">
              <li><a href="/viec-lam" className="hover:text-white">Việc làm</a></li>
              <li><a href="/dang-ky" className="hover:text-white">Đăng ký</a></li>
              <li><a href="/dang-nhap" className="hover:text-white">Đăng nhập</a></li>
            </ul>
          </div>

          {/* Liên hệ */}
          <div>
            <h4 className="font-semibold mb-3">Liên hệ</h4>
            <ul className="space-y-2 text-gray-400 text-sm">
              <li>📧 support@ketnoiviec.com</li>
              <li>📞 0335 824 824</li>
              <li>🕐 8:00 - 17:00 (T2 - T7)</li>
            </ul>
          </div>

        </div>

        <div className="border-t border-gray-700 mt-8 pt-6 text-center text-gray-500 text-sm">
          © 2026 Kết Nối Việc. Tất cả quyền được bảo lưu.
        </div>
      </div>
    </footer>
  );
}