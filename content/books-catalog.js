// Sách học thêm (9 đầu sách PDF đang ở mức khung Overview — khi biên soạn sâu 1 cuốn nên tách ra content/book-<id>.js)
window.HUB.register({
  "id": "ddia",
  "space": "books",
  "shelf": "consumption-modeling",
  "status": "outline",
  "title": "Designing Data-Intensive Applications",
  "sub": "Martin Kleppmann",
  "pdfPath": "3 cuốn sách về consumption-layer/Designing Data-Intensive Applications (DDIA) (Martin Kleppmann).pdf",
  "description": "Nền tảng thiết kế hệ thống dữ liệu phân tán: replication, partitioning, transactions, consensus và batch/stream.",
  "groups": [
    {
      "id": "gd",
      "title": "Overview",
      "chapters": [
        {
          "id": "ddia1",
          "title": "Overview — Martin Kleppmann",
          "html": "<p class=\"src\">File: Designing Data-Intensive Applications (DDIA) (Martin Kleppmann).pdf</p>\n        <p>Cuốn sách nền tảng về nguyên lý hệ thống dữ liệu phân tán — liên quan trực tiếp đến <strong>lớp Consumption</strong>: mô hình dữ liệu (relational vs document vs graph), replication, partitioning, consistency models, xử lý batch/stream phục vụ truy vấn phân tích. Tài liệu tra cứu khi cần hiểu trade-off giữa độ trễ, độ nhất quán và khả năng mở rộng khi thiết kế serving layer cho BI/API/ML.</p>"
        }
      ]
    }
  ]
});

window.HUB.register({
  "id": "dmls",
  "space": "books",
  "shelf": "consumption-modeling",
  "status": "outline",
  "title": "Designing Machine Learning Systems",
  "sub": "Chip Huyen",
  "pdfPath": "3 cuốn sách về consumption-layer/Designing Machine Learning Systems- An Iterative Process for Production-Ready Applications.pdf",
  "description": "Quy trình lặp đưa hệ thống Machine Learning vào production: data pipeline, feature engineering, deployment & monitoring.",
  "groups": [
    {
      "id": "gm",
      "title": "Overview",
      "chapters": [
        {
          "id": "dmls1",
          "title": "Overview — Chip Huyen",
          "html": "<p class=\"src\">File: Designing Machine Learning Systems.pdf</p>\n        <p>Tập trung vào vòng đời hệ thống ML production, trong đó phần liên quan Consumption Layer quan trọng nhất là <strong>Feature Store</strong> — lưu trữ và phục vụ feature cho cả training (offline/batch) lẫn inference (online/low-latency), đảm bảo tính nhất quán train/serve (training-serving skew). Sách cũng bàn model serving patterns (batch vs online prediction), monitoring, data distribution shift.</p>"
        }
      ]
    }
  ]
});

window.HUB.register({
  "id": "db-internals",
  "space": "books",
  "shelf": "database-internals",
  "status": "outline",
  "title": "Database Internals",
  "sub": "Alex Petrov",
  "pdfPath": "chuyên database/Database Internals - Alex Petrov.pdf",
  "description": "Giải phẫu bên trong cơ sở dữ liệu: B-Tree, LSM-Tree, page layout, WAL, buffer pool và giao thức hệ phân tán.",
  "groups": [
    {
      "id": "gdi",
      "title": "Overview",
      "chapters": [
        {
          "id": "db-internals1",
          "title": "Overview — Alex Petrov",
          "html": "<p class=\"src\">File: Database Internals - Alex Petrov.pdf</p>\n        <p>Đi sâu vào <strong>storage engine</strong>: cấu trúc B-Tree vs LSM-Tree, write-ahead log, page layout, compaction. Phần hai bàn về hệ thống phân tán: replication (leader-follower, multi-leader), consensus (Raft/Paxos), partitioning và consistency models. Tài liệu tham chiếu khi cần hiểu vì sao một OLTP hay OLAP engine cụ thể chọn kiến trúc lưu trữ nào và đánh đổi gì giữa write throughput và read latency.</p>"
        }
      ]
    }
  ]
});

