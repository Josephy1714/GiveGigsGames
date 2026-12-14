(() => {
  function recordShare() {
    const query = new URLSearchParams(location.search);
    if (query.get("ggTester") === "1" || query.get("demo") === "1") return;
    try { localStorage.setItem("gg:shared", "true"); } catch {}
  }
  function createCard({ title, result, detail, url, accent }) {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const context = canvas.getContext("2d");
    if (!context) return Promise.resolve(null);

    const background = context.createLinearGradient(0, 0, 1200, 630);
    background.addColorStop(0, "#172d3c");
    background.addColorStop(1, "#080f1d");
    context.fillStyle = background;
    context.fillRect(0, 0, 1200, 630);
    context.fillStyle = accent;
    context.fillRect(75, 78, 104, 8);
    context.font = "600 28px system-ui";
    context.fillText("GiveGigs Games", 75, 145);
    context.fillStyle = "#fff";
    context.font = "700 68px system-ui";
    context.fillText(title, 75, 260, 1050);
    context.font = "700 58px system-ui";
    context.fillText(result, 75, 360, 1050);
    context.fillStyle = "#cedce6";
    context.font = "400 32px system-ui";
    context.fillText(detail, 75, 429, 1050);
    context.fillText(url.replace(/^https:\/\//, ""), 75, 545, 1050);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  async function share(card, preparedImage) {
    const { title, result, detail, url, filename } = card;
    const data = { title, text: [result, detail].filter(Boolean).join(" · "), url };
    const file = preparedImage && new File([preparedImage], filename, { type: "image/png" });
    if (file && navigator.canShare?.({ files: [file] })) data.files = [file];
    if (navigator.share && (!file || data.files)) {
      try {
        await navigator.share(data);
        recordShare();
        return "Result shared.";
      } catch (error) {
        if (error.name === "AbortError") return "";
      }
    }

    const image = preparedImage || await createCard(card);
    if (image) {
      const localUrl = URL.createObjectURL(image);
      const link = document.createElement("a");
      link.href = localUrl;
      link.download = filename;
      link.click();
      recordShare();
      setTimeout(() => URL.revokeObjectURL(localUrl), 1000);
      return "Score card downloaded.";
    }
    return `${data.text} ${url}`;
  }

  window.GGGResultShare = { createCard, share };
})();
