// ジャンル・動画のドロップダウンを all_split1_2.csv から作る

// 各行の最後の列（video_name）を取り出す。見出し行は除く
function parseCSV(data) {
  return data.split("\n")
    .slice(1)
    .filter(row => row.trim() !== "")
    .map(row => row.split(",").pop().trim());
}

function extractParts(videoNames) {
  return videoNames.map(name => {
    const parts = name.split("_");
    const genre = parts[0];
    const detail = parts.slice(3).join("_"); // d06_mBR3_ch17 のようにまとめる
    return { genre, detail };
  });
}

function updateSelectOptions(selectElement, options) {
  selectElement.innerHTML = "";
  options.forEach(optionValue => {
    if (!optionValue.trim()) return;
    const opt = document.createElement("option");
    opt.value = optionValue;
    opt.textContent = optionValue;
    selectElement.appendChild(opt);
  });
}

function initialize() {
  const genreSelect = document.getElementById("videoPart1");
  const detailSelect = document.getElementById("videoPart4");

  loadCSV("all_split1_2.csv").then(videoNames => {
    const parsedData = extractParts(videoNames);
    const uniqueGenres = [...new Set(parsedData.map(data => data.genre))];

    updateSelectOptions(genreSelect, uniqueGenres);

    genreSelect.addEventListener("change", function () {
      const filteredData = parsedData.filter(data => data.genre === this.value);
      const uniqueDetails = [...new Set(filteredData.map(data => data.detail))];
      updateSelectOptions(detailSelect, uniqueDetails);
    });

    // 最初のジャンルを選んだ状態で始める
    genreSelect.dispatchEvent(new Event("change"));
  }).catch(console.error);
}

function loadCSV(url) {
  return fetch(url).then(response => response.text()).then(parseCSV);
}
