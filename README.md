# Wonderous

Ứng dụng khám phá tám kỳ quan thế giới, viết bằng React, TypeScript và [Nitro UI](https://github.com/margelo/nitro-ui) cho iOS và Android. Vuốt ngang để chuyển kỳ quan, vuốt lên để đọc về lịch sử, kiến trúc và vị trí. Từ mỗi kỳ quan, bạn có thể mở thư viện ảnh, tìm hiện vật, xem dòng thời gian và thu thập các hiện vật ẩn. Ứng dụng có nội dung tiếng Anh và tiếng Trung giản thể.

![Trang chủ Vạn Lý Trường Thành, bài viết và bộ sưu tập hiện vật trên iOS](docs/wonderous-preview.jpg)

## Chạy ứng dụng

Cài Bun và bộ công cụ cho nền tảng cần chạy. iOS cần máy Mac Apple Silicon, Xcode 27 và iOS Simulator. Android cần JDK 17, Android SDK 36, NDK 29.0.14206865, CMake 3.22.1, Python 3 và một thiết bị hoặc trình giả lập. Chi tiết có trong [hướng dẫn cài Nitro UI](https://nitro-ui.com/docs/installation).

```sh
bun install
bun run start
```

Trong terminal của Nitro UI, nhấn `i` để chạy iOS hoặc `a` để chạy Android. Để kiểm tra mã và dữ liệu, chạy:

```sh
bun run typecheck
bun test tests
```

Hai lệnh dưới đây tạo bản build để kiểm tra riêng từng nền tảng:

```sh
bun run ios --build-only --release
bun run android --build-only --release --abi arm64-v8a
```

Các bài viết, hình minh họa và chỉ mục tìm kiếm đi kèm ứng dụng. Ảnh thư viện, ảnh và thông tin chi tiết của bảo tàng, bản đồ và video cần kết nối mạng. Ngôn ngữ, kỳ quan đang xem và bộ sưu tập được lưu trên thiết bị. Widget bộ sưu tập trên iOS dùng App Group `group.com.leanhtuan.wonderous.widget` cho ứng dụng và widget khi ký bản cài thiết bị.

## Đối chiếu với bản Flutter

Đã chạy bản Release trên iOS Simulator và Android Emulator, đối chiếu giao diện với ảnh chụp ứng dụng Flutter gốc và kiểm tra luồng tìm hiện vật → mở bộ sưu tập → đóng và mở lại ứng dụng. Bộ kiểm thử so sánh toàn bộ dữ liệu hai ngôn ngữ với danh mục Dart gốc, gồm 192 ảnh, 2.686 mục tra cứu và 24 hiện vật ẩn.

Trong bài viết, bản đồ trực tuyến mở ở mức thu phóng 3. Chạm để xem bản đồ vệ tinh ở mức 17. Khi ngoại tuyến, ứng dụng dùng bản đồ Natural Earth đã đóng gói, với kiểu bản đồ và nhãn địa danh riêng. Google Maps và YouTube dùng trình xem web trong ứng dụng. Chữ, thao tác chuyển màn hình và một số hiệu ứng động có thể khác theo bộ hiển thị native. [Phạm vi kiểm chứng](plans/261202-2114-wonderous-nitro/phase-02-delivery.md).

## Nguồn và giấy phép

- **Ứng dụng gốc** do [gskinner](https://gskinner.com/) phối hợp với đội ngũ Flutter thực hiện. Bố cục, nội dung, bản dịch, dữ liệu và minh họa trong bản chuyển này dựa trên [flutter-wonderous-app tại commit 30ccc36](https://github.com/gskinnerTeam/flutter-wonderous-app/tree/30ccc36a276223ebbb85dbb290d6ff2facf001ed). Bản quyền © 2022 gskinner.com, theo [giấy phép MIT gốc](LICENSE).
- **Công nghệ hiển thị** sử dụng [Nitro UI của Margelo](https://github.com/margelo/nitro-ui), phiên bản 0.3.0, theo [giấy phép MIT](licenses/nitro-ui.txt).
- **Hiện vật** đến từ [The Metropolitan Museum of Art Collection](https://www.metmuseum.org/art/collection). **Ảnh du lịch** thuộc các bộ sưu tập [Unsplash](https://unsplash.com/) mà Wonderous gốc tuyển chọn.
- **Dữ liệu địa lý** cho ảnh bản đồ trong bài viết lấy từ [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/).
- **Phông chữ** Yeseva One, Tenor Sans, Raleway, Cinzel Decorative, B612 Mono và Ma Shan Zheng đi kèm [thông báo bản quyền và giấy phép riêng](src/assets/fonts/licenses).

Bạn có thể trải nghiệm bản Flutter của tác giả tại [wonderous.app](https://wonderous.app).
