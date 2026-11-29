// ============================================================================
// Reading Hub — Interactive Lesson Widgets & Article DOM Enhancers
// ============================================================================

(function () {
  const K8S_NODE_INFO = {
    client: "Người dùng hoặc hệ thống bên ngoài gửi HTTP request đến ứng dụng đang chạy trong cluster.",
    registry: "Container Registry (Docker Hub, ECR, GCR...) lưu trữ image ứng dụng. Thường nằm ngoài cluster; Container Runtime trên Worker Node sẽ kéo (pull) image từ đây về khi cần chạy container.",
    extaccess: "LoadBalancer/Ingress là lớp định tuyến từ internet vào cluster. Không bắt buộc với mọi kiến trúc (vd NodePort cũng có thể dùng).",
    service: "Service là một tài nguyên logic của cluster: IP/DNS ổn định dùng label selector để chọn đúng tập Pod đích, rồi cân bằng tải request giữa các Pod đó — kể cả khi Pod bị thay thế. Việc chuyển traffic thực sự do kube-proxy/CNI cấu hình sẵn dưới nền, không phải một bước xử lý trung gian riêng.",
    controlplane: "Control Plane là bộ não của cluster, gồm API Server (cửa ngõ duy nhất), etcd (lưu trạng thái), Scheduler (chọn Node) và Controller Manager (các control loop). Mọi thành phần trong Control Plane chỉ nói chuyện qua API Server, không gọi thẳng vào nhau.",
    workernodes: "Worker Node là nơi Pod thực sự chạy. Mỗi Node có Kubelet (nhận lệnh từ API Server, điều khiển Container Runtime) và Container Runtime (chạy container). Scheduler có thể rải các Pod trên nhiều Worker Node khác nhau.",
    pod: "Pod là đơn vị triển khai nhỏ nhất của K8s, bọc 1 hoặc nhiều container dùng chung network namespace (localhost) và volume. Pod chỉ nhận request từ Service khi readiness probe báo trạng thái \"Ready\".",
    deployment: "Deployment là tài nguyên logic khai báo trạng thái mong muốn cho ứng dụng (image, số replica, chiến lược rolling update). Nó không chạy trên một Node cụ thể — nó tạo và quản lý một ReplicaSet tương ứng.",
    replicaset: "ReplicaSet là tài nguyên logic đảm bảo luôn có đúng số lượng Pod replica đang chạy như khai báo; nếu thiếu, nó yêu cầu tạo Pod mới (Pod đó mới thực sự được Scheduler gán vào một Worker Node), nếu thừa thì xoá bớt.",
    container: "Container ứng dụng chạy bên trong Pod, xử lý request và trả về kết quả.",
    response: "Response được trả ngược từ container, qua Pod, qua Service, về đúng Client đã gửi request."
  };

  const DEPLOY_CAPTIONS = [
    "Bước 1: Chuẩn bị image và manifest.",
    "Bước 2: Manifest được gửi tới API Server.",
    "Bước 3: Trạng thái mong muốn được ghi vào etcd.",
    "Bước 4: Controller Manager tạo ReplicaSet từ Deployment.",
    "Bước 5: ReplicaSet phát hiện cần thêm Pod.",
    "Bước 6: Scheduler chọn Worker Node phù hợp.",
    "Bước 7: Kubelet yêu cầu Container Runtime chạy container.",
    "Bước 8: Container khởi chạy bên trong Pod.",
    "Bước 9: Readiness probe xác nhận Pod sẵn sàng nhận request."
  ];

  window.k8sDiagram = (() => {
    let mode = "a";
    let stepIndex = -1;
    let failTimer = null;
    const DEFAULT_PANEL = "Chọn một thành phần trong sơ đồ để xem mô tả, hoặc dùng các nút phía trên để xem luồng hoạt động.";

    function getWrap() {
      return document.querySelector(".k8s-diagram-wrap");
    }

    function setPanel(text) {
      const panel = document.getElementById("k8sDetailPanel");
      if (panel) panel.textContent = text;
    }

    function resetStepsUI() {
      document.querySelectorAll("#k8sStepsList .k8s-step").forEach((li) => li.classList.remove("active"));
    }

    function resetHealUI() {
      const wrap = getWrap();
      if (!wrap) return;
      const row = document.getElementById("k8sHealRow");
      if (row) row.querySelectorAll(".k8s-flow-box").forEach((b) => b.classList.remove("dead", "healing", "new"));
      const actual = document.getElementById("k8sHealActual");
      if (actual) actual.textContent = "Actual: 3 Pods";
      const note = document.getElementById("k8sHealNote");
      if (note) note.textContent = "Bấm \"Mô phỏng Pod lỗi\" ở trên để xem ReplicaSet tự phục hồi khi một Pod gặp sự cố.";
    }

    function show(key) {
      const wrap = getWrap();
      if (!wrap) return;
      wrap.querySelectorAll(".k8s-node, .k8s-flow-box").forEach((n) => n.classList.remove("selected"));
      const node = document.getElementById("k8s-node-" + key);
      if (node) node.classList.add("selected");
      setPanel(K8S_NODE_INFO[key] || "Không có mô tả cho thành phần này.");
    }

    function setMode(m) {
      const wrap = getWrap();
      if (!wrap) return;
      mode = m;
      clearTimeout(failTimer);
      ["a", "b", "c"].forEach((k) => {
        const modeEl = document.getElementById("k8sMode" + k.toUpperCase());
        const tabEl = document.getElementById("k8sTab" + k.toUpperCase());
        if (modeEl) modeEl.classList.toggle("active", k === m);
        if (tabEl) tabEl.classList.toggle("active", k === m);
      });
      const btnNext = document.getElementById("k8sBtnNext");
      const btnFail = document.getElementById("k8sBtnFail");
      if (btnNext) btnNext.hidden = m !== "b";
      if (btnFail) btnFail.hidden = m !== "c";
      stepIndex = -1;
      resetStepsUI();
      resetHealUI();
      setPanel(DEFAULT_PANEL);
    }

    function nextStep() {
      if (mode !== "b") return;
      const steps = document.querySelectorAll("#k8sStepsList .k8s-step");
      if (!steps.length) return;
      stepIndex = (stepIndex + 1) % steps.length;
      resetStepsUI();
      steps[stepIndex].classList.add("active");
      steps[stepIndex].scrollIntoView({ block: "nearest", behavior: "smooth" });
      setPanel(DEPLOY_CAPTIONS[stepIndex] || "");
    }

    function simulateFailure() {
      if (mode !== "c") return;
      const wrap = getWrap();
      if (!wrap) return;
      clearTimeout(failTimer);
      resetHealUI();
      const actual = document.getElementById("k8sHealActual");
      const detect = document.getElementById("k8sHealDetect");
      const create = document.getElementById("k8sHealCreate");
      const ready = document.getElementById("k8sHealReady");
      const serve = document.getElementById("k8sHealServe");
      const note = document.getElementById("k8sHealNote");
      if (!actual || !detect || !create || !ready || !serve || !note) return;

      actual.textContent = "Actual: 2 Pods";
      actual.classList.add("dead");
      note.textContent = "Một Pod gặp sự cố và dừng hoạt động (giả lập)...";

      failTimer = setTimeout(() => {
        detect.classList.add("healing");
        note.textContent = "ReplicaSet so sánh \"muốn 3 Pod\" với \"thực tế 2 Pod\" và phát hiện thiếu.";
        failTimer = setTimeout(() => {
          create.classList.add("healing");
          note.textContent = "ReplicaSet yêu cầu tạo Pod thay thế; Scheduler gán Node cho Pod mới.";
          failTimer = setTimeout(() => {
            ready.classList.add("new");
            note.textContent = "Pod mới khởi chạy container và chờ readiness probe xác nhận.";
            failTimer = setTimeout(() => {
              serve.classList.add("new");
              actual.textContent = "Actual: 3 Pods";
              actual.classList.remove("dead");
              actual.classList.add("new");
              note.textContent = "Pod mới sẵn sàng (Ready) — Service lại đưa Pod này vào danh sách nhận request. Self-healing hoàn tất.";
            }, 1400);
          }, 1400);
        }, 1200);
      }, 1200);
    }

    function reset() {
      clearTimeout(failTimer);
      const wrap = getWrap();
      if (!wrap) return;
      wrap.querySelectorAll(".k8s-node, .k8s-flow-box").forEach((n) => n.classList.remove("selected"));
      stepIndex = -1;
      resetStepsUI();
      resetHealUI();
      setPanel(DEFAULT_PANEL);
    }

    function teardown() {
      clearTimeout(failTimer);
      mode = "a";
      stepIndex = -1;
    }

    return { show, setMode, nextStep, simulateFailure, reset, teardown };
  })();

  const COPY_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy</span>`;
  const CHECK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg><span>Đã chép</span>`;

  window.enhanceArticleDom = function enhanceArticleDom(rootEl) {
    if (!rootEl) return;

    // 1. Wrap tables in keyboard-scrollable region container
    rootEl.querySelectorAll("table").forEach((tbl, idx) => {
      if (tbl.parentElement && tbl.parentElement.classList.contains("table-scroll")) return;
      const wrap = document.createElement("div");
      wrap.className = "table-scroll";
      wrap.tabIndex = 0;
      wrap.setAttribute("role", "region");
      wrap.setAttribute("aria-label", "Bảng dữ liệu " + (idx + 1));
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
    });

    // 2. Add copy buttons to <pre> code blocks
    rootEl.querySelectorAll("pre").forEach((pre) => {
      if (pre.parentElement && pre.parentElement.classList.contains("code-block-wrap")) return;
      const wrap = document.createElement("div");
      wrap.className = "code-block-wrap";
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy-btn";
      btn.setAttribute("aria-label", "Sao chép đoạn mã");
      btn.innerHTML = COPY_ICON;
      btn.addEventListener("click", () => {
        navigator.clipboard.writeText(pre.innerText).then(() => {
          btn.innerHTML = CHECK_ICON;
          setTimeout(() => {
            btn.innerHTML = COPY_ICON;
          }, 1500);
        });
      });
      wrap.appendChild(btn);
    });
  };
})();
