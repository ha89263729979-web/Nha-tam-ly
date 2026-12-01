# Tâm lý học · Психология

Ứng dụng Android học tâm lý học bằng tiếng Việt và tiếng Nga. Bản **1.3.0** mở mục **Can thiệp tâm lý** với 8 hướng, 45 tác giả và 278 mục kỹ thuật, công cụ hoặc quy trình. Nội dung được lấy từ hai tuyển tập ôn thi tiếng Việt và tiếng Nga. Các trang hướng, tác giả và kỹ thuật dùng chung đường dẫn giữa hai ngôn ngữ.

Vào **Can thiệp tâm lý → Tác giả và các kỹ thuật tâm lý** để chọn hướng, tác giả và thẻ kỹ thuật. **Tra cứu theo tác giả** tìm theo tên viết bằng chữ Latin hoặc chữ Kirin và mở trực tiếp trang thẻ của tác giả. Các mã nguồn như **[29]** dẫn đến mục tương ứng trong **Tài liệu và nguồn đối chiếu**.

Bản 1.2.4 bổ sung chân dung cho 13 nhà tâm lý học được thêm trong bản 1.2.3. Nguồn ảnh và quyền sử dụng được ghi trong hồ sơ và [MEDIA_CREDITS.md](MEDIA_CREDITS.md).

Phần **Chẩn đoán tâm lý** có 46 hồ sơ cập nhật từ bản 1.2.3 trong ba nhóm **Cảm xúc, tự đánh giá và kiểm soát**, **Động cơ, giá trị và hướng nghiệp** và **Giao tiếp, xung đột và tập thể**. Mỗi hồ sơ có bảy mục, bài luyện, mẫu ghi và nguồn tra cứu. Phần chấm điểm dẫn về bản gốc khi nguồn chỉ mô tả công cụ ở mức danh mục.

Trong **Nhà tâm lý học → Phân tâm học**, chọn một trong tám nhánh trên trục thời gian rồi mở hồ sơ. Mốc trên thẻ là năm của công trình hoặc sự kiện tiêu biểu dùng để sắp thứ tự. Các hồ sơ cập nhật từ bản 1.2.3 có 66 chủ đề lý thuyết và 41 mục nghiên cứu, quan sát hoặc ca lâm sàng. Nút **VI / RU** chuyển ngôn ngữ ngay tại nhánh hoặc hồ sơ đang đọc. Bản tiếng Việt dùng tên tác giả theo cách viết tiếng Anh hoặc phiên âm Latin.

Thư viện học tập được đóng gói trong APK và đọc được ngoại tuyến. Ứng dụng chạy trên Android 8.0 trở lên với Android System WebView được cập nhật.

## Biên dịch bản nâng cấp 1.3.0

Giải nén gói mã nguồn. Với kho đã có bản 1.2.4, tải `app/`, `scripts/`, `version.properties` và `README.md` lên thư mục gốc của nhánh mặc định. Bản này dùng mã phiên bản **8**. Mở **Actions → Signed Android release → Run workflow**. Dùng lại khóa ký và các secrets của bản đang phát hành để Android nhận bản mới là bản nâng cấp. Khi workflow hoàn tất, lấy **TamLyHoc.apk** tại **Releases → Atlas v1.3.0**.

## Tạo APK đã ký trên trang web GitHub