window.HUB.register({
  "id": "postgres",
  "space": "books",
  "shelf": "database-internals",
  "status": "outline",
  "title": "PostgreSQL: Up and Running",
  "sub": "Regina O. Obe & Leo S. Hsu",
  "pdfPath": "chuyên database/PostgreSQL - Up and Running - Regina O. Obe and Leo S. Hsu.pdf",
  "description": "Sổ tay thực hành quản trị, kiểu dữ liệu nâng cao (JSONB, Array), lập chỉ mục và tối ưu truy vấn trên PostgreSQL.",
  "groups": [
    {
      "id": "gpg",
      "title": "Overview",
      "chapters": [
        {
          "id": "postgres1",
          "title": "Overview — Regina O. Obe & Leo S. Hsu",
          "html": "<p class=\"src\">File: PostgreSQL - Up and Running - Regina O. Obe and Leo S. Hsu.pdf</p>\n        <p>Hướng dẫn thực hành <strong>PostgreSQL</strong>: cài đặt, quản trị, indexing (B-Tree, GIN, GiST), query tuning qua <code>EXPLAIN ANALYZE</code>, và hệ sinh thái extension (PostGIS cho dữ liệu không gian, JSONB cho semi-structured data). Hữu ích khi Postgres đóng vai trò source database hoặc serving layer nhẹ cho các truy vấn phân tích quy mô vừa.</p>"
        }
      ]
    }
  ]
});

window.HUB.register({
  "id": "spark-guide",
  "space": "books",
  "shelf": "spark-streaming",
  "status": "outline",
  "title": "Spark: The Definitive Guide",
  "sub": "Bill Chambers & Matei Zaharia",
  "pdfPath": "2 sách về spark/Spark-The Definitive Guide.pdf",
  "description": "Kiến trúc Apache Spark, Structured APIs (DataFrame/Dataset/Spark SQL), Catalyst Optimizer và vận hành cluster.",
  "groups": [
    {
      "id": "gsg",
      "title": "Overview",
      "chapters": [
        {
          "id": "spark-guide1",
          "title": "Overview — Bill Chambers & Matei Zaharia",
          "html": "<p class=\"src\">File: Spark-The Definitive Guide.pdf</p>\n        <p>Sách nền tảng về <strong>Apache Spark</strong>: kiến trúc Driver/Executor, Spark Session, DataFrame/Dataset API, Catalyst optimizer và Tungsten execution engine. Bao quát Spark SQL, partitioning, joins, aggregations và cách Spark lập lịch job qua DAG/stage/task. Liên quan trực tiếp tới lớp xử lý (processing layer) nằm giữa nguồn dữ liệu thô và data warehouse — nơi dữ liệu được transform trước khi nạp vào các bảng fact/dimension.</p>"
        }
      ]
    }
  ]
});

window.HUB.register({
  "id": "spark-stream",
  "space": "books",
  "shelf": "spark-streaming",
  "status": "outline",
  "title": "Stream Processing with Apache Spark",
  "sub": "Gerard Maas & Francois Garillot",
  "pdfPath": "2 sách về spark/Stream Processing with Apache Spark - Gerard Maas and Francois Garillot.pdf",
  "description": "Xử lý luồng thời gian thực với Structured Streaming, event-time, watermarking, stateful transformations và fault tolerance.",
  "groups": [
    {
      "id": "gss",
      "title": "Overview",
      "chapters": [
        {
          "id": "spark-stream1",
          "title": "Overview — Gerard Maas & Francois Garillot",
          "html": "<p class=\"src\">File: Stream Processing with Apache Spark - Gerard Maas and Francois Garillot.pdf</p>\n        <p>Tập trung vào <strong>Structured Streaming</strong>: mô hình micro-batch/continuous processing, watermarking để xử lý dữ liệu đến trễ, stateful operations (windowed aggregation, stream-stream join) và đảm bảo exactly-once semantics qua checkpoint + write-ahead log. Kiến thức nền cho các pipeline near real-time nạp dữ liệu liên tục vào warehouse hoặc feature store.</p>"
        }
      ]
    }
  ]
});

