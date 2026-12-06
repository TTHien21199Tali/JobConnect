import Link from 'next/link';
import Button from '@/components/ui/Button';
import WorkerAdLayout from '@/components/layout/WorkerAdLayout';

export default function HomePage() {
  return (
    <div className="flex flex-col">

      {/* Hero Section — full width, không bị bọc */}
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
            Tìm Việc Làm<br />
            <span className="text-orange-400">Nhanh Chóng & Dễ Dàng</span>
          </h1>
          <p className="text-xl text-blue-100 mb-10 leading-relaxed">
            Kết nối hàng nghìn người lao động với nhà tuyển dụng uy tín.<br />
            Đăng ký miễn phí, tìm việc ngay hôm nay!
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/dang-ky?role=worker">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                👷 Tôi tìm việc
              </Button>
            </Link>
            <Link href="/dang-ky?role=employer">
              <Button size="lg" variant="outline" className="w-full sm:w-auto border-white text-white hover:bg-white hover:text-blue-600">
                🏢 Tôi tuyển người
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Phần bên dưới — có quảng cáo 2 bên */}
      <WorkerAdLayout>
        <section className="py-16 px-4 bg-white">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-bold text-center text-gray-800 mb-12">
              Tại sao chọn BUSINESS HUB?
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { icon: '⚡', title: 'Nhanh chóng', desc: 'Đăng ký hồ sơ trong 5 phút, được giới thiệu việc làm ngay' },
                { icon: '🔒', title: 'Uy tín', desc: 'Tất cả nhà tuyển dụng đều được xác minh trước khi đăng tuyển' },
                { icon: '💰', title: 'Miễn phí', desc: 'Hoàn toàn miễn phí cho người lao động' },
              ].map((item) => (
                <div key={item.title} className="text-center p-6 rounded-xl bg-gray-50">
                  <div className="text-5xl mb-4">{item.icon}</div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">{item.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 px-4 bg-blue-50">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-center text-gray-800 mb-12">
              Chỉ 3 bước đơn giản
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { step: '1', title: 'Đăng ký', desc: 'Tạo tài khoản bằng số điện thoại' },
                { step: '2', title: 'Tạo hồ sơ', desc: 'Điền thông tin và kỹ năng của bạn' },
                { step: '3', title: 'Nhận việc', desc: 'Chờ được giới thiệu việc phù hợp' },
              ].map((item) => (
                <div key={item.step} className="text-center">
                  <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                    {item.step}
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">{item.title}</h3>
                  <p className="text-gray-600">{item.desc}</p>
                </div>
              ))}
            </div>
            <div className="text-center mt-10">
              <Link href="/dang-ky">
                <Button size="lg">Bắt đầu ngay →</Button>
              </Link>
            </div>
          </div>
        </section>
      </WorkerAdLayout>

    </div>
  );
}