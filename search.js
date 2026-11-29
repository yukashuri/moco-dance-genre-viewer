// 動画を選んだときに、その動画のジャンル推定結果（all_split1_2.csv）を読み込む
let canvasInitialized = false;
let allSplitText = null;

function fetchAllSplit() {
    if (allSplitText) return Promise.resolve(allSplitText);
    return fetch('all_split1_2.csv')
        .then(response => response.text())
        .then(text => (allSplitText = text));
}

// videoName に一致する行のうち、最初に出てくるひとまとまりだけを返す。
// split1 と split2 の両方に入っている動画は2回出てくるので、split1 側を使う
// （散布図側 tsne.js も同じく最初に出てくる方だけを使う）
function getVideoRows(csvText, videoName) {
    const rows = csvText.split('\n');
    const result = [];
    for (let i = 1; i < rows.length; i++) {
        const columns = rows[i].trim().split(',');
        const name = columns[columns.length - 1];
        if (name === videoName) {
            result.push(columns);
        } else if (result.length > 0) {
            break;
        }
    }
    return result;
}

function showGraphFor(rows) {
    window.dataFromCSV = rows;
    if (!canvasInitialized) {
        initializeCanvas();
    } else {
        loadData();
        background(255);
        drawAxes();
        plotData();
        drawLegend();
    }
}

document.getElementById('loadVideo').addEventListener('click', function () {
    const genre = document.getElementById('videoPart1').value;
    const detail = document.getElementById('videoPart4').value;
    const part2 = document.getElementById('videoPart2').textContent;
    const part3 = document.getElementById('videoPart3').textContent;
    const searchName = `${genre}_${part2}_${part3}_${detail}`;

    fetchAllSplit()
        .then(csvText => {
            const rows = getVideoRows(csvText, searchName);
            if (rows.length === 0) {
                document.getElementById('output').textContent = "該当するデータが見つかりませんでした。";
                window.dataFromCSV = null;
                return;
            }
            const videoSrc = `video/${searchName.replace("_cAll_", "_c01_")}.mp4`;
            window.loadAndPlayVideo(videoSrc, 0);
            window.dispatchEvent(new CustomEvent('highlightVideo', { detail: { videoName: searchName } }));
            showGraphFor(rows);
        })
        .catch(error => console.error('CSVの読み込みに失敗しました:', error));
});

// 散布図の点がクリックされたときに、グラフをその動画のものに切り替える
window.addEventListener('videoDataReload', (event) => {
    const videoName = event.detail.videoName;
    fetchAllSplit()
        .then(csvText => {
            const rows = getVideoRows(csvText, videoName);
            if (rows.length === 0) {
                console.error("該当するデータがありません:", videoName);
                return;
            }
            showGraphFor(rows);
        })
        .catch(console.error);
});