window.HUB.register({
  "id": "de-fundamentals",
  "space": "books",
  "shelf": "data-engineering-books",
  "status": "outline",
  "title": "Fundamentals of Data Engineering",
  "sub": "Joe Reis & Matt Housley",
  "pdfPath": "chuyên engineering/Fundamentals of Data Engineering - Joe Reis and Matt Housley.pdf",
  "description": "Khung tư duy toàn diện về Data Engineering Lifecycle và các undercurrents (bảo mật, DataOps, kiến trúc, điều phối).",
  "groups": [
    {
      "id": "gdf",
      "title": "Overview",
      "chapters": [
        {
          "id": "de-fundamentals1",
          "title": "Overview — Joe Reis & Matt Housley",
          "html": "<p class=\"src\">File: Fundamentals of Data Engineering - Joe Reis and Matt Housley.pdf</p>\n        <p>Định nghĩa <strong>Data Engineering Lifecycle</strong> (generation → storage → ingestion → transformation → serving) và 7 \"undercurrents\" xuyên suốt (security, data management, DataOps, data architecture, orchestration, software engineering, FinOps). Khung tư duy tổng quát giúp định vị mọi công cụ/sách khác (Spark, Kimball, Postgres...) vào đúng vị trí trong toàn cảnh Data Platform.</p>"
        }
      ]
    }
  ]
});

window.HUB.register({
  "id": "de-patterns",
  "space": "books",
  "shelf": "data-engineering-books",
  "status": "outline",
  "title": "Data Engineering Design Patterns",
  "sub": "Bartosz Konieczny",
  "pdfPath": "chuyên engineering/Data Engineering Design Patterns - Bartosz Konieczny.pdf",
  "description": "Bộ mẫu thiết kế (design patterns) giải quyết bài toán idempotency, backfill, data quality, late data và streaming.",
  "groups": [
    {
      "id": "gdp",
      "title": "Overview",
      "chapters": [
        {
          "id": "de-patterns1",
          "title": "Overview — Bartosz Konieczny",
          "html": "<p class=\"src\">File: Data Engineering Design Patterns - Bartosz Konieczny.pdf</p>\n        <p>Tổng hợp các <strong>pattern thiết kế pipeline</strong>: idempotency, data quality checks, schema evolution, backfill/reprocessing an toàn, và các chiến lược xử lý lỗi (dead-letter queue, retry with backoff). Áp dụng trực tiếp khi xây dựng pipeline nạp dữ liệu ổn định vào warehouse hoặc lớp consumption.</p>"
        }
      ]
    }
  ]
});

window.HUB.register({
  "id": "de-beginners",
  "space": "books",
  "shelf": "data-engineering-books",
  "status": "outline",
  "title": "Data Engineering for Beginners",
  "sub": "Chinonso Nwokwu",
  "pdfPath": "chuyên engineering/Data Engineering for Beginners - Chinonso Nwokwu.pdf",
  "description": "Lộ trình nhập môn thực tế cho người mới bước vào nghề Data Engineering: SQL, Python, ETL, Cloud & Data Warehouse.",
  "groups": [
    {
      "id": "gdb",
      "title": "Overview",
      "chapters": [
        {
          "id": "de-beginners1",
          "title": "Overview — Chinonso Nwokwu",
          "html": "<p class=\"src\">File: Data Engineering for Beginners - Chinonso Nwokwu.pdf</p>\n        <p>Nhập môn vai trò Data Engineer: khái niệm cơ bản ETL vs ELT, batch vs streaming, các thành phần của một data stack hiện đại (ingestion, storage, transformation, orchestration). Điểm khởi đầu tốt trước khi đọc sâu hơn về dimensional modeling hay distributed systems.</p>"
        }
      ]
    }
  ]
});
