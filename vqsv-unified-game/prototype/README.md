# Prototype lát chơi thử 01

## Trạng thái hiện tại (12/2026)

Từ lát chơi thử ban đầu, prototype nay là một game chơi được từ đầu tới cuối. Các mục bên dưới ghi theo thứ tự đã làm; mục này tóm tắt cả game.

- **Cốt truyện:** 5 chương theo kịch bản đã chốt, 96 nhiệm vụ chính và 47 nhiệm vụ phụ (`DANH_SACH_NHIEM_VU.md`), cảnh kết chương và kết thúc, nhật ký và chỉ đường nhiệm vụ.
- **Thế giới:** 75 map: làng biên giới và 2 tiệm, 12 vùng Ryan dựng trên map VQSV5 thật, 35 map atlas (Ryan, Hải Vực, Atlantis, Aethelgard, Mặt Trăng Đỏ và ba vùng ngoài khơi), 25 map đưa vào bằng Tiled (Rừng Rậm Phía Tây, Học viện Boran, 11 map của vùng Thủy Mộc Thôn và 12 map của vùng Bích Thủy Thành lấy từ map VQSV6 thật của bản Liệt Hỏa Rebuild). 108 rương thật của VQSV5: mọi rương của các map VQSV5 mà game dùng đều có chỗ; thêm 21 rương gốc của bản Liệt Hỏa. Lá sen chở Kael qua nước; Thủy Lam Chương cho đi trên nước. Bản đồ khu vực và bản đồ thế giới.
- **Pet:** 102 pet VQSV5 và 100 pet VQSV6 trong một hệ chung (bảng hệ `UNIFY5`): bắt, tiến hóa và dị hóa, ghép, đặc tính, độ trung thành, kỹ năng đặc biệt và sách kỹ năng, Bảo rương, huy hiệu, hạng huấn luyện sư, ba lô và ngân hàng.
- **Trận đấu:** công thức VQSV6 đã giải mã; giữa hai pet VQSV5 dùng thêm luật VQSV5 (khắc hệ, sân đấu, trạng thái, bỏ chạy khi bắt hụt). Hiệu ứng kỹ năng pixelfx, âm thanh hiệu ứng và nhạc nền MIDI gốc (16 bài của VQSV5, VQSV6 và bản Liệt Hỏa Rebuild).
- **Nhân vật:** nhân vật truyện (Lyra, Cha Kael, Thuyền trưởng Drake…) và NPC nhiệm vụ phụ mang hình người dân gốc của VQSV5; hộp thoại có chân dung người đang nói (mặt hội thoại gốc của VQSV5, pet, hoặc nửa người của NPC); phản diện nói trước trận của họ. Vùng Thủy Mộc Thôn có 22 người dân và 8 pet đi dạo, vùng Bích Thủy Thành có 30 người và 11 pet của bản Liệt Hỏa Rebuild, với tên, hình và lời thoại gốc.
- **Khác:** cửa hàng tùy thân và hai tiệm, lưu/tải, chơi trên điện thoại (16:9, joystick), công cụ vẽ map bằng Tiled (đọc được cả map VQSV5 và map VQSV6 Liệt Hỏa Rebuild). 33 bộ test trong `tools/test_*.cjs`.

**Những phần không làm, và lý do:**

- Âm sắc nhạc là tổng hợp trong trình duyệt: game gốc chỉ có tệp MIDI, âm sắc do máy điện thoại phát.
- 3 trong 6 bài của bản VQSV Liệt Hỏa Rebuild (`fix-1`, `fix-2`, `fix-6`) chưa đặt cho map nào: bản đó dùng chúng cho các phòng chưa đưa vào game. Bài 3 phát ở vùng Thủy Mộc Thôn và Bích Thủy Thành, bài 5 ở Sơn Động, đúng theo bảng `media.mid` của bản đó; bài 4 (nhạc trận) đã dùng cho trận với pet VQSV6. Map nào muốn dùng bài khác thì đặt thuộc tính `music` (mục Nhạc nền).
- Kịch bản sự kiện VQSV5 (cốt truyện cũ) không dùng, vì game đi theo cốt truyện mới.
- Phần thưởng nhiệm vụ không có trong game (trang phục, trang bị, danh hiệu có chỉ số…) được thay bằng món gần nhất; nhật ký ghi rõ từng món.
- Kael là hình dựng mới theo kịch bản; Lôi Miêu dùng hình Điện Miêu; ghép map atlas với map VQSV5 theo hình dáng. Đây là lựa chọn của prototype (ghi TRIAL ở từng mục).
- Bộ NPC vẽ lại theo kiểu Kael không dùng: chủ dự án đã chọn giữ hình NPC gốc và chỉ làm nét (mục "NPC trong làng: giữ hình gốc, chỉ làm nét"); bộ đó vẫn nằm trong repo để tham khảo.


## Chạy trên Windows

Có thể mở `index.html` trực tiếp. Dữ liệu map, tileset và roster pet đã được gộp vào `data/bootstrap.js` để trình duyệt không chặn tải JSON khi dùng `file://`.

Hoặc mở PowerShell tại thư mục `prototype`, chạy `node serve.mjs`, rồi vào `http://127.0.0.1:4177`.

Máy chủ chỉ phục vụ file tĩnh từ thư mục prototype và lắng nghe trên loopback. Nếu sửa `opening_map.json`, JSON tileset, `pet_roster_v1.json` hoặc `vqsv5_pet_animations.json`, chạy `python ..\tools\build_prototype_bootstrap.py` để cập nhật bootstrap trước khi mở lại.

## Chơi trên web (HTML)

Game là trang HTML tĩnh, không cần cài gì thêm:

- **Máy chủ thử nhanh:** `cd prototype && node serve.mjs` rồi mở `http://127.0.0.1:4177`.
- **GitHub Pages:** vào *Settings → Pages → Build and deployment → Deploy from a branch*, chọn nhánh (ví dụ `main` sau khi gộp, hoặc đúng nhánh đang làm) và thư mục `/ (root)`. Trang gốc `index.html` của repo tự chuyển tới `vqsv-unified-game/prototype/index.html`, địa chỉ có dạng `https://<tên-tài-khoản>.github.io/VQSV/`. Toàn bộ đường dẫn là tương đối nên chạy được ở thư mục con; tiến trình và túi đồ lưu ở trình duyệt của từng người chơi.
- **Điện thoại và máy tính bảng:** trên màn hình cảm ứng (hoặc cửa sổ hẹp) có bàn phím cảm ứng ngay dưới khung game: bốn nút mũi tên để đi và nút **E** để nói chuyện/tương tác. Các menu trận đấu, cửa hàng, sổ pet và túi đồ đều bấm được bằng tay.

## Điều khiển

- `WASD` hoặc phím mũi tên: đi lại.
- `E` hoặc `Enter`: nói chuyện / theo dấu vết / tiếp tục thoại.
- `N`: bật/tắt âm thanh hiệu ứng; `H`: bật/tắt nhạc nền (âm lượng chỉnh trong Menu > Hệ thống).
- `J` hoặc nút **Nhật ký nhiệm vụ**: xem các bước của nhiệm vụ chính và mục tiêu tiếp theo; dấu `!` trên người gác làng chỉ nhiệm vụ mở đầu.
- `M` hoặc nút **Bản đồ thế giới**: xem tranh tổng thể và danh sách các vùng/địa điểm theo truyện. Bản đồ thế giới có 15 vùng đi được. Dùng **Phóng to bản đồ** rồi cuộn ngang hoặc dọc để xem các vùng ở rìa. Sau khi nói chuyện với người gác làng, đi qua vườn và cầu gỗ ở phía nam làng, rồi bấm **Tương tác** tại lối sang **Hoang Mạc Xích Diễm**. Tuyến này nối 29 cảnh qua 10 vùng tới **Mặt Trăng Đỏ**. 29 cảnh dùng 29 bố cục và lưới va chạm VQSV5. Nhấn M để xem các cổng và chọn Chỉ đường. Có 8 lối tắt hai chiều, chẳng hạn từ Hoang Mạc Xích Diễm đến Hỏa Sơn Bất Diệt. TRIAL: cách ghép địa danh, bảng màu và vị trí cổng do prototype thiết kế. Bản lưu từ bố cục cũ đưa Kael về lối vào cùng địa danh. Chọn địa điểm trong tab **Thế giới** để xem tranh và bấm **Xem lối đi** để tìm cổng gần nhất dẫn tới đó. Tuyến mới phục vụ khám phá phong cảnh.
- **Phía nam làng biên giới (TRIAL):** map làng dài 56 ô. Đi bộ từ đoạn đường đất cạnh giếng qua vườn, cầu gỗ và đường vòng ở bờ nam để tới cổng Hoang Mạc Xích Diễm. Kael di chuyển liên tục trên cùng map. Dữ liệu dùng chung cho va chạm và ảnh nằm trong `data/village_south.json`. Chạy `python tools/render_village_south.py` để dựng nền và ảnh bản đồ khu vực.
- **Ba vùng ngoài khơi (TRIAL):** Cao nguyên Ngọc Lục nối Rừng Rậm Phong Lôi với Đèo băng, Quần đảo San Hô Hồng nối Bến cảng Ryan với Hải Vực Vô Tận, Bán đảo Đồng Đỏ nối Hoang Mạc Xích Diễm với Hẻm núi cát đỏ. Mỗi vùng có hai bản đồ pixel gốc mới, kích thước 76–84 × 60–66 ô, với đường vòng, sân rộng, cầu và cổng hai chiều. Dữ liệu nằm trong `data/atlas_expansion.json`. Chạy `python tools/render_atlas_expansion.py` để dựng ảnh.
- Sau khi nói chuyện với người gác làng, đi tới lối phía đông và nhấn `E`: làng nối với rừng, rừng nối với Suối Sấm; nhấn `E` ở lối vào để quay lại. Suối Sấm là địa điểm thiết kế thử, không phải địa danh đã xác nhận trong kịch bản. Nước chặn đường và có cầu bắc qua.
- Nhiệm vụ phụ thử **Thảo dược cho Lôi Miêu**: trước khi kết thúc trận truyện, nói chuyện hết với người chăm sóc pet để nhận, tìm 3 khóm phát sáng quanh làng, rồi trở lại nói chuyện để hoàn thành. Nhật ký và bản lưu ghi lại tiến độ; phần thưởng thử nghiệm: 300 kim tiền, 1 huy hiệu và 2 Bánh Sandwich (nhận một lần). Đây là nhiệm vụ thử mới lấy cảm hứng từ chăm sóc pet, không phải MQ004 hoàn chỉnh trong bảng nhiệm vụ.
- Trong trận, `1`: kỹ năng hệ của pet đang ra trận; `2`: thủ; `3`: đòn thường; `4`: đổi pet. Chọn **Chiến đấu** để mở bảng. **Trận dùng công thức VQSV6 đã giải mã** (xem `PET_ROSTER_CATALOG.md`): chỉ số theo cấp và hạng, sát thương = Công − Thủ nhân sức mạnh kỹ năng, chí mạng 5% + Tốc/2, khắc hệ ×3 / ×0,6, bên Tốc cao hơn đánh trước. Lôi Miêu dùng record Điện Miêu (cấp 5: HP 115, Công 26, Thủ 15, Tốc 5) với Điện giật 45 lần; Điện Miêu chưa được xác nhận là Lôi Miêu trong truyện. Đối thủ dùng record Tà Vân Khuyển Thần (hệ Hỏa) ở cấp 3. **Giá trị thử nghiệm:** cấp 5 của đội và cấp 3 của đối thủ, Vồ nhanh/Đòn thường 70% không giới hạn, Phòng thủ nhận 40% sát thương, thuốc hồi 30% HP.
- Các mục lệnh tham khảo bản mẫu: **Đạo cụ** mở túi đạo cụ hồi phục (xem mục Cửa hàng); **Sủng vật** (phím `4`) mở bảng đội hình để đổi pet, kèm nút xem sổ pet; **Thương điếm** mở cửa hàng (giá gấp đôi trong trận); **Rút khỏi trận** quay về bản đồ và có thể bắt đầu lại trận. **Bắt pet** chưa khả dụng trong trận truyện.
- **Cửa hàng, ví và đạo cụ** (bảng 3 và 4 của `db.mid`, luật từ `game/k.java`, `game/j.java`, `game/i.java`): nhấn `B` hoặc nút **Thương điếm** ở làng biên giới để mua/bán; trong trận nút **Thương điếm** mở cùng cửa hàng với giá gấp đôi và không bán lại được. Hai loại tiền: **kim tiền** và **huy hiệu** (mỗi món dùng đúng loại tiền của nó, ví dụ Phong ấn cầu 50 kim tiền, Tất Trung Cầu 2 huy hiệu, Tinh Nguyên Thạch 1000 kim tiền, Hồn Tinh Thạch 2 huy hiệu). Bán lại được nửa giá bằng chính loại tiền đó (chỉ đạo cụ và cầu). Hàng có 4 loại cầu, 9 đạo cụ hồi phục, Tị quái hàn và 5 loại đá tiến hóa. Quà khởi đầu theo game gốc: 2000 kim tiền, 2 huy hiệu, 5 Phong ấn cầu, 5 Bánh Sandwich, 2 Sinh mệnh thạch (thêm 2 Cao cấp cầu là phần thử nghiệm). **Đạo cụ trong trận** (phím nút **Đạo cụ**, chọn món rồi chọn pet, mất một lượt): Bánh Sandwich/Chocolate hồi HP (50% + 50 / 100%), Năng lượng Thạch/Tụ Năng Thạch hồi số lần dùng kỹ năng (25 / 45), Khôi phục tề/Siêu năng tề hồi cả hai, Vạn năng dược xóa trạng thái bất lợi, Sinh mệnh thạch/Linh Hồn Thạch hồi sinh pet kiệt sức (50% + 50 / 100% HP kèm số lần kỹ năng). Quấn Quanh cấm dùng đạo cụ. Tị quái hàn (Túi đồ, phím `I`, nút **Dùng**): 500 bước không gặp pet hoang dã. Không còn thuốc thử và không còn tự bổ sung cầu khi về làng. **Thử nghiệm:** game gốc không cho kim tiền từ trận đấu (chỉ từ nhiệm vụ và đồng xu trên map), nên prototype cho 15 kim tiền mỗi cấp pet hoang dã (cộng ngẫu nhiên tới 5 mỗi cấp) khi thắng hoặc bắt, 200 kim tiền cho lần thắng cốt truyện đầu tiên, và phần thưởng nhiệm vụ Thảo dược (300 kim tiền, 1 huy hiệu, 2 Bánh Sandwich); các phần thưởng cốt truyện/nhiệm vụ chỉ nhận một lần cho mỗi bản lưu trình duyệt. Mỗi loại đồ giữ tối đa 99. **Chưa làm:** Chìa khóa vàng, Gia tốc dược (ấp trứng) và cửa hàng cao cấp giá ×1,5 của game gốc. Ví lưu ở `vqsv-unified-wallet-v1`, túi ở `vqsv-unified-bag-v1`.
- **Các vùng pet hoang dã cấp cao:** từ **Suối Sấm** đi tiếp về phía đông (lối ở mép phải mỗi map) qua 6 vùng, mỗi vùng dùng các khu `petArea.mid` riêng của VQSV6 (không khu nào dùng lại): **Hồ Sương Mù** (cấp 8–14, có cầu bắc qua nước: đứng trên cầu gặp pet nước), **Đồng Cỏ Lộng Gió** (13–19), **Cao Nguyên Đá** (19–25), **Hẻm Núi Đá** (24–32), **Bãi Tro Núi Lửa** (31–36) và **Dải Mây Cao** (35–46). Dải cấp, danh sách pet và hạng của từng khu lấy nguyên từ dữ liệu gốc; pet hoang dã cấp cao có số ô kỹ năng theo cấp (cấp 40 trở lên có 5 kỹ năng) và đưa ra nhiều đá tiến hóa cao cấp hơn khi bị đánh bại (xem bảng rơi thử nghiệm). Khi vào vùng mới thanh trạng thái và mục tiêu ghi dải cấp pet hoang dã. **Giới hạn:** hình ảnh các vùng là bản tạm dựng từ hai bộ tile đã có (đổi nền, đá, cây và sắc màu) vì bản đồ nguồn của các khu này chưa giải mã; dữ liệu nguồn chỉ có pet hoang dã tới cấp 46; về sau các map atlas có bảng pet thiết kế tới cấp 67 (xem mục Cân bằng). Chạy `python tools/design_wild_maps.py` rồi `python tools/build_prototype_bootstrap.py` để dựng lại các map.
- **Bắt pet hoang dã:** sau khi nói chuyện với người gác làng, đi trong **Rừng Rậm Phong Lôi** hoặc **Suối Sấm** sẽ ngẫu nhiên gặp pet hoang dã. Danh sách pet, dải cấp và hạng lấy từ `petArea.mid` của VQSV6: rừng dùng khu 1-1 và 1-2 (cấp 5), suối dùng khu 1-3 và 1-4 (cấp 5–7, có Điện Miêu hạng 2). Trong trận chọn **Bắt pet** (phím `5`) rồi chọn cầu; bảng hiện tỉ lệ bắt theo công thức gốc (HP ≤15% → 85, ≤50% → 45, còn lại 20; nhân hệ số cầu Phong ấn 100% / Cao cấp 140% và hạng pet 110/100/95/80/70%; pet cấp ≥ 20 bị giới hạn). Ném cầu mất một lượt. Bắt được thì pet vào sổ (bộ lọc **Pet đã bắt**), tự vào đội nếu còn chỗ và khi ra trận dùng đúng cấp, hạng đã bắt. Trận cốt truyện không cho bắt. **Giá trị thử nghiệm:** việc gán khu nguồn cho map prototype, tỉ lệ gặp 1/14 mỗi bước sau 6 bước an toàn, Cầu mua ở Thương điếm (xem mục Cửa hàng); túi đồ và danh sách pet đã bắt lưu trên trình duyệt (`vqsv-unified-bag-v1`, `vqsv-unified-caught-pets-v1`). Tất Trung Cầu (100%) và Đại sư cầu (hệ số 200%) cũng dùng được khi đang có.
- **Kinh nghiệm và lên cấp** (công thức VQSV6 gốc): thắng trận (cả trận cốt truyện lẫn hoang dã) thì mỗi pet đã ra trận chia nhau kinh nghiệm = (2 × cấp đối thủ² + 50) × hệ số hạng đối thủ (10/11/12/13/15) / 10 + 400, chia số pet tham gia rồi nhân thưởng nhóm (10/12/13/14/15/16 phần 10) và hệ số chênh cấp (thấp hơn đối thủ 105%, bằng hoặc hơn 1 cấp 100%, hơn 2–5 cấp 80/60/40/20%, hơn từ 6 cấp 5%). Lên cấp L cần 15 × L² − 200 KN, **tối đa cấp 70** (game gốc VQSV6 dừng ở 50; game hợp nhất nâng lên 70 và dùng tiếp cùng công thức KN và chỉ số cho cấp 51–70); chỉ số tính lại theo cấp mới. Thanh vàng dưới HP là KN; bảng Sủng vật hiện cấp và KN. Tiến độ lưu riêng trên trình duyệt (`vqsv-unified-pet-progress-v1`) và không bị xóa khi **Chơi lại**. **Học kỹ năng** (luật VQSV6 gốc): pet có tối đa min(5, cấp/10 + 1) ô kỹ năng (cấp 5: 1, cấp 10: 2, 20: 3, 30: 4, 40 trở lên: 5). Sau khi thắng trận, pet nào đã ra trận mà còn ô trống thì hiện bảng **"Có thể học tập kỹ năng mới"** với các kỹ năng cùng hệ đã mở khóa theo bậc cấp (5/10/20/30/40) và đường học riêng của từng loài; chọn một kỹ năng hoặc **Để sau** (lần thắng sau sẽ hỏi lại). Kỹ năng đã học lưu trong tiến độ pet và hiện thành các nút thêm trong bảng **Chiến đấu**. Pet hoang dã mang kỹ năng ngẫu nhiên theo đúng luật gốc (chỉ kỹ năng đầu tới cấp 9, sau đó bốc ngẫu nhiên đủ số ô) và đối thủ chọn ngẫu nhiên kỹ năng gây sát thương còn lượt; bắt được thì pet giữ các kỹ năng đó. **Quên và thay kỹ năng** (thiết kế của game hợp nhất: mã nguồn VQSV6 chỉ thêm kỹ năng chứ không có cách bỏ): trong Sổ pet, chi tiết của pet bạn đang có hiện khung **Kỹ năng** cho từng cá thể (pet của Kael, pet trong đội, pet đã bắt). Nút **Quên** bỏ một kỹ năng (miễn phí, pet luôn giữ ít nhất một kỹ năng); danh sách **Có thể học** gồm các kỹ năng cùng hệ đã mở khóa theo cấp và đường học của loài (đúng luật học ở trên), còn ô trống thì bấm **Học**, đã đủ ô thì bấm **Thay…** rồi chọn kỹ năng bị thay (kỹ năng mới giữ nguyên vị trí ô). Không đổi được kỹ năng trong trận. Kỹ năng đã quên có thể học lại bất cứ lúc nào khi còn đủ điều kiện.
- **Hiệu ứng kỹ năng** (bảng 6 và 7 của `db.mid`): kỹ năng có cột 6 = 1 tự tạo trạng thái có lợi (▲, bảng 6), cột 6 = 2 gây trạng thái bất lợi lên đối thủ (▼, bảng 7); số hiệp lấy từ bảng; mỗi bên tối đa 3 trạng thái; nhãn hiện cạnh bảng HP kèm số hiệp còn lại. Chỉ 6 kỹ năng có tỉ lệ kích hoạt (Diễm kích 10%, Liệt diễm phong bạo 20%, hai Bão cát 25%, Lôi thiểm và Chùm sấm sét 10%); các kỹ năng còn lại luôn gây hiệu ứng. Theo code gốc: Gieo Hạt (đốt cháy) trừ sát thương gốc / tham số mỗi hiệp; Thực Loại nổ sát thương gốc × tham số% ở hiệp cuối; Chậm Chạp/Phòng Ngự giảm Tốc/Thủ theo %; Nhụt Chí giảm sát thương gây ra; Súc Lực, Phá Phủ, Kinh Cức, Phòng ngự, Linh Xảo, Hỏa Thạch, Man Lực đổi Thủ/Tốc/Công; Điện áp +30% sát thương và tốn gấp đôi lượt kỹ năng; Khôi phục và Thạch Hóa hồi máu mỗi hiệp; Thạch Hóa/Thạch Phu giải trạng thái bất lợi (Thạch Phu còn miễn nhiễm); Vô hình, Kinh Cức dội sát thương; Kiên nhẫn 50% giảm nửa sát thương nhận; Thâu Thủ cướp trạng thái có lợi; Gia Tốc đánh 2 lần. Quấn Quanh cấm dùng đạo cụ, đổi pet và chạy trốn; Hỗn Loạn cấm đổi pet (theo mô tả). Pet hoang dã có trạng thái Phá Phủ / Kinh Cức / Man Lực dễ bắt hơn ×1,1 / ×1,2 / ×1,2 như code gốc. **Thử nghiệm (không tìm thấy đoạn xử lý riêng trong mã dịch ngược, làm theo mô tả):** Mê Muội mất lượt, Tê Liệt 50% mất lượt, Quỷ Mị dội ngược 40% đòn tấn công của pet bị ảnh hưởng. Kỹ năng không gây sát thương giờ dùng được để tạo hiệu ứng.
- `P` hoặc nút **Mở sổ pet**: xem và tìm pet hai game; chọn pet VQSV5 để xem các chuỗi hoạt ảnh. Đóng bằng nút × hoặc Escape.
- **Sổ kỹ năng gốc**: tra 49 tên kỹ năng VQSV5 và 70 kỹ năng VQSV6; chọn một trong 32 chuỗi hiệu ứng VQSV5 đã ghép khung để xem. Liên hệ giữa kỹ năng và hiệu ứng chưa xác minh, chưa đưa vào trận.
- Trong sổ, chọn pet rồi bấm **Gom vào bộ sưu tập**; dùng bộ lọc **Pet đã gom** để xem chung pet của hai game. Bấm lại để bỏ. Danh sách lưu trong trình duyệt hiện tại nếu localStorage khả dụng; không đồng bộ giữa máy hoặc trình duyệt.
- **Đội hình thử:** trong sổ, chọn pet rồi bấm **Đưa vào đội** (tối đa 2 pet dự bị; Lôi Miêu luôn là pet chính, nên hình tham khảo Điện Miêu không thêm được). Đội được chụp lại khi bắt đầu trận. Trong trận, mở **Sủng vật** để đổi pet: đổi chủ động mất một lượt, còn khi pet đang ra trận kiệt sức thì bắt buộc chọn pet khác và không mất lượt; chỉ thua khi cả đội kiệt sức. Pet VQSV6 dự bị dùng chỉ số và kỹ năng hệ đầu tiên theo dữ liệu gốc ở cấp 5; pet VQSV5 dùng chỉ số giải mã từ `vqsv5.jar` (xem mục Chỉ số VQSV5). Sổ pet hiện bảng HP/Công/Thủ/Tốc ở cấp 5 và 30 cùng danh sách kỹ năng hệ cho từng pet VQSV6. Pet VQSV6 hiện bằng ảnh gốc; pet VQSV5 chạy chuỗi hoạt ảnh nguồn thứ nhất khi đứng và chuỗi thứ hai khi tấn công. Việc chuỗi nào là đứng hay đánh chưa được xác minh, đây chỉ là lựa chọn trình bày. Danh sách đội lưu riêng trên trình duyệt (`vqsv-unified-pet-team-v1`).
- **Vật phẩm mang theo** (bảng 3 dòng 0–11 của `db.mid`, luật từ `game/i.java` và `game/a.java`): mỗi pet cầm tối đa một món. Mua ở Thương điếm (5 huy hiệu mỗi món; huy hiệu thử nghiệm: 2 đầu game, +1 nhiệm vụ Thảo dược, +1 mỗi lần đến một vùng pet hoang dã mới lần đầu), rồi mở **Sổ pet**, chọn pet bạn có và dùng khung **Vật phẩm mang theo** để **Mang / Đổi / Gỡ** (không đổi được trong trận; món đang đeo không còn nằm trong túi; tiến hóa giữ nguyên món đang cầm). 12 món: *Mạn Đà La Thạch* (HP ≤ 30% thì Công +100%), *Hồng Sắc Hải Loa* (Công +10%), *Quy Xác Toái Phiến* (Thủ +15%), *Ô Nha Uế* (trạng thái bất lợi lên pet chỉ trúng với 80% xác suất), *Viễn Cổ Long Cốt* (bạo kích +10 điểm), *Mật Phong Sào* (kinh nghiệm +20%), *Ký Cư Giải Xác* (pet còn sống đang mang món này nhận phần kinh nghiệm dù không ra trận), *Linh Trùng Thi Hài* (luôn ra đòn trước), *Hấp Huyết Đằng Mạn* (đòn gây sát thương có 10% hồi 20% lượng sát thương), *Cá Thờn Bơn* (đòn luôn trúng), *Cảm Lãm Chi Diệp* (đối thủ không bị đánh xuống dưới 10 HP, dùng khi bắt pet), *Sủng vật lôi đạt* (tỉ lệ bắt +20%). Bản gốc nhân dấu hiệu "luôn trúng" (-1) với hệ số của Ô Nha Uế nên gần như chặn mọi trạng thái; prototype hiểu "luôn trúng" là 100% rồi nhân 80%.
- **Đánh trượt theo chênh lệch cấp** (luật gốc trong `game/a.java`, mới thêm): tỉ lệ trượt = 2 × (cấp đối thủ − cấp người đánh)%, từ 0 đến 20%. Trạng thái **Mục** coi người đánh thấp hơn một số cấp bằng tham số của kỹ năng (thay cho cách tính thử nghiệm cũ); Cá Thờn Bơn bỏ tỉ lệ trượt. Vì vậy đánh pet hoang dã cao cấp hơn nhiều sẽ trượt tới 20%.
- **Chỉ số pet VQSV5** (giải mã từ `vqsv5.jar`, `tools/decode_vqsv5_pet_stats.py`): mỗi pet VQSV5 có 15 số trong `data.d`; HP, kỹ năng (SP), linh hoạt, công và thủ tính theo cấp bằng `gốc + hệ số × cấp / 10`, hệ (Thực Vật, Kim Loại, Phi Hành, Mãnh Thú, Hải Dương; 2 pet boss không có hệ), hạng 1–5, và kỹ năng hệ tự học ở cấp 7/14/21/28/35. Sổ pet hiện hệ, hạng, bảng chỉ số gốc cấp 5/30 và các mốc học kỹ năng cho từng pet VQSV5. **Trong trận** pet VQSV5 ra trận với chỉ số quy đổi: hai game dùng công thức sát thương khác nhau (VQSV5 nhân tỉ lệ, VQSV6 lấy Công trừ Thủ) và quy mô lệch nhau theo cấp, nên game hợp nhất nhân mỗi chỉ số của pet VQSV5 với tỉ lệ (trung bình pet VQSV6) / (trung bình pet VQSV5) ở cùng cấp. Pet VQSV5 trung bình ngang pet VQSV6 trung bình, pet mạnh yếu hơn trong VQSV5 vẫn mạnh yếu hơn như vậy. Kỹ năng hệ có sức mạnh = sức mạnh gốc / 15 (kỹ năng bậc 1 = 100%), số lần dùng mỗi kỹ năng = SP / chi phí gốc; đòn thường dùng sức mạnh của "Công Kích thông dụng" (53%). Pet VQSV5 nhận kinh nghiệm theo cùng công thức và lên cấp thì tự học kỹ năng mới. **Thử nghiệm:** phép quy đổi, số lần dùng và kinh nghiệm dùng công thức VQSV6. **Chưa làm:** đặc tính ngẫu nhiên (13 loại, ví dụ ±15% HP), kỹ năng đặc biệt số 26–48, và lợi thế hệ giữa hệ VQSV5 và hệ VQSV6.
- **Tiến hóa và dị hóa pet VQSV5** (giải mã từ `ak.E()`, `ak.d()`, `ak.b()` của `vqsv5.jar`): 46 pet có dạng tiếp theo, 4 pet có thêm dạng dị hóa. Điều kiện: cấp tối thiểu theo **hạng** (hạng 1 cần cấp 15, hạng 2 cần 25, hạng 3 cần 30, hạng 4 trở lên không yêu cầu cấp); đủ **nguyên liệu** ghi trong dữ liệu của loài (1–2 loại, 1–3 cái mỗi loại, bị tiêu hao); và cá thể còn **lượt tiến hóa** (mỗi cá thể có bộ đếm, khởi đầu bằng số trong dữ liệu loài, giảm 1 mỗi lần tiến hóa và về 0 sau khi dị hóa). Dị hóa cần đúng nguyên liệu như tiến hóa thường cộng thêm 1 **Dị hoá tài liệu** và thay thế tiến hóa thường. Pet giữ cấp và kinh nghiệm, nhận chỉ số của dạng mới (hồi đầy HP). Dùng nút **Tiến hóa / Dị hóa** trong Sổ pet như pet VQSV6. Nguyên liệu 16–25 mua ở **Thương điếm** bằng kim tiền (500 hoặc 1000, đúng `shop.d` của VQSV5, ghi nhãn "VQSV5"); nguyên liệu 26–30 và Dị hoá tài liệu **không bán** trong game gốc nên prototype cho rơi thử nghiệm khi thắng hoặc bắt pet hoang dã cấp cao (5% mỗi món từ cấp 25, Dị hoá tài liệu 4% từ cấp 15). Các phép kiểm tra chéo của bộ giải mã: đích tiến hóa trùng đúng với các pet mà bảng nguồn gốc ghi "tiến hóa", đích dị hóa trùng với "dị hóa", cùng hệ và hạng +1, và số lần tiến hóa khởi đầu của cả 52 dạng gốc bằng độ dài chuỗi. Mỗi loài vẫn chỉ giữ một cá thể nên không tiến hóa được nếu đã có sẵn dạng đích.
- **Tiến hóa và dị hóa** (luật VQSV6 gốc, 38 pet): chọn pet trong sổ, nếu bạn có cá thể đó (pet của Kael, pet trong đội hoặc pet đã bắt) thì chi tiết hiện nút **Tiến hóa** / **Dị hóa**. Điều kiện: cấp đủ theo loại dạng đích (tiến hóa 12 hoặc 30, dị hóa 5) và đủ nguyên liệu (Tinh Nguyên Thạch, Thiên Giới Tinh Thạch, Thiên Địa Thần Thạch, Hồn Tinh Thạch, Quỷ Thần Tinh Thạch) theo từng pet; nguyên liệu bị tiêu hao. Pet sang dạng mới giữ cấp, kinh nghiệm và kỹ năng, chỉ số tính lại theo dạng mới, hạng giữ nguyên nếu không thấp hơn hạng mặc định của dạng mới. Lôi Miêu vẫn giữ tên Lôi Miêu nhưng dùng hình và chỉ số của dạng mới (Điện Miêu → Thiểm Điện Miêu theo dữ liệu nguồn; dạng Cực Lôi Hoàng Hổ của truyện chưa có liên kết nguồn nên chưa dùng). Bộ lọc **Nguyên liệu gốc** vẫn dùng để tra cứu pet theo nguyên liệu; nút **Xem** mở pet ở dạng tiếp theo. Không tiến hóa được trong trận. **Giới hạn prototype:** mỗi loài chỉ giữ một cá thể nên nếu đã có sẵn dạng đích thì phải xử lý trước. **Thử nghiệm:** game gốc không có đoạn nào nói cách kiếm nguyên liệu, nên prototype tặng sẵn 2 Tinh Nguyên Thạch + 1 Hồn Tinh Thạch và cho nguyên liệu rơi khi thắng hoặc bắt pet hoang dã (Tinh Nguyên Thạch 25%, Hồn Tinh Thạch 12%, cao cấp hơn nếu pet hoang dã cấp cao). Túi nguyên liệu lưu trên trình duyệt (`vqsv-unified-stones-v1`) và hiện ở cột bên phải.
- `R` hoặc nút bên cạnh: chơi lại.
- **Lưu / Tải lại**: lưu vị trí Kael, hướng nhìn và mốc truyện trên trình duyệt hiện tại; lưu khi đang ở map, đã đứng yên hoặc sau cảnh kết. Không lưu giữa trận hay giữa hội thoại. **Chơi lại** không xóa bản lưu; lưu lần tiếp theo sẽ thay bản lưu trước. Bản lưu không tự đồng bộ sang máy hoặc trình duyệt khác; bộ sưu tập pet được lưu riêng.

