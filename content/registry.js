// ============================================================================
// Reading Hub — Content Registry & Schema
// ============================================================================
// Cấu trúc 2 không gian tách bạch:
//   1. "notes" — Kiến thức tự biên soạn (Data Engineering riêng, EDAI-2 riêng, dễ mở rộng)
//   2. "books" — Sách học thêm (Thư viện sách PDF tham khảo theo từng kệ chuyên đề)
//
// Cách thêm bài học mới:
//   - Bài thuộc Data Engineering -> mở content/notes-de.js, thêm object { id, title, html } vào group tương ứng.
//   - Bài thuộc EDAI-2 (vd Bài 6..17) -> mở content/notes-edai2.js, thêm object { id, title, html } vào group tương ứng.
//   - Viết sâu 1 cuốn sách mới -> tách thành content/book-<id>.js và thêm thẻ <script defer> vào index.html.
// ============================================================================

window.HUB = {
  spaces: [
    {
      id: "notes",
      label: "Kiến thức tự biên soạn",
      shortLabel: "Kiến thức riêng",
      title: "Kiến thức tự biên soạn & Hệ thống hóa",
      description: "Tổng hợp từ khóa học, slide và ghi chép thực chiến — tách riêng mảng Data Engineering và mảng AI / LLM Serving (EDAI-2)."
    },
    {
      id: "books",
      label: "Sách học thêm",
      shortLabel: "Sách học thêm",
      title: "Thư viện Sách tham khảo",
      description: "Tóm tắt có chọn lọc từ 10 đầu sách kinh điển về Data Modeling, Distributed Systems, Database Internals, Spark và Data Engineering."
    }
  ],
  shelves: [
    { id: "consumption-modeling", title: "Consumption Layer & System Modeling", description: "Dimensional modeling, hệ thống phân tán và thiết kế hệ thống ML." },
    { id: "database-internals", title: "Database & Storage Internals", description: "Cấu trúc lưu trữ B-Tree/LSM-Tree, giao dịch và vận hành PostgreSQL." },
    { id: "spark-streaming", title: "Spark & Stream Processing", description: "Xử lý dữ liệu phân tán quy mô lớn theo lô (batch) và thời gian thực (streaming)." },
    { id: "data-engineering-books", title: "Data Engineering Foundations & Patterns", description: "Vòng đời kỹ thuật dữ liệu, mẫu thiết kế pipeline và lộ trình nền tảng." }
  ],
  collections: [],
  quickViews: Object.create(null),
  register(collection) {
    this.collections.push(collection);
  },
  registerQuickViews(map) {
    if (map && typeof map === "object") {
      Object.assign(this.quickViews, map);
    }
  },
  extendGroups(collectionId, groups) {
    const col = this.collections.find((c) => c.id === collectionId);
    if (col && Array.isArray(groups)) {
      col.groups.push(...groups);
    }
  }
};
