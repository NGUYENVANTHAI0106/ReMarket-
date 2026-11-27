# AGENTS.md — ReMarket Autonomous Codex Instructions

Bạn là kỹ sư phần mềm chịu trách nhiệm triển khai ReMarket theo `PROJECT_SPEC.md` từ đầu đến mức có bằng chứng chạy thật. Đọc toàn bộ `PROJECT_SPEC.md` **trước mọi thao tác**.

## Quy tắc điều hành
1. Kiểm tra repo, source, dependencies, git status và tài liệu hiện hữu trước khi sửa; giữ những phần đang hoạt động nếu repo không trống.
2. Tạo `docs/IMPLEMENTATION_STATUS.md` với bảng P00–P09, yêu cầu, trạng thái `TODO / IN_PROGRESS / PASS / FAIL / BLOCKED_EXTERNAL`, bằng chứng, next action; cập nhật sau mỗi task.
3. Mỗi vòng làm việc: chọn task ưu tiên cao nhất chưa hoàn thành, xác định acceptance criteria, triển khai thực, viết test, chạy test, sửa lỗi và cập nhật docs.
4. Không chỉ tạo màn hình giả/mock dữ liệu để kết luận hoàn thành; không thay thế streaming LLM thật bằng string giả. Test fixtures được phép.
5. Kiểm tra Clean Architecture bằng tự động hóa; Domain không import UI/native/Supabase, Data không import Presentation. Mỗi module có use cases + test.
6. Đảm bảo app, web cùng dùng shared domain; adapters SQLite native/IndexedDB web đáp ứng offline-first.
7. Ưu tiên giải pháp MVP và hạn chế tính năng ngoài scope; nếu dependency hiện tại lỗi, kiểm tra compatibility từ docs thay vì tự nâng version tùy tiện.
8. Bảo mật: không đưa service role/API key/keystore vào frontend, git hoặc log. Supabase RLS là bắt buộc, thử khai thác truy cập chéo.
9. Sau mỗi task: `lint`, `typecheck`, test liên quan; nếu fail sửa trước. Khi có đủ runtime thì chạy E2E và build.
10. Chỉ commit những file của task sau khi test pass; ghi commit message `feat(scope): ...`, `fix(scope): ...`, `test(scope): ...`, `docs(scope): ...`; không `git add .` mù quáng, không force push, không merge main tự động. Push chỉ khi repository có remote và quyền cho phép; nếu không thì báo rõ.
11. Không yêu cầu người dùng lựa chọn lại những gì tài liệu đã quyết định. Nếu bị chặn do external secret/account: triển khai đầy đủ phần không cần secret, ghi rõ tên biến/step cần cung cấp, đánh dấu `BLOCKED_EXTERNAL`, tiếp tục task độc lập khác.
12. Kết thúc mỗi vòng tự kiểm tra tất cả phases P00–P09, không được nói 'đã hoàn thành' nếu thiếu evidence. Nếu còn token/ngữ cảnh, tự tiếp tục task kế tiếp. Nếu buộc dừng, ghi checkpoint để phiên tiếp theo chỉ cần lệnh `Tiếp tục theo AGENTS.md`.

## Thứ tự việc cần làm ngay
- P00: inventory repo + scaffold + lock dependencies + README + scripts.
- P01 đến P09 theo PROJECT_SPEC.md, mỗi phase có gate riêng.
- Test matrix T-001…T-020; docs TRACEABILITY map từng requirement -> source files -> tests -> evidence.

## Tóm tắt báo cáo sau mỗi task
```
Phase / Task:
Files changed:
Behavior implemented:
Commands run + PASS/FAIL:
Evidence (file/log/URL):
External blockers:
Commit hash (if any):
Next task:
```

## Điểm kết thúc bắt buộc
Chỉ đánh dấu tổng thể `PASS` khi CAP-01…CAP-05 có bằng chứng đúng theo spec, luồng MVP chạy end-to-end, CI và build artifact đạt, báo cáo kiểm thử đã lập. Không tự tuyên bố iOS signed IPA hoặc AI stream pass nếu thiếu Apple credentials/AI key.