## Nội dung có trong bản thử

- Ba map 24×18 ô được dựng từ tile VQSV5, kết hợp tileset làng `00` và địa hình `04`; mặt nước và cầu là đồ họa thử dựng bằng canvas. Về sau mọi vùng đều có nhiệm vụ truyện (mục Nhiệm vụ chính).
- Hai căn nhà được ghép từ hai nửa sprite lật gương như cách map VQSV5 đặt chúng; bỏ các mảnh vách đá đơn lẻ ở viền khiến cảnh trông như texture bị cắt.
- Khu mở đầu được bố trí lại thành làng biên giới trước biến cố: hai ngôi nhà có sân và đường ra trục làng, lối riêng tới các NPC, rừng thông và cây lá rộng; thêm bảng tin và cây cảnh từ VQSV5. Mái nhà và tán cây được ghép đủ các mảnh nguồn. Đây là diễn giải từ kịch bản, chưa thể hiện cảnh làng bị thiêu rụi sau đó. Bản xem tĩnh ở `asset_review/opening_map_redesign.png`.
- NPC, đoạn thoại mở đầu, điểm dấu vết Trăng Huyết, trận pet lượt đơn giản và cảnh la bàn thức tỉnh.
- Làng có thêm người chăm sóc pet, dân làng và người đi rừng; đứng cạnh và nhấn E để nói chuyện. Hình được chọn từ VQSV5, còn vai trò và lời thoại là nội dung mới của prototype; chưa xác nhận danh tính NPC gốc.
- Trận mở đầu có nền bìa rừng, bảng máu có số, bộ đếm lượt và hàng sáu nhóm lệnh bên dưới theo bố cục giao diện mẫu. Chỉ số và sức mạnh hiện vẫn là giá trị thử nghiệm.
- Bảng mục tiêu đổi theo hội thoại, trận và kết quả; phím tương tác và phím đánh không tự lặp khi giữ để tránh bỏ qua hội thoại hoặc thực hiện nhiều lượt ngoài ý muốn.
- Tắt nội suy ảnh để giữ cạnh pixel; map vẽ nền, đồ vật sau/trước nhân vật theo thứ tự chiều sâu và tránh cắt tile từ atlas không được nạp.
- Kael dùng bộ sprite pixel mới dựa trên hình cũ và tham chiếu NPC VQSV5, với tóc đen, áo xanh, khăn đỏ và la bàn; có 4 hướng và 4 tư thế mỗi hướng. Nhân vật đi liên tục khoảng 220 ms/ô, nhịp chân theo quãng đường. Các khung được cắt và căn riêng theo bộ ảnh mới; NPC/pet có nhịp idle.
- Hình dùng thử được sao chép vào `assets/`; nguồn và độ chắc chắn ghi tại `assets/provenance.json`. `data/pet_roster_v1.json` chứa 102 dòng VQSV5 và 100 dòng VQSV6 với ID riêng theo từng game.
- Sổ pet hiển thị đủ 102 dòng VQSV5 có tên và hình từ dữ liệu gốc, cùng 100 dòng VQSV6. Có thể xem ba chuỗi hoạt ảnh cho từng pet VQSV5 với tốc độ gần đúng và gom pet vào bộ sưu tập thử, đưa tối đa 2 pet vào đội dự bị và đổi pet trong trận. Chưa có bắt pet, tiến hóa hay chỉ số theo dữ liệu gốc.

Để dựng lại tài nguyên sổ pet từ nguồn: lần lượt chạy `python tools/decode_vqsv5_pet_tables.py`, `python tools/decode_vqsv5_npc2_animations.py`, `python tools/build_pet_roster_catalog.py`, `python tools/build_pet_gallery_assets.py`, rồi `python tools/build_prototype_bootstrap.py` từ thư mục gốc dự án.

## Ranh giới hiện tại