1. Tạo một kho **Public** trên tài khoản GitHub. Giải nén ZIP rồi kéo nội dung bên trong thư mục dự án vào **uploading an existing file** hoặc **Code → Add file → Upload files**. Đưa **app/**, **gradle/**, **.github/**, **.gitignore**, **version.properties** và các tệp còn lại vào thư mục gốc của kho. Commit vào nhánh mặc định, thường tên **main**.
2. Dùng lại khóa ký đã có cho ứng dụng. Với ứng dụng mới, vào **Code → Codespaces → Create codespace** trên nhánh mặc định. Trong trình soạn thảo mở trong trình duyệt, chọn **Terminal → New Terminal** và chạy lệnh dưới đây. Nhập cùng một mật khẩu hai lần khi được hỏi. Tệp khóa và bản Base64 nằm trong **signing/**. Tải tệp **atlas-release.p12** bằng menu **Download** trong Explorer để giữ bản sao riêng tư cùng mật khẩu.

   ~~~bash
   bash scripts/create-signing-key.sh
   ~~~

3. Trong kho GitHub, mở **Settings → Secrets and variables → Actions → New repository secret**, rồi tạo bốn secrets.

   | Secret | Giá trị |
   |---|---|
   | ATLAS_KEYSTORE_B64 | Nội dung tệp **signing/atlas-release.p12.b64**, hoặc Base64 của kho PKCS12 mà bạn dùng. |
   | ATLAS_STORE_PASSWORD | Mật khẩu kho khóa. |
   | ATLAS_KEY_ALIAS | Bí danh của khóa, mặc định từ script là **atlas-release**. |
   | ATLAS_KEY_PASSWORD | Mật khẩu khóa. Với kho PKCS12 tạo bằng script, dùng cùng mật khẩu kho. |

4. Mở **Actions → Signed Android release → Run workflow**, chọn nhánh mặc định rồi bấm **Run workflow** lần nữa. Workflow đọc **VERSION_NAME** trong **version.properties**, biên dịch APK rồi tạo thẻ phát hành theo phiên bản. Workflow cũng nhận thẻ **v*** được đẩy từ Git.
5. Khi lượt chạy hiện **Success**, vào **Releases** và tải **TamLyHoc.apk** từ bản mới. Tệp **update.json** được dùng để kiểm tra bản nâng cấp.

Workflow kiểm tra dữ liệu song ngữ, dựng APK, xác minh chữ ký và tạo SHA-256 từ đúng APK được phát hành. Địa chỉ kho cập nhật được đưa vào bản release từ tên kho GitHub. Kho công khai chỉ cần cho việc tải bản phát hành trên điện thoại. Các secrets ký chỉ được workflow dùng lúc dựng APK.

## Sửa nội dung và phát hành bản tiếp theo

| Việc cần làm | Nơi sửa |
|---|---|
| Sửa nội dung tiếng Việt | **app/src/main/assets/data/vi.json** |
| Sửa nội dung tiếng Nga | **app/src/main/assets/data/ru.json** |
| Thêm hoặc đổi ảnh | **app/src/main/assets/media/** |
| Sửa nhãn giao diện, màn hình hoặc bố cục | **app/src/main/assets/atlas.js**, **atlas.css**, **index.html** |
| Nhập nội dung Chẩn đoán tâm lý | **app/src/main/assets/data/diagnosis-vi.json** và **diagnosis-ru.json** |
| Nhập nội dung Can thiệp tâm lý | **app/src/main/assets/data/interventions-vi.json** và **interventions-ru.json** |
| Đổi phiên bản | **version.properties** |

Mỗi hồ sơ có một `id` ổn định như `jung`. Để thêm người, chép cấu trúc của một hồ sơ có sẵn vào mảng `people` trong cả hai tệp ngôn ngữ và đổi id. Với trường phái có nhánh, thêm id vào `schools[].branches[].people` của nhánh và giữ `schools[].people` theo thứ tự của các nhánh. Mỗi nhánh có `id`, `title`, `description`, `period` và `milestone`. Xếp các nhánh theo năm đầu của `period`.

Trong hồ sơ chi tiết, `theories` và `studies` chứa các mục có `title`, `blocks` và `sources`. Mỗi khối chứa `text` hoặc `table`. Hai tệp ngôn ngữ dùng cùng id, thứ tự mục và cấu trúc bảng. Với hồ sơ chưa có chân dung, đặt `portrait` và `portraitCredit` bằng `null`. Nguồn dùng cặp **[tên hiển thị, URL HTTPS]** hoặc `null` ở vị trí URL cho tài liệu in. Các thẻ định dạng trong văn bản gồm **b**, **i**, **em**, **strong** và **br**.

Trong danh mục Chẩn đoán tâm lý, giữ cùng `id` của mục, nhóm và công cụ trong hai tệp ngôn ngữ. Thêm nội dung vào `profile` của công cụ theo các mục `information`, `procedure`, `materials`, `protocol`, `scoring`, `norms` và `report`. Mỗi mục nhận `text` và `examples` dưới dạng danh sách đoạn văn. Có thể thêm `tables` với `title`, `rows` và `caption` tùy chọn. Hàng đầu của `rows` là tiêu đề cột. Mỗi mục trong `figures` có `image`, `alt` và `caption`. Ghi nguồn trong `sources` với URL HTTPS hoặc dùng `null` cho tài liệu in.

Trong phần Can thiệp tâm lý, các thẻ nằm tại `directions[].authors[].groups[].techniques`. Mỗi thẻ có `id`, `title`, `steps`, `application` và `page`. Dùng `stepStart` nếu danh sách bước bắt đầu từ số khác 1. Dùng chung id và thứ tự mục trong hai bản. Giữ id của các mục đã có để các đường dẫn như `#/interventions/authors/psychodynamic/freud/t01` tiếp tục mở đúng thẻ. Thêm tài liệu vào `sources` với id như `ref-51`, trích dẫn trong `citation` và các cặp nhãn–URL HTTPS trong `links`. Ghi `[51]` trong nội dung để dẫn tới tài liệu đó. Trường `searchNames` của tác giả chứa tên dùng để tra cứu.

~~~bash
python3 scripts/validate_catalog.py
~~~

Tăng **VERSION_CODE** sau mỗi bản phát hành. Chẳng hạn bản **1.1.0** sau **1.0.0** có mã **2** và thẻ **v1.1.0**. Lưu nội dung và **version.properties** vào nhánh mặc định, sau đó bấm **Run workflow**. Workflow so sánh với bản Release trước để kiểm tra mã phiên bản, tên gói và chứng chỉ ký. Dùng cùng kho GitHub và khóa ký cho các bản nâng cấp.

## Cập nhật trên điện thoại

Ứng dụng kiểm tra khi mở và định kỳ khoảng 12 giờ khi có mạng, theo lịch nền của Android. Với Wi-Fi hoặc Ethernet không tính lưu lượng, APK mới được tải tự động. Nút cập nhật cũng cho phép kiểm tra hoặc tải thủ công. Bật thông báo trong hộp cập nhật nếu bạn muốn được báo khi có bản mới.

Trước khi mở trình cài đặt, ứng dụng kiểm tra kích thước, SHA-256, tên gói, mã phiên bản và chứng chỉ của APK so với bản đang cài. Android có thể yêu cầu cấp quyền cài từ nguồn này trong Cài đặt. Sau đó người dùng xác nhận cài đặt trong trình cài đặt hệ thống. Thư viện vẫn đọc được khi mạng hoặc máy chủ phát hành gián đoạn.

- [Cách Android ký và cập nhật ứng dụng](https://developer.android.com/studio/publish/app-signing)
- [Quyền cài từ một nguồn trên Android](https://developer.android.com/reference/android/content/pm/PackageManager#canRequestPackageInstalls())
- [Địa chỉ tài nguyên của GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases)

## Kiểm tra trước khi đẩy lên GitHub

Dùng JDK 17, Android SDK 35 và Build Tools 35.0.0. Từ thư mục gốc, cấu hình **ANDROID_HOME** tới SDK rồi chạy các lệnh dưới đây. Bản debug dùng mã gói riêng để kiểm tra giao diện và thư viện.

~~~bash
bash ./gradlew --no-daemon :app:lintDebug :app:assembleDebug
~~~

Có thể xem giao diện học liệu ở trình duyệt qua máy chủ cục bộ.

~~~bash
python3 -m http.server 8080 --bind 127.0.0.1 --directory app/src/main/assets
~~~

Mở [http://127.0.0.1:8080](http://127.0.0.1:8080). Nguồn ảnh, giấy phép được ghi trong hồ sơ và [MEDIA_CREDITS.md](MEDIA_CREDITS.md).