Đây là prototype tương tác để duyệt vòng lặp chơi. Sprite Kael là hình mới dựng theo mô tả bằng chữ trong kịch bản; không phải sprite gốc của hai game. Kael có chu kỳ đi bộ 4 khung theo 4 hướng; chưa có hoạt ảnh chiến đấu riêng. NPC/pet và một số va chạm vẫn là ứng viên hoặc placeholder. Pet tham khảo đã đổi sang `img_540` (Điện Miêu, DB 78); `img_538` là Điện Nhãn Miêu và không còn được dùng làm ảnh Lôi Miêu. Liên kết Lôi Miêu ↔ Điện Miêu vẫn là lựa chọn thiết kế của prototype, chưa phải bí danh canon từ dữ liệu gốc. Nay game đã có âm thanh hiệu ứng và nhạc nền MIDI gốc, và bản lưu giữ toàn bộ tiến trình (96 nhiệm vụ chính, 47 nhiệm vụ phụ). Hình dáng cụ thể của Kael là diễn giải mỹ thuật để dùng trong prototype.
- **Đặc tính ngẫu nhiên VQSV5**: mỗi pet VQSV5 được tung đặc tính một lần (2 ô, xem `PET_ROSTER_CATALOG.md`), lưu cùng tiến trình và giữ nguyên khi tiến hóa. Trong trận áp dụng: HP ±15% (làm tròn về 0), hồi 6% HP mỗi hiệp, +20% sát thương Gieo Hạt/Thực Loại, 20% giảm nửa sát thương gây ra, 20% nhân 1,5 sát thương gây ra (diễn giải, giá trị gốc −20), ±20% tỉ lệ dính Quấn Quanh/Tê Liệt/Gieo Hạt. Đặc tính 5/6 chỉnh tỉ lệ dính Thạch Hóa (trạng thái VQSV5 đã có trong trận). Pet hoang dã sinh đặc tính ngẫu nhiên (may mắn khi đội có pet biết kỹ năng 39); pet VQSV5 do nhiệm vụ phụ tặng nhận đặc tính tặng cố định của bản gốc (chế độ −1 của lớp `al`: đặc tính tốt của hệ và HP +15%). Game không có trứng nên không cần chế độ nào khác. Sổ pet có mục Đặc tính.
- **Hiệu ứng kỹ năng bằng pixelfx** ([patch-gg/pixelfx](https://github.com/patch-gg/pixelfx), MIT): thư viện được đưa vào `vendor/pixelfx` (chỉ phần lõi và các hiệu ứng đang dùng; giấy phép và `NOTICE.md` đi kèm, phiên bản ghi ở `vendor/pixelfx/VERSION`). Cập nhật bằng `tools/vendor_pixelfx.sh <thư mục pixelfx>`, danh sách hiệu ứng ở `tools/pixelfx_used.txt`. `skill_fx.js` vẽ trên khung 240×180 phóng 2 lần để điểm ảnh khớp với sprite. Đòn đánh chọn theo hệ (Hỏa, Mộc, Thổ, Thủy, Điện, Quỷ, Phong của VQSV6; Thực Vật, Kim Loại, Phi Hành, Mãnh Thú, Hải Dương của VQSV5), đòn thường dùng nhát chém thường, chí mạng thêm tia sáng. Trạng thái có lợi/bất lợi, thủ thế và hồi máu mỗi hiệp có hiệu ứng riêng, ôm theo hình dáng thật của pet. Việc ghép hệ với hiệu ứng là lựa chọn thiết kế của prototype, không phải dữ liệu gốc. Nếu module không tải được (ví dụ mở bằng file://), game dùng lại hiệu ứng cũ. Trang `fx_preview.html` cho xem thử từng hiệu ứng.
- **Kỹ năng đặc biệt VQSV5** (xem `PET_ROSTER_CATALOG.md`): pet VQSV5 có 2 ô kỹ năng đặc biệt, học từ sách mua ở Thương điếm bằng huy hiệu (giá thử lấy theo giá huy chương gốc 1–9; mua và học đều đòi hạng huấn luyện sư của sách, xem bên dưới) và quản lý trong sổ pet. Chiêu 26–30 hiện trong menu kỹ năng; bị động 31–48 tác dụng trong trận (kinh nghiệm ×2/×3, hồi sinh, giảm sát thương, chạy trốn, địa hình…). Kỹ năng hệ VQSV5 giờ gây trạng thái thật (Thạch Hóa, Tê Liệt, Mị Hoặc, Giam Cầm, Hủ Thực, Phong Bế) với đặc tính 5–8, 11–12 chỉnh tỉ lệ dính, có nhãn trạng thái và hiệu ứng pixelfx. Độ trung thành giờ lưu lâu dài theo từng pet (xem mục Độ trung thành lâu dài; dưới 41 thì 25% không nghe lệnh); địa hình lấy từ dữ liệu thật (xem mục Địa hình bên dưới) và pet khác hệ gây −20% trừ khi có kỹ năng 43–47; Tử Vong Chi Xúc dùng tổng lượt còn lại quy ra SP; kỹ năng 34 rút 1 lượt kỹ năng của đối thủ; hồi 27/28 nhân tỉ lệ hiệu chỉnh; bắt hụt pet VQSV5 hoang dã thì nó bỏ chạy, trận kết thúc không có thưởng, đúng như lớp `ak` của `vqsv5.jar` ("Không bị bắt", rồi một trong ba câu "Khóc, chạy trốn!", "Liều mạng chạy trốn!", "Nhìn chằm chằm... đào tẩu!"), trừ khi pet đang đánh biết kỹ năng 41 (Thân hòa thiên sứ) hoặc pet hoang dã đang bị Giam Cầm hay Mị Hoặc; bảng chọn cầu báo trước điều này. Pet VQSV6 hoang dã giữ luật VQSV6, bắt hụt vẫn ở lại; kỹ năng 39 xét mọi pet VQSV5 trong đội vì pet dẫn đầu của game là VQSV6.
- **Bảo rương (nguồn sách kỹ năng)**: thắng trận có 50% nhận Bảo rương, đúng như nguồn; chìa khóa mua ở Thương điếm giá 50 kim. Trong Túi bấm "Mở bảo rương" (ngoài trận) để tung bậc và bảng phần thưởng của `box.d`: sách kỹ năng ở bậc 2, nguyên liệu tiến hóa 26–28, 30, 31 ở bậc 3, Dị hoá tài liệu ở bậc 1. Nguyên liệu 26–28, 30 và 34 không còn rơi sau trận (bản cũ là giá trị thử); Cổ kình chi tâm (29) không nằm trong bảng nào; nay nó ở rương gốc của nó trong Học viện Boran, không còn rơi thử. Đạo cụ trong bảng 0 và 1 quy đổi thử sang đạo cụ gần nhất của túi (đồ uống và bánh thành Bánh Sandwich, Năng lượng thạch, Hoàng kim đường thành Chocolate, Cao cấp cầu, Tránh quái hoàn thành Tị quái hàn); Hưng phấn cô và Mật tâm đường vào túi để hồi độ trung thành (mục Độ trung thành lâu dài).
- **Hạng huấn luyện sư, huy hiệu và Dị hoá tài liệu** (giải mã từ `as.b(boolean)`, lệnh sự kiện 32 và `data/event`): hạng khởi đầu là 1, lên 2, 3, 4, 5 khi đã bắt được 5, 10, 15, 30 loài khác nhau (tự động trong prototype; game gốc đổi ở quầy đăng ký). Mỗi loài mới đổi được 1 huy hiệu, bấm "Đổi huy hiệu" trong Túi. Sách kỹ năng đòi hạng huấn luyện sư của riêng nó, cả khi mua lẫn khi học. Dị hoá tài liệu bán ở Thương điếm giá 1500 kim và chỉ giữ được một cái, theo kịch bản ở Trung Tâm Thương Mại. Số loài tính theo bộ sưu tập bắt trong prototype (cả VQSV5 lẫn VQSV6), giá trị thử.
- **Kịch bản sự kiện VQSV5**: `tools/decode_vqsv5_events.py` đọc `data/event` (386 kịch bản của 68 bản đồ, 385 đọc đúng đến hết) và ghi `data/vqsv5_event_rewards.json`, `asset_review/vqsv5_event_rewards.csv`: vật phẩm, kim tiền, pet tặng, trận trùm, nhiệm vụ. Không đưa vào game vì game đi theo cốt truyện mới (quyết định 1D trong `MERGE_DECISIONS.md`); bảng này chỉ để tra cứu.
- **Rương trên bản đồ**: 8 bản đồ khám phá (rừng, suối, hồ, đồng cỏ, cao nguyên, hẻm núi, dải mây, bãi tro) có 3–4 rương mỗi bản đồ, tổng 31. Nội dung là nội dung thật của rương VQSV5 (kim tiền, huy hiệu hoặc vật phẩm), lấy từ khu vực giống nhất (ví dụ hẻm núi lấy rương Kim Loại Di Tích, hồ lấy rương Bắc Hải; bãi tro không có khu riêng nên lấy rương còn dư). Vị trí do `tools/design_map_chests.py` đặt (chạy sau các tool `design_*`), tránh đường đi, điểm xuất phát và cổng, rương nào cũng có ô trống bên cạnh tới được. Đứng cạnh rương nhấn E để mở; rương cứng, mở một lần, lưu trên trình duyệt. Vật phẩm VQSV5 vào kho nguyên liệu hoặc quy đổi gần nhất sang đạo cụ trong túi (Hưng phấn cô và Mật tâm đường giữ nguyên để hồi độ trung thành), kho đầy vẫn mở được nhưng không nhận thêm. Làng khởi đầu không có rương. Nguyên liệu Cổ kình chi tâm (29) nằm trong một rương ở khu làm việc Học Viện Cầu Vồng của bản gốc; map đó nay là Học viện Boran (mục Rương trên các map atlas), nên nó không còn rơi thử sau trận.
- **Địa hình thật** (`tools/decode_vqsv5_terrain.py` đọc `data/map/m<N>.d`, 68 bản đồ đọc hết từng byte; ghi `data/vqsv5_map_terrain.json` và `asset_review/vqsv5_map_terrain.csv`): mỗi bản đồ VQSV5 có một loại sân đấu (0 Thực Vật … 4 Hải Dương), mức cấp dã thú và danh sách pet hoang dã VQSV5 (35 bản đồ). Kết quả đáng chú ý: Rừng rậm phía tây là sân Mãnh Thú, Cao nguyên phía đông là Thực Vật (khu hoa viên), Kim Loại Di Tích và Nam Chi Phế Tích là Kim Loại, Bầu trời phương bắc là Phi Hành, vùng Bắc Hải là Hải Dương, còn Rừng rậm u ám có đủ năm loại ở năm khu. Mỗi bản đồ khám phá mang trường `terrain5.types` theo khu nguồn đã ghép (cùng cách ghép với rương, vẫn là lựa chọn thử): rừng Mãnh Thú, suối nhiều loại (mỗi trận bốc một loại), hồ Hải Dương, đồng cỏ Thực Vật, cao nguyên và hẻm núi Kim Loại, dải mây Phi Hành, bãi tro Thực Vật (mượn Rừng rậm thần bí). Làng khởi đầu không có sân đấu nên không phạt. Bảng pet hoang dã này đã được dùng, xem mục Pet VQSV5 hoang dã.
- **Pet VQSV5 hoang dã**: trên đất liền của 8 bản đồ khám phá, khoảng nửa số lần chạm trán (giá trị thử `V5_WILD_SHARE` = 50%) ra pet VQSV5 thay vì pet VQSV6; nửa kia và cầu/đường thủy giữ như cũ. Pet, cấp và hệ lấy từ bảng thật của các khu nguồn mà bản đồ đại diện (`terrain5.source_maps`; ví dụ đồng cỏ lấy bốn khu Cao nguyên phía đông, cấp 8–13): bốc một khu, cấp = cấp thấp nhất + ngẫu nhiên trong độ rộng, pet trong danh sách của khu (không khu nào có mục hiếm thứ tư nên nhánh 5% chưa kích hoạt). Pet mới sinh đặc tính ngẫu nhiên (hoặc may mắn nếu đội có pet biết kỹ năng 39), dùng chỉ số và kỹ năng hệ VQSV5 đã quy đổi, kỹ năng hệ của nó gây trạng thái thật lên pet của anh, sân đấu cũng phạt nó −20% nếu khác hệ. Bắt được thì cá thể giữ đặc tính, loài tính vào hạng huấn luyện sư và huy hiệu, hoạt ảnh của nó chạy trong trận. Thêm luật hệ khắc của VQSV5: +30% khi hệ của người đánh khắc hệ người chịu (hoặc người đánh không thuộc hệ nào), chỉ áp dụng giữa hai pet VQSV5. Cấp pet VQSV5 hoang dã thấp hơn pet VQSV6 cùng vùng (cấp nguồn 8–35).
- **Nền trận đấu theo vùng**: dùng 5 ảnh nền gốc của VQSV5 (`data/battle/0..4.png`, chép vào `assets/battle/vqsv5_field_*.png`), mỗi loại sân một ảnh: Thực Vật là vườn nấm lá, Kim Loại là đại sảnh di tích, Phi Hành là bầu trời mây, Mãnh Thú là đồng cỏ, Hải Dương là biển sóng. Như `ak.ak()` của nguồn, nửa trên là sân phía đối thủ, nửa dưới (sau dải tối, nằm dưới bảng máu và hộp thoại) là sân phía mình, lật ngang. Sân mỗi phía là loại sân của bản đồ, trừ khi pet VQSV5 đang ra trận biết kỹ năng địa hình đúng hệ của nó (43–47): khi đó phía mình đổi thành sân của hệ nó, cùng lúc không còn bị phạt −20%. Bản gốc xếp hai pet ở hai nửa ảnh; prototype giữ bố cục cũ nên cả hai pet đứng trên ảnh trên, có bóng đổ. Suối Sấm có nhiều loại sân nên mỗi trận một ảnh. Làng và trận truyện (không có loại sân) giữ nền vẽ tay cũ.
- **Bốn bản đồ mới cho pet VQSV6** (`tools/design_extra_wild_maps.py`, chạy sau `design_wild_maps.py` và trước `design_map_chests.py`): 45/100 pet VQSV6 không có trong vùng hoang dã nào của dữ liệu gốc; 26 con là dạng tiến hóa (có qua tiến hóa), 19 dạng cơ bản còn lại trước đây không gặp được. Bốn bản đồ nhánh chứa chúng, cùng vùng gốc duy nhất chưa dùng (1-6):
  - Rừng Thông Gió (lối ▲ phía bắc Rừng Rậm Phong Lôi, cấp 7–10): vùng gốc 1-6 + Đậu ưng, Uy Qua Đệ Đệ, Nhiên Dực Bức, Dị Tiểu Hiệp.
  - Đầm Mực Đen (lối ▼ phía nam Hồ Sương Mù, cấp 15–19): đầm nước có cầu; Mực Ma và Thủy Thượng Phiêu chỉ gặp trên cầu, Hư không hành giả và Lục Hành Điểu trên bờ.
  - Đồng Bằng Sấm Sét (lối ▲ phía bắc Hẻm Núi Đá, cấp 26–30): Chuột Điện, Thảo Diệp Cô, Viêm Ma, Nhiên Liệp Sư.
  - Thánh Địa Thần Thú (lối ▶ phía đông Dải Mây Cao, cấp 46–50): bảy thần thú hạng 5, mỗi hệ một con (Hỏa Phượng Hoàng, Linh Quang Lộc, Chiến Thần Đà, Lôi Kỳ Lân, Minh vương Long, Tinh Vân Hạc; Tương Quân Giải dưới nước, gặp trên cầu).
  Bảng pet của các bản đồ này nằm trong trường `customWildAreas` và là thiết kế của prototype, không phải dữ liệu gốc (cấp theo bản đồ nhánh từ đó, hạng bắt đầu từ hạng mặc định của loài). Mỗi bản đồ có một loại sân để có nền trận VQSV5 (rừng thông: Thực Vật, đầm: Hải Dương, đồng bằng sấm: Mãnh Thú, thánh địa: Phi Hành), không có pet VQSV5 hoang dã. Rương: từ khi các bản đồ này dựng trên map VQSV5 thật, mỗi bản đồ có rương thật của map gốc (Rừng Thông Gió 1, Đồng Bằng Sấm Sét 5, Thánh Địa Thần Thú 1); Đầm Mực Đen có hai rương của map gốc, được dời từ khu không đi tới được (mục Rương trên các map atlas). Lối mới hiện mũi tên ▲/▼/▶ và một vệt đường đất trên bản đồ gốc.
- **Nền trận đấu theo hệ VQSV6**: VQSV6 không có ảnh nền trận (tệp `backPic.mid` chỉ lưu một màu phẳng cho mỗi vùng), nên 7 nền này là tranh mới của prototype, vẽ bằng `tools/make_vqsv6_battle_backdrops.py` theo khổ và phong cách của nền VQSV5 (240×108, phóng 2 lần): Hỏa núi lửa và sông dung nham, Mộc rừng thông có nắng xuyên, Thổ hẻm núi sa mạc có xương rồng, Thủy hồ sương có lá sen, Điện đồng cỏ giông bão (chớp lóe mỗi vài giây), Quỷ đầm ma dưới trăng tím, Phong núi tuyết trên biển mây. Trận với pet VQSV6 dùng nền của vùng, chọn theo hệ chiếm nhiều nhất trong pet hoang dã ở đó, hoặc theo chủ đề khi số lượng sát nhau: rừng Phong Lôi và đồng cỏ Mộc, suối Sấm và đồng bằng sấm Điện, hồ Thủy, cao nguyên và hẻm núi Thổ, bãi tro Hỏa, dải mây và rừng thông gió Phong, đầm mực Quỷ. Thánh Địa Thần Thú lấy theo hệ của thần thú gặp được; trận truyện ở làng dùng nền Quỷ. Trận với pet VQSV5 hoang dã vẫn dùng nền gốc VQSV5. Pet VQSV5 biết kỹ năng địa hình đúng hệ vẫn đổi nửa sân phía mình sang nền VQSV5 của hệ nó.
- **Hiệu ứng kỹ năng, bản đầy đủ** (`skill_fx.js`, xem thử ở `fx_preview.html`): mỗi hệ có 3 mức theo sức mạnh của chiêu (kỹ năng VQSV6: uy lực dưới 100% là mức 1, 100–149% mức 2, từ 150% mức 3; kỹ năng hệ VQSV5: bậc 1–2 mức 1, bậc 3–4 mức 2, bậc 5 mức 3; đòn thường mức 1). Mức cao chồng thêm hiệu ứng lớn: Hỏa thêm lốc lửa và vòng lửa rộng, Mộc gai đất và bão lá, Thổ động đất và cú dậm đất, Thủy sóng đổ, Điện sét giáng, Quỷ xúc tu bóng tối, Phong bão tuyết và nhát xoáy, Kim Loại búa giáng, Mãnh Thú vuốt đôi và móc lên. Đủ 15/15 trạng thái có lợi (thêm Súc Lực, Phá Phủ, Kinh Cức, Vô hình, Điện áp, Hỏa Thạch, Thâu Thủ, Thạch Phu), 11/11 trạng thái bất lợi, 6/6 trạng thái VQSV5 (Phong Bế nay là vòng ấn). Hiệu ứng riêng cho: đánh trượt (khói tan), phản đòn (chặn đỡ), hút máu, hồi sinh (cột sáng), bắt pet (bóng chạm, lông vũ khi bắt được, khói khi thoát), Trị liệu sơ cấp và chuyên nghiệp, Tàn quân (ấn nguyền trên đối thủ), Tử Vong Chi Xúc (sụp nổ rồi đòn mạnh nhất của hệ). Các hiệu ứng ôm theo hình pet thật. Việc chọn hiệu ứng cho từng hệ, mức và sự kiện là thiết kế của prototype.
- **Âm thanh hiệu ứng** (`sound_fx.js`): hai game gốc chỉ có nhạc MIDI (`vqsv5/music/*.mid`, `vqsv6/music/data/sound/0.mid`) và không có tệp âm thanh hiệu ứng, nên toàn bộ âm thanh được tổng hợp bằng Web Audio ngay trong trình duyệt (kiểu chiptune, không cần tệp). Mỗi hệ có tiếng riêng và mạnh dần theo 3 mức của chiêu: Hỏa lửa bùng, Mộc lá xào, Thổ đất rung, Thủy nước bắn, Điện tiếng điện giật, Quỷ tiếng trầm rền, Phong gió rít, Kim Loại tiếng kim loại ngân, Mãnh Thú vuốt cào. Có thêm tiếng cho đòn thường, chí mạng, trạng thái có lợi và bất lợi, hồi máu, hồi sinh, trượt, phản đòn, hút máu, kỹ năng đặc biệt VQSV5, ném bóng, bóng chạm, bắt được, thoát ra, gặp pet hoang dã, thắng trận, lên cấp, kiệt sức, mở rương, tiền, chạy trốn. Tiếng phát đúng lúc hiệu ứng chạm mục tiêu. Bật/tắt bằng nút "Âm thanh" ở cột bên hoặc phím N, kéo thanh trượt để chỉnh âm lượng; lựa chọn lưu trên trình duyệt. Trình duyệt chỉ cho phát sau lần bấm hoặc gõ phím đầu tiên. Trang `fx_preview.html` cũng có tiếng.
- **Map đi lại vẽ từ bản đồ thật của VQSV5** (`tools/build_vqsv5_walk_maps.py`, dựa trên bộ giải mã `assets/vqsv5/maps/`): 12 vùng khám phá giờ là 12 bản đồ gốc của VQSV5, vẽ đúng lớp nền, lớp phủ trên nhân vật (mái, tán cây, mây) và lưới va chạm của nguồn (ô 20 px; khi đi bộ 1, 2, 4 chặn, 3 là nước nông lội được). Ghép vùng với bản đồ gốc là lựa chọn của prototype, theo hình dáng: Rừng Rậm Phong Lôi → Rừng rậm phía tây 1 (map 16), Suối Sấm → Rừng rậm phía tây 3 (18, có suối), Hồ Sương Mù → Vực Bắc Bắc Hải (31), Đồng Cỏ Lộng Gió → Cao nguyên phía đông 1 (12), Cao Nguyên Đá → Cao nguyên phía đông 3 (14), Hẻm Núi Đá → Cao nguyên phía đông 4 (15), Bãi Tro Núi Lửa → Rừng rậm u ám 4 (41), Dải Mây Cao → Bầu trời phương bắc 1 (24), Rừng Thông Gió → Rừng rậm phía tây 5 (20), Đầm Mực Đen → Khu trường cũ Bắc Hải 2 (36), Đồng Bằng Sấm Sét → Bên ngoài thành phía nam (11), Thánh Địa Thần Thú → Thiên Không Thành 1 (49). Bản đồ lớn hơn màn hình thì cuộn theo Kael, bản đồ nhỏ thì nằm giữa. Lối ra đặt trên ô đi được ở đúng phía cũ, điểm đến khi qua lối được tính lại. Rương là rương thật của chính bản đồ gốc đó, ở đúng ô gốc (bỏ những cái sát lối ra). Loại sân đấu (nền trận VQSV5, luật −20%) và pet VQSV5 hoang dã lấy theo chính bản đồ gốc; bốn bản đồ nhánh cho pet VQSV6 vẫn không có pet VQSV5 hoang dã. Pet nước gặp khi đứng sát nước sâu hoặc trong nước nông (thay cho cây cầu cũ); Tương Quân Giải ở Thánh Địa chuyển lên đất vì thành trên mây không có nước. Thứ tự chạy công cụ: `design_wild_maps.py` → `design_extra_wild_maps.py` → `design_map_chests.py` → `build_vqsv5_walk_maps.py` → `build_prototype_bootstrap.py`. Làng khởi đầu giữ bản đồ vẽ tay cũ.


## Giao diện điện thoại, làng vẽ mới và trận kiểu VQSV5 (gộp từ nhánh `main`)

Phần này ghép bản Codex trên `main` vào engine hiện tại. Rừng Phong Lôi và Suối Sấm vẫn dùng map thật của VQSV5. Bản vẽ lại hai map này của Codex (`assets/trails/ryan-*.webp`) vẫn nằm trong repo nhưng game không dùng.

- **Khung màn hình:** game phủ kín màn hình. Góc trái trên ghi tên khu vực, dưới đó là thanh mục tiêu; bấm `!` để mở nhật ký. Góc phải có nút toàn màn hình và menu ☰. Kéo joystick ở góc trái dưới để đi, hoặc đặt ngón tay vào nửa trái của vùng dưới màn hình để kéo từ vị trí đó. Trên màn hình dọc, joystick rộng 130–170 px. Nút tròn bên phải đổi chữ theo việc nhấn E sẽ làm: nói chuyện, mua đồ, hái thảo dược, mở rương, qua cổng, khảo sát cầu. Bàn phím vẫn dùng như cũ.
- **Menu ☰:** hiển thị sáu mục theo thứ tự VQSV6: Tùy thân cửa hàng, Sủng vật, Lưng bao, Đồ giám, Nhiệm vụ, Lưu dữ liệu. Đồ giám lọc pet đã bắt. Mục Lưu dữ liệu cho phép lưu và tải lại. Trong Hệ thống có bản đồ, sổ kỹ năng, âm thanh và chơi lại. Dùng phím 2/4/6/8 hoặc mũi tên để di chuyển, 5/Enter hoặc Chọn để mở, Esc hoặc Quay lại để trở về. Ví tiền hiện ở đầu menu.
- **Làng biên giới:** dùng tranh pixel của Codex (`assets/trails/slice01-border-village.webp`), cây và nhà vẽ theo chiều sâu, cùng hình mới cho Kael, NPC và Lôi Miêu đi theo. Hai cửa nhà dẫn vào **Tiệm thuốc** và **Tiệm bùa** (`data/village_interiors.json`). Người bán trong tiệm mở Thương điếm chung của game (kim tiền, huy hiệu, danh mục VQSV6), không dùng bảng xu riêng của bản Codex. Mỗi tiệm bán hàng riêng (xem mục Cửa hàng bên dưới).
- **Đi qua cổng:** cổng làng/rừng/suối đã mở thì giữ phím hoặc joystick đi qua mép map là sang khu kế tiếp, vẫn giữ hướng đi. Cửa tiệm không cần gặp người gác làng trước.
- **Nhiệm vụ phụ Khảo sát Suối Sấm:** nhận từ người đi rừng sau khi gặp người gác làng, đến điểm ◆ ở Suối Sấm rồi về báo tin. Map Suối Sấm thật không có đối tượng cầu riêng, nên `tools/build_prototype_bootstrap.py` đặt điểm khảo sát ở ô đi được gần tâm map nhất (`surveyPoint`). Phần thưởng thử là 200 kim tiền, nhận một lần. Bản lưu cũ chưa có nhiệm vụ này vẫn tải được.
- **Bản đồ khu vực** (Menu → Bản đồ, phím M): vẽ cả map hiện tại, kể cả map VQSV5 lớn hơn màn hình, kèm lối đi, mục tiêu và nút **Chỉ đường**. Tab **Thế giới** có 12 địa danh.
- **Trận đấu kiểu VQSV5:** đối thủ đứng trên phải, pet của Kael dưới trái, hiệu ứng pixelfx bay theo hướng mới. Lời nhắn và năm lệnh **Công kích, Đạo cụ, Sủng vật, Cửa hàng, Chạy trốn** nằm trong khung xanh bên dưới. **Bắt sủng vật** nằm trong **Đạo cụ**. Nền trận theo vùng và hệ vẫn giữ như trước. Mở `/#thu-tran` để vào thẳng trận truyện.

## Sủng vật: ba lô và ngân hàng (theo VQSV6)

Menu ☰ → **Sủng vật** (hoặc phím `P` ngoài trận) mở màn hình quản lý pet. Quy tắc lấy từ mã nguồn VQSV6: `game/k.java` cho màn `petstate.ui` / `petsetting.ui`, `game/j.java` cho sức chứa.

- **Ba lô Sủng vật:** tối đa 6 con, gồm Lôi Miêu và 5 pet khác. Đây là đội mang vào trận và đổi được trong trận. Pet bắt được tự vào ba lô nếu còn chỗ, nếu không thì vào ngân hàng.
- **Ngân hàng Sủng vật:** tối đa 100 con. Gồm mọi pet đã bắt hoặc đã luyện mà không nằm trong ba lô.
- Mỗi dòng hiện hình, cấp, hệ, thanh HP (đỏ) và thanh EXP (xanh). Bảng chi tiết có HP, Công, Thủ, Tốc, EXP, kỹ năng, trang bị và tình trạng tiến hóa.
- **Xuất chiến:** chọn pet ra trận đầu tiên ở trận sau. Các pet còn lại giữ thứ tự trong ba lô.
- **Gởi lại:** chuyển pet sang ngân hàng. Không gởi được khi ngân hàng đã đầy.
- **Lấy ra:** chuyển pet từ ngân hàng về ba lô. Không lấy được khi ba lô đã đủ 6 con.
- **Phóng sinh:** bấm hai lần (Phóng sinh rồi Xác nhận phóng sinh). Pet bị xóa cùng bản ghi bắt và tiến trình luyện.
- **Tiến hóa / Dị hóa:** nút hiện khi đủ điều kiện, dùng cùng quy tắc với sổ pet.
- Lôi Miêu là bạn đồng hành của Kael trong truyện: luôn ở trong ba lô và không phóng sinh được, giống cách bản gốc chặn phóng sinh Thần thú. Bản gốc chỉ yêu cầu ba lô còn ít nhất một sủng vật; prototype luôn giữ Lôi Miêu nên điều kiện đó luôn đúng.
- Không mở được màn hình này trong trận; trong trận đổi pet bằng lệnh **Sủng vật** như trước.
- Sổ pet (Đồ giám) vẫn cho đưa một loài vào đội từ danh mục, kể cả loài chưa bắt. Đây là cách thử của prototype, không phải luật của game gốc.
- Pet hiện vẫn lưu theo loài: mỗi loài một con. Bắt thêm con cùng loài sẽ giữ con mạnh hơn, như trước.

## Kết hợp sủng vật hai bản

Cả ba phần dưới đây là thiết kế thử của bản hợp nhất, không có trong game gốc nào.

- **Một bảng hệ chung:** 5 hệ VQSV5 được xếp vào 7 hệ VQSV6, gồm Thực Vật → Mộc, Kim Loại → Điện, Phi Hành → Phong, Mãnh Thú → Thổ, Hải Dương → Thủy. Hai pet VQSV5 không có hệ (Quỷ Vương Địa Phủ) tính là Quỷ hệ. Bảng nằm ở `UNIFY5` trong `index.html` và trong `tools/atlas_wild.py`.
  - Trận có pet hai bản đấu nhau: tính khắc chế theo bảng VQSV6.
  - Hai pet VQSV5 đấu nhau: vẫn dùng luật gốc +30% theo bảng hệ VQSV5, không cộng thêm bảng VQSV6.
  - Nền trận khi gặp pet VQSV5 hoang dã chọn theo hệ chung.
  - Hiệu ứng kỹ năng của pet VQSV5 vẫn giữ màu theo hệ gốc.
  - Màn Sủng vật hiện cả hai tên hệ, ví dụ "Hải Dương hệ (Thủy hệ)".
- **Pet hoang dã trên 29 map mới:** mỗi map có pet hoang dã trộn cả hai bản, theo hệ của vùng (`wildElements`). Ví dụ: hoang mạc ra Thổ và Hỏa, vùng băng và biển ra Thủy, tháp và trời ra Phong. Pet sinh ra chỉ là dạng gốc; pet VQSV5 chỉ lấy hạng 1–3. Cấp tăng dần theo đường đi, map thứ i có cấp từ 8 + 2i đến 11 + 2i (map cuối là cấp 64–67). Làng và hai tiệm không có pet hoang dã.
- **Ghép sủng vật:** trong màn Sủng vật, chọn pet chính rồi bấm **Ghép**, sau đó chọn một pet của bản kia (ở ba lô hoặc ngân hàng).
  - Điều kiện: cả hai đạt cấp 10.
  - Phí: 100 kim tiền cho mỗi cấp của pet ghép.
  - Pet chính nhận một nửa số EXP mà pet ghép cần cho cấp cuối của nó.
  - Nếu hai pet cùng hệ chung: pet VQSV6 lên một bậc phẩm chất (tối đa 5); pet VQSV5 được gieo lại đặc tính theo kiểu "may mắn".
  - Pet ghép mất đi sau khi ghép. Lôi Miêu làm được pet chính nhưng không làm pet ghép.

## Tính sát thương pet

Trình tự một đòn, theo `game/i.java` `C()` và `b(i)` của VQSV6:

1. **Gốc:** Công người đánh − Thủ người nhận. Vật phẩm mang theo được tính vào bước này: Mạn Đà La Thạch, Hồng Sắc Hải Loa, Quy Xác Toái Phiến.
2. **Bạo kích:** tỉ lệ 5% + Tốc / 2 (cộng thêm của Viễn Cổ Long Cốt nếu có). Trúng bạo kích thì sát thương gốc × 1,5.
3. **Theo kỹ năng:** phần lớn chiêu tính sát thương × uy lực %. Một số chiêu có luật riêng (mới thêm, giải từ bảng 1 cột 3 = uy lực và cột 8 = tham số):
   - **Dương viêm, Chước nhiệt chi xúc** (dòng 1/7): uy lực % cộng thêm sát thương / tham số (4 và 3).
   - **Hỏa Vân triệu, Vĩnh hằng hỏa ảnh** (3/9): đối thủ đang mang trạng thái bất lợi số 0 (hiệu ứng cháy) thì dùng tham số 120% / 250% thay cho uy lực 100% / 200%.
   - **Nham băng, Thổ Chi Loạn Vũ** (23/29): đối thủ đang Mê Muội thì dùng 250% / 300%.
   - **Sóng điện từ, Cảm ứng điện từ** (43/49): đánh theo uy lực và xóa hết trạng thái có lợi của đối thủ.
   - **Cơn ác mộng, Lời nguyền cuối cùng** (53/59): sát thương × (tham số − % HP còn lại)%. Mô tả trong game nói "HP kẻ địch càng thấp càng mạnh", nhưng mã gốc đọc HP của **người dùng chiêu**; prototype làm theo mã.
4. **Trạng thái của người đánh:** Súc Lực, Phá Phủ, Điện áp làm tăng; trạng thái bất lợi số 6 làm giảm.
5. **Khắc hệ:** khắc thì × 3, bị khắc thì × 0,6. Pet VQSV5 dùng bảng hệ chung; hai pet VQSV5 đấu nhau thì chỉ dùng luật +30% gốc.
6. **Làm tròn cuối:** sát thương tối thiểu 1. Đòn rất nhỏ được cộng hoặc trừ 1 ngẫu nhiên. Sau đó áp các luật VQSV5 (trung thành, khắc hệ +30%, địa hình −20%, kỹ năng đặc biệt) và các luật trong trận (phòng thủ, phản đòn, hút máu).

Mã gốc còn hai chỗ prototype **không** làm:
- Điều kiện bạo kích 30% (`D == X[hệ] + Y[hệ] − 1`): với dữ liệu thật, điều kiện này không bao giờ đúng.
- Hai mức tăng sát thương thuộc tính năng nạp tiền của bản gốc.

**Sát thương dự tính:** trong bảng **Công kích**, mỗi chiêu hiện `≈ số` là sát thương một đòn không bạo kích lên đối thủ hiện tại. ▲ là khắc hệ, ▼ là bị khắc. Số này bỏ qua các phần ngẫu nhiên: bạo kích, ±1, đánh trượt, đặc tính, và kỹ năng bị động có xác suất.

## Chỉ số và tiến hóa trong màn Sủng vật

- **Phẩm chất:** pet VQSV6 hiện sao theo dạng ★★☆☆ (đang có / tối đa). Mức tối đa là số sao của loài, lấy từ bảng 0 cột 4 của `db.mid` (`max_quality_stars`); 106 trên 111 dòng pet hoang dã của bản gốc nằm trong giới hạn này. Ghép pet không nâng phẩm chất quá mức tối đa của loài. Pet hoang dã trên các map mới cũng không sinh ra vượt mức này.
- **Lên cấp:** dòng "Lên cấp N" cho biết HP, Công, Thủ, Tốc tăng bao nhiêu ở cấp kế tiếp. Số được tính bằng cùng công thức dùng trong trận: VQSV6 theo `growth` và phẩm chất; VQSV5 theo bảng gốc đã quy đổi sang thang VQSV6.
- **Trước/sau tiến hóa:** với mỗi dạng pet có thể tiến hóa hoặc dị hóa thành, màn hình hiện chỉ số của dạng mới ở cấp hiện tại và mức chênh lệch. Phẩm chất sau tiến hóa theo luật gốc: giữ nguyên nếu không thấp hơn mức mặc định của dạng mới, nếu thấp hơn thì lấy mức mặc định đó.
- **Map mới của Codex** (Cao nguyên Ngọc Lục, Quần đảo San Hô Hồng, Bán đảo Đồng Đỏ) có pet hoang dã trộn hai bản theo hệ của vùng. Cấp tính theo map mà vùng đó rẽ ra, cộng thêm 2 cấp cho mỗi map đi xa hơn. Đây là giá trị thử.

## Màn trận theo thiết kế của Codex

Màn trận dùng lại thiết kế VQSV5 Codex làm trong commit `7c4f864`. Khi gộp lần đầu, phần hình này chưa được đưa vào. Nay toàn bộ được vẽ trên canvas của game, nên đổi pet, bắt pet, hiệu ứng pixelfx, trạng thái và nền theo vùng vẫn chạy như trước.

- **Bố cục:** hai dải cảnh xếp chồng. Dải trên là đối thủ (đứng bên phải), dải dưới là pet của Kael (đứng bên trái). Vị trí theo màn gốc 240 × 320 của VQSV5.
- **Bảng tên và HP:** bảng tên màu băng ghi cấp. Ô xanh ghi % HP bằng chữ số vàng (`assets/ui/duel-digits.png`). Dưới chân pet có số HP và thanh máu đỏ; pet của Kael có thêm thanh xanh lam (số lần dùng kỹ năng chính) và vạch vàng dưới bảng tên (EXP).
- **Nền:** mỗi dải dùng nền theo vùng hoặc theo hệ như trước. Trận VQSV5 mỗi bên một nền địa hình. Dải dưới lật gương như bản Codex. Ảnh nền được kéo vừa chiều ngang; khi dải cao hơn ảnh thì phần trời phía trên được kéo dài từ hàng điểm ảnh đầu tiên của ảnh. Trận truyện dùng hình Lôi Miêu và sói tha hóa Codex vẽ.
- **Khung lệnh:** thanh "Lượt N", khung lệnh xanh với 5 lệnh, và hàng phím mềm **Chọn / ⛶ / Menu**. Khi đang mở một bảng (Công kích, Đạo cụ...), phím phải đổi thành **Trở lại**.
- **Kích thước:** canvas trận đổi theo khoảng trống phía trên khung lệnh: cao 300–900 đơn vị, rộng 480, độ nét theo màn hình. Hết trận, canvas trở lại 480 × 360. `skill_fx.js` có thêm `setLayout()` để hiệu ứng bay đúng vị trí hai pet trong bố cục này; đây là thay đổi duy nhất trong phần hiệu ứng.

## Động tác pet, độ lớn sprite và nhịp hiệu ứng, âm thanh

- **Độ lớn sprite:** pet được vẽ theo phần hình thật, đã cắt bỏ viền trong suốt. Khung hình VQSV5 thường có viền trong suốt rộng, nên trước đây pet VQSV5 trông nhỏ hơn hẳn Lôi Miêu. Mỗi chuỗi hoạt ảnh dùng một khung cắt chung để các khung không bị nhảy. Hình vẫn phóng theo bội số nguyên nên giữ nét pixel.
- **Hướng nhìn:** hình VQSV6 quay sang phải, hình VQSV5 quay sang trái (bản gốc lật hình cho phía người chơi). Mỗi pet được lật để luôn quay mặt về đối thủ.
- **Động tác khi dùng chiêu:**
  - Chiêu gây sát thương: lấy đà (ngả về sau, hơi dẹt) trong 170 ms, lao chéo về phía đối thủ (kéo dài người), rồi trở về chỗ.
  - Chiêu trạng thái: nảy lên, có quầng sáng theo màu hệ.
  - Pet trúng đòn: bị đẩy lùi, rung (bạo kích rung mạnh hơn) và nháy trắng.
- **Nhịp khớp nhau:** hiệu ứng bay ra ngay sau lúc lấy đà. `VQSVSkillFx.cast()` trả về thời điểm trúng (`impactAt`) và thời điểm hiệu ứng cuối cùng kết thúc (`endAt`).
  - Tại thời điểm trúng: phát âm thanh hệ và tiếng đòn chạm thân, pet nhận đòn rung và nháy, thanh HP và % HP bắt đầu tụt (tụt dần trong 350 ms).
  - Âm thanh khi chiêu rời khỏi pet: chiêu hệ có tiếng tụ lực (`charge`), đòn thường có tiếng vút (`swing`).
  - Lượt tiếp theo, kể cả phản đòn của đối thủ, chỉ bắt đầu khi hiệu ứng trước đã chạy xong, nên các chiêu không chồng lên nhau. Trong lúc chờ, các nút lệnh bị khóa.

## Nhiệm vụ chính Chương 1–4 (MQ001–MQ080)

`quests.js` đưa 9 nhiệm vụ đầu của `DANH_SACH_NHIEM_VU.md` vào game. Nhiệm vụ làm lần lượt: xong nhiệm vụ này mới mở nhiệm vụ kế tiếp. Mục tiêu hiện ở thanh nhiệm vụ, nút hành động đổi chữ theo việc đang làm, và Nhật ký (phím J) liệt kê cả 9 nhiệm vụ kèm phần thưởng. Tiến độ được lưu cùng bản lưu game.

| Mã | Ở đâu | Cách hoàn thành trong game |
| --- | --- | --- |
| MQ001 | Làng, cạnh Trưởng làng Elden | Nói chuyện với Elden (người gác làng cũ, nay mang tên theo bảng), rồi đánh bia gỗ đặt cạnh ông. Bia gỗ không đánh trả. |
| MQ002 | Căn hầm cũ phía tây làng | Mở hầm, nhận La Bàn Đồng Cổ và Nhật Ký Thất Lạc. |
| MQ003 | Rừng Phong Lôi | Gặp Thợ săn Bran ở bìa rừng, hạ 3 Dã Lang Bão Tố (một nửa số lần gặp pet trong rừng là con này), rồi về báo Bran. |
| MQ004 | Làng → Đồng Cỏ (Thung Lũng Rêu) | Nói chuyện với Dược sĩ Mae (người chăm sóc pet), hái 5 Cỏ Dạ Quang phát sáng trên map Đồng Cỏ, mang về cho Mae. |
| MQ005 | Suối Sấm | Lần theo 3 dấu chân tà khí theo thứ tự, rồi báo Elden. |
| MQ006 | Làng, ban đêm | Làng nhuốm màu đỏ. Ba dân làng bị lửa hắc ám vây; mỗi người là một trận với ma thú. |
| MQ007 | Cổng đông của làng | Trận với Cuồng Nham Cự Tượng: không chạy trốn được, thắng khi cầm cự đủ 6 lượt. |
| MQ008 | Giữa làng (chỗ dấu vết cũ) | Trận với Tà Vân Khuyển Thần bị Ma Khống Cầu điều khiển. Riêng trận này Lôi Miêu có chiêu Lôi Kích Trắng. Thắng thì hiện cảnh la bàn thức tỉnh, nhấn E hoặc **Tiếp tục** để đi tiếp. |
| MQ009 | Điện thờ cổ trong Rừng Phong Lôi | Nghe Linh Hồn Cổ Thụ kể về 4 thánh vật, nhận Bản Đồ Ryan. Hết phần Làng Sương Mù của Chương 1. |

Những chỗ bảng nhiệm vụ còn để ngỏ, prototype tự chọn mặc định (TRIAL, chờ anh duyệt):
- **Tên NPC:** Elden, Bran, Mae dùng tên đề xuất trong bảng. Elden là người gác làng có sẵn; Mae là người chăm sóc pet có sẵn. Bran là NPC mới, mượn hình người đi rừng.
- **MQ002 và cái la bàn:** kịch bản nói Kael đã có la bàn từ đầu. Prototype vẫn làm theo bảng: tìm la bàn và nhật ký trong hầm.
- **Địa điểm:** Thung Lũng Rêu dùng map Đồng Cỏ; Bờ Suối Trầm Mặc dùng Suối Sấm; Điện Thờ Cổ đặt trong Rừng Phong Lôi. Vị trí các điểm nhiệm vụ được tính từ dữ liệu map lúc chạy, nên vẫn đúng khi map đổi.
- **MQ007:** bảng ghi "sống sót 3 phút"; trận theo lượt nên đổi thành 6 lượt. Nham Cự Tượng là Nham Sơn Long cấp 9 với HP gấp 6.
- **Kẻ địch:** Dã Lang Bão Tố là Nhiệt Bạo Phong Tốc Khuyển; ma thú đêm trăng là Đan nhãn thú; Ma Khống Cầu điều khiển Tà Vân Khuyển Thần.
- **Phần thưởng:** EXP cộng cho Lôi Miêu, vàng thành kim tiền. Các món chưa có trong game được thay bằng món gần nhất: Bình Thuốc Nhỏ → Khôi phục tề; Bột Thảo Mộc → Bánh Sandwich; Quả Cầu Bắt Thú → Phong ấn cầu; Giáp Da Tân Thủ → Quy Xác Toái Phiến; Phong Ấn Cầu Nguyên Tố → Đại sư cầu. La Bàn, Nhật Ký và Bản Đồ Ryan là vật phẩm cốt truyện, hiện trong Nhật ký.
- **Trận nhiệm vụ:** thua thì không mất game; Kael được đưa về chỗ cũ để thử lại.
- **Lôi Kích Trắng** (uy lực 320%, 3 lần dùng) chỉ có trong trận MQ008.
- **Phần còn lại của Chương 1 (MQ010–MQ020)** đặt trên các map Codex dựng ở phía nam làng. Mỗi nhiệm vụ được mô tả bằng dữ liệu trong `quests.js` (ai giao, việc cần làm, phần thưởng):

| Mã | Map | Cách hoàn thành |
| --- | --- | --- |
| MQ010 | Đèo băng | Gặp Trưởng đoàn buôn, đẩy lùi 2 đợt phục kích theo thứ tự, đưa đoàn tới lối ra phía Hồ Băng. |
| MQ011 | Hồ Băng Cổ Xưa | Chạm vào Băng Trụ Trấn Giữ, phá 3 phong ấn băng lam (mỗi phong ấn một trận). |
| MQ012 | Hồ Băng Cổ Xưa | Trấn an Tuyết Y Linh Thú: cầm cự 5 lượt mà không hạ gục nó. Hạ gục là phải làm lại. |
| MQ013 | Hẻm núi cát đỏ | Gặp Hướng dẫn viên Jax, đánh bại Bọ Cạp Nham Thạch. |
| MQ014 | Hỏa Sơn Bất Diệt | Cần một sủng vật Thủy hệ trong ba lô để làm nguội dung nham (bảng ghi "hệ Băng"; VQSV6 không có hệ Băng). |
| MQ015 | Hỏa Sơn Bất Diệt | Thu phục Viêm Long Tí Nị (Long bảo bối) bằng cầu bắt. Đánh ngất nó là phải làm lại. |
| MQ016 | Đồng Bằng Sấm Sét | Gặp Tàn binh giáo phái, hạ 10 Tín Đồ Ma Khống (mỗi trận gặp một nhóm 2 tên), về báo tàn binh. |
| MQ017 | Đường lên Tháp Thiên Không | Đặt 4 tinh thể Băng, Hỏa, Lôi, Phong vào 4 trụ đài. |
| MQ018 | Các tầng Tháp Thiên Không | Thắng "Ảo ảnh thù hận"; nghi thức cho Lôi Miêu tiến hóa lên dạng kế tiếp (nghi thức tự cấp nguyên liệu, vẫn cần đủ cấp). Bảng gọi dạng này là "Cực Lôi Hoàng Hổ"; game dùng dạng tiến hóa có trong dữ liệu gốc. |
| MQ019 | Đỉnh Tháp Thiên Không | Thắng 3 đợt hộ vệ giáo chủ tại cùng một chỗ. |
| MQ020 | Đỉnh Tháp Thiên Không | Đánh bại Cổ Long Hắc Ám (Minh vương Long), nhận Bức thư của cha và danh hiệu Anh Hùng Ryan. Cảnh kết Chương 1. |

  Quy ước chung cho các trận nhiệm vụ: trận boss không chạy trốn được; tên và hình đối thủ lấy từ dữ liệu pet VQSV6. Nền trận dùng địa hình của map; trận trong làng giữ cảnh đêm.
- **Chọn mặc định (TRIAL):** cấp và độ trâu của từng đối thủ; các món thưởng được thay bằng món gần nhất đã có trong game (xem bảng thưởng trong Nhật ký); thứ tự vùng theo bảng nhiệm vụ: Hồ Băng trước rồi mới tới Hỏa Sơn. Bảng nhiệm vụ ghi điểm này "cần chốt".
- **Chương 2 · Hải Vực và Atlantis (MQ021–MQ042)** đặt trên các map biển của Codex, theo thứ tự đường đi: Bến cảng Ryan, Hải Vực Vô Tận, Vòng xoáy lôi đình, Vương Quốc Chìm Atlantis, Hang Động San Hô Lân Quang, Nghĩa Địa Chiến Thuyền, Vực Thẳm Tận Cùng.

| Mã | Map | Cách hoàn thành |
| --- | --- | --- |
| MQ021 | Bến cảng Ryan | Gặp Thuyền trưởng Drake; nhặt gỗ ở 5 đống gỗ và lấy buồm trong kho; về báo Drake. |
| MQ022 | Hải Vực Vô Tận | Gặp thủy thủ đoàn; lấy 3 mẫu nước tím. |
| MQ023 | Hải Vực Vô Tận | Đánh chìm 2 Thủy Quái Bọc Thép. |
| MQ024 | Vòng xoáy lôi đình | Né 3 cột sóng xoáy theo thứ tự. |
| MQ025 | Atlantis | Gặp lính gác Hải Tộc; đặt vũ khí ở cột đá; nói chuyện lại với lính gác. |
| MQ026 | Atlantis | Nói chuyện với Lyra để nhận lời ủy thác. |
| MQ027 | Atlantis | Bảo vệ quả trứng: trụ 6 lượt trước Tiểu đội thiết giáp. |
| MQ028 | Atlantis | Chạm phiến đá ký ức của cha. |
| MQ029 | Hang San Hô | Phá 3 bẫy điện tử theo thứ tự. |
| MQ030 | Hang San Hô | Đối mặt Ảo cảnh nỗi sợ: trụ 5 lượt, không được hạ gục nó. |
| MQ031 | Vòng xoáy lôi đình | Đưa Lôi Miêu lên đài lôi đình. Lôi Miêu có thêm chiêu Lôi Dực Khiêu Vũ (uy lực 260%, 12 lần dùng) từ đây về sau. |
| MQ032 | Nghĩa Địa Chiến Thuyền | Đánh lui oan hồn rồi lục buồng hạm trưởng tìm la bàn áp suất. |
| MQ033 | Nghĩa Địa Chiến Thuyền | Thu phục U Linh Sa Ngư bằng cầu bắt (dùng loài Tấn Cá Kiếm). |
| MQ034 | Vực Thẳm Tận Cùng | Phá 3 trạm phát sóng. |
| MQ035 | Vực Thẳm Tận Cùng | Dẫn cả nhóm qua 3 khe đá nứt theo thứ tự. |
| MQ036 | Vực Thẳm Tận Cùng | Đánh hộ vệ người máy canh phòng giam. |
| MQ037 | Vực Thẳm Tận Cùng | Đập 2 cánh tay robot. |
| MQ038 | Vực Thẳm Tận Cùng | Phá 4 bộ hấp thụ năng lượng ở bốn góc. |
| MQ039 | Vực Thẳm Tận Cùng | Mở khúc hát ru qua la bàn đồng. |
| MQ040 | Vực Thẳm Tận Cùng | Thanh tẩy Cơ Giới Thần Long: trụ 6 lượt, không được hạ gục nó. |
| MQ041 | Vực Thẳm Tận Cùng | Dìu cha chạy qua 3 hành lang sụp đổ theo thứ tự. |
| MQ042 | Atlantis | Đến bên quả trứng. Cảnh kết Chương 2. |

  Bảng nhiệm vụ đặt đồng hồ đếm ngược cho MQ027 (4 phút) và MQ041 (3 phút). Vì trận đánh theo lượt, MQ027 đổi thành trụ 6 lượt, còn MQ041 thành 3 chặng chạy theo thứ tự, không đếm giờ. Cơ Giới Thần Long, robot và bẫy điện tử dùng pet VQSV6 cùng hệ, vì dữ liệu gốc không có pet máy. Các món thưởng chưa có trong game được thay bằng món gần nhất (Nhật ký ghi rõ từng món).
- **Vị trí điểm nhiệm vụ:** chỉ đặt ở ô Kael đi tới được từ lối vào map (tìm bằng loang từ các lối ra) và luôn có ô trống bên cạnh để đứng.
- **Hội thoại:** lời thoại hiện trong khung riêng phía trên nút điều khiển, không vẽ trên canvas nữa, vì trên điện thoại dọc canvas bị cắt mất phần đáy.
- **Chương 3 · Aethelgard và Boran (MQ043–MQ060)** đặt trên các map Lối vào Aethelgard, Miệng Núi Lửa Hắc Diệu, Pháo đài và đấu trường Boran, Đường lên Tầng Mây Khởi Nguyên, Cung điện pha lê.

| Mã | Map | Cách hoàn thành |
| --- | --- | --- |
| MQ043 | Lối vào Aethelgard | Nói chuyện với cha Kael ở doanh trại, nhận Khí Cầu Cổ. |
| MQ044 | Lối vào Aethelgard | Nói chuyện với Lyra dưới ánh trăng. |
| MQ045 | Lối vào Aethelgard | Giữ bánh lái qua 3 tâm bão theo thứ tự. |
| MQ046 | Lối vào Aethelgard | Gặp cư dân Thiên Không, kích hoạt trạm dịch chuyển. |
| MQ047 | Lối vào Aethelgard | Giải mã bản đồ cổ tự ở đài thiên văn. |
| MQ048 | Miệng Núi Lửa Hắc Diệu | Hạ 8 Quái Nham Thạch Cơ Giới (gặp khi đi trong map). |
| MQ049 | Miệng Núi Lửa Hắc Diệu | Phá 2 cổng sắt do lính gác Titan canh. |
| MQ050 | Miệng Núi Lửa Hắc Diệu | Ghi dữ liệu ở 3 trụ xích. |
| MQ051 | Pháo đài Boran | Thắng 3 đợt thiết giáp tiên phong. |
| MQ052 | Pháo đài Boran | Phá lớp Nhiệt Giáp của Nham Bạo Long. |
| MQ053 | Pháo đài Boran | Cầm cự 5 lượt trong lồng sắt. |
| MQ054 | Pháo đài Boran | Kết liễu Nham Bạo Long; riêng trận này Lôi Miêu có chiêu Lôi Kích Băng Hàn. |
| MQ055 | Pháo đài Boran | Nói chuyện với linh hồn Cổ Thú Nham Thạch. |
| MQ056 | Pháo đài Boran | Nói chuyện với Lyra ở doanh trại. |
| MQ057 | Đường lên Tầng Mây | Lần theo 3 cột khói tím rồi chế Khiên Kháng Gương. |
| MQ058 | Cung điện pha lê | Hạ 12 Ảo Ảnh Phi Hành Cơ (mỗi trận một tốp 3). |
| MQ059 | Cung điện pha lê | Bước lên bậc thang khi ba lô có ít nhất 3 sủng vật. |
| MQ060 | Cung điện pha lê | Bước qua cánh cửa gương. Cảnh kết Chương 3. |

  Một số mục tiêu trong bảng nhiệm vụ không làm được đúng nguyên văn trong trận đánh theo lượt, nên được đổi như sau. Ba giai đoạn boss Nham Bạo Long thành ba trận liền nhau. Thanh "Nhiệt Giáp về 0, Boss còn 70% HP" thành trận phá lớp Nhiệt Giáp. Đếm ngược 60 giây ở giai đoạn 3 được bỏ. MQ059 "kiểm tra trang bị và nâng cấp linh thú" thành điều kiện ba lô có ít nhất 3 sủng vật. Nham Bạo Long dùng loài Bạo Long Thú, Quái Nham Thạch Cơ Giới dùng Sừng tê giác bạo long, Ảo Ảnh Phi Hành Cơ dùng Quáng thạch dực long. Các món thưởng chưa có trong game được thay bằng món gần nhất.
- **Chương 4 · Kính Giới và hành trình lên trời (MQ061–MQ080)** đặt trên các map Điện gương, Đỉnh Aethelgard, Cột Mốc Vọng Thiên và Quỹ đạo. Bảng nhiệm vụ ghi chương 4–5 là nội dung mở rộng còn cần duyệt; prototype làm đúng theo bảng.

| Mã | Map | Cách hoàn thành |
| --- | --- | --- |
| MQ061 | Điện gương | Chạm 4 tấm gương thật theo thứ tự. |
| MQ062 | Điện gương | Phá 3 gương ảo giác. |
| MQ063 | Điện gương | Cầm cự 6 lượt trước Bóng ma tâm linh. |
| MQ064 | Điện gương | Đẩy lùi 3 đợt bóng gương theo thứ tự để Lyra hát trọn bài. |
| MQ065 | Đỉnh Aethelgard | Kích hoạt 4 trụ pha lê theo thứ tự Bắc, Đông, Nam, Tây. |
| MQ066 | Đỉnh Aethelgard | Hạ 15 Cận Vệ Gương (mỗi trận một tốp 3). |
| MQ067 | Đỉnh Aethelgard | Đập vỡ Đồng Hồ Vô Tận. |
| MQ068 | Đỉnh Aethelgard | Phá 4 gương phản đòn ở bốn góc. |
| MQ069 | Đỉnh Aethelgard | Đánh bại bản sao Lôi Miêu và bản sao của Lyra. |
| MQ070 | Đỉnh Aethelgard | Cầm cự 5 lượt trong hố đen ý thức. |
| MQ071 | Đỉnh Aethelgard | Đánh bại Kính Giới Thiên Sứ; riêng trận này Lôi Miêu có chiêu Thủy Lôi Thần Hợp Nhất. |
| MQ072 | Đỉnh Aethelgard | Nhặt Khối Lập Phương Hư Vô. |
| MQ073 | Cột Mốc Vọng Thiên | Lượn qua 3 mảnh vỡ theo thứ tự. |
| MQ074–MQ076 | Cột Mốc Vọng Thiên | Chiếu bản đồ sao, nghe bản ghi âm của cha, khởi động Cột Mốc. |
| MQ077 | Cột Mốc Vọng Thiên | Bắn hạ 5 khinh khí cầu trinh sát (gặp khi đi trong map). |
| MQ078 | Cột Mốc Vọng Thiên | Huýt sáo hiệu triệu khi ba lô có đủ 6 sủng vật. |
| MQ079 | Cột Mốc Vọng Thiên | Nói chuyện với Lyra. |
| MQ080 | Quỹ đạo | Phá 3 pháo phòng không theo thứ tự. Cảnh kết Chương 4. |

  Bảng nhiệm vụ cho đối thủ cấp 66–85, nhưng game chỉ có tới cấp 70; cấp đối thủ giờ theo cấp của map (xem mục Cân bằng bên dưới). Boss Seraphina chia thành nhiều trận theo các giai đoạn trong bảng. Mục "QTE" và "tiêu diệt 2 bản sao trong 5 giây" đổi thành trận đánh thường. Các món thưởng chưa có trong game được thay bằng món gần nhất.
- **Chương 5 · Mặt Trăng (MQ081–MQ096)** đặt trên các map Cột Mốc Vọng Thiên, Quỹ đạo, Vành đai cơ khí và Mặt Trăng Đỏ. Bảng ghi chương này cần chủ dự án duyệt, vì có chi tiết mẹ Kael còn sống và kết cục của Thực Thể Thứ 0. Prototype tạm làm đúng theo bảng (TRIAL) để chơi được trọn tuyến; nếu cốt truyện đổi thì chỉ cần sửa khối `PART2.push` của chương 5 trong `quests.js`.

| Mã | Map | Cách hoàn thành |
| --- | --- | --- |
| MQ081 | Cột Mốc Vọng Thiên | Giữ thanh Lôi Đình qua 3 tầng khí quyển theo thứ tự. |
| MQ082 | Quỹ đạo | Phá 8 mìn từ tính (gặp khi đi trong map, mỗi trận một cụm 2). |
| MQ083 | Quỹ đạo | Đánh lui tàu hộ tống rồi đổ bộ lên boong. |
| MQ084 | Quỹ đạo | Hạ 10 Robot Kháng Trọng Lực (mỗi trận một tốp 2). |
| MQ085 | Quỹ đạo | Giúp Lyra đông kết động cơ, rồi phá Lõi nhiệt hạch. |
| MQ086 | Quỹ đạo | Đánh bại Đại Tướng Cơ Giới (không chạy được). |
| MQ087 | Quỹ đạo | Né 3 đợt mảnh vỡ theo thứ tự. |
| MQ088–MQ089 | Mặt Trăng Đỏ | Tìm cửa hầm, mở buồng ngủ đông của mẹ bằng la bàn. |
| MQ090 | Mặt Trăng Đỏ | Cầm cự 6 lượt để bảo vệ hệ thống sự sống. |
| MQ091 | Vành đai cơ khí | Phá 4 tháp plasma. |
| MQ092 | Mặt Trăng Đỏ | Dọn 9 phôi thai hư không (mỗi trận một ổ 3). |
| MQ093 | Mặt Trăng Đỏ | Nói chuyện với Lyra. Lôi Miêu học hẳn chiêu đôi **Uyên Ương Lôi Hải** (sức mạnh 340, 8 lần; TRIAL). |
| MQ094 | Mặt Trăng Đỏ | Cắt 6 ống dẫn titan. |
| MQ095 | Mặt Trăng Đỏ | Đánh bại phân thân Thực Thể Thứ 0 (dùng loài Minh vương Long, máu gấp 6). |
| MQ096 | Mặt Trăng Đỏ | Tái lập phong ấn. Cảnh **Đại kết cục**, sau đó chơi tự do. |

  Các trận "trong 3 phút" và "điều khiển né mảnh vỡ" đổi thành trận thường và chặng theo thứ tự, vì trận đánh theo lượt. Mìn, robot, tháp plasma, Đại Tướng Cơ Giới và Thực Thể Thứ 0 dùng pet VQSV6 cùng hệ, vì dữ liệu gốc không có loài riêng (TRIAL). Cấp đối thủ theo cấp của map (xem mục Cân bằng). Các món thưởng chưa có trong game được thay bằng món gần nhất. Khi xong MQ096, dòng mục tiêu ghi đã hoàn thành cả 96 nhiệm vụ chính và người chơi đi tự do khắp các vùng.

## Sửa lỗi treo game ở chiêu Quỷ hệ cấp 3

Hiệu ứng `shadowTendrils` của pixelfx bị kẹt vòng lặp vô tận với một số seed ngẫu nhiên. Cứ khoảng 15 lần tung chiêu Quỷ hệ cấp 3 thì có 1 lần game đứng hình; test `test_skill_fx.cjs` cũng thỉnh thoảng bị treo vì lỗi này. Đã chạy thử mọi hiệu ứng pixelfx mà game dùng, mỗi hiệu ứng với hàng trăm seed: chỉ có hiệu ứng này treo thật. Chiêu Quỷ hệ cấp 3 giờ mở đầu bằng hiệu ứng `implosion` trên mục tiêu thay cho xúc tu. Thư viện pixelfx đã vendor được giữ nguyên, không sửa.

## Nhiệm vụ phụ SQ001–SQ047

`side_quests.js` thêm 47 nhiệm vụ phụ của bảng nhiệm vụ (5 tuyến A–E). Nhiệm vụ phụ chạy song song với nhiệm vụ chính, nhận được nhiều cái cùng lúc, mỗi cái có tiến độ riêng. Tiến độ nằm trong bản lưu của game (cùng chỗ với nhiệm vụ chính).

- **Mở khóa (TRIAL):** bảng chỉ ghi cấp gợi ý, nên mỗi nhiệm vụ phụ mở khi xong một nhiệm vụ chính có cấp ngay dưới cấp gợi ý, và map của nó đã đi tới được. Ví dụ SQ032 (Lv. 12) mở sau MQ010, SQ001 (Lv. 32) mở sau MQ026, SQ047 mở sau MQ096.
- **Nhận nhiệm vụ:** người giao việc đứng trên map, có dấu **!** xanh trên đầu. Nhiệm vụ do đồ vật giao (rương cổ, bia đá, kính viễn vọng, bảng điều khiển…) thì có một điểm sáng xanh; bấm vào đó để bắt đầu.
- **Cách làm:** giống nhiệm vụ chính. Điểm sáng xanh là chỗ cần đến, điểm sáng cam là trận đánh. Có săn pet hoang dã theo số lượng, bắt sủng vật bất kỳ (SQ043), cầm cự theo lượt (SQ017, SQ040, SQ046) và đấu nhiều trận liền (SQ042, SQ044). Nhật ký ghi từng nhiệm vụ phụ đã mở, việc cần làm tiếp và phần thưởng.
- **Minigame trong bảng** (nhảy theo nhịp, chụp ảnh, hát Perfect, giải mã, QTE) đổi thành các điểm đi theo thứ tự. Mục "trong 2 phút", "trong 3 phút", "5 phút" đổi thành trận thường hoặc cầm cự theo lượt.
- **Phần thưởng:** EXP, kim tiền, vật phẩm, đá và thánh vật như nhiệm vụ chính. Có thêm:
  - **Hảo cảm với Lyra** (tuyến A), hiện trong Nhật ký.
  - **Sủng vật thưởng:** Khốc Tị Mộc Linh (SQ012), Tiểu Bạch Long (SQ013), Cá Kình khổng lồ (SQ015), Sa Vương Cuồng Bạo (SQ016), Hỏa Phượng Hoàng (SQ018), Tuyệt Đối Linh Độ Khuyển (SQ020), Tinh Vân Hạc (SQ022). Loài nào bảng ghi mà game không có thì dùng loài gần nhất.
  - **Chiêu mới cho Lôi Miêu:** Nhịp Bước Uyên Ương (SQ004, sức mạnh 220, 10 lần) và Lôi Bạo Cuồng Nộ (SQ017, sức mạnh 300, 6 lần). Hai con số này là TRIAL.
  - Thưởng chưa có trong game (trang phục, trang bị, danh hiệu có chỉ số, +% chỉ số vĩnh viễn, tốc độ tiến hóa) được thay bằng món gần nhất hoặc giữ thành vật phẩm cốt truyện; Nhật ký ghi rõ từng món.
- **Map:** dùng các map đã có, kể cả các map mới của Codex (Rừng Bậc Thang Ngọc Lục, Đài Quan Sát Lục Bảo, Đầm Phá San Hô Hồng, Hẻm Sông Đồng Đỏ, Phế Tích Thành Đồng). Đối thủ nhiệm vụ phụ là pet VQSV6 cùng hệ, tối đa cấp 70.
- **Test:** `tools/test_side_quests.cjs` kiểm tra khóa/mở theo nhiệm vụ chính, lưu và tải, thua trận rồi thử lại, và chơi trọn cả 47 nhiệm vụ phụ.

Sửa kèm: khi một hội thoại nhiệm vụ kết thúc rồi mở tiếp hội thoại, trận đánh hay cảnh kết, game không còn tự đưa về chế độ đi lại nữa. Trước đây cảnh **Đại kết cục** sau MQ096 bị bỏ qua vì lỗi này. Thông báo cuối các chương 1–4 cũng không còn ghi "chương sau chưa có".

## Cân bằng cấp đối thủ và EXP nhiệm vụ (TRIAL)

Bảng nhiệm vụ cho cấp 1–100, còn game chỉ tới cấp 70. EXP thưởng trong bảng cũng tăng khoảng 1,15 lần sau mỗi nhiệm vụ (MQ096 thưởng 50.000.000 EXP). Đo thử thì chỉ riêng EXP nhiệm vụ đã đưa Lôi Miêu lên cấp 70 ở MQ049, nên từ Chương 3 trở đi không còn lên cấp nữa. Cách cân bằng mới:

- **Cấp đối thủ nhiệm vụ** lấy theo cấp pet hoang dã của map nơi diễn ra trận (`customWildAreas`, dựng theo tuyến đường trong `tools/atlas_wild.py`). Đối thủ thường lấy cấp cao nhất của map, boss (không chạy được hoặc máu từ gấp 3) thêm 2 cấp, tối đa 70. Pet nhiệm vụ gặp khi đi trong map ra cấp trong khoảng cấp của map đó. Các trận riêng của Chương 1 (MQ001–MQ009, ở làng và rừng chưa có bảng pet) giữ nguyên.
- **EXP nhiệm vụ chính (MQ010–MQ096)** tính theo đường cong lên cấp của game (`expToReach`): mỗi nhiệm vụ cho khoảng một nửa số EXP cần để đi từ cấp map của nhiệm vụ này lên cấp map của nhiệm vụ sau, ít nhất bằng 35% một cấp. Phần còn lại đến từ đánh pet hoang dã. Chỉ riêng EXP nhiệm vụ thì Lôi Miêu lên cấp đều và chạm 70 ở nhiệm vụ cuối. Ví dụ: MQ010 7.800 EXP, MQ042 28.000 EXP, MQ096 200.000 EXP.
- **Nhiệm vụ phụ:** EXP bằng khoảng một cấp ở cấp map của nhiệm vụ. Sủng vật thưởng vào đội ở cấp của map đó.
- Dòng thưởng trong Nhật ký và thông báo hoàn thành hiện số EXP mới. Vật phẩm, đá và thánh vật giữ nguyên.
- Test `test_chapter1.cjs` kiểm tra cấp boss MQ086, cấp pet săn ở Quỹ đạo và việc EXP nhiệm vụ chỉ chạm cấp tối đa ở cuối truyện.

## Chỉ đường nhiệm vụ

Thế giới có hơn 40 map, nên game chỉ lối cho nhiệm vụ đang làm:

- **Dòng mục tiêu** ghi thêm `➜ đi lối …` khi chỗ cần đến nằm ở map khác. Đó là lối ra trên map hiện tại dẫn tới map đích theo đường ngắn nhất (tính theo số lần chuyển map, dựa trên các lối của map).
- **Trên sân:** lối cần đi sáng màu xanh nhạt và có mũi tên ➜. Một mũi tên nhỏ cạnh Kael luôn chỉ về phía cần đi: xanh nhạt khi phải sang map khác, vàng khi điểm cần đến ở ngay map này.
- **Bản đồ (nút Bản đồ):** chọn sẵn lối hoặc điểm nhiệm vụ; bấm **Chỉ đường** để vẽ vệt đường trên sân như trước.
- Áp dụng cho mọi nhiệm vụ chính (cả MQ001–MQ009 của Chương 1). Khi đã xong cốt truyện, chỉ đường theo nhiệm vụ phụ đang làm đầu tiên.
- Test `test_chapter1.cjs` đi theo chỉ đường từ làng tới map của từng nhiệm vụ MQ010–MQ096.

## Sửa lỗi nhân vật lòi ra ngoài map trên điện thoại

Trên điện thoại dọc, khung hình bị cắt và bị bảng tên vùng (trên) cùng cụm nút bấm (dưới) che. Trước đây camera không được nhìn quá mép map, nên khi Kael tới mép (ví dụ vào Mặt Trăng Đỏ từ lối phía trên) thì nhân vật nằm dưới bảng tên vùng, đầu lòi ra ngoài mép map hoặc bị cắt nửa người ở mép màn hình.

- `cameraOf` (chỉ khi màn hình dọc, trừ trong tiệm) cho camera nhìn quá mép map một khoảng (trên 95, dưới 105, hai bên 90 điểm ảnh của khung 480×360), phần ngoài map tô nền tối như các map nhỏ. Kael luôn nằm giữa bảng tên vùng và cụm nút. Trên máy tính hoặc khi xoay ngang, camera giữ như cũ.
- Khi vào map qua lối đặt ở hàng ô trên cùng, Kael xuất hiện lùi vào một hàng (nếu ô đó đi được), để đầu nhân vật không vẽ ra ngoài hình map.

## Sửa đồ họa mờ và vỡ trên điện thoại

- **Nguyên nhân 1:** sân chơi được vẽ vào khung 480×360 điểm ảnh rồi trình duyệt phóng to khoảng 6,5 lần lên màn hình điện thoại (độ phân giải ×3). Chữ vẽ trên sân bị vỡ hạt; trên trình duyệt làm mịn khi phóng to thì cả hình bị mờ. Giờ canvas sân chơi có `FIELD.k` điểm ảnh thật cho mỗi điểm ảnh logic (k = tỉ lệ hiển thị × devicePixelRatio, làm tròn, tối đa 6). Mọi thứ vẫn vẽ theo tọa độ 480×360 qua `setTransform(k)`, nên logic game không đổi. Hình pixel được phóng một lần theo số nguyên (khối điểm ảnh sắc nét) và chữ vẽ ở độ phân giải màn hình. Màn trận đấu vốn đã có cách tương tự (`DUEL.k`).
- **Nguyên nhân 2:** `tools/render_village_south.py` (phần làng phía nam) lưu `village-south.webp` và `village-south-chart.webp` dạng nén có mất chất lượng, làm nhòe nét pixel. Tool giờ lưu không mất chất lượng (`lossless=True`) và hai ảnh đã được dựng lại; file còn nhỏ hơn bản cũ.

## Dọn hiển thị trên điện thoại

Chạy thử các màn chính trên khung iPhone (hội thoại, trận đấu, menu, nhật ký, túi đồ, sủng vật, tiệm, bản đồ) và sửa:

- **Bia gỗ (MQ001):** ảnh gốc chỉ 18×13 điểm ảnh nhưng bị phóng to hơn 10 lần, thành vài khối vuông chiếm cả nửa sân trận. `drawFitted` giờ phóng tối đa 4 lần cho ảnh nhỏ dưới 24 điểm ảnh; sprite pet vẫn phóng theo số nguyên lớn nhất vừa khung như trước.
- **Chữ trên sân:** khi màn hình dọc, dòng gợi ý `E …` (bị cần điều khiển che) và tên vùng vẽ mờ trên sân (nằm sau bảng tên vùng) không vẽ nữa, vì nút tròn và bảng tên vùng đã hiện đúng nội dung đó. Trên máy tính vẫn hiện như cũ.
- **Lôi Miêu đi theo Kael ngoài sân:** trước đây vẽ từ ảnh thu nhỏ 24×21 (`loi-mieu-field.webp`) nên nét bị nhòe. Vì canvas sân giờ có nhiều điểm ảnh thật cho mỗi điểm ảnh logic, game vẽ thẳng hình gốc 94×82 (`loi-mieu.webp`), thu nhỏ có làm mịn, cùng kích thước như cũ. Ảnh 24×21 chỉ còn là ảnh dự phòng.

## Cửa hàng: tùy thân ở mọi nơi, hai tiệm bán hàng riêng (TRIAL)

- **Tùy thân cửa hàng** (nút trong menu, phím B) trước đây chỉ mở ở làng biên giới, nên từ Chương 2 trở đi không mua được cầu hay thuốc, trừ khi mua trong trận với giá gấp đôi. Giờ cửa hàng tùy thân mở ở mọi nơi Kael đi lại (theo cách của VQSV6), bán đủ danh mục với giá niêm yết. Trong trận vẫn giá gấp đôi như cũ.
- **Tiệm thuốc** chỉ bán đồ ăn, thuốc hồi phục, đá hồi sinh và Tị quái hàn (đạo cụ túi từ dòng 4 trở đi).
- **Tiệm bùa** bán cầu bắt pet, vật phẩm mang theo (bùa), đá tiến hóa, sách kỹ năng và vật phẩm VQSV5.
- Hai tiệm cộng lại đủ cả danh mục; bán lại đạo cụ ở đâu cũng được.
- Dòng gợi ý ở vùng pet hoang dã giờ chỉ tới Tùy thân cửa hàng trong menu.
- Test: `tools/test_shops.cjs`.

## Lôi Miêu tiến hóa thì con đi theo cũng đổi hình

Sau khi Lôi Miêu tiến hóa (ví dụ thành Thiểm Điện Miêu), con đi theo Kael ngoài sân dùng hình pixel của dạng mới, giống trong trận; quay mặt theo hướng Kael. Chưa tiến hóa thì vẫn dùng hình Lôi Miêu như cũ.

## Kael nét hơn ngoài sân

Hình Kael ngoài sân (`kael_field.png`, 32×40 mỗi tư thế) được thu nhỏ từ bộ hình gốc `kael_pixel_v2.png` (mỗi tư thế khoảng 260×330), nên mất mặt, khóa thắt lưng và khăn. `tools/pixel_art.py` giờ dựng thêm `kael_field_hd.webp`: cùng 16 tư thế nhưng 128×160 mỗi tư thế, lưu không mất chất lượng. Game vẽ bản HD ở đúng kích thước cũ (32×40 điểm ảnh logic) trên canvas độ phân giải cao, có làm mịn khi thu nhỏ; bản 32×40 vẫn giữ làm dự phòng.

NPC trong làng (trưởng làng, dược sĩ, dân làng, người gác) chỉ có hình 18–21×38 điểm ảnh và repo không có bản lớn hơn. Đã thử phóng kiểu Scale4x nhưng gần như không khác, nên giữ nguyên. Muốn NPC nét như Kael thì cần vẽ lại hình NPC ở độ phân giải lớn hơn.

## NPC đi lại ngẫu nhiên (TRIAL)

`ambient_npcs.js` cho một vài NPC đi lại quanh chỗ đứng của mình:

- **Làng biên giới:** Dân làng (NPC cũ) và ba người qua đường mới: Bà bán hoa, Thợ săn trẻ, Ông lão câu cá.
- **Bến cảng Ryan:** Thủy thủ, Cô bán cá. **Atlantis:** Cư dân Hải Tộc, Lính tuần Hải Tộc. **Lối vào Aethelgard:** Lữ khách tầng mây.
- Mỗi người qua đường có 2 câu thoại; bấm Nói chuyện như NPC thường. Hình là người dân gốc của VQSV5 (mục "Nhân vật truyện và chân dung trong hộp thoại"), không còn dùng lại hình bốn NPC trong làng.
- **Cách đi:** cứ 1,7–4,7 giây bước một ô theo hướng ngẫu nhiên, không xa nhà quá 3 ô. Không bước vào ô bị chặn, ô lối ra hay ô của NPC khác. Chỉ bước vào ô thoáng (ít nhất 3 trong 4 ô xung quanh đi được), để không chắn lối hẹp. Đứng yên khi Kael ở trong 3 ô (để nói chuyện), khi đang hội thoại, trong trận và trong đêm tập kích MQ006–MQ008.
- NPC giao nhiệm vụ và người bán hàng vẫn đứng yên, để chỉ đường nhiệm vụ và test luôn tìm thấy họ.
- Test: `tools/test_ambient_npcs.cjs`.

## NPC trong làng: giữ hình gốc, chỉ làm nét

Theo ý chủ dự án, bốn NPC trong làng (người gác làng, dược sĩ, dân làng, người gác) giữ đúng hình gốc, chỉ tăng độ phân giải. `tools/sharpen_npcs.py` lấy hình gốc 18–22×38 (`assets/illustrations/<tên>.webp`), phóng to 4 lần (Lanczos), lọc nhiễu (median), làm rõ cạnh (unsharp mask), gom màu thành mảng sạch (36 màu, không dither), làm viền ngoài rõ và thêm một nét viền tối mảnh. Kết quả lưu ở `<tên>_hd.png`; game vẫn vẽ cao 38 điểm ảnh như cũ (thu nhỏ có làm mịn khi màn hình ít điểm ảnh hơn hình).

Hai lần vẽ lại trước đó vẫn giữ trong repo để tham khảo, game không dùng: `tools/draw_npcs.py` (vẽ tay theo bố cục hình gốc, `<tên>_redraw.png`) và `tools/npc_from_kael.py` (tô lại từ hình Kael, mục dưới).

## Bộ NPC thay thế theo kiểu Kael (chưa dùng trong game)

`tools/npc_from_kael.py` tạo bốn NPC trong làng từ chính bộ hình đi bộ 4 hướng của Kael (`kael_field_hd.webp`): nhận ra từng phần (tóc, da, khăn, áo, vải quấn, đồ da, la bàn, quần, ủng) theo màu và vị trí, tô lại theo màu của NPC mà vẫn giữ độ sáng tối, rồi thêm khăn trùm cho người gác và kẹp tóc vàng cho dược sĩ. Kết quả là `assets/characters/npc_<tên>_sheet.webp` (đủ 16 khung) và `assets/illustrations/<tên>_kael.png` (khung đứng nhìn thẳng). Chủ dự án đã chọn giữ hình gốc làm nét, nên bộ này không dùng trong game (chỉ để tham khảo).

## Màn hình 16:9

- Sân chơi giờ vẽ ở 640×360 điểm ảnh logic (16:9, 32×18 ô) thay cho 480×360 (4:3). Hằng số `VIEW_W`, `VIEW_H` trong `index.html` dùng cho camera, độ phân giải canvas, gợi ý trên sân, thông báo, hộp thoại dự phòng và `followKael` (`village_ui.js`). Phần ngoài mép map hẹp tô xanh rừng sẫm.
- Khi xoay ngang điện thoại hoặc chơi trên máy tính, toàn bộ màn hình game (sân, thanh trên, nút bấm, màn trận) nằm trong một khung 16:9 ở giữa, thừa ra thì là viền tối (`expedition.css`, `@media (orientation: landscape)`). Khi cầm dọc, game vẫn phủ kín điện thoại như trước, vì khung 16:9 khi cầm dọc sẽ quá nhỏ.
- Màn trận đấu giữ bố cục rộng 480 riêng của nó. Thẻ cảnh kết và màn thua (bố cục 480) được đặt vào giữa khung 640.
- Sửa lỗi map có thể biến mất trên điện thoại sau khi đổi sang 16:9: canvas sân chơi giới hạn khoảng 5 triệu điểm ảnh (16:9 tối đa gấp 4, 2560×1440) vì canvas 3840×2160 có thể ra trắng trên một số máy; khung 16:9 khi xoay ngang có cách tính dự phòng cho trình duyệt chưa hiểu `dvh` hoặc `min()`.
- **Map vừa khung hình:** map nhỏ hơn phần màn hình đang thấy (ví dụ làng rộng 24 ô trong khung 16:9 rộng 32 ô, Mặt Trăng Đỏ rộng 16 ô) giờ được phóng to vừa đủ để phủ kín khung, không còn dải trống hai bên (`fieldZoom` trong `index.html`; tính theo phần canvas thực sự hiện ra sau khi bị cắt cho vừa màn hình). Map lớn giữ cỡ 1×. Vệt chỉ đường (`drawTrailGuide`) giờ vẽ trong tọa độ map nên cuộn cùng map.

## Vẽ map bằng Tiled

Có thể vẽ map mới bằng [Tiled](https://www.mapeditor.org) (miễn phí, Windows/Mac/Linux) rồi đưa vào game bằng một lệnh. Map Tiled có đủ va chạm, lối đi, NPC, rương, pet hoang dã và chỗ làm nhiệm vụ; các hệ thống cũ (chỉ đường nhiệm vụ, bản đồ nhỏ, lưu/tải, gặp pet, NPC đi lại) dùng được ngay.

**Thư mục `tiled/` (ngoài `prototype/`, không đóng gói vào game):**

- `tiled/vqsv.tiled-project`: mở file này trong Tiled (File > Open File or Project). Nó khai sẵn các loại đối tượng (`player`, `link`, `door`, `npc`, `chest`, `wild`, `quest`, `block`, `water`, `shallow`, `walk`) kèm ô nhập thuộc tính.
- `tiled/tilesets/`: 11 bộ gạch thật của VQSV5 (`vqsv5_bo00`–`vqsv5_bo10`, mỗi mảnh một ảnh, lưới 20 px, neo góc dưới trái như trong game), bộ gạch va chạm `va_cham` (Chặn, Nước sâu, Nước nông, Chặn vách, Đi được) và bộ hình NPC `nhan_vat` (hình NPC của chính game: bốn NPC trong làng và 29 nhân vật truyện).
- `tiled/templates/`: mẫu đối tượng để kéo thả (trong Tiled: View > Views and Toolbars > Templates, rồi chọn mẫu và bấm lên map): Kael, lối đi, cửa vào nhà, 4 NPC có hình, rương kim tiền, rương vật phẩm, vùng pet hoang dã, chỗ nhiệm vụ, vùng chặn, nước sâu, nước nông, mở lối. Đối tượng đặt từ mẫu đã có sẵn loại và thuộc tính, chỉ cần sửa lại (vd `target` của lối đi, lời thoại NPC).
- `tiled/vqsv5/`: 68 map VQSV5 đã chuyển sang Tiled, để xem hoặc chép từng phần. Map đi lại đang dùng trong game vẫn dựng bằng `tools/build_vqsv5_walk_maps.py`, không đổi.
- `tiled/maps/`: map sẽ vào game. Hiện có map mẫu `rung_tay.tmj` (TRIAL), `hoc_vien_boran.tmj`, 11 map `thuy_moc_*.tmj` của vùng Thủy Mộc Thôn và 12 map `bich_thuy_*.tmj`, `son_dong.tmj` của vùng Bích Thủy Thành (hai mục cùng tên).
- Bộ gạch của VQSV Liệt Hỏa Rebuild (`tools/tiled_vqsv6.py`, ô 16 px): `vqsv6_mod0`–`vqsv6_mod6` (mảnh 16 × 16 trên ảnh lưới), `vqsv6_mod1_lon`, `vqsv6_mod4_lon`, `vqsv6_mod5_lon` (mảnh lớn hơn ô), `vqsv6_canh` (249 hình nhà, cây, cửa… của mọi phòng), `vqsv6_nhan_vat` (175 hình người dân và pet đi dạo, ảnh nằm ở `prototype/assets/characters/vqsv6/`) và `va_cham_16` (gạch va chạm 16 px).

**Vẽ một map mới:**

1. Trong Tiled: File > New > New Map. Orientation: Orthogonal, Tile size 20 × 20 (dùng gạch VQSV5) hoặc cỡ khác nếu dùng bộ gạch riêng (ô phải vuông). Map Infinite (vô hạn) cũng được: công cụ lấy khung bao quanh mọi ô đã vẽ, đối tượng dời theo. Lưu vào `tiled/maps/` dạng `.tmj` hoặc `.tmx`. Mỗi ô Tiled là một ô đi lại; game giữ nguyên độ phân giải gạch và co giãn cho vừa ô 20 điểm ảnh.
2. Map > Map Properties, thêm thuộc tính: `id` (chữ thường không dấu, vd `hang-da`), `title` (tên hiện trong game). Tùy chọn: `wildAreas` (bảng pet hoang dã VQSV6, vd `1-1,1-2`), `vqsv5Maps` (bảng pet VQSV5 của map số đó, vd `17`), `battleTerrain` (địa hình trận đấu VQSV5), `background` (màu nền), `badge = true` (lần đầu vào được 1 huy hiệu như vùng mới; mặc định không), `music` (nhạc nền, vd `v5-2`, xem mục Nhạc nền), `vqsv5Chests` (số map VQSV5: nhận các rương thật của map đó), `replace = true` (thay map có sẵn cùng `id`).
3. Lớp gạch: lớp thường vẽ dưới nhân vật. **Gạch VQSV5 tự chặn (TRIAL):** 78 mảnh gạch hầu như lúc nào cũng là vật cản trong 68 map gốc (cây, đá, gốc cây, vách...) có thuộc tính `chan`, nên vẽ chúng ở lớp dưới nhân vật là các ô đó tự bị chặn, kể cả khi lật hay xoay gạch. Đo trên 68 map: cách này bắt được khoảng 1/3 số ô chặn thật, đúng khoảng 96%; phần còn lại (mép nước, tường vô hình...) vẫn tô ở lớp `Va chạm`. Ô nào không muốn chặn thì tô gạch "Đi được" lên lớp `Va chạm`. Đặt thuộc tính map `autoBlock = false` để tắt hẳn (các map VQSV5 xuất ra đã đặt sẵn, vì chúng có lớp va chạm thật). Lớp có tên bắt đầu bằng `Trên` (hoặc `Above`, hoặc thuộc tính `above = true`) vẽ đè lên nhân vật: tán cây, mái nhà. Lớp tên `Va chạm` (hoặc `Collision`) không hiện trong game: tô gạch của bộ `va_cham` vào ô nào thì ô đó bị chặn, là nước sâu (chặn, có pet nước bên cạnh) hay nước nông (lội được, gặp pet nước). Gạch có thuộc tính `collides = true` hoặc `terrain` cũng chặn ô ở lớp thường. Lớp ẩn không được vẽ; lớp va chạm ẩn vẫn có tác dụng. Lớp nhóm và lớp ảnh (một bức tranh nền vẽ sẵn) đều dùng được.
4. Lớp đối tượng: thêm đối tượng, chọn Class:
   - `player`: chỗ Kael đứng khi vào map lần đầu.
   - `link`: lối sang map khác. `target` là id map đích. `spawnX`, `spawnY` là ô đến ở map đích (để -1 thì tự tính khi hai map Tiled có lối nối nhau). `backX`, `backY` thêm luôn lối quay lại vào map đích ở ô đó, rồi tự tính ô đến hai chiều. Lối ở mép map thì đi ra khỏi mép là sang (trước khi gặp người gác làng, lối mép map còn khóa như mọi lối khác); hình chữ nhật phủ nhiều ô là nhiều ô lối đi. `door` là cửa vào nhà (bấm nút để vào), lối quay lại thành cửa ra.
   - `npc`: tên đối tượng là tên NPC; `art` là `elder`, `herbalist`, `villager`, `scout`, một nhân vật truyện (`lyra`, `drake`, `spirit`…, danh sách trong `tools/build_story_characters.py`) hoặc đường dẫn ảnh trong `assets/`; `dialogue` mỗi dòng một câu. Đặt NPC bằng mẫu `npc_*` (hoặc bằng hình trong bộ `nhan_vat`) thì thấy luôn hình NPC trên map và không cần `art`.
   - `chest`: `gold` (kim tiền) hoặc `item` (mã vật phẩm VQSV5) + `quantity`.
   - `wild`: pet hoang dã riêng của map: `pets` (vd `vqsv6-db-33, vqsv6-db-86`), `levels` (vd `3-5`), `quality`, `water`.
   - `quest`: tên đối tượng là khóa chỗ làm nhiệm vụ (bỏ phần id map): `MQ030:0` là chỗ thứ nhất của MQ030, `MQ030:npc` là người giao, `SQ001:2`, `ambient:<id>`. Nhiệm vụ vẫn đặt chỗ theo tỉ lệ map như cũ; có ghim thì bắt đầu tìm ô trống từ chỗ ghim.
   - `block`, `water`, `shallow`, `walk`: vùng chữ nhật đổi va chạm (chặn, nước sâu, nước nông, mở lại).
   - Đối tượng gạch không chọn Class được vẽ vào ảnh như đồ trang trí.
   - **Lớp chiều sâu:** lớp đối tượng có thuộc tính `depth = true` (hoặc tên bắt đầu bằng `Chiều sâu`/`Depth`). Đối tượng gạch trong lớp này (nhà, cây, cột đèn) được vẽ vào ảnh nền, rồi vẽ lại đè lên Kael và NPC khi họ đứng phía sau chân hình, như game gốc xếp actor theo chiều sâu. Chân hình là đáy hình, hoặc thuộc tính `footY` của gạch (số điểm ảnh tính từ mép trên hình; các hình trong bộ `vqsv6_canh` có sẵn).
5. Lưu, rồi trong `vqsv-unified-game` chạy `python3 tools/import_tiled.py`. Lệnh đọc mọi map trong `tiled/maps/`, báo lỗi bằng tiếng Việt (thiếu `target`, map vô hạn, ô không vuông, id trùng, lối đi trùng ô...), ghi ảnh vào `prototype/assets/maps/tiled/`, dữ liệu vào `prototype/data/tiled_maps.json`, rồi tự chạy `build_prototype_bootstrap.py`. `--check` chỉ kiểm tra. `--show` in thêm sơ đồ va chạm của từng map bằng chữ (`#` chặn, `~` nước sâu, `,` nước nông, `K` Kael, `L` lối đi, `N` NPC, `R` rương, `Q` chỗ nhiệm vụ).
6. Vẽ liên tục: chạy `python3 tools/import_tiled.py --watch` (để cửa sổ đó chạy) và `node serve.mjs` trong `prototype/`. Mỗi lần bấm lưu trong Tiled, công cụ tự đọc lại; tải lại trang game là thấy map mới. Mở game bằng `http://127.0.0.1:4177/?vacham` để thấy ô bị chặn trên mọi map: đỏ là chặn (vật cản, NPC, rương), xanh dương là nước sâu, xanh nhạt là chỗ lội, khung vàng là lối đi.

**Đã thử với chương trình Tiled thật (bản 1.8.2):** Tiled mở được bộ gạch, mẫu đối tượng và map xuất ra; map Tiled lưu lại dạng `.tmx`, `.json`, tileset `.tsx`, gạch nhúng trong map, dữ liệu base64/zlib/gzip, mẫu đối tượng giữ nguyên hoặc đã tách đều cho cùng một kết quả. Bộ vẽ của chính Tiled (`tmxrasterizer`) vẽ cả 68 map VQSV5 giống hệt từng điểm ảnh với ảnh công cụ tạo ra, nên trong Tiled thấy gì thì vào game y như vậy. Lớp nén zstd đọc được khi có Python 3.14 hoặc gói `zstandard` (`pip install -r requirements.txt`); thiếu thì công cụ báo cách cài. Đã thử map vô hạn và map nén zstd do chính Tiled lưu ra. Test tự so với Tiled khi máy có cài (`apt-get install tiled`), không có thì bỏ qua phần đó.

**Bắt đầu từ map VQSV5:** `python3 tools/tiled_vqsv5.py map 17 --out tiled/maps/ten_moi.tmj` xuất map VQSV5 số 17 ra một file mới để sửa. `python3 tools/tiled_vqsv5.py` dựng lại toàn bộ bộ gạch, file dự án và 68 map. Đọc lại một map VQSV5 vừa xuất cho ra đúng từng điểm ảnh và đúng va chạm như map đi lại trong game (đã thử đủ 68 map).

**Map mẫu (TRIAL):** `tiled/maps/rung_tay.tmj`, "Rừng Rậm Phía Tây", dựng từ map VQSV5 số 17. Đi ra mép tây làng (ô 0,10) là sang. Suối được tô nước sâu, có hai chỗ nước nông lội qua; có Bác Tiều Phu, Cô Hái Nấm, hai rương (3 Bánh bích quy, 300 kim tiền) và pet hoang dã giống Rừng Rậm Phong Lôi (bảng `1-1,1-2`). Không nằm trên đường nhiệm vụ chính. Muốn bỏ thì xóa file rồi chạy lại `python3 tools/import_tiled.py`.

**Map thứ hai:** Học viện Boran (`tiled/maps/hoc_vien_boran.tmj`), dựng từ map VQSV5 số 27 bằng `tools/tiled_vqsv5.py`, với thuộc tính `vqsv5Chests = 27` để nhận rương thật của map đó (mục Rương dời chỗ và Học viện Boran).

**Trong game:** map Tiled có thêm `tiled: {base, overlay, background, cell}`; `drawMap`/`drawForeground` vẽ ảnh co giãn vừa `width × height` ô, va chạm dùng chung lưới số của map VQSV5 (`BLOCK5`, `terrainAt`). `place()` trong `quests.js` đọc ghim `questSpots`. `?vacham` bật `drawCollision` trong `index.html` (chỉ để kiểm tra, người chơi bình thường không thấy). Test: `tools/test_tiled_import.cjs`.

## Nhạc nền từ MIDI gốc

Game giờ có nhạc nền, dùng đúng 16 bản nhạc MIDI gốc: VQSV5 `music/0.mid`–`8.mid`, VQSV6 `data/sound/0.mid` và 6 bài của bản VQSV Liệt Hỏa Rebuild (FIX 2.7). Trước đây chỉ có âm thanh hiệu ứng.

- **Cách phát:** `tools/build_music.py` đọc MIDI (bộ đọc riêng `tools/midi_read.py`, không cần thư viện) và ghi `prototype/data/music.js` (12.395 nốt, 117 KB). `prototype/music.js` phát lại bằng Web Audio: mỗi nhạc cụ General MIDI được tổng hợp bằng sóng và đường bao (kiểu chiptune), trống bằng tiếng ồn lọc, bài lặp lại như máy J2ME gốc. Âm sắc là của prototype, không phải âm sắc máy điện thoại gốc; âm lượng từng bài được cân cho gần bằng nhau. Bộ ước lượng độ to tính mỗi tiếng trống theo đúng đường tắt dần (hàm mũ) và bộ lọc tiếng ồn của nó; trước đây phần trống bị tính dư gần 3 lần, nên bài nhiều trống bị vặn nhỏ quá (bài 3 VQSV5, nhạc trận Liệt Hỏa). Đo bằng cách dựng offline trong Chromium ở 44,1 kHz, 16 bài nay có độ to (RMS) 0,021–0,039. `sound_fx.js` không đổi.
- **Bài nào ở đâu (giải mã từ `vqsv5.jar`):** lớp `ai` phát `/music/<số>.mid`; bảng `ak.e` trong `data/data.d` cho mỗi map VQSV5 một bài: 0 phố, quảng trường, cửa hàng, nhà dân · 1 học viện, đấu trường · 2 ngoại thành, cao nguyên, rừng phía tây · 3 di tích, phế tích · 4 bến tàu, vực Bắc Hải · 5 rừng u ám, rừng thần bí, trường cũ · 8 bầu trời, Thiên Không Thành. Bài 6 phát khi vào trận (`ak.k()`), bài 7 ở màn hình chính (`ag.e()`). VQSV6 chỉ có một bài.
- **Trong game:** trận đấu dùng bài 6 (trận với pet VQSV6 dùng nhạc trận của bản Liệt Hỏa Rebuild, xem dưới); cảnh kết chương và kết thúc dùng bài 7; thua trận thì tắt nhạc. 12 vùng khám phá dựng trên map VQSV5 dùng đúng bài của map gốc (rừng, suối, đồng cỏ, cao nguyên, hẻm núi, rừng thông, đồng bằng sấm: bài 2; hồ: bài 4; bãi tro, đầm mực: bài 5; dải mây, thánh địa: bài 8). Làng và hai tiệm dùng bài phố (0). Các map atlas chỉ được ghép với map VQSV5 theo hình dáng, nên bài chọn theo chủ đề vùng (TRIAL, bảng `BY_MAP` trong `tools/build_music.py`): ví dụ băng nguyên và Atlantis dùng bài VQSV6 (chậm, êm), tháp và phế tích bài 3, biển bài 4, vực thẳm và núi lửa bài 5, tầng mây bài 8, đấu trường Boran bài 1, bến cảng bài 0. Map vẽ bằng Tiled đặt thuộc tính `music` (`v5-0` … `v5-8`, `v6-0`, `fix-1` … `fix-6`); map VQSV5 xuất sang Tiled đã mang sẵn bài gốc của nó.
- **Nhạc VQSV Liệt Hỏa Rebuild (FIX 2.7):** bản này có 7 bài, nằm trong `sources/game/VQSV_FIX_2.7.zip` của repo (`app/modules/sound/original/`). `0.mid` giống hệt bài VQSV6 ở trên; `1.mid` … `6.mid` thành các bài `fix-1` … `fix-6`. `tools/build_music.py` đọc thẳng trong ZIP, không chép tệp ra ngoài; test so mã băm SHA-256 của 6 bài với bảng kiểm kê `asset_review/vqsv_fix_2_7_inventory.csv`.
  - *Bản đó dùng nhạc thế nào* (mã dịch ngược trong ZIP, `game/l.java`, `game/e.java`, và bảng `script/media.mid`, mỗi map một hàng): bài 4 phát khi vào trận, cả trận hoang dã lẫn trận sự kiện không có bài riêng (`W.a(4, 1)`). Mỗi map có một bài: bài 3 ở 39 trong 102 map, bài 6 ở 23, bài 5 ở 21, bài 1 ở 11 (có map đầu tiên), bài 2 ở 5. Khi một sự kiện cốt truyện đang diễn ra, nó có thể đổi sang bài riêng; bài 1 còn là nhạc trận riêng của 7 sự kiện. Tên và mô tả từng bài trong `data/music.js` lấy từ đúng phép đếm này.
  - *Trong game:* trận với pet VQSV6 dùng `fix-4`, trận với pet VQSV5 vẫn dùng bài 6 của VQSV5. 23 map Thủy Mộc Thôn và Bích Thủy Thành lấy từ bản đó phát đúng bài `media.mid` ghi cho phòng của nó: `fix-3`, trừ Thủy Mộc Thôn hạ 2 phát bài VQSV6 (`v6-0`) và Sơn Động phát `fix-5`; hai mục Vùng. 3 bài còn lại chưa đặt cho map nào; muốn dùng thì thêm vào `BY_MAP` hoặc đặt thuộc tính `music` của map Tiled.
- **Điều khiển:** Menu > Hệ thống > "Nhạc nền: bật/tắt" và thanh âm lượng riêng, hoặc phím H. Lựa chọn lưu trên trình duyệt. Như âm thanh hiệu ứng, nhạc chỉ bắt đầu sau lần chạm hoặc bấm phím đầu tiên, và tạm dừng khi chuyển sang tab khác.
- Test: `tools/test_music.cjs` (dữ liệu khớp tệp MIDI, 6 bài Liệt Hỏa khớp mã băm của bảng kiểm kê, phép đếm `media.mid`, bảng bài của map VQSV5, chọn bài theo chế độ và map, nhạc trận theo pet VQSV5/VQSV6, bộ hẹn giờ phát nốt và lặp bài với AudioContext giả, chỗ gắn vào trang). Đã dựng thử từng bài offline trong Chromium và đo mức âm: không bài nào câm hay vỡ tiếng; trong game, trận với pet VQSV6 phát `fix-4`, với pet VQSV5 phát bài 6.

## Độ trung thành lâu dài (pet VQSV5)

Trước đây độ trung thành chỉ có trong một trận. Nay nó đi theo từng pet VQSV5 và được lưu cùng tiến trình, đúng như bản gốc (`vqsv5.jar`, byte 6 của lớp pet `al`):

- **Giá trị đầu và mức tối đa:** 100 với pet hạng 1–3, 120 với hạng 4–5 (`ak.o = [100, 120]`, chọn theo hạng / 4). Ở 120, pet được +20% sát thương; dưới 41 thì 25% số lần không nghe lệnh (đã có từ trước).
- **Mất:** 1 mỗi lần được đưa vào sân bằng nút đổi pet (`ak.an()`), 10 khi bị hạ trong trận (`ak.b(z,z,int)`), và một phần khi trúng kỹ năng 26 Quân tâm tan rả. Pet biết kỹ năng 40 Trung thành đồng bọn không bao giờ bị mất (bản gốc kiểm tra kỹ năng 40 ở cả ba chỗ).
- **Hồi:** Hưng phấn cô +30, Mật tâm đường hồi đầy, không vượt mức tối đa (`ak.U()` gọi `ak.r(30)` và `ak.r(-1)`). Hai món này có trong rương bản đồ và Bảo rương (bảng 0 và 1), không cửa hàng nào bán (bản gốc cũng không bán). Trước đây chúng bị đổi ra 200 và 500 kim tiền; nay vào Túi. Dùng trong Túi, ngoài trận: mỗi pet VQSV5 trong ba lô có một nút kèm độ trung thành hiện tại.
- Màn Sủng vật hiện "Trung thành x / 100 (hoặc 120)" cho pet VQSV5. Pet VQSV6 không có độ trung thành, như bản gốc VQSV6.
- Test: `tools/test_loyalty5.cjs`.

## Rương trên các map atlas, rương dời chỗ và Học viện Boran

`tools/atlas_chests.py` chạy trong `build_prototype_bootstrap.py` (sau khi nối map Tiled) và lo mọi rương thật của VQSV5:

- **Map atlas** (Hoang Mạc Xích Diễm, Đèo băng, Atlantis, Tháp Thiên Không, Mặt Trăng Đỏ…) dựng trên map VQSV5 và dùng lưới va chạm của map đó: nhận rương thật của chính map VQSV5 đó, ở đúng ô gốc, cùng luật với 12 vùng Ryan (trong vùng đi lại chính, không sát lối ra hay ô đến). Map VQSV5 nào được hai map của game dùng chung thì chỉ vùng Ryan nhận rương, map atlas ghép cùng (Hoang Mạc Xích Diễm, Đèo băng, Đỉnh Aethelgard) không nhận, để một rương gốc không có hai lần.
- **Rương dời chỗ (TRIAL):** rương gốc nằm ở khu không đi tới được bằng chân (bản gốc có lẽ vào bằng thuyền hay qua cửa nhà) hoặc sát lối ra được dời sang ô gần nhất trong vùng đi lại chính: xa lối ra, không đè rương khác, có ô trống bên cạnh để đứng mở, và không cắt vùng đi lại làm đôi (kiểm tra lại cả lối ra). Rương dời ghi `moved` và ô gốc `source_cell`. Có 24 rương được dời, gồm hai rương của Đầm Mực Đen, ba của Hồ Sương Mù, ba của Bờ biển Ryan, hai của Bến cảng.
- **Học viện Boran (TRIAL):** map VQSV5 số 27 (Khu làm việc Học Viện Cầu Vồng) được đưa vào bằng công cụ Tiled (`tiled/maps/hoc_vien_boran.tmj`, thuộc tính `vqsv5Chests = 27`), nối với Pháo đài Boran (map VQSV5 số 47, Thành Đấu trường Cầu Vồng, cùng thành với học viện trong bản gốc) ở đầu tây con đường lát đá; lối về ở mép đông học viện. Nhạc học viện (bài 1, đúng bảng `ak.e`), không có pet hoang dã (như map gốc), hai NPC thử là Thủ thư và Học trò. Bốn rương thật của map 27, trong đó Cổ kình chi tâm (29) được dời khỏi góc kín (18,33). Vì đây là nguồn gốc duy nhất của món này trong bản gốc, nó không còn rơi thử sau trận; chỉ tiến hóa Cá Kình một sừng cần 1 cái.
- **Kết quả:** cả game có 108 rương: 12 vùng Ryan có đủ 37 rương gốc, 18 map atlas có 65 rương, 2 map Tiled có 6. Test: `tools/test_map_chests.cjs`, `tools/test_tiled_import.cjs`.

## Nhân vật truyện và chân dung trong hộp thoại (TRIAL)

Trước đây mọi nhân vật truyện và NPC nhiệm vụ phụ (Lyra, Cha Kael, Thuyền trưởng Drake, Học Giả Noel…) dùng lại một trong bốn hình NPC của làng, và hộp thoại chỉ có chữ. Nay:

- **Hình gốc của VQSV5:** VQSV5 có 79 tấm hình người dân và đồ vật (`data/npc0/<số>.png`), cách ghép khung nằm trong `vqsv5.jar` `data/npc0/<số>.data` (cùng định dạng với `npc2`, đọc bằng các hàm của `tools/decode_vqsv5_npc2_animations.py`). Mỗi người có 6 chuỗi hoạt ảnh; khung đầu của chuỗi đầu là người đó đứng nhìn thẳng. `tools/build_story_characters.py` cắt khung đó cho 29 người và ghi vào `assets/characters/story/`: `<tên>.png` là khung gốc (1×), `<tên>_hd.png` phóng to 4 lần và làm nét bằng `tools/sharpen_npcs.py`, giống bốn NPC trong làng. Ngoài sân vẽ bản HD cao 38 điểm ảnh như mọi NPC.
- **Mặt hội thoại gốc:** lớp `at` của `vqsv5.jar` nạp `data/face/<n>` theo tên người nói (đọc từ bảng hằng số của lớp): 0 Tắc Kỳ (nhân vật chính VQSV5, không dùng), 1 "Nữ nhân tóc xanh", 2 "Quỷ Vương Địa Phủ", 3 "Hiệu trưởng Jieqi", 4 "General", 5 "Nam nhân Đông Phương thần bí", 6 "Nam Cung Vân". Sáu mặt 1–6 được chép nguyên vào `assets/portraits/face_<n>.png`.
- **Ai đóng vai ai (TRIAL):** VQSV5 không đặt tên cho phần lớn người dân, nên việc ghép là lựa chọn của prototype. Năm người có mặt hội thoại thì hình ngoài sân là đúng người có mặt đó trong VQSV5: Lyra = mặt 1 (tấm 40, tóc xanh xoăn, váy hồng; hợp với "bán nhân ngư"), Cha Kael = mặt 4 (tấm 42), Tiến sĩ Vane = mặt 3 (tấm 43), Hướng dẫn viên Jax = mặt 5 (người đội nón, tấm 61), Sư Tôn Ẩn Dật = mặt 6 (Nam Cung Vân, tấm 61). Seraphina không có hình, giọng của nàng dùng mặt 2. Những người khác chọn theo vai: Drake là thuyền trưởng mũ trắng (76), Lính gác Hải Tộc và Đội Trưởng Tuần Tra là hiệp sĩ giáp trắng (44), Thủy thủ đoàn là thủy thủ (45), Tàn binh giáo phái là lính giáp đen (46), ba "Linh Hồn" là hồn ma xanh (34), Học Giả Noel là thầy giáo cầm thước (6)… Bảng đầy đủ (tấm, khung, vai) nằm trong `CHARACTERS` của tool và trong `assets/provenance.json`.
- **NPC là pet:** U Linh Sa Ngư và Robot K-9 đứng ngoài sân bằng chính hình pet: Tê Lợi Sa (cá mập, `vqsv5-db-99`) và Tuyệt Đối Linh Độ Khuyển (`vqsv6-db-22`, đúng pet nhiệm vụ K-9 tặng). Mã hình `pet-<mã pet>`.
- **Trong game:** `characters.js` (nạp trước `quests.js`) nạp sẵn hình `story-<tên>` vào `assets.chars`. `NPC_ART` trong `quests.js`, tham số hình của `NPC(...)` trong `side_quests.js` và `PASSERS` trong `ambient_npcs.js` chỉ tới các mã đó. Bốn NPC trong làng giữ hình cũ, theo ý chủ dự án. Người qua đường ở làng, Bến cảng Ryan, Atlantis và Lối vào Aethelgard cũng đổi sang người dân VQSV5, để không trùng hình với NPC trong làng.
- **Chân dung trong hộp thoại:** người đang nói đứng trên mép trên của hộp thoại, bên phải, và trượt vào như mặt hội thoại của VQSV5. Chọn hình theo thứ tự:
  - Mặt VQSV5 nếu người đó có (bảng `FACE_OF`).
  - Pet nếu một pet nói. Lôi Miêu dùng dạng hiện tại; Thần Cự Kình và Cá voi con dùng Tiểu Lam Kình; Rùa biển dùng Hải Quy; Thống Lĩnh Boran không có hình nên Tướng Thiết Giáp của VQSV5 đứng thay (bảng `PET_OF`, TRIAL).
  - Nếu không, đầu và vai của chính hình NPC, lấy từ khung 1×.
  - Lời của đồ vật và nơi chốn (bia đá, căn hầm…) không có chân dung.

  Hình pixel được phóng theo số nguyên trên một canvas tính theo điểm ảnh thật của màn hình, nên nét không bị nhòe. Kích thước: 96 điểm trên máy tính, 72 khi màn hình thấp (điện thoại xoay ngang), 62 trên điện thoại cầm dọc.
- **Phản diện lên tiếng (TRIAL):** trước bước đầu tiên của nhiệm vụ, phản diện nói một lần, rồi trận (hoặc bước) mới bắt đầu. Các câu thoại là của prototype, viết theo mô tả nhiệm vụ và kịch bản (bảng `TAUNTS` trong `quests.js`):
  - MQ019 Kẻ cầm đầu giáo phái
  - MQ037 Tiến sĩ Vane
  - MQ051 Thống Lĩnh Boran
  - MQ061, MQ068, MQ070 Seraphina

  Đã nói rồi thì lưu lại (`taunted` trong tiến trình nhiệm vụ), không lặp lại khi thua và đánh lại.
- **Vẽ map bằng Tiled:** bộ hình `nhan_vat` và mẫu `tiled/templates/npc_<tên>.tj` có thêm 29 nhân vật này; thuộc tính `art` của NPC nhận luôn tên nhân vật (`lyra`, `drake`…).
- Test: `tools/test_story_characters.cjs` (ảnh có đủ và đúng tỉ lệ 4×, nguồn gốc ghi trong provenance, mọi NPC truyện, nhiệm vụ phụ, người qua đường dùng hình có thật, chọn chân dung cho từng loại người nói, canvas ẩn/hiện, phản diện nói một lần rồi vào trận). `tools/test_chapter1.cjs` đi qua lời phản diện trước trận.

## Vùng Thủy Mộc Thôn: map VQSV6 thật của bản Liệt Hỏa Rebuild

Trước đây game chưa có map nào dựng trên map VQSV6. Bản VQSV Liệt Hỏa Rebuild (VQSV6 làm lại, FIX 2.7, trong `sources/game/VQSV_FIX_2.7.zip`) có 120 phòng trên 102 tệp map nhưng chưa có công cụ đọc. Nay có công cụ đó, và vùng đầu tiên của bản này đã vào game: Thủy Mộc Thôn, gồm 11 map (7 ngoài trời, 4 trong nhà), 22 người dân và 8 pet đi dạo với tên, hình và lời thoại gốc, nhạc gốc của từng phòng.

**Đọc map gốc (`tools/tiled_vqsv6.py`, đọc thẳng trong ZIP, dựa trên mã đã dịch ngược trong đó):**

- Mỗi cảnh (`event/decoded/scene_S`) chia thành phòng. Phòng ghi số tệp map của nó: trường `unknown_ab` của bản giải mã, mà `game/l.java` đọc vào `ae` rồi nạp `map/map_N.mid`. Nhiều phòng dùng chung một tệp (5 phòng trong nhà dùng `map_4`). Con số `v[cảnh] + phòng` (`v = [0, 2, 9, 17, …]`) không phải tệp map: đó là hàng của phòng trong bảng nhạc `media.mid` và bảng pet `petArea.mid`.
- Map: ô 16 px. Lớp 0 là thuộc tính (0 đi được, 1 chặn, 2 nước); lớp 1 và 2 vẽ dưới nhân vật, lớp 3 vẽ trên. Mỗi ô là một mảnh của bộ gạch (`mod_N.mid`, `modInfo.mid`) kèm phép lật/xoay của MIDP (bảng `F = [0, 5, 3, 6, 2, 4, 1, 7]` trong `game/d.java`).
- Actor của phòng (`game/h.java`): nhà, cây, cột đèn, cửa (sprite từ 186); người dân (sprite dưới 86, dòng thoại trong `npcDialog.mid`, tên trong bảng chữ của phòng); pet đi dạo (sprite 86–185, tên lấy từ roster theo `sprite_key`); lối sang phòng khác (cửa nhà là sprite 213, mũi tên mép map là 223, cửa hang là 203). Hình của sprite ghép từ `spr_N_all(r)` (khung, ô ghép, hoạt ảnh), lật mảnh bằng hàm của `tools/decode_vqsv5_npc2_animations.py`. Actor ẩn chỉ hiện trong cảnh truyện, nên không xuất.

**Ra Tiled** (chỉ dùng những gì Tiled 1.8 trở lên đều đọc được):

- `python3 tools/tiled_vqsv6.py`: dựng bộ gạch (mục Vẽ map bằng Tiled), hình cảnh vật, hình người dân và 23 phòng của hai vùng vào `tiled/maps/thuy_moc_*.tmj`, `bich_thuy_*.tmj`, `son_dong.tmj`.
- `python3 tools/tiled_vqsv6.py room 3 0 --out tiled/maps/nguyen_moc.tmj`: xuất một phòng bất kỳ (cảnh 3, phòng 0) để sửa tiếp. Lối tới phòng chưa có trong game thành ô ghi chú, không có tác dụng.
- Mỗi map có các lớp `Nền 1`, `Nền 2`, `Va chạm` (lấy từ lớp thuộc tính gốc), `Cảnh vật` (lớp chiều sâu), `Trên nhân vật`, `Đối tượng` (Kael, lối đi, cửa, người dân với lời thoại gốc). Thuộc tính map: `id`, `title`, `tenGoc` (tên gốc của phòng), `lietHoa` (cảnh, phòng, tệp map), `music`, `wildAreas`, `autoBlock = false`.
- Mảnh lớn hơn ô (cầu, thuyền, dây leo…) được đặt bằng đối tượng gạch, góc trên trái ở góc trên trái ô như game gốc. Mảnh nào map gốc xoay 90° thì có ảnh đã xoay sẵn, vì Tiled không xoay đối tượng gạch bằng cờ lật.

**Lớp chiều sâu (dùng được cho mọi map Tiled):** game gốc xếp actor theo chân hình, nên Kael đứng sau nhà hay cây thì bị che. `tools/import_tiled.py` vẽ đối tượng của lớp chiều sâu vào ảnh nền, rồi ghi thêm vào `objects` của map: ảnh riêng (`assets/maps/tiled/props/`, mỗi hình một tệp dùng chung), khung `box` tính bằng điểm ảnh của game, và hàng chiều sâu. Nhân vật ở hàng r có chân ở mép dưới ô r, nên đối tượng che họ khi chân hình thấp hơn: hàng chiều sâu = ⌈chân / ô⌉ − 2 (`depth_row`). Trong game, `drawByDepth` vẽ Kael, NPC và cảnh vật theo thứ tự hàng: đối tượng vẽ sau mọi người đứng ở hàng của nó hoặc phía sau. Biển tên cửa vẽ sau cùng để nhà không che. Ảnh vẽ lại trùng từng điểm ảnh với ảnh nền, vì hình cảnh vật chỉ có điểm ảnh trong suốt hẳn hoặc đặc hẳn.

**Vùng trong game:**

| Map | Phòng gốc | Tệp map | Nối với | Pet hoang dã | Nhạc |
|---|---|---|---|---|---|
| Thủy Mộc Thôn | 1:0 | map_2 | 3 cửa nhà, đông, nam | – | fix-3 |
| Đồng cỏ đông Thủy Mộc | 1:1 | map_5 | tây | 1-1 (cấp 5) | fix-3 |
| Thủy Mộc Thôn hạ 1 | 1:2 | map_6 | bắc, nam | 1-2 (cấp 5) | fix-3 |
| Thủy Mộc Thôn hạ 2 | 1:3 | map_8 | bắc, đông, cửa hang ra Rừng Rậm Phía Tây | 1-3 (cấp 5–6) | v6-0 |
| Đường ra bến tàu | 1:4 | map_7 | tây, đông | 1-4 (cấp 6–7) | fix-3 |
| Bến tàu Thủy Mộc Thôn | 1:5 | map_9 | cửa Mã Đầu Thôn, tây, nam | – | fix-3 |
| Đường đi Bích Thủy | 1:6 | map_1 | bắc, nam xuống Bích Thủy Thành Thượng | 1-6 (cấp 7–8) | fix-3 |
| Nhà Stephen | 11:4 | map_4 | cửa ra | – | fix-3 |
| Ngôi nhà nhỏ trong thôn | 11:5 | map_21 | cửa ra | – | fix-3 |
| Thương Điếm Thôn | 11:6 | map_74 | cửa ra | – | fix-3 |
| Mã Đầu Thôn | 11:7 | map_77 | cửa ra bến tàu | – | fix-3 |

- **Đường vào (TRIAL):** từ Rừng Rậm Phía Tây đi lên mép trên (ô 21,0) là ra cửa hang ở Thủy Mộc Thôn hạ 2 (ô 4,5); trong game gốc, hang này dẫn tới Hỏa Phượng Hoàng (cảnh 10). Trước đây lối rừng mở ra Đường đi Bích Thủy; nay con đường lá sen dẫn xuống Bích Thủy Thành như bản gốc, nên rừng được nối vào hang để cấp pet tăng dần: rừng 5, Thủy Mộc 5–8, Bích Thủy 8–14, Sơn Động 14–16.
- **Người dân:** Hart, Emily, Dodo, Vogue, Trưởng thôn ở thôn; Maghull, Lanni, Johnny, George, Chalcone, Nick, Asia trên đường; Thuyền trưởng, Salmond, Portia, ABell ở bến tàu; Stephen, YaQi, Alicia, ABell, Lily, Westa trong nhà. Mỗi người nói đúng dòng `npcDialog.mid` của mình. Nhân vật chính của bản gốc là Neil, nên trong lời thoại "Neil" được đổi thành "Kael" (TRIAL). Pet đi dạo (Nhiên Dực Bức, Ly Ngưu Ngưu, Lục Hành Điểu…) mang tên pet, nói "...". Chân dung trong hộp thoại lấy từ hình đó (`characters.js` nhận thêm `characters/vqsv6/`).
- **Huy hiệu (TRIAL):** lần đầu vào Đường đi Bích Thủy được 1 huy hiệu như các vùng mới; các map khác của vùng không cho thêm.
- **Rương gốc:** 10 rương của bản Liệt Hỏa nằm đúng chỗ gốc (mục Vùng Bích Thủy Thành).
- **TRIAL:** tên map (bản gốc chỉ có ghi chú như "Bắt được Thủy Mộc Thôn", giữ trong thuộc tính `tenGoc`), lối ra rừng qua cửa hang, huy hiệu, đổi tên Neil.
- **Chưa làm:** cảnh truyện của bản gốc (actor ẩn và chuỗi sự kiện); Thương Điếm chưa bán hàng; vùng chưa có trên bản đồ thế giới (map Tiled chưa có thuộc tính vùng atlas, Rừng Rậm Phía Tây cũng vậy); 97 phòng còn lại xuất được bằng `room` nhưng chưa đưa vào game.

**Đã thử với Tiled 1.8.2:** `tmxrasterizer` của Tiled vẽ 11 map (nay là 23 map của hai vùng) giống ảnh của game, chỉ lệch tối đa 1 mức màu ở các mảnh nước bán trong suốt (Qt trộn màu theo cách khác). Ba phòng thử có nhiều mảnh lớn bị xoay (Bích Thủy Đạo Quán, hai phòng Thôn Tachi) cũng vậy. Đã xem tận mắt trong game: nhà, cây, cột đèn, ao, bến tàu, nội thất; Kael đứng sau nhà thì bị mái che; biển tên cửa hiện trên nhà.

Test: `tools/test_vqsv6_maps.cjs`. Test kiểm tra:
- mỗi phòng dùng đúng tệp map;
- xuất lại ra giống hệt tệp đã có;
- bảng lật/xoay MIDP sang Tiled;
- va chạm bằng lớp thuộc tính gốc;
- lối đi hai chiều, ô đến đi được, cửa vào và cửa ra, lối ra rừng và lối quay lại, đi tới được từ làng; đi bộ từng ô qua lá sen và với huy chương;
- nhạc theo `media.mid`, pet hoang dã, huy hiệu;
- tên và lời thoại người dân, hình và chân dung;
- ảnh và khung của đối tượng chiều sâu;
- một map nhỏ dựng tại chỗ để thử `footY`, lớp tên `Chiều sâu` và lớp thường;
- thứ tự vẽ của `drawByDepth`;
- nếu máy có Tiled: so với `tmxrasterizer`;
- lá sen, rương gốc, huy chương và cách trang game chở Kael (mục Vùng Bích Thủy Thành).

`tools/test_music.cjs` đổi theo: map phát nhạc Liệt Hỏa chính là các map Thủy Mộc Thôn và Bích Thủy Thành.

## Vùng Bích Thủy Thành: thành trên nước của bản Liệt Hỏa Rebuild

Con đường lá sen phía nam Thủy Mộc Thôn nay dẫn xuống Bích Thủy Thành như bản gốc (cảnh 2 của bản Liệt Hỏa Rebuild). Vùng có 12 map (8 ngoài trời, 4 trong nhà), 30 người và 11 pet đi dạo với tên, hình và lời thoại gốc, 7 lá sen chở Kael qua nước, 11 rương gốc. Map xuất bằng `python3 tools/tiled_vqsv6.py` như vùng Thủy Mộc Thôn.

| Map | Phòng gốc | Tệp map | Nối với | Pet hoang dã | Nhạc |
|---|---|---|---|---|---|
| Bích Thủy Thành Thượng | 2:0 | map_11 | bắc (Đường đi Bích Thủy), nam; 4 lá sen | 2-0 (cấp 8–9) | fix-3 |
| Bích Thủy Thành | 2:1 | map_12 | 4 cửa nhà, bắc, nam, đông; 2 lá sen | – | fix-3 |
| Bích Thủy Thành Hạ | 2:2 | map_3 | bắc | 2-2 (cấp 9–10) | fix-3 |
| Bích Thủy Thành Hữu Nhất | 2:3 | map_0 | tây, bắc, nam; 1 lá sen | 2-3 (cấp 9–12) | fix-3 |
| Bích Thủy Thành Hữu Thượng | 2:4 | map_15 | nam | 2-4 (cấp 11–13) | fix-3 |
| Bích Thủy Thành Hữu Hạ | 2:5 | map_10 | bắc, nam | 2-5 (cấp 12–14) | fix-3 |
| Đường đi Sơn Động | 2:6 | map_13 | bắc, nam | 2-6 (cấp 13–15) | fix-3 |
| Sơn Động đi Nguyên Mộc | 2:7 | map_79 | cửa hang ra đường | 2-7 (cấp 14–16) | fix-5 |
| Bích Thủy Thương Điếm | 11:8 | map_75 | cửa ra | – | fix-3 |
| Trụ sở bí mật | 11:9 | map_21 | cửa ra | – | fix-3 |
| Nhà Jack | 11:10 | map_76 | cửa ra | – | fix-3 |
| Nhà Lilia | 11:11 | map_77 | cửa ra | – | fix-3 |

- **Lá sen (vương liên):** actor cảnh vật có `w = 9` (trôi ngang) hoặc `10` (trôi dọc), hình sprite 245/246 (`game/h.java`); `game/j.java` trạng thái 7 cho nhân vật nhảy lên, đi theo lá sen trên nước (thuộc tính 2) rồi nhảy xuống bờ. `tools/tiled_vqsv6.py` xuất mỗi lá sen thành đối tượng `raft` (`huong` = `ngang`/`doc`) trên lớp `Đối tượng`; `tools/import_tiled.py` tìm đường trôi (dãy ô nước sâu thẳng hàng qua chân hình), hai ô bờ ở hai đầu và đầu lá sen nằm lúc đầu (đầu gần chân hình), ghi vào `rafts` của map, hình lá sen vào `assets/maps/tiled/props/`. Trong game: đứng ở ô bờ, bước về phía nước theo hướng trôi thì Kael nhảy lên, trôi sang đầu kia và nhảy xuống bờ. Lá sen ở lại chỗ vừa tới.
- **Thủy Lam Chương:** bản gốc có 8 huy chương đạo quán (`db.mid` bảng 2, tên và tác dụng là chữ 187–202 của `chs.mid`). Thủy Lam Chương "Có thể đi vào vùng thủy vực": `j.java a(byte)` cho đi qua ô nước khi có nó. Game lưu huy chương trong trình duyệt (`vqsv-unified-medals-v1`), hiện trong túi đồ; map có thuộc tính `waterMedal` (mọi map ngoài trời của hai vùng) cho Kael đi trên ô nước sâu khi có Thủy Lam Chương, gặp pet nước như khi đi cạnh nước. 7 huy chương kia chưa có tác dụng.
- **Đi được tới đâu:** không có huy chương, lá sen đưa Kael tới 19 map (Thủy Mộc Thôn, Bích Thủy Thành Thượng, Bích Thủy Thành và 4 nhà, Hạ, nửa tây của Hữu Nhất). Góc đông bắc Hữu Nhất, Hữu Thượng, Hữu Hạ, Đường đi Sơn Động và Sơn Động cần Thủy Lam Chương, như bản gốc. Huy chương lấy ở Bích Thủy Đạo Quán (đợt sau); hiện chưa lấy được trong game.
- **Rương gốc:** actor loại 3 (`j.java w()`): bảng 0 là túi đồ VQSV6 (`db.mid` bảng 4), số lượng, rương khóa cần chìa (vật phẩm 17). 21 rương (10 ở Thủy Mộc Thôn, 11 ở Bích Thủy Thành) nằm đúng ô gốc, cho Phong ấn cầu, Cao cấp cầu, Bánh Sandwich, Chocolate, Năng lượng Thạch, Tụ Năng Thạch, Khôi phục tề, Siêu năng tề. Map Tiled đặt loại rương này bằng thuộc tính `bag` (dòng túi đồ) và `id`.
- **Huy hiệu (TRIAL):** lần đầu vào Bích Thủy Thành Thượng và Sơn Động mỗi nơi được 1 huy hiệu.
- **Bỏ ra (chưa đưa vào):** nhà trưởng thôn (11:14, hai lính Hắc Long canh cửa, chỉ mở trong truyện, cửa thành ô ghi chú ở Hữu Hạ), phòng 11:15 bản gốc ghi "Vô dụng", lối từ Sơn Động sang Nguyên Mộc (cảnh 3) và sang hang Cửu Sắc Lộc (10:9) thành ô ghi chú. Cửa Bích Thủy Đạo Quán (actor 29 ở thành) bị ẩn trong bản gốc cho tới đoạn truyện mở nó.
- **TRIAL:** tốc độ lá sen (320 ms một ô, nhảy 260 ms); lá sen đang ở đầu kia thì tự trôi lại đón Kael (bản gốc lưu chỗ lá sen trong bản lưu; game chỉ nhớ khi trang còn mở, nên thêm luật này để không bị kẹt sau khi tải lại); rương khóa mở không cần chìa (game chưa có chìa vật phẩm 17); tên map; huy hiệu.

Test: `tools/test_vqsv6_maps.cjs` (phần 6): 7 lá sen với đường trôi, ô bờ và đầu đứng lúc đầu; 21 rương gốc với dòng túi đồ, tên và rương khóa; 8 huy chương khớp chữ của `chs.mid`; chạy mã của trang trong máy ảo JavaScript: nước sâu chặn khi chưa có Thủy Lam Chương, mở khi có, chỉ trên map `waterMedal`; không lên lá sen khi bước ngang hoặc quay lưng với nước; chuyến đi qua (nhảy lên, trôi 3 ô, nhảy xuống) đặt Kael ở bờ bên kia; chuyến về; lá sen ở đầu kia trôi lại đón. Phần 2 đi bộ từng ô khắp hai vùng: có lá sen, không lá sen, có huy chương.

## Bản 3D: "Kael và Lôi Miêu", Chương 1 (Blender + three.js)

Bản riêng, nằm ở `prototype3d/`, không đụng gì tới game 2D. Chạy: `node serve.mjs` trong `prototype3d/`, mở http://127.0.0.1:4178.

- **Nội dung là truyện của dự án:** Kael, Lôi Miêu, làng biên giới, Trưởng làng Elden, Mae, Bran. Hình 3D dựng mới; bố cục làng và màu áo dựa trên hình 2D của chính dự án (`assets/scenery/`, `npc_*_sheet.webp`, `kael_pixel_v2.png`). Không dùng map, hình, pet, nhạc hay công thức của VQSV5/VQSV6.
- **Tên trùm (TRIAL):** Tà Vân Khuyển Thần là tên pet trong VQSV6, nên ở bản 3D con trùm có hình và tên mới: **Hắc Vân Khuyển**.
- **Các bước:** nói chuyện với Elden → đánh bia gỗ (MQ001) → mở hầm, lấy la bàn và nhật ký (MQ002) → Mae và 5 Cỏ Dạ Quang (MQ004) → Bran và Dã Lang Bão Tố đầu đàn (MQ003) → 3 dấu chân tà khí dọc Suối Sấm và lần chạm mặt kẻ trùm áo choàng (MQ005) → về báo Elden, trăng nhuốm máu → cứu Mae, Cô Lan, Anh Tùng khỏi lửa hắc ám (MQ006) → cầm chân Cuồng Nham Cự Tượng 6 lượt ngoài cổng đông (MQ007) → Hắc Vân Khuyển và Ma Khống Cầu, Lôi Miêu thức tỉnh Lôi Kích Trắng (MQ008) → Điện Thờ Cổ (MQ009). Đủ 9 nhiệm vụ của Chương 1.
- **Mẫu thêm (TRIAL):** Nham Cự Tượng là voi đá phủ rêu, cổ quấn thừng bùa, đứng gác ngoài cổng đông từ đầu truyện; bị nhập thì vết khắc đổi từ xanh sang cam đỏ, xong trận thì cúi đầu và trở lại. Kẻ trùm áo choàng chỉ lộ hai đốm mắt; lời của kẻ này là câu viết thêm.
- **Kiểu hình (TRIAL):** màu sáng, mềm, vui mắt; nhân vật và pet dáng chibi đầu to. Chủ dự án gửi hướng tham khảo là đồ họa của Pokémon Pokopia; chỉ học cách làm chung (bề mặt trơn như đất nặn, lá dày, nắng ấm bóng mát), mọi mẫu đều tự dựng, không chép nhân vật, địa hình khối hay cảnh của game đó.
  - Nhân vật (`people.py`): mắt vẽ có đốm sáng, má hồng, tóc từng lọn. Mỗi người một nét riêng: Kael răng khểnh, miếng dán trên má và cọng tóc vểnh; Elden râu mây, kính tròn; Mae hai búi tóc hồng, tạp dề hình sao; Bran răng thưa, cài lông chim; Cô Lan khăn vàng chấm trắng; Anh Tùng nón rơm, quần yếm.
  - Pet và quái (`beasts.py`): Lôi Miêu mặt nạ xanh, bờm trắng, chóp đuôi tinh thể, tai phải có sẹo; Dã Lang bờm gió; Nham Cự Tượng đội thảm rêu có mầm cây; Hắc Vân Khuyển lông mây tím, sừng san hô.
  - **Đồ họa mịn (TRIAL):** vật liệu, cây cỏ, ánh sáng và hậu kỳ đều viết riêng, không dùng ảnh hay mẫu có sẵn.
    - Bề mặt: mỗi mảnh mô hình ghi loại chất liệu của nó (gỗ, đá, vữa, ngói, vải, da, tóc, lông...) vào kênh alpha của màu đỉnh (`KINDS` trong `tools/blender3d/kit.py`); trang đọc lại và vẽ vân nhẹ tương ứng (`SURFACE` trong `js/engine.js`). Cạnh cứng được bo tròn bằng pháp tuyến theo diện tích (`round_edges`).
    - Tóc nặn thành một khối mềm có múi lớn (`mop` trong `people.py`) thay cho từng lọn chồng như vảy.
    - Cây, bụi và dây leo: thân mềm bên trong, bên ngoài lợp lá dày bo tròn như lợp ngói, đầu lá sáng, gốc lá tối (`shingle` trong `js/foliage.js`). Lá rải đều, bóng đổ chỉ vẽ một phần tư số lá cho nhẹ. Tán gần máy quay tự mờ đi để không che mặt.
    - Cỏ: mặt cỏ mượt như nhung vẽ ngay trên mặt đất (`LAND`, `groundMaterial`), viền cỏ mềm dọc mép đường, vài túm ngắn; điểm thêm bụi lá dày mọc thành đám (`tuft_a`, `tuft_b`), rạp ra khi có người đi qua. Không còn hàng nghìn cọng cỏ mảnh vì nhìn rối.
    - Hoa cánh dày, lau sậy có bông, đặt trên cụm lá rộng (`blade` trong `props.py`).
    - Ánh sáng: nắng vàng rõ, bóng ngả tím mát, ít sương hơn; đủ năm buổi trong `AIR`.
    - Hậu kỳ (`js/post.js`): khử răng cưa 4 mẫu, bóng tối nhẹ ở khe góc, xa hơi nhòe, quầng sáng mềm, chỉnh màu.
    - Ba mức: thêm `?hinh=thap`, `?hinh=vua` hoặc `?hinh=cao` vào cuối link. Mặc định máy tính mức cao, điện thoại mức vừa.
  - Giờ trong ngày đổi theo truyện (`AIR`, `AIR_OF`): sáng ở đoạn đầu, nắng chiều khi gặp Bran và Dã Lang, chạng vạng tím ở Suối Sấm, trăng huyết, rồi bình minh sau trận trùm. Vài câu thoại đoạn đầu đã đổi từ đêm sang sáng cho khớp.
  - Đứng yên cho Lôi Miêu ngồi xuống rồi lại gần bấm E để **vuốt ve** (có tiếng gừ và tim bay, không có phần thưởng).
  - Giao diện nền kem, chữ tím đậm, nút bo tròn; phông Baloo 2 và Be Vietnam Pro.
- **Điều khiển:** W A S D, kéo chuột, E. Điện thoại: kéo nửa trái để đi, nửa phải để nhìn, nút hành động ở góc phải. Tự lưu theo bước truyện (`localStorage`, khóa `vqsv-3d-chuong1-v1`).
- **Trận đấu (TRIAL, luật mới của bản 3D):** Lôi Miêu 70 máu. Vồ Nhanh 11 (+1 điện), Điện Kích 26 (2 điện, canh chuẩn thì tê liệt), Thủ Thế (giảm 60%, +1 điện, hồi 6), Thuốc Dạ Quang (hồi 35, 3 lọ mỗi trận), Lôi Kích Trắng 46 (3 điện). Bấm khi vòng trắng khớp vòng màu: ×1,35 khi đánh, ×0,55 khi đỡ. Bia gỗ 42 máu, Dã Lang 88, Cuồng Nham Cự Tượng 320 (không cần hạ, trụ qua 6 lượt của nó là thắng), Hắc Vân Khuyển 170; đòn mạnh của địch luôn báo trước một lượt.
- **Âm thanh:** nhạc và tiếng động tổng hợp ngay trong trình duyệt (`js/sound.js`), soạn mới (TRIAL). 7 bài: làng, lần dấu, trận thường, Nham Cự Tượng, trăng huyết, trận trùm, hy vọng; mỗi bài 2 đến 3 câu nhạc nối nhau. Tiếng nền theo chỗ đứng: suối khi gần nước, lá và cú mèo khi ra rừng, lửa nổ lách tách gần lò than và lửa hắc ám. Mỗi nhân vật có cao độ tiếng nói riêng. Mới đo bằng máy (âm lượng các bài lệch nhau trong khoảng 5 dB, đỉnh dưới 0,5, không có tiếng lách tách), chưa nghe bằng tai.
- **Máy yếu:** thông ở xa dùng mẫu nhẹ (`pine_*_far`). Số tam giác đo tại năm chỗ đứng: máy tính 0,96 đến 1,43 triệu, điện thoại 0,43 đến 0,83 triệu. Điện thoại dùng ít cỏ hơn, bóng nhỏ hơn và vẽ bóng cách khung, bỏ bóng khe góc và nhòe xa. Khi khung hình chậm, trang tự nhẹ dần từng bậc (`lighter` trong `js/main.js`): giảm điểm ảnh, bỏ bóng khe góc và nhòe xa, bớt nửa cỏ, tắt bóng đổ, bớt cỏ lần nữa. Mới thử bằng trình duyệt giả lập, chưa đo trên điện thoại thật.

Mô hình dựng bằng mã Blender trong `tools/blender3d/`: `people.py`, `beasts.py`, `props.py`, `world.py`. Đừng sửa tay các tệp `.glb`. `build.py` mà báo lỗi thì đừng chạy tiếp `pack.mjs`: nó sẽ đóng gói lại GLB cũ. Dựng lại:

```
pip install bpy                                     # Blender dạng thư viện Python (đã dùng 5.3.1)
python3 tools/blender3d/build.py /tmp/raw           # ra GLB thô, assets/world.json, blend/lang_suong_mu.blend
cd <thư mục có node_modules> && node <repo>/vqsv-unified-game/tools/blender3d/pack.mjs /tmp/raw
```

`pack.mjs` cần `three@0.187.0 esbuild@0.24.0 @gltf-transform/{core,extensions,functions}@4.2.1 meshoptimizer@0.25.0`; nó nén GLB và gói three.js (giấy phép MIT) vào `vendor/three.js`. Nơi đăng không phục vụ tệp `.glb` thì đặt thêm `assets/<tên>.json` dạng `{"glb": "<base64>"}`, trang tự chuyển sang tệp đó. `prototype3d/blend/lang_suong_mu.blend` mở được bằng Blender để xem hoặc sửa cảnh làng.

Test: `tools/test_3d_chapter.cjs`: đủ nhân vật trong tệp mẫu; đi bộ từ nhà Kael tới được mọi điểm nhiệm vụ, mọi ngọn cỏ và dấu chân; câu nhạc không lệch nhịp; thứ tự truyện; luật trận, cả ba trận thắng được dù không canh trúng nhịp lần nào; không nạp gì từ dữ liệu của game 2D.

## Bản cho điện thoại

`python3 tools/build_mobile_html.py` (cần `npm i esbuild@0.24.0`; nên có `pip install pyoxipng` để nén ảnh PNG không mất chất lượng, thiếu nó gói nặng hơn khoảng 5 MB) tạo `dist_mobile/` (không đưa lên git):

- `vqsv_mobile.html`: một tệp duy nhất, mọi ảnh và mã nằm bên trong (khoảng 14 MB), mở thẳng trên điện thoại.
- `web/index.html` và `web/assets_pack_N.js`: bản nhiều tệp cho link chơi trên điện thoại. Ảnh được chia thành các gói, mỗi gói tối đa 80 ảnh (`PACK_MAX_IMAGES`): một tệp chứa hàng trăm ảnh nhúng thì trang không qua được bước kiểm duyệt khi chia sẻ, và người ngoài tổ chức của chủ dự án không mở được. Hiện có 34 gói.
